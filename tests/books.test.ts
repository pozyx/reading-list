import type { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

  // AC14: two equal books are marked separately
  it("AC14: marks only one of two equal books", () => {
    // Put straight into the database, as before the update: add refuses the second one (#11).
    const insert = db.prepare("INSERT INTO books (title, author, added_at) VALUES (?, ?, ?)");
    insert.run("Emma", "Jane Austen", "2026-01-01T10:00:00.000Z");
    insert.run("Emma", "Jane Austen", "2026-01-02T10:00:00.000Z");

    books.setRead(books.list()[0]!.id, true);

    expect(books.list()).toMatchObject([{ isRead: true }, { isRead: false }]);
  });

  // AC15: a book that doesn't exist
  it("AC15: refuses to mark a book that doesn't exist, and changes no book", () => {
    books.add("Emma", "Jane Austen");

    expect(() => books.setRead(idOf("Emma") + 1, true)).toThrow(BookNotFoundError);
    expect(books.list()).toMatchObject([{ title: "Emma", isRead: false }]);
  });

  describe("#11: duplicate books and editions", () => {
    const alreadyListed =
      'This book is already on your list. If yours is another edition, enter it under "Edition".';

    /** Adding this book is refused because it is on the list, and nothing is saved. */
    function expectRefused(title: string, author: string, edition?: string): void {
      const before = books.list();

      expect(() => books.add(title, author, edition)).toThrow(InvalidBookError);
      expect(() => books.add(title, author, edition)).toThrow(alreadyListed);

      expect(books.list()).toEqual(before);
    }

    // AC1: spaces around the edition are removed
    it("AC1: removes spaces around the edition", () => {
      books.add("Emma", "Jane Austen", "  2nd edition  ");

      expect(books.list()).toMatchObject([{ edition: "2nd edition" }]);
    });

    // AC2: an empty edition, or one of only spaces, is no edition
    it.each(["", "   "])("AC2: adds a book with the edition %j as one without", (edition) => {
      books.add("Emma", "Jane Austen", edition);

      expect(books.list()).toMatchObject([{ title: "Emma", author: "Jane Austen", edition: "" }]);
    });

    // AC3: the same book without an edition
    it("AC3: refuses the same title and author, both without an edition", () => {
      books.add("Emma", "Jane Austen");

      expectRefused("Emma", "Jane Austen");
      expect(books.list()).toHaveLength(1);
    });

    // AC4: the same title, author and edition
    it("AC4: refuses the same title, author and edition", () => {
      books.add("Emma", "Jane Austen", "2nd edition");

      expectRefused("Emma", "Jane Austen", "2nd edition");
    });

    // AC6: no edition and then an edition
    it("AC6: adds an edition of a book that is listed without one", () => {
      books.add("Emma", "Jane Austen");

      books.add("Emma", "Jane Austen", "2nd edition");

      expect(books.list()).toMatchObject([{ edition: "2nd edition" }, { edition: "" }]);
    });

    // AC6: an edition and then no edition
    it("AC6: adds a book without an edition when only an edition of it is listed", () => {
      books.add("Emma", "Jane Austen", "2nd edition");

      books.add("Emma", "Jane Austen");

      expect(books.list()).toMatchObject([{ edition: "" }, { edition: "2nd edition" }]);
    });

    // AC7: capital and small letters, also accented ones
    it("AC7: refuses a book that differs only in capital letters", () => {
      books.add("Émile", "Karel Čapek", "Vydání Č. 2");

      expectRefused("émile", "KAREL ČAPEK", "vydání č. 2");
    });

    // AC8: extra spaces in what is typed
    it("AC8: refuses a listed book typed with extra spaces", () => {
      books.add("War and Peace", "Leo Tolstoy", "New translation");

      expectRefused(" War   and  Peace", "Leo   Tolstoy ", "New   translation");
    });

    // AC8: extra spaces in the book on the list
    it("AC8: refuses a book that is listed with extra spaces", () => {
      books.add(" War   and  Peace", "Leo   Tolstoy ", "New   translation");

      expectRefused("War and Peace", "Leo Tolstoy", "New translation");
    });

    // AC9: one character, or a letter plus an accent
    it.each([
      ["NFC", "NFD"],
      ["NFD", "NFC"],
    ] as const)("AC9: refuses a book listed in %s and typed in %s", (listed, typed) => {
      const book = ["Émile", "Karel Čapek", "Vydání Č. 2"] as const;
      const [title, author, edition] = book.map((text) => text.normalize(listed));
      books.add(title!, author!, edition);
      const [typedTitle, typedAuthor, typedEdition] = book.map((text) => text.normalize(typed));
      expect(typedTitle).not.toBe(title);

      expectRefused(typedTitle!, typedAuthor!, typedEdition);
    });

    // AC10: a difference in one field makes it another book
    it.each([
      ["title", "Persuasion", "Jane Austen", "2nd edition"],
      ["accent in the title", "Emmá", "Jane Austen", "2nd edition"],
      ["author", "Emma", "Alexander McCall Smith", "2nd edition"],
      ["edition", "Emma", "Jane Austen", "second edition"],
    ])("AC10: adds a book with another %s", (_field, title, author, edition) => {
      books.add("Emma", "Jane Austen", "2nd edition");

      books.add(title, author, edition);

      expect(books.list()).toHaveLength(2);
      expect(books.list()[0]).toMatchObject({ title, author, edition });
    });

    // AC12: compared with every edition, not only the newest
    it("AC12: refuses the older of two editions", () => {
      books.add("Emma", "Jane Austen", "1st edition");
      books.add("Emma", "Jane Austen", "2nd edition");

      expectRefused("Emma", "Jane Austen", "1st edition");
    });

    // AC18: no character has a special meaning
    it.each(["%", "100_ new", "*"])("AC18: adds the edition %j as another book", (edition) => {
      books.add("Emma", "Jane Austen", "100% new");

      books.add("Emma", "Jane Austen", edition);

      expect(books.list()).toMatchObject([{ edition }, { edition: "100% new" }]);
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
      // Put straight into the database, as before the update: add refuses the second one (#11).
      const insert = db.prepare("INSERT INTO books (title, author, added_at) VALUES (?, ?, ?)");
      insert.run("Emma", "Jane Austen", "2026-01-01T10:00:00.000Z");
      insert.run("Emma", "Jane Austen", "2026-01-02T10:00:00.000Z");
      const [upper, lower] = books.list();

      books.setRead(upper!.id, true);
      setDay(2027, 1, 3);
      books.setRead(lower!.id, true);

      expect(books.list()).toMatchObject([{ readOn: "2026-12-28" }, { readOn: "2027-01-03" }]);
    });
  });
});
