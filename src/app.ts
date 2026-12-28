import { join } from "node:path";
import express, { type Express, type NextFunction, type Request, type Response } from "express";
import { BookNotFoundError, type BookService, InvalidBookError, type View } from "./books.js";
import { type PageData, renderEditPage, renderPage, renderRemovePage, viewUrl } from "./page.js";

export function createApp(books: BookService): Express {
  const app = express();
  app.use(express.static(join(import.meta.dirname, "..", "public")));
  app.use(express.urlencoded({ extended: false }));

  function page(
    view: View,
    form: Pick<PageData, "error" | "title" | "author" | "edition" | "focusTitle"> = {},
  ): string {
    return renderPage({ books: books.list(view), view, isEmpty: books.isEmpty(), ...form });
  }

  // Right after a book was added, the list puts the cursor in "Title", so that the next one can be typed at once.
  // The cookie says so only once: a reload or any later visit selects no box.
  app.get("/", (request, response) => {
    const justAdded = ADDED_COOKIE.test(request.headers.cookie ?? "");
    if (justAdded) response.clearCookie("added", { path: "/" });
    response.send(page(toView(request.query.show), { focusTitle: justAdded }));
  });

  // After a failed add, this is the address in the address bar; opening it again leads back to the list.
  app.get("/books", (request, response) => {
    response.redirect(302, viewUrl(toView(request.query.show)));
  });

  app.post("/books", (request, response) => {
    const view = toView(request.query.show);
    const title = String(request.body?.title ?? "");
    const author = String(request.body?.author ?? "");
    // A page left open during the update to editions doesn't send one.
    const edition = String(request.body?.edition ?? "");
    try {
      books.add(title, author, edition);
      response.cookie("added", "1", { path: "/", httpOnly: true, sameSite: "lax" });
      response.redirect(303, viewUrl(view));
    } catch (error) {
      if (!(error instanceof InvalidBookError)) throw error;
      response.status(400).send(page(view, { error: error.message, title, author, edition }));
    }
  });

  for (const [action, isRead] of [
    ["read", true],
    ["unread", false],
  ] as const) {
    app.post(`/books/:id/${action}`, (request, response) => {
      books.setRead(Number(request.params.id), isRead);
      response.redirect(303, viewUrl(toView(request.body?.show)));
    });
  }

  app.get("/books/:id/edit", (request, response) => {
    const book = books.get(Number(request.params.id));
    response.send(renderEditPage({ ...book, view: toView(request.query.show) }));
  });

  app.post("/books/:id/edit", (request, response) => {
    const id = Number(request.params.id);
    const view = toView(request.query.show);
    const title = String(request.body?.title ?? "");
    const author = String(request.body?.author ?? "");
    const edition = String(request.body?.edition ?? "");
    try {
      books.update(id, title, author, edition);
      response.redirect(303, viewUrl(view));
    } catch (error) {
      if (!(error instanceof InvalidBookError)) throw error;
      response
        .status(400)
        .send(renderEditPage({ id, view, title, author, edition, error: error.message }));
    }
  });

  app.get("/books/:id/remove", (request, response) => {
    const book = books.get(Number(request.params.id));
    response.send(renderRemovePage(book, toView(request.query.show)));
  });

  app.post("/books/:id/remove", (request, response) => {
    books.remove(Number(request.params.id));
    response.redirect(303, viewUrl(toView(request.query.show)));
  });

  // A book that was removed, or an id that isn't a number (NaN, which no book has).
  app.use((error: unknown, _request: Request, response: Response, next: NextFunction) => {
    if (!(error instanceof BookNotFoundError)) return next(error);
    response.status(404).type("text").send(error.message);
  });

  return app;
}

/** The cookie that a successful add leaves for the list that follows it. */
const ADDED_COOKIE = /(?:^|;\s*)added=1(?:;|$)/;

/** The view named in an address or a form; anything unknown means all books. */
function toView(show: unknown): View {
  return show === "unread" ? "unread" : "all";
}
