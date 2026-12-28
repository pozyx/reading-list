import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

    // AC4: marking as unread removes the date
    it("AC4: removes the date when a book is marked as unread", () => {
      books.add("Emma", "Jane Austen");
      books.setRead(idOf("Emma"), true);
      expect(books.list()).toMatchObject([{ isRead: true, readOn: "2026-12-28" }]);

      books.setRead(idOf("Emma"), false);

      expect(books.list()).toMatchObject([{ isRead: false, readOn: null }]);
    });

    // AC5: marking again after unread gives the new day
    it("AC5: gives the date of the new day when a book is marked as read again", () => {
      books.add("Emma", "Jane Austen");
      books.setRead(idOf("Emma"), true);
      books.setRead(idOf("Emma"), false);

      setDay(2027, 1, 3);
      books.setRead(idOf("Emma"), true);

      expect(books.list()).toMatchObject([{ isRead: true, readOn: "2027-01-03" }]);
    });

    // AC6: marking a read book again keeps the first date
    it("AC6: keeps the first date when a read book is marked as read again", () => {
      books.add("Emma", "Jane Austen");
      books.setRead(idOf("Emma"), true);

      setDay(2027, 1, 3);
      books.setRead(idOf("Emma"), true);

      expect(books.list()).toMatchObject([{ isRead: true, readOn: "2026-12-28" }]);
    });

    // AC11: the local day around midnight, also where the day in UTC is another one
    it("AC11: takes the local day on both sides of midnight in Europe/Prague", () => {
      process.env.TZ = "Europe/Prague";
      // The time zone really changed: one hour ahead of UTC in winter.
      expect(new Date("2026-12-28T12:00:00Z").getTimezoneOffset()).toBe(-60);
      books.add("Emma", "Jane Austen");
      books.add("Dracula", "Bram Stoker");

      vi.setSystemTime(new Date("2026-12-28T23:59:59+01:00"));
      books.setRead(idOf("Emma"), true);
      // 29 December in Prague, still 28 December in UTC.
      vi.setSystemTime(new Date("2026-12-29T00:00:00+01:00"));
      books.setRead(idOf("Dracula"), true);

      expect(books.list()).toMatchObject([
        { title: "Dracula", readOn: "2026-12-29" },
        { title: "Emma", readOn: "2026-12-28" },
      ]);
    });

    // AC14: two equal books have their own dates
    it("AC14: gives each of two equal books its own date", () => {
      books.add("Emma", "Jane Austen");
      books.add("Emma", "Jane Austen");
      const [upper, lower] = books.list();

      books.setRead(upper!.id, true);
      setDay(2027, 1, 3);
      books.setRead(lower!.id, true);

      expect(books.list()).toMatchObject([{ readOn: "2026-12-28" }, { readOn: "2027-01-03" }]);
    });
  });
});
