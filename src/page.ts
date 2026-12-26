import type { Book } from "./books.js";

export interface PageData {
  books: Book[];
  error?: string;
  title?: string;
  author?: string;
}

export function renderPage({ books, error, title = "", author = "" }: PageData): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Reading list</title>
    <link rel="stylesheet" href="/style.css" />
  </head>
  <body>
    <main>
      <h1>Reading list</h1>
      <form method="post" action="/books">
        <label>Title <input name="title" value="${escapeHtml(title)}" /></label>
        <label>Author <input name="author" value="${escapeHtml(author)}" /></label>
        <button type="submit">Add</button>
      </form>
      ${error ? `<p class="error" role="alert">${escapeHtml(error)}</p>` : ""}
      ${renderBooks(books)}
    </main>
  </body>
</html>`;
}

function renderBooks(books: Book[]): string {
  if (books.length === 0) return `<p class="empty">No books yet. Add the first one.</p>`;
  const items = books.map(
    (book) =>
      `<li><span class="title">${escapeHtml(book.title)}</span> <span class="author">${escapeHtml(book.author)}</span></li>`,
  );
  return `<ul class="books">${items.join("")}</ul>`;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
