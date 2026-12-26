import { join } from "node:path";
import express, { type Express } from "express";
import { type BookService, InvalidBookError } from "./books.js";
import { renderPage } from "./page.js";

export function createApp(books: BookService): Express {
  const app = express();
  app.use(express.static(join(import.meta.dirname, "..", "public")));
  app.use(express.urlencoded({ extended: false }));

  app.get("/", (_request, response) => {
    response.send(renderPage({ books: books.list() }));
  });

  app.post("/books", (request, response) => {
    const title = String(request.body?.title ?? "");
    const author = String(request.body?.author ?? "");
    try {
      books.add(title, author);
      response.redirect(303, "/");
    } catch (error) {
      if (!(error instanceof InvalidBookError)) throw error;
      response
        .status(400)
        .send(renderPage({ books: books.list(), error: error.message, title, author }));
    }
  });

  return app;
}
