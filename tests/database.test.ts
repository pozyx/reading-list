import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

// paused #11: take out this skip when the build goes on
describe.skip("#11: duplicate books and editions", () => {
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

describe("#17: the date a book was marked as read", () => {
  const timeZone = process.env.TZ;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    setDay(2026, 12, 28);
  });

  afterEach(() => {
    vi.useRealTimers();
    if (timeZone === undefined) delete process.env.TZ;
    else process.env.TZ = timeZone;
  });

  /** Sets the clock to noon local time. The month counts from 1. */
  function setDay(year: number, month: number, day: number): void {
    vi.setSystemTime(new Date(year, month - 1, day, 12));
  }

  /** The id of the book with this title. */
  function idOf(books: BookService, title: string): number {
    return books.list().find((book) => book.title === title)!.id;
  }

  /** A database from before this change, in which "Emma" is read and "Dracula" is not. */
  function createOldDatabase(): string {
    const file = join(folder, "old.db");
    const old = new DatabaseSync(file);
    old.exec("CREATE TABLE migrations (name TEXT PRIMARY KEY)");
    for (const migration of ["001-create-books.sql", "002-add-is-read.sql"]) {
      old.exec(readFileSync(join(import.meta.dirname, "..", "migrations", migration), "utf8"));
      old.prepare("INSERT INTO migrations (name) VALUES (?)").run(migration);
    }
    const insert = old.prepare(
      "INSERT INTO books (title, author, added_at, is_read) VALUES (?, ?, ?, ?)",
    );
    insert.run("Emma", "Jane Austen", "2026-01-01T10:00:00.000Z", 1);
    insert.run("Dracula", "Bram Stoker", "2026-01-02T10:00:00.000Z", 0);
    old.close();
    return file;
  }

  // AC7: the date survives a restart
  it("AC7: keeps the date when the database is opened again", () => {
    const file = join(folder, "test.db");
    const first = openDatabase(file);
    const books = new BookService(first);
    books.add("Emma", "Jane Austen");
    books.setRead(idOf(books, "Emma"), true);
    first.close();

    setDay(2027, 1, 3);
    const second = openDatabase(file);
    expect(new BookService(second).list()).toMatchObject([
      { title: "Emma", isRead: true, readOn: "2026-12-28" },
    ]);
    second.close();
  });

  // AC8: books from before the update keep their order and read marks, without a date
  it("AC8: keeps the books of an old database, the read one without a date", () => {
    const updated = openDatabase(createOldDatabase());

    expect(new BookService(updated).list()).toMatchObject([
      { title: "Dracula", author: "Bram Stoker", isRead: false, readOn: null },
      { title: "Emma", author: "Jane Austen", isRead: true, readOn: null },
    ]);
    updated.close();
  });

  // AC9: a book read before the update gets no date when marked as read again
  it("AC9: gives no date to a book read before the update that is marked as read again", () => {
    const updated = openDatabase(createOldDatabase());
    const books = new BookService(updated);

    // An unread book of the same database does get one.
    books.setRead(idOf(books, "Dracula"), true);
    books.setRead(idOf(books, "Emma"), true);

    expect(books.list()).toMatchObject([
      { title: "Dracula", isRead: true, readOn: "2026-12-28" },
      { title: "Emma", isRead: true, readOn: null },
    ]);
    updated.close();
  });

  // AC10: unread and then read gives a book from before the update a date
  it("AC10: dates a book read before the update after it is marked as unread and read", () => {
    const updated = openDatabase(createOldDatabase());
    const books = new BookService(updated);

    books.setRead(idOf(books, "Emma"), false);
    setDay(2027, 1, 3);
    books.setRead(idOf(books, "Emma"), true);

    expect(books.list()).toMatchObject([
      { title: "Dracula", isRead: false, readOn: null },
      { title: "Emma", isRead: true, readOn: "2027-01-03" },
    ]);
    updated.close();
  });

  // AC12: another time zone after a restart doesn't change the date
  it("AC12: keeps the date when the app is started again in another time zone", () => {
    const file = join(folder, "test.db");
    process.env.TZ = "Europe/Prague";
    expect(new Date("2026-12-28T12:00:00Z").getTimezoneOffset()).toBe(-60);
    // 00:30 on 29 December in Prague, still 28 December in UTC and in New York.
    vi.setSystemTime(new Date("2026-12-29T00:30:00+01:00"));
    const first = openDatabase(file);
    const books = new BookService(first);
    books.add("Emma", "Jane Austen");
    books.setRead(idOf(books, "Emma"), true);
    first.close();

    process.env.TZ = "America/New_York";
    expect(new Date("2026-12-28T12:00:00Z").getTimezoneOffset()).toBe(300);
    const second = openDatabase(file);
    expect(new BookService(second).list()).toMatchObject([{ readOn: "2026-12-29" }]);
    second.close();
  });
});
