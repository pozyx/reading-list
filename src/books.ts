import type { DatabaseSync } from "node:sqlite";

export interface Book {
  id: number;
  title: string;
  author: string;
  /** In the user's own words, such as "2nd edition"; empty when there is none. */
  edition: string;
  addedAt: string;
  isRead: boolean;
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
        `SELECT id, title, author, edition, added_at, is_read FROM books ${filter} ORDER BY id DESC`,
      )
      .all()
      .map(toBook);
  }

  /** One book; throws `BookNotFoundError` when there is no book with this id. */
  get(id: number): Book {
    const row = this.db
      .prepare("SELECT id, title, author, edition, added_at, is_read FROM books WHERE id = ?")
      .get(id);
    if (row === undefined) throw new BookNotFoundError("Book not found.");
    return toBook(row);
  }

  /** Whether there are no books at all, read or unread. */
  isEmpty(): boolean {
    return this.db.prepare("SELECT 1 FROM books LIMIT 1").get() === undefined;
  }

  setRead(id: number, isRead: boolean): void {
    const { changes } = this.db
      .prepare("UPDATE books SET is_read = ? WHERE id = ?")
      .run(isRead ? 1 : 0, id);
    if (changes === 0) throw new BookNotFoundError("Book not found.");
  }

  add(title: string, author: string, edition = ""): void {
    const book = this.check(title, author, edition);
    this.db
      .prepare("INSERT INTO books (title, author, edition, added_at) VALUES (?, ?, ?, ?)")
      .run(book.title, book.author, book.edition, new Date().toISOString());
  }

  /** Corrects the title, author and edition of a book, by the rules of adding one. Its read mark and place stay. */
  update(id: number, title: string, author: string, edition = ""): void {
    // A book that is gone can't be corrected, whatever was typed.
    const current = this.get(id);
    const book = this.check(title, author, edition, current);
    this.db
      .prepare("UPDATE books SET title = ?, author = ?, edition = ? WHERE id = ?")
      .run(book.title, book.author, book.edition, id);
  }

  remove(id: number): void {
    const { changes } = this.db.prepare("DELETE FROM books WHERE id = ?").run(id);
    if (changes === 0) throw new BookNotFoundError("Book not found.");
  }

  /**
   * The texts without the spaces around them, after the rules of a book on the list. A book being corrected is
   * compared only with the other books, and one that stays the same book is never refused: duplicates from before #11
   * can still be saved.
   */
  private check(title: string, author: string, edition: string, current?: Book): BookText {
    const clean = { title: title.trim(), author: author.trim(), edition: edition.trim() };
    if (!clean.title) throw new InvalidBookError("Please enter a title.");
    if (!clean.author) throw new InvalidBookError("Please enter an author.");
    if (current && isSameBook(current, clean)) return clean;
    if (this.has(clean, current?.id)) {
      throw new InvalidBookError(
        'This book is already on your list. If yours is another edition, enter it under "Edition".',
      );
    }
    return clean;
  }

  /** Whether this edition of the book is on the list, read or unread, leaving out the book `exceptId`. */
  private has(book: BookText, exceptId?: number): boolean {
    // Compared here because SQLite ignores case only for the letters A to Z, not for "Č" or "É".
    return this.list().some((other) => other.id !== exceptId && isSameBook(other, book));
  }
}

type BookText = Pick<Book, "title" | "author" | "edition">;

/** Whether two books have the same title, author and edition, by the comparison below. */
function isSameBook(a: BookText, b: BookText): boolean {
  return (
    isSameText(a.title, b.title) &&
    isSameText(a.author, b.author) &&
    isSameText(a.edition, b.edition)
  );
}

function toBook(row: Record<string, unknown>): Book {
  return {
    id: Number(row.id),
    title: String(row.title),
    author: String(row.author),
    edition: String(row.edition),
    addedAt: String(row.added_at),
    isRead: row.is_read === 1,
  };
}

/** Whether two texts differ at most in capital letters, extra spaces or how accented letters are stored. */
function isSameText(a: string, b: string): boolean {
  return comparable(a) === comparable(b);
}

function comparable(text: string): string {
  // The page shows several spaces as one. An accented letter can be one character or a letter plus an accent.
  return text.replace(/\s+/g, " ").toLowerCase().normalize("NFC");
}
