import type { DatabaseSync } from "node:sqlite";

export interface Book {
  id: number;
  title: string;
  author: string;
  addedAt: string;
}

export class InvalidBookError extends Error {}

/** The reading list and its rules. */
export class BookService {
  constructor(private readonly db: DatabaseSync) {}

  /** All books, the newest first. */
  list(): Book[] {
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
