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
});

describe("#21: correcting and removing a book", () => {
  let db: DatabaseSync;
  let books: BookService;

  const alreadyListed =
    'This book is already on your list. If yours is another edition, enter it under "Edition".';

  beforeEach(() => {
    db = openDatabase(":memory:");
    books = new BookService(db);
  });

  function idOf(title: string): number {
    return books.list().find((book) => book.title === title)!.id;
  }

  function threeBooks(): void {
    books.add("Emma", "Jane Austen");
    books.add("R.U.R.", "Karel Čapek", "2nd edition");
    books.add("Dracula", "Bram Stoker");
    books.setRead(idOf("R.U.R."), true);
    books.setRead(idOf("Dracula"), true);
  }

  /** Puts a book straight into the database, as before duplicates were refused. */
  function insert(title: string, author: string): number {
    const { lastInsertRowid } = db
      .prepare("INSERT INTO books (title, author, added_at) VALUES (?, ?, ?)")
      .run(title, author, new Date().toISOString());
    return Number(lastInsertRowid);
  }

  function titles(): string[] {
    return books.list().map((book) => book.title);
  }

  // AC1: get returns the book
  it("AC1: gets a book with all its values", () => {
    threeBooks();

    expect(books.get(idOf("R.U.R."))).toMatchObject({
      title: "R.U.R.",
      author: "Karel Čapek",
      edition: "2nd edition",
      isRead: true,
    });
  });

  // AC1: trimmed, read mark and place stay
  it("AC1: updates title, author and edition, trimmed, and keeps the read mark and the place", () => {
    threeBooks();
    const id = idOf("R.U.R.");
    const before = books.get(id);

    books.update(id, "RUR", " K. Čapek ", "");

    expect(books.get(id)).toEqual({
      ...before,
      title: "RUR",
      author: "K. Čapek",
      edition: "",
    });
    expect(titles()).toEqual(["Dracula", "RUR", "Emma"]);
  });

  // AC2
  it.each([
    ["", "J. Austen", "Please enter a title."],
    ["   ", "J. Austen", "Please enter a title."],
    ["Emma", "   ", "Please enter an author."],
    ["", "", "Please enter a title."],
  ])("AC2: refuses title %j and author %j with its message", (title, author, message) => {
    threeBooks();
    const id = idOf("Emma");

    expect(() => books.update(id, title, author)).toThrow(new InvalidBookError(message));
    expect(books.get(id)).toMatchObject({ title: "Emma", author: "Jane Austen" });
  });

  // AC3
  it("AC3: refuses a change into another book, ignoring capitals, and accepts another edition", () => {
    threeBooks();
    const id = idOf("Emma");

    expect(() => books.update(id, "DRACULA", "bram stoker")).toThrow(
      new InvalidBookError(alreadyListed),
    );
    expect(books.get(id)).toMatchObject({ title: "Emma", author: "Jane Austen" });

    books.update(id, "DRACULA", "bram stoker", "2nd edition");
    expect(books.get(id)).toMatchObject({ title: "DRACULA", edition: "2nd edition" });
  });

  // AC4
  it("AC4: saves a book with only its capital letters changed, and one without a change", () => {
    books.add("emma", "Jane Austen");
    const id = idOf("emma");

    books.update(id, "Emma", "Jane Austen");
    expect(books.get(id).title).toBe("Emma");

    books.update(id, "Emma", "Jane Austen");
    expect(books.get(id).title).toBe("Emma");
  });

  // Edge case: accents
  it("AC3: treats an author without the accent as another author", () => {
    threeBooks();
    const id = idOf("Emma");

    books.update(id, "R.U.R.", "Karel Capek", "2nd edition");

    expect(books.get(id).author).toBe("Karel Capek");
  });

  // Edge case: an edition of only spaces
  it("AC9: counts an edition of only spaces as none", () => {
    threeBooks();
    const id = idOf("R.U.R.");

    books.update(id, "R.U.R.", "Karel Čapek", "   ");

    expect(books.get(id).edition).toBe("");
  });

  // AC6: duplicates from before #11
  it("AC6: saves one of two equal books without a change, and with another edition", () => {
    const older = insert("Emma", "Jane Austen");
    const newer = insert("Emma", "Jane Austen");

    books.update(newer, "Emma", "Jane Austen");
    books.update(newer, "Emma", "Jane Austen", "2nd edition");

    expect(books.get(newer).edition).toBe("2nd edition");
    expect(books.get(older)).toMatchObject({ title: "Emma", author: "Jane Austen", edition: "" });
  });

  // AC10
  it("AC10: removes a book and only that one", () => {
    threeBooks();

    books.remove(idOf("R.U.R."));

    expect(titles()).toEqual(["Dracula", "Emma"]);
  });

  // AC12
  it("AC12: adds a removed book again as a new, unread book on top", () => {
    books.add("Emma", "Jane Austen");
    books.add("Dracula", "Bram Stoker");
    books.setRead(idOf("Emma"), true);

    books.remove(idOf("Emma"));
    books.add("Emma", "Jane Austen");

    expect(titles()).toEqual(["Emma", "Dracula"]);
    expect(books.get(idOf("Emma")).isRead).toBe(false);
  });

  // AC13
  it("AC13: leaves the older of two equal books when the newer is removed", () => {
    const older = insert("Emma", "Jane Austen");
    const newer = insert("Emma", "Jane Austen");

    books.remove(newer);

    expect(books.list().map((book) => book.id)).toEqual([older]);
  });

  // AC14
  it("AC14: answers book not found for a removed book, and a new book never takes its id", () => {
    threeBooks();
    const gone = idOf("Dracula");
    db.prepare("DELETE FROM books WHERE id = ?").run(gone);
    books.add("Persuasion", "Jane Austen");
    const persuasion = idOf("Persuasion");
    const before = books.get(persuasion);

    expect(persuasion).not.toBe(gone);
    expect(() => books.get(gone)).toThrow(BookNotFoundError);
    expect(() => books.update(gone, "Dracula", "Bram Stoker", "x")).toThrow(BookNotFoundError);
    expect(() => books.update(gone, "", "")).toThrow(BookNotFoundError);
    expect(() => books.remove(gone)).toThrow(BookNotFoundError);
    expect(() => books.setRead(gone, true)).toThrow(BookNotFoundError);
    expect(books.get(persuasion)).toEqual(before);
    expect(before.isRead).toBe(false);
  });

  // AC15: an id that is not a number
  it("AC15: answers book not found for an id that is not a number", () => {
    threeBooks();

    expect(() => books.get(Number("abc"))).toThrow(BookNotFoundError);
    expect(() => books.remove(Number("abc"))).toThrow(BookNotFoundError);
    expect(titles()).toHaveLength(3);
  });
});
