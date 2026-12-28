import type { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";
import { BookNotFoundError, BookService, InvalidBookError } from "../src/books.js";
import { openDatabase } from "../src/database.js";

describe("BookService", () => {
  let db: DatabaseSync;
  let books: BookService;

  beforeEach(() => {
    db = openDatabase(":memory:");
    books = new BookService(db);
  });

  it("starts empty", () => {
    expect(books.list()).toEqual([]);
  });

  it("lists the newest book first", () => {
    books.add("Emma", "Jane Austen");
    books.add("Dracula", "Bram Stoker");

    expect(books.list().map((book) => book.title)).toEqual(["Dracula", "Emma"]);
  });

  it("removes spaces around the title and the author", () => {
    books.add("  Emma ", " Jane Austen  ");

    expect(books.list()[0]).toMatchObject({ title: "Emma", author: "Jane Austen" });
  });

  it.each([
    ["", "Jane Austen"],
    ["   ", "Jane Austen"],
    ["Emma", ""],
    ["Emma", "   "],
  ])("refuses a book with title %j and author %j", (title, author) => {
    expect(() => books.add(title, author)).toThrow(InvalidBookError);
    expect(books.list()).toEqual([]);
  });

  function titles(view?: "all" | "unread"): string[] {
    return books.list(view).map((book) => book.title);
  }

  /** The id of the newest book with this title. */
  function idOf(title: string): number {
    return books.list().find((book) => book.title === title)!.id;
  }

  // AC4: only the unread books, the newest first
  it("AC4: lists only the unread books, the newest first", () => {
    books.add("Emma", "Jane Austen");
    books.add("Dracula", "Bram Stoker");
    books.add("Ulysses", "James Joyce");
    books.setRead(idOf("Dracula"), true);

    expect(titles("unread")).toEqual(["Ulysses", "Emma"]);
    expect(titles("all")).toEqual(["Ulysses", "Dracula", "Emma"]);
  });

  // AC13: marking a read book as read again is no error
  it("AC13: keeps a book read when it is marked as read twice", () => {
    books.add("Emma", "Jane Austen");

    books.setRead(idOf("Emma"), true);
    books.setRead(idOf("Emma"), true);

    expect(books.list()).toMatchObject([{ title: "Emma", isRead: true }]);
  });

  // AC13: marking an unread book as unread is no error
  it("AC13: keeps a book unread when it is marked as unread twice", () => {
    books.add("Emma", "Jane Austen");

    books.setRead(idOf("Emma"), false);
    books.setRead(idOf("Emma"), false);

    expect(books.list()).toMatchObject([{ title: "Emma", isRead: false }]);
  });

  // AC14: two equal books are marked separately. They can't be added any more (#11), but older lists can have them.
  it("AC14: marks only one of two equal books", () => {
    const insert = db.prepare("INSERT INTO books (title, author, added_at) VALUES (?, ?, ?)");
    insert.run("Emma", "Jane Austen", "2026-12-27T10:00:00.000Z");
    insert.run("Emma", "Jane Austen", "2026-12-27T11:00:00.000Z");

    books.setRead(books.list()[0]!.id, true);

    expect(books.list()).toMatchObject([{ isRead: true }, { isRead: false }]);
  });

  // AC15: a book that doesn't exist
  it("AC15: refuses to mark a book that doesn't exist, and changes no book", () => {
    books.add("Emma", "Jane Austen");

    expect(() => books.setRead(idOf("Emma") + 1, true)).toThrow(BookNotFoundError);
    expect(books.list()).toMatchObject([{ title: "Emma", isRead: false }]);
  });

  describe("#11: a book that is already on the list", () => {
    function expectRefused(title: string, author: string): void {
      const before = books.list();
      expect(() => books.add(title, author)).toThrow(
        new InvalidBookError("This book is already on your list."),
      );
      expect(books.list()).toEqual(before);
    }

    it.each([
      ["the same text", "Emma", "Jane Austen"],
      ["other capital letters", "eMMA", "jane austen"],
      ["spaces around it", "  Emma ", " Jane Austen  "],
    ])("refuses it with %s", (_difference, title, author) => {
      books.add("Emma", "Jane Austen");
      books.add("Dracula", "Bram Stoker");

      expectRefused(title, author);
    });

    it("ignores capital letters with accents too", () => {
      books.add("Émile", "Karel Čapek");

      expectRefused("émile", "KAREL ČAPEK");
    });

    it.each([
      ["typed", "War  and Peace", "Leo   Tolstoy"],
      ["on the list", "War and Peace", "Leo Tolstoy"],
    ])("ignores extra spaces between words when they are %s", (_where, title, author) => {
      books.add("War and  Peace", "Leo  Tolstoy");

      expectRefused(title, author);
    });

    it.each(["NFC", "NFD"])("ignores how accented letters are stored (%s on the list)", (form) => {
      const other = form === "NFC" ? "NFD" : "NFC";
      books.add("Émile".normalize(form), "Karel Čapek".normalize(form));

      expectRefused("Émile".normalize(other), "Karel Čapek".normalize(other));
    });

    it("refuses it when the book is marked as read", () => {
      books.add("Emma", "Jane Austen");
      books.setRead(idOf("Emma"), true);

      expectRefused("Emma", "Jane Austen");
    });

    it.each([
      ["the same title by another author", "Emma", "Alexander McCall Smith"],
      ["another title by the same author", "Persuasion", "Jane Austen"],
      ["the same title with an accent", "Emmá", "Jane Austen"],
    ])("adds %s", (_difference, title, author) => {
      books.add("Emma", "Jane Austen");

      books.add(title, author);

      expect(books.list()).toMatchObject([
        { title, author },
        { title: "Emma", author: "Jane Austen" },
      ]);
    });
  });
});
