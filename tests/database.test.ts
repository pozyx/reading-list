import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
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
