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
  /** Puts the cursor in "Title", right after a book was added. */
  focusTitle?: boolean;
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
  const { books, view, isEmpty, error, title = "", author = "", edition = "", focusTitle } = data;
  return renderFrame(`<form method="post" action="${addUrl(view)}">
        ${renderBookFields({ title, author, edition }, focusTitle)}
        <button type="submit">Add</button>
      </form>
      ${renderError(error)}
      <nav>${renderViewLink("all", "All books", view)} ${renderViewLink("unread", "Unread books", view)}</nav>
      ${renderBooks(books, view, isEmpty)}`);
}

export interface EditPageData {
  id: number;
  view: View;
  title: string;
  author: string;
  edition: string;
  error?: string;
}

/** The page "Edit a book", with the book as stored or, after an error, as typed. */
export function renderEditPage(data: EditPageData): string {
  const { id, view, error } = data;
  return renderFrame(
    `<h2>Edit a book</h2>
      <form method="post" action="${bookUrl(id, "edit", view)}">
        ${renderBookFields(data)}
        <button type="submit">Save</button>
        <a class="cancel" href="${viewUrl(view)}">Cancel</a>
      </form>
      ${renderError(error)}`,
    "Edit a book",
  );
}

/** The page that asks before a book is removed. */
export function renderRemovePage(book: Book, view: View): string {
  return renderFrame(
    `<h2>Remove this book?</h2>
      <p class="book">
        <span class="title">${escapeHtml(book.title)}</span>
        <span class="author">${escapeHtml(book.author)}</span>
        ${renderEdition(book)}
      </p>
      <p>This can't be undone.</p>
      <form method="post" action="${bookUrl(book.id, "remove", view)}">
        <button type="submit">Remove</button>
        <a class="cancel" href="${viewUrl(view)}">Cancel</a>
      </form>`,
    "Remove this book?",
  );
}

/** The address of the page "Edit" or "Remove" of a book. It names the view, so that the user goes back to it. */
function bookUrl(id: number, page: "edit" | "remove", view: View): string {
  return `/books/${id}/${page}${view === "unread" ? "?show=unread" : ""}`;
}

/** The whole HTML document. The page's own name, if it has one, goes before the app's in the browser tab. */
function renderFrame(content: string, pageName?: string): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${pageName ? `${pageName} - ` : ""}Reading list</title>
    <link rel="stylesheet" href="/style.css" />
  </head>
  <body>
    <main>
      <h1>Reading list</h1>
      ${content}
    </main>
  </body>
</html>`;
}

function renderBookFields(
  fields: { title: string; author: string; edition: string },
  focusTitle = false,
): string {
  return `<label>Title <input name="title" value="${escapeHtml(fields.title)}"${focusTitle ? " autofocus" : ""} /></label>
        <label>Author <input name="author" value="${escapeHtml(fields.author)}" /></label>
        <label>Edition (optional) <input name="edition" value="${escapeHtml(fields.edition)}" /></label>`;
}

function renderError(error: string | undefined): string {
  return error ? `<p class="error" role="alert">${escapeHtml(error)}</p>` : "";
}

function renderEdition(book: Book): string {
  return book.edition ? `<span class="edition">${escapeHtml(book.edition)}</span>` : "";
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
          ${renderEdition(book)}
          ${book.isRead ? `<span class="read">Read</span>` : ""}
        </div>
        <div class="actions">
          <form method="post" action="/books/${book.id}/${book.isRead ? "unread" : "read"}">
            ${renderViewField(view)}
            <button type="submit">${book.isRead ? "Mark as unread" : "Mark as read"}</button>
          </form>
          <a href="${bookUrl(book.id, "edit", view)}">Edit</a>
          <a href="${bookUrl(book.id, "remove", view)}">Remove</a>
        </div>
      </li>`;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
