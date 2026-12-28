import type { Book, View } from "./books.js";

export interface PageData {
  books: Book[];
  view: View;
  /** Whether there are no books at all, in any view. */
  isEmpty: boolean;
  error?: string;
  title?: string;
  author?: string;
  edition?: string;
}

/** The address of a view. */
export function viewUrl(view: View): string {
  return view === "unread" ? "/?show=unread" : "/";
}

/** Where the add form is sent. It names the view, so that opening this address again leads back to it. */
function addUrl(view: View): string {
  return view === "unread" ? "/books?show=unread" : "/books";
}

export function renderPage(data: PageData): string {
  const { books, view, isEmpty, error, title = "", author = "", edition = "" } = data;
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
      <form method="post" action="${addUrl(view)}">
        <label>Title <input name="title" value="${escapeHtml(title)}" /></label>
        <label>Author <input name="author" value="${escapeHtml(author)}" /></label>
        <label>Edition (optional) <input name="edition" value="${escapeHtml(edition)}" /></label>
        <button type="submit">Add</button>
      </form>
      ${error ? `<p class="error" role="alert">${escapeHtml(error)}</p>` : ""}
      <nav>${renderViewLink("all", "All books", view)} ${renderViewLink("unread", "Unread books", view)}</nav>
      ${renderBooks(books, view, isEmpty)}
    </main>
  </body>
</html>`;
}

function renderViewLink(target: View, text: string, current: View): string {
  return `<a href="${viewUrl(target)}"${target === current ? ' aria-current="page"' : ""}>${text}</a>`;
}

/** Sends the view along with a form, so that the user stays in it. */
function renderViewField(view: View): string {
  return view === "unread" ? `<input type="hidden" name="show" value="unread" />` : "";
}

function renderBooks(books: Book[], view: View, isEmpty: boolean): string {
  if (isEmpty) return `<p class="empty">No books yet. Add the first one.</p>`;
  if (books.length === 0) return `<p class="empty">No unread books.</p>`;
  return `<p class="count">${countText(books.length, view)}</p>
      <ul class="books">${books.map((book) => renderBook(book, view)).join("")}</ul>`;
}

/** The number of books in a view, such as "1 book" or "3 unread books". */
function countText(count: number, view: View): string {
  return `${count} ${view === "unread" ? "unread " : ""}${count === 1 ? "book" : "books"}`;
}

function renderBook(book: Book, view: View): string {
  return `<li>
        <div>
          <span class="title">${escapeHtml(book.title)}</span>
          <span class="author">${escapeHtml(book.author)}</span>
          ${book.edition ? `<span class="edition">${escapeHtml(book.edition)}</span>` : ""}
          ${book.isRead ? `<span class="read">${readText(book.readOn)}</span>` : ""}
        </div>
        <form method="post" action="/books/${book.id}/${book.isRead ? "unread" : "read"}">
          ${renderViewField(view)}
          <button type="submit">${book.isRead ? "Mark as unread" : "Mark as read"}</button>
        </form>
      </li>`;
}

const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

/** What a read book says, such as "Read on 28 Dec 2026", or "Read" when no date is known. */
function readText(readOn: string | null): string {
  if (readOn === null) return "Read";
  const [year, month, day] = readOn.split("-").map(Number);
  return `Read on ${day} ${months[month! - 1]} ${year}`;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
