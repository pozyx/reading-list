import { beforeEach, describe, expect, it } from "vitest";
import { BookNotFoundError, BookService, InvalidBookError } from "../src/books.js";
import { openDatabase } from "../src/database.js";

describe("BookService", () => {
  let books: BookService;

  beforeEach(() => {
    books = new BookService(openDatabase(":memory:"));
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

  // AC14: two equal books are marked separately
  it("AC14: marks only one of two equal books", () => {
    books.add("Emma", "Jane Austen");
    books.add("Emma", "Jane Austen");

    books.setRead(books.list()[0]!.id, true);

    expect(books.list()).toMatchObject([{ isRead: true }, { isRead: false }]);
  });

  // AC15: a book that doesn't exist
  it("AC15: refuses to mark a book that doesn't exist, and changes no book", () => {
    books.add("Emma", "Jane Austen");

    expect(() => books.setRead(idOf("Emma") + 1, true)).toThrow(BookNotFoundError);
    expect(books.list()).toMatchObject([{ title: "Emma", isRead: false }]);
  });
});
