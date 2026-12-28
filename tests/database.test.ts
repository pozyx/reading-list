import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BookService, InvalidBookError } from "../src/books.js";
import { openDatabase } from "../src/database.js";

let folder: string;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "reading-list-"));
});

afterEach(() => {
  rmSync(folder, { recursive: true });
});

/** A database as an older version left it, with only these migrations run. */
function openOldDatabase(file: string, migrations: string[]): DatabaseSync {
  const db = new DatabaseSync(file);
  db.exec("CREATE TABLE migrations (name TEXT PRIMARY KEY)");
  for (const name of migrations) {
    db.exec(readFileSync(join(import.meta.dirname, "..", "migrations", name), "utf8"));
    db.prepare("INSERT INTO migrations (name) VALUES (?)").run(name);
  }
  return db;
}

it("keeps the books when the database is opened again", () => {
  const file = join(folder, "test.db");
  const first = openDatabase(file);
  new BookService(first).add("Emma", "Jane Austen");
  first.close();

  const second = openDatabase(file);
  expect(new BookService(second).list()).toHaveLength(1);
  second.close();
});

// AC9: the read mark survives a restart
it("AC9: keeps which books are read when the database is opened again", () => {
  const file = join(folder, "test.db");
  const first = openDatabase(file);
  const books = new BookService(first);
  books.add("Emma", "Jane Austen");
  books.add("Dracula", "Bram Stoker");
  books.setRead(books.list().find((book) => book.title === "Emma")!.id, true);
  first.close();

  const second = openDatabase(file);
  expect(new BookService(second).list()).toMatchObject([
    { title: "Dracula", isRead: false },
    { title: "Emma", isRead: true },
  ]);
  second.close();
});

// AC10: books from before the update are all there, in the same order, and unread
it("AC10: shows the books of a database from before the read mark as unread", () => {
  const file = join(folder, "test.db");
  const old = openOldDatabase(file, ["001-create-books.sql"]);
  const insert = old.prepare("INSERT INTO books (title, author, added_at) VALUES (?, ?, ?)");
  insert.run("Emma", "Jane Austen", "2026-01-01T10:00:00.000Z");
  insert.run("Dracula", "Bram Stoker", "2026-01-02T10:00:00.000Z");
  old.close();

  const updated = openDatabase(file);
  expect(new BookService(updated).list()).toMatchObject([
    { title: "Dracula", author: "Bram Stoker", isRead: false },
    { title: "Emma", author: "Jane Austen", isRead: false },
  ]);
  updated.close();
});

describe("#11: duplicate books and editions", () => {
  /** A database of version 0.3.1: "Emma" twice, the first one read, and then "Dracula". */
  function createDatabaseOf031(file: string): void {
    const old = openOldDatabase(file, ["001-create-books.sql", "002-add-is-read.sql"]);
    const insert = old.prepare(
      "INSERT INTO books (title, author, added_at, is_read) VALUES (?, ?, ?, ?)",
    );
    insert.run("Emma", "Jane Austen", "2026-01-01T10:00:00.000Z", 1);
    insert.run("Emma", "Jane Austen", "2026-01-02T10:00:00.000Z", 0);
    insert.run("Dracula", "Bram Stoker", "2026-01-03T10:00:00.000Z", 0);
    old.close();
  }

  // AC14: books from before the update, duplicates too, are all there and have no edition
  it("AC14: keeps the books of version 0.3.1, without an edition", () => {
    const file = join(folder, "test.db");
    createDatabaseOf031(file);

    const updated = openDatabase(file);

    expect(new BookService(updated).list()).toMatchObject([
      { title: "Dracula", author: "Bram Stoker", edition: "", isRead: false },
      { title: "Emma", author: "Jane Austen", edition: "", isRead: false },
      { title: "Emma", author: "Jane Austen", edition: "", isRead: true },
    ]);
    updated.close();
  });

  // AC15: the books from before the update count when a new one is compared
  it("AC15: compares a new book with the books of version 0.3.1", () => {
    const file = join(folder, "test.db");
    createDatabaseOf031(file);
    const updated = openDatabase(file);
    const books = new BookService(updated);

    expect(() => books.add("Emma", "Jane Austen")).toThrow(InvalidBookError);
    expect(books.list()).toHaveLength(3);
    books.add("Emma", "Jane Austen", "2nd edition");

    expect(books.list()).toHaveLength(4);
    expect(books.list()[0]).toMatchObject({ title: "Emma", edition: "2nd edition" });
    updated.close();
  });

  // AC16: the edition survives a restart
  it("AC16: keeps the edition when the database is opened again", () => {
    const file = join(folder, "test.db");
    const first = openDatabase(file);
    new BookService(first).add("Emma", "Jane Austen", "2nd edition");
    first.close();

    const second = openDatabase(file);
    expect(new BookService(second).list()).toMatchObject([
      { title: "Emma", edition: "2nd edition" },
    ]);
    second.close();
  });
});

// The undo of #17: version 0.4.0 kept the day a book was read, the app no longer does
it("removes the read dates of version 0.4.0 and keeps everything else", () => {
  const file = join(folder, "test.db");
  const old = openOldDatabase(file, [
    "001-create-books.sql",
    "002-add-is-read.sql",
    "003-add-edition.sql",
    "004-add-read-on.sql",
  ]);
  const insert = old.prepare(
    "INSERT INTO books (title, author, edition, added_at, is_read, read_on) VALUES (?, ?, ?, ?, ?, ?)",
  );
  insert.run("Emma", "Jane Austen", "2nd edition", "2026-01-01T10:00:00.000Z", 1, "2026-12-28");
  insert.run("Dracula", "Bram Stoker", "", "2026-01-02T10:00:00.000Z", 0, null);
  old.close();

  const updated = openDatabase(file);

  const columns = updated.prepare("PRAGMA table_info(books)").all();
  expect(columns.map((column) => column.name)).not.toContain("read_on");
  expect(new BookService(updated).list()).toEqual([
    {
      id: 2,
      title: "Dracula",
      author: "Bram Stoker",
      edition: "",
      addedAt: "2026-01-02T10:00:00.000Z",
      isRead: false,
    },
    {
      id: 1,
      title: "Emma",
      author: "Jane Austen",
      edition: "2nd edition",
      addedAt: "2026-01-01T10:00:00.000Z",
      isRead: true,
    },
  ]);
  updated.close();
});

// Dropping a column leaves its old contents in the unused space of the file
it("leaves no read dates of version 0.4.0 anywhere in the database file", () => {
  const file = join(folder, "test.db");
  const old = openOldDatabase(file, [
    "001-create-books.sql",
    "002-add-is-read.sql",
    "003-add-edition.sql",
    "004-add-read-on.sql",
  ]);
  const insert = old.prepare(
    "INSERT INTO books (title, author, added_at, is_read, read_on) VALUES (?, ?, ?, ?, ?)",
  );
  // Enough books to fill several pages of the file.
  for (let i = 1; i <= 300; i++) {
    insert.run(`Book ${i}`, "Jane Austen", "2026-01-01T10:00:00.000Z", 1, "2026-12-28");
  }
  old.close();
  expect(readFileSync(file).includes("2026-12-28")).toBe(true);

  const updated = openDatabase(file);
  expect(new BookService(updated).list()).toHaveLength(300);
  updated.close();

  expect(readFileSync(file).includes("2026-12-28")).toBe(false);
});
