import type { DatabaseSync } from "node:sqlite";

export interface Book {
  id: number;
  title: string;
  author: string;
  /** In the user's own words, such as "2nd edition"; empty when there is none. */
  edition: string;
  addedAt: string;
  isRead: boolean;
  /** The local day it was marked as read, as "YYYY-MM-DD"; null when no date is known. */
  readOn: string | null;
}

export class InvalidBookError extends Error {}

export class BookNotFoundError extends Error {}

export type View = "all" | "unread";

/** The reading list and its rules. */
export class BookService {
  constructor(private readonly db: DatabaseSync) {}

  /** The books of a view, the newest first. */
  list(view: View = "all"): Book[] {
    const filter = view === "unread" ? "WHERE is_read = 0" : "";
    return this.db
      .prepare(
        `SELECT id, title, author, edition, added_at, is_read, read_on FROM books ${filter} ORDER BY id DESC`,
      )
      .all()
      .map((row) => ({
        id: Number(row.id),
        title: String(row.title),
        author: String(row.author),
        edition: String(row.edition),
        addedAt: String(row.added_at),
        isRead: row.is_read === 1,
        readOn: row.read_on === null ? null : String(row.read_on),
      }));
  }

  /** Whether there are no books at all, read or unread. */
  isEmpty(): boolean {
    return this.db.prepare("SELECT 1 FROM books LIMIT 1").get() === undefined;
  }

  /** Marking a book as read stores today's date, unless it was read already: then it keeps what it has. */
  setRead(id: number, isRead: boolean): void {
    const { changes } = isRead
      ? this.db
          .prepare(
            "UPDATE books SET is_read = 1, read_on = CASE is_read WHEN 1 THEN read_on ELSE ? END WHERE id = ?",
          )
          .run(localDay(new Date()), id)
      : this.db.prepare("UPDATE books SET is_read = 0, read_on = NULL WHERE id = ?").run(id);
    if (changes === 0) throw new BookNotFoundError("Book not found.");
  }

  add(title: string, author: string, edition = ""): void {
    const cleanTitle = title.trim();
    const cleanAuthor = author.trim();
    const cleanEdition = edition.trim();
    if (!cleanTitle) throw new InvalidBookError("Please enter a title.");
    if (!cleanAuthor) throw new InvalidBookError("Please enter an author.");
    if (this.has(cleanTitle, cleanAuthor, cleanEdition)) {
      throw new InvalidBookError(
        'This book is already on your list. If yours is another edition, enter it under "Edition".',
      );
    }

    this.db
      .prepare("INSERT INTO books (title, author, edition, added_at) VALUES (?, ?, ?, ?)")
      .run(cleanTitle, cleanAuthor, cleanEdition, new Date().toISOString());
  }

  /** Whether this edition of the book is on the list, read or unread. */
  private has(title: string, author: string, edition: string): boolean {
    // Compared here because SQLite ignores case only for the letters A to Z, not for "Č" or "É".
    return this.list().some(
      (book) =>
        isSameText(book.title, title) &&
        isSameText(book.author, author) &&
        isSameText(book.edition, edition),
    );
  }
}

/** Whether two texts differ at most in capital letters, extra spaces or how accented letters are stored. */
function isSameText(a: string, b: string): boolean {
  return comparable(a) === comparable(b);
}

function comparable(text: string): string {
  // The page shows several spaces as one. An accented letter can be one character or a letter plus an accent.
  return text.replace(/\s+/g, " ").toLowerCase().normalize("NFC");
}

/** The day in the local time zone, as "YYYY-MM-DD". (toISOString would give the day in UTC.) */
function localDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}
