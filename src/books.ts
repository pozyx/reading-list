import type { DatabaseSync } from "node:sqlite";

export interface Book {
  id: number;
  title: string;
  author: string;
  addedAt: string;
}

export class InvalidBookError extends Error {}

export class BookNotFoundError extends Error {}

export type View = "all" | "unread";

/** The reading list and its rules. */
export class BookService {
  constructor(private readonly db: DatabaseSync) {}

  /** All books, the newest first. */
  list(view: View = "all"): Book[] {
    if (view === "unread") throw new Error("Not implemented");
    return this.db
      .prepare("SELECT id, title, author, added_at FROM books ORDER BY id DESC")
      .all()
      .map((row) => ({
        id: Number(row.id),
        title: String(row.title),
        author: String(row.author),
        addedAt: String(row.added_at),
      }));
  }

  isEmpty(): boolean {
    throw new Error("Not implemented");
  }

  setRead(id: number, isRead: boolean): void {
    throw new Error("Not implemented");
  }

  add(title: string, author: string): void {
    const cleanTitle = title.trim();
    const cleanAuthor = author.trim();
    if (!cleanTitle) throw new InvalidBookError("Please enter a title.");
    if (!cleanAuthor) throw new InvalidBookError("Please enter an author.");

    this.db
      .prepare("INSERT INTO books (title, author, added_at) VALUES (?, ?, ?)")
      .run(cleanTitle, cleanAuthor, new Date().toISOString());
  }
}
