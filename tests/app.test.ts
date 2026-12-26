import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { BookService } from "../src/books.js";
import { openDatabase } from "../src/database.js";

describe("the page", () => {
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    app = createApp(new BookService(openDatabase(":memory:")));
  });

  it("says when there are no books", async () => {
    const response = await request(app).get("/");

    expect(response.status).toBe(200);
    expect(response.text).toContain("No books yet");
  });

  it("shows a book after it was added", async () => {
    await request(app)
      .post("/books")
      .type("form")
      .send({ title: "Emma", author: "Jane Austen" })
      .expect(303);

    const response = await request(app).get("/");
    expect(response.text).toContain("Emma");
    expect(response.text).toContain("Jane Austen");
  });

  it("keeps what was typed when something is missing", async () => {
    const response = await request(app).post("/books").type("form").send({ title: "Emma" });

    expect(response.status).toBe(400);
    expect(response.text).toContain("Please enter an author.");
    expect(response.text).toContain('value="Emma"');
  });

  it("shows HTML in a title as text", async () => {
    await request(app).post("/books").type("form").send({ title: "<b>Emma</b>", author: "Me" });

    const response = await request(app).get("/");
    expect(response.text).toContain("&lt;b&gt;Emma&lt;/b&gt;");
  });
});
