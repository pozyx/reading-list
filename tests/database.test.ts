import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, expect, it } from "vitest";
import { BookService } from "../src/books.js";
import { openDatabase } from "../src/database.js";

let folder: string;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "reading-list-"));
});

afterEach(() => {
  rmSync(folder, { recursive: true });
});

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
  const firstMigration = "001-create-books.sql";
  const old = new DatabaseSync(file);
  old.exec("CREATE TABLE migrations (name TEXT PRIMARY KEY)");
  old.exec(readFileSync(join(import.meta.dirname, "..", "migrations", firstMigration), "utf8"));
  old.prepare("INSERT INTO migrations (name) VALUES (?)").run(firstMigration);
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
