import { join } from "node:path";
import express, { type Express } from "express";
import { BookNotFoundError, type BookService, InvalidBookError, type View } from "./books.js";
import { type PageData, renderPage, viewUrl } from "./page.js";

export function createApp(books: BookService): Express {
  const app = express();
  app.use(express.static(join(import.meta.dirname, "..", "public")));
  app.use(express.urlencoded({ extended: false }));

  function page(
    view: View,
    form: Pick<PageData, "error" | "title" | "author" | "edition"> = {},
  ): string {
    return renderPage({ books: books.list(view), view, isEmpty: books.isEmpty(), ...form });
  }

  app.get("/", (request, response) => {
    response.send(page(toView(request.query.show)));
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
      try {
        // An id that isn't a number becomes NaN, which no book has.
        books.setRead(Number(request.params.id), isRead);
        response.redirect(303, viewUrl(toView(request.body?.show)));
      } catch (error) {
        if (!(error instanceof BookNotFoundError)) throw error;
        response.status(404).type("text").send(error.message);
      }
    });
  }

  return app;
}

/** The view named in an address or a form; anything unknown means all books. */
function toView(show: unknown): View {
  return show === "unread" ? "unread" : "all";
}
