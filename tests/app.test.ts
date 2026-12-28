import type { DatabaseSync } from "node:sqlite";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { BookService } from "../src/books.js";
import { openDatabase } from "../src/database.js";

const readMark = '<span class="read">Read</span>';
const noBooks = "No books yet. Add the first one.";
const noUnreadBooks = "No unread books.";

/** The list items of the books, from top to bottom. */
function items(html: string): string[] {
  const all: string[] = html.match(/<li\b[^>]*>[\s\S]*?<\/li>/g) ?? [];
  return all.filter((item) => item.includes('class="title"'));
}

function titles(html: string): string[] {
  return items(html).map((item) => /<span class="title">(.*?)<\/span>/.exec(item)![1]!);
}

/** The list item of the topmost book with this title. */
function item(html: string, title: string): string {
  const found = items(html)[titles(html).indexOf(title)];
  expect(found, `the list item of "${title}"`).toBeDefined();
  return found!;
}

function button(label: string): RegExp {
  return new RegExp(`<button\\b[^>]*>\\s*${label}\\s*</button>`);
}

/** The opening tag of the link with this text. */
function link(html: string, text: string): string {
  const found = new RegExp(`(<a\\b[^>]*>)\\s*${text}\\s*</a>`).exec(html);
  expect(found, `the link "${text}"`).not.toBeNull();
  return found![1]!;
}

function expectCurrentView(html: string, current: "All books" | "Unread books"): void {
  const other = current === "All books" ? "Unread books" : "All books";
  expect(link(html, current)).toContain('aria-current="page"');
  expect(link(html, other)).not.toContain("aria-current");
}

/** The hidden fields of a form, as the browser would send them. */
function hiddenFields(form: string): Record<string, string> {
  const inputs: string[] = form.match(/<input\b[^>]*>/g) ?? [];
  return Object.fromEntries(
    inputs
      .filter((input) => input.includes('type="hidden"'))
      .map((input) => [/name="([^"]*)"/.exec(input)![1]!, /value="([^"]*)"/.exec(input)![1]!]),
  );
}

describe("the page", () => {
  let books: BookService;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    books = new BookService(openDatabase(":memory:"));
    app = createApp(books);
  });

  async function open(path: string): Promise<string> {
    const response = await request(app).get(path).expect(200);
    return response.text;
  }

  /** Submits the form of the button with this label, in the list item of the book. */
  function click(html: string, title: string, label: string) {
    const forms: string[] = item(html, title).match(/<form\b[\s\S]*?<\/form>/g) ?? [];
    const form = forms.find((candidate) => button(label).test(candidate));
    expect(form, `the button "${label}" at "${title}"`).toBeDefined();
    expect(form).toContain('method="post"');
    const action = /action="([^"]*)"/.exec(form!)![1]!;
    return request(app).post(action).type("form").send(hiddenFields(form!));
  }

  /** The form at the top of the page, and the address it is sent to. */
  function addForm(html: string): { form: string; action: string } {
    // Not the forms for marking a book, which are sent to /books/<id>/...
    const found = /<form\b[^>]*action="(\/books(?:\?[^"]*)?)"[^>]*>[\s\S]*?<\/form>/.exec(html);
    expect(found, "the add form").not.toBeNull();
    return { form: found![0], action: found![1]!.replaceAll("&amp;", "&") };
  }

  /** Submits the form at the top of the page with what the user typed. */
  function addFrom(html: string, fields: { title: string; author?: string; edition?: string }) {
    const { form, action } = addForm(html);
    return request(app)
      .post(action)
      .type("form")
      .send({ ...hiddenFields(form), ...fields });
  }

  function markAsRead(title: string): void {
    books.setRead(books.list().find((book) => book.title === title)!.id, true);
  }

  function expectNoMessageAndEmptyForm(html: string): void {
    expect(html).not.toContain("Please enter");
    expect(html).not.toContain('role="alert"');
    expect(html).toMatch(/<input name="title" value=""/);
    expect(html).toMatch(/<input name="author" value=""/);
  }

  /**
   * Sends the add form of this page, which is refused, and then opens the address it was sent to,
   * following the redirect.
   */
  async function openAgain(
    html: string,
    fields: { title: string; author?: string; edition?: string },
  ) {
    const { action } = addForm(html);
    await addFrom(html, fields).expect(400);
    const response = await request(app).get(action).expect(302);
    const location = response.headers.location!;
    return { action, location, page: await open(location) };
  }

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

  // AC1: "Mark as read" in "All books"
  it("AC1: marks a book as read", async () => {
    books.add("Emma", "Jane Austen");

    const response = await click(await open("/"), "Emma", "Mark as read").expect(303);

    expect(response.headers.location).toBe("/");
    const page = await open("/");
    expectCurrentView(page, "All books");
    expect(item(page, "Emma")).toContain(readMark);
    expect(item(page, "Emma")).toMatch(button("Mark as unread"));
  });

  // AC2: "Mark as unread" in "All books"
  it("AC2: marks a read book as unread again", async () => {
    books.add("Emma", "Jane Austen");
    markAsRead("Emma");

    const response = await click(await open("/"), "Emma", "Mark as unread").expect(303);

    expect(response.headers.location).toBe("/");
    const page = await open("/");
    expectCurrentView(page, "All books");
    expect(item(page, "Emma")).not.toContain(readMark);
    expect(item(page, "Emma")).toMatch(button("Mark as read"));
  });

  // AC3: the app opens with "All books"
  it("AC3: opens with all books and shows which of them are read", async () => {
    books.add("Emma", "Jane Austen");
    books.add("Dracula", "Bram Stoker");
    markAsRead("Emma");

    const page = await open("/");

    expectCurrentView(page, "All books");
    expect(titles(page)).toEqual(["Dracula", "Emma"]);
    expect(item(page, "Emma")).toContain(readMark);
    expect(item(page, "Dracula")).not.toContain(readMark);
  });

  // AC4: "Unread books" shows only the unread books
  it("AC4: shows only the unread books in the unread view", async () => {
    books.add("Emma", "Jane Austen");
    books.add("Dracula", "Bram Stoker");
    books.add("Ulysses", "James Joyce");
    markAsRead("Dracula");

    const href = /href="([^"]*)"/.exec(link(await open("/"), "Unread books"))![1]!;
    expect(href).toBe("/?show=unread");
    const page = await open(href);

    expect(titles(page)).toEqual(["Ulysses", "Emma"]);
    expectCurrentView(page, "Unread books");
  });

  // AC5: back to "All books"
  it("AC5: goes back from the unread view to all books", async () => {
    books.add("Emma", "Jane Austen");
    books.add("Dracula", "Bram Stoker");
    books.add("Ulysses", "James Joyce");
    markAsRead("Dracula");

    const href = /href="([^"]*)"/.exec(link(await open("/?show=unread"), "All books"))![1]!;
    expect(href).toBe("/");
    const page = await open(href);

    expect(titles(page)).toEqual(["Ulysses", "Dracula", "Emma"]);
    expectCurrentView(page, "All books");
  });

  // AC6: marking in "Unread books" stays there, and the book disappears
  it("AC6: removes a book from the unread view when it is marked as read", async () => {
    books.add("Emma", "Jane Austen");
    books.add("Dracula", "Bram Stoker");

    const response = await click(await open("/?show=unread"), "Emma", "Mark as read").expect(303);

    expect(response.headers.location).toBe("/?show=unread");
    const page = await open("/?show=unread");
    expectCurrentView(page, "Unread books");
    expect(titles(page)).toEqual(["Dracula"]);
  });

  // AC7: all books are read
  it('AC7: says "No unread books." when every book is read', async () => {
    books.add("Emma", "Jane Austen");
    markAsRead("Emma");

    const page = await open("/?show=unread");

    expect(page).toContain(noUnreadBooks);
    expect(page).not.toContain("No books yet");
    expectCurrentView(page, "Unread books");
  });

  // AC8: no books at all, in both views
  it.each([
    ["/", "All books"],
    ["/?show=unread", "Unread books"],
  ] as const)("AC8: says there are no books yet at %s, with both links", async (path, view) => {
    const page = await open(path);

    expect(page).toContain(noBooks);
    expect(page).not.toContain(noUnreadBooks);
    expectCurrentView(page, view);
  });

  // AC11: adding in "Unread books" stays there
  it("AC11: stays in the unread view after adding a book", async () => {
    books.add("Emma", "Jane Austen");

    const response = await addFrom(await open("/?show=unread"), {
      title: "Dracula",
      author: "Bram Stoker",
    }).expect(303);

    expect(response.headers.location).toBe("/?show=unread");
    const page = await open("/?show=unread");
    expectCurrentView(page, "Unread books");
    expect(titles(page)).toEqual(["Dracula", "Emma"]);
    expect(item(page, "Dracula")).not.toContain(readMark);
    expect(page).toMatch(/<input name="title" value=""/);
    expect(page).toMatch(/<input name="author" value=""/);
  });

  // AC12: refused input in "Unread books"
  it("AC12: keeps the unread view when the input is refused", async () => {
    books.add("Emma", "Jane Austen");
    books.add("Dracula", "Bram Stoker");
    markAsRead("Emma");

    const response = await addFrom(await open("/?show=unread"), { title: "Ulysses" }).expect(400);

    expect(response.text).toContain("Please enter an author.");
    expect(response.text).toMatch(/<input name="title" value="Ulysses"/);
    expect(titles(response.text)).toEqual(["Dracula"]);
    expectCurrentView(response.text, "Unread books");
  });

  // AC13: an old page sends the same mark again
  it.each([
    ["read", true],
    ["unread", false],
  ])("AC13: accepts marking a book as %s twice", async (action, isRead) => {
    books.add("Emma", "Jane Austen");
    const path = `/books/${books.list()[0]!.id}/${action}`;

    await request(app).post(path).expect(303);
    await request(app).post(path).expect(303);

    expect(books.list()).toMatchObject([{ title: "Emma", isRead }]);
  });

  // AC15: a book that doesn't exist
  it("AC15: answers 404 for a book that doesn't exist", async () => {
    books.add("Emma", "Jane Austen");

    const response = await request(app).post(`/books/${books.list()[0]!.id + 1}/read`);

    expect(response.status).toBe(404);
    expect(response.text).toContain("Book not found.");
    expect(item(await open("/"), "Emma")).toMatch(button("Mark as read"));
  });

  // AC16: reloading after marking changes nothing
  it("AC16: redirects after marking, so that reloading changes nothing", async () => {
    books.add("Emma", "Jane Austen");

    const response = await click(await open("/"), "Emma", "Mark as read").expect(303);

    const first = await open(response.headers.location!);
    const second = await open(response.headers.location!);
    expect(second).toBe(first);
    expect(item(second, "Emma")).toContain(readMark);
  });

  // AC17: HTML in the title of a read book
  it("AC17: shows HTML in the title of a read book as text", async () => {
    books.add("<b>Emma</b>", "Me");
    markAsRead("<b>Emma</b>");

    const page = await open("/");

    expect(item(page, "&lt;b&gt;Emma&lt;/b&gt;")).toContain(readMark);
    expect(page).not.toContain("<b>Emma</b>");
  });

  // Edge case: the last unread book is marked in "Unread books"
  it('says "No unread books." after the last unread book is marked', async () => {
    books.add("Emma", "Jane Austen");

    const response = await click(await open("/?show=unread"), "Emma", "Mark as read").expect(303);

    const page = await open(response.headers.location!);
    expect(page).toContain(noUnreadBooks);
    expect(titles(page)).toEqual([]);
  });

  // Edge case: HTML is plain text in the unread view too
  it("shows HTML in a title as text in the unread view", async () => {
    books.add("<b>Emma</b>", "Me");

    const page = await open("/?show=unread");

    expectCurrentView(page, "Unread books");
    expect(titles(page)).toEqual(["&lt;b&gt;Emma&lt;/b&gt;"]);
    expect(page).not.toContain("<b>Emma</b>");
  });

  // Edge case: an id that isn't a number
  it.each(["read", "unread"])("answers 404 for /books/abc/%s", async (action) => {
    books.add("Emma", "Jane Austen");

    const response = await request(app).post(`/books/abc/${action}`);

    expect(response.status).toBe(404);
    expect(response.text).toContain("Book not found.");
  });

  describe("#5: opening the page again after a failed add", () => {
    function addEmmaAndDracula(): void {
      books.add("Emma", "Jane Austen");
      books.add("Dracula", "Bram Stoker");
    }

    // AC1: the list instead of "Cannot GET /books"
    it("AC1: shows the list again, newest book first", async () => {
      addEmmaAndDracula();

      const { page } = await openAgain(await open("/"), { title: "Ulysses" });

      expect(titles(page)).toEqual(["Dracula", "Emma"]);
      expect(page).not.toContain("Cannot GET");
    });

    // AC2: no message, empty fields
    it("AC2: shows no message and an empty form", async () => {
      addEmmaAndDracula();

      const { page } = await openAgain(await open("/"), { title: "Ulysses" });

      expectNoMessageAndEmptyForm(page);
    });

    // AC3: whichever field was missing
    it.each([
      ["the title", { title: "", author: "James Joyce" }],
      ["the author", { title: "Ulysses", author: "" }],
      ["both fields", { title: "", author: "" }],
    ])("AC3: shows the list after a failed add without %s", async (_missing, fields) => {
      addEmmaAndDracula();

      const { page } = await openAgain(await open("/"), fields);

      expect(titles(page)).toEqual(["Dracula", "Emma"]);
      expectNoMessageAndEmptyForm(page);
    });

    // AC4: the view the add failed in
    it.each([
      ["/?show=unread", "Unread books", ["Dracula"]],
      ["/", "All books", ["Dracula", "Emma"]],
    ] as const)("AC4: stays in the view of %s", async (path, view, shown) => {
      addEmmaAndDracula();
      markAsRead("Emma");

      const { page } = await openAgain(await open(path), { title: "Ulysses" });

      expectCurrentView(page, view);
      expect(titles(page)).toEqual(shown);
    });

    // AC5: opening several times changes nothing
    it("AC5: adds and changes no book when opened three times", async () => {
      addEmmaAndDracula();
      markAsRead("Emma");
      const { action, location } = await openAgain(await open("/"), { title: "Ulysses" });

      // openAgain opened it once; twice more.
      for (let time = 2; time <= 3; time++) {
        const response = await request(app).get(action).expect(302);
        expect(response.headers.location).toBe(location);
        await open(location);
      }

      expect(books.list()).toHaveLength(2);
      expect(books.list()).toMatchObject([
        { title: "Dracula", isRead: false },
        { title: "Emma", isRead: true },
      ]);
    });

    // AC6: no books yet
    it.each([
      ["/", "All books"],
      ["/?show=unread", "Unread books"],
    ] as const)("AC6: says there are no books yet after a failed add at %s", async (path, view) => {
      const { page } = await openAgain(await open(path), { title: "Ulysses" });

      expect(page).toContain(noBooks);
      expectCurrentView(page, view);
    });

    // AC7: the normal address of the view
    it.each([
      ["/", "All books"],
      ["/?show=unread", "Unread books"],
    ] as const)("AC7: redirects to the address of the link to %s", async (path, view) => {
      books.add("Emma", "Jane Austen");

      const { location, page } = await openAgain(await open(path), { title: "Ulysses" });

      expect(location).toBe(path);
      expect(link(page, view)).toContain(`href="${location}"`);
    });

    // AC8 is covered by "AC12: keeps the unread view when the input is refused" above.

    // AC9: adding works as usual afterwards
    it("AC9: adds a book from the page that was opened again", async () => {
      addEmmaAndDracula();
      const { page } = await openAgain(await open("/"), { title: "Ulysses" });

      const response = await addFrom(page, { title: "Ulysses", author: "James Joyce" }).expect(303);

      const after = await open(response.headers.location!);
      expect(titles(after)).toEqual(["Ulysses", "Dracula", "Emma"]);
      expectNoMessageAndEmptyForm(after);
    });

    // AC10: several failed adds in a row
    it("AC10: stays in the unread view after two failed adds", async () => {
      addEmmaAndDracula();
      markAsRead("Emma");
      const first = await addFrom(await open("/?show=unread"), { title: "Ulysses" }).expect(400);

      const { page } = await openAgain(first.text, { title: "Ulysses" });

      expectCurrentView(page, "Unread books");
      expect(titles(page)).toEqual(["Dracula"]);
    });

    // AC11: all books are read
    it('AC11: says "No unread books." when every book is read', async () => {
      books.add("Emma", "Jane Austen");
      markAsRead("Emma");

      const { page } = await openAgain(await open("/?show=unread"), { title: "Ulysses" });

      expect(page).toContain(noUnreadBooks);
      expectCurrentView(page, "Unread books");
    });

    // AC12: the app itself still opens with "All books"
    it("AC12: opens the app with all books afterwards", async () => {
      addEmmaAndDracula();
      markAsRead("Emma");
      await openAgain(await open("/?show=unread"), { title: "Ulysses" });

      const page = await open("/");

      expectCurrentView(page, "All books");
      expect(titles(page)).toEqual(["Dracula", "Emma"]);
    });

    // Edge case: only spaces were typed
    it("shows the list after a failed add with only spaces", async () => {
      addEmmaAndDracula();

      const { page } = await openAgain(await open("/"), { title: "   ", author: "   " });

      expect(titles(page)).toEqual(["Dracula", "Emma"]);
      expectNoMessageAndEmptyForm(page);
    });

    // Edge case: opened without a failed add before it
    it.each([
      ["/books", "/", "All books"],
      ["/books?show=unread", "/?show=unread", "Unread books"],
      ["/books?show=other", "/", "All books"],
    ] as const)("redirects %s to %s without a failed add", async (path, target, view) => {
      books.add("Emma", "Jane Austen");

      const response = await request(app).get(path).expect(302);

      expect(response.headers.location).toBe(target);
      expectCurrentView(await open(target), view);
    });
  });

  describe("#8: the number of books", () => {
    /** The text of the number of books, or undefined when the page shows none. */
    function count(html: string): string | undefined {
      return /<p class="count">(.*?)<\/p>/.exec(html)?.[1];
    }

    function addThreeBooksOneRead(): void {
      books.add("Emma", "Jane Austen");
      books.add("Dracula", "Bram Stoker");
      books.add("Ulysses", "James Joyce");
      markAsRead("Dracula");
    }

    it.each([
      ["/", "3 books"],
      ["/?show=unread", "2 unread books"],
    ])("counts the books listed at %s", async (path, text) => {
      addThreeBooksOneRead();

      expect(count(await open(path))).toBe(text);
    });

    it.each([
      ["/", "1 book"],
      ["/?show=unread", "1 unread book"],
    ])("uses the singular for one book at %s", async (path, text) => {
      books.add("Emma", "Jane Austen");

      expect(count(await open(path))).toBe(text);
    });

    it("counts again after a book is added or marked as read", async () => {
      addThreeBooksOneRead();

      await addFrom(await open("/?show=unread"), { title: "Persuasion", author: "Jane Austen" });
      expect(count(await open("/?show=unread"))).toBe("3 unread books");

      await click(await open("/?show=unread"), "Emma", "Mark as read").expect(303);
      expect(count(await open("/?show=unread"))).toBe("2 unread books");
      expect(count(await open("/"))).toBe("4 books");
    });

    it("keeps the number when the input is refused", async () => {
      addThreeBooksOneRead();

      const response = await addFrom(await open("/?show=unread"), { title: "Emma" }).expect(400);

      expect(count(response.text)).toBe("2 unread books");
    });

    it("shows no number when there is nothing to list", async () => {
      expect(count(await open("/"))).toBeUndefined();
      expect(count(await open("/?show=unread"))).toBeUndefined();

      books.add("Emma", "Jane Austen");
      markAsRead("Emma");

      expect(count(await open("/?show=unread"))).toBeUndefined();
    });
  });

  describe("#11: duplicate books and editions", () => {
    /** The message, as it stands in the HTML. */
    const alreadyListed =
      "This book is already on your list. If yours is another edition, enter it under &quot;Edition&quot;.";
    const anyEdition = 'class="edition"';

    function edition(text: string): string {
      return `<span class="edition">${text}</span>`;
    }

    /** The text of the error message, or undefined when the page shows none. */
    function message(html: string): string | undefined {
      return /<p[^>]*role="alert"[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1];
    }

    /** What the add form holds, field by field, from left to right. */
    function formValues(html: string): [string, string][] {
      const inputs: string[] = addForm(html).form.match(/<input\b[^>]*>/g) ?? [];
      return inputs
        .filter((input) => !input.includes('type="hidden"'))
        .map((input) => [/name="([^"]*)"/.exec(input)![1]!, /value="([^"]*)"/.exec(input)![1]!]);
    }

    function filledForm(title: string, author: string, typedEdition: string): [string, string][] {
      return [
        ["title", title],
        ["author", author],
        ["edition", typedEdition],
      ];
    }

    const emptyForm = filledForm("", "", "");
    const emma = { title: "Emma", author: "Jane Austen" };

    // AC1: the edition is shown at the book, after the author, and the form is empty again
    it("AC1: shows the edition of an added book and empties all three fields", async () => {
      const start = await open("/");
      expect(start).toMatch(/<label>\s*Edition \(optional\)\s*<input name="edition"/);

      const response = await addFrom(start, { ...emma, edition: "2nd edition" }).expect(303);

      const page = await open(response.headers.location!);
      expect(item(page, "Emma")).toMatch(
        /<span class="author">Jane Austen<\/span>\s*<span class="edition">2nd edition<\/span>/,
      );
      expect(formValues(page)).toEqual(emptyForm);
      expect(item(await open("/?show=unread"), "Emma")).toContain(edition("2nd edition"));
    });

    // AC2: no edition, or only spaces
    it.each(["", "   "])("AC2: shows no edition for a book added with %j", async (typed) => {
      const response = await addFrom(await open("/"), { ...emma, edition: typed }).expect(303);

      const page = await open(response.headers.location!);
      expect(item(page, "Emma")).toContain("Jane Austen");
      expect(item(page, "Emma")).not.toContain(anyEdition);
    });

    // AC3: status 400 and the message
    it("AC3: says that the book is already on the list", async () => {
      books.add("Emma", "Jane Austen");

      const response = await addFrom(await open("/"), { ...emma, edition: "" }).expect(400);

      expect(message(response.text)).toBe(alreadyListed);
      expect(titles(response.text)).toEqual(["Emma"]);
      expect(books.list()).toHaveLength(1);
    });

    // AC4: the form keeps what was typed
    it("AC4: keeps all three fields when the same edition is refused", async () => {
      books.add("Emma", "Jane Austen", "2nd edition");

      const response = await addFrom(await open("/"), {
        ...emma,
        edition: "2nd edition",
      }).expect(400);

      expect(message(response.text)).toBe(alreadyListed);
      expect(formValues(response.text)).toEqual(filledForm("Emma", "Jane Austen", "2nd edition"));
      expect(books.list()).toHaveLength(1);
    });

    // AC5: another edition, the newest on top
    it("AC5: lists another edition on top, each with its own edition", async () => {
      books.add("Emma", "Jane Austen", "2nd edition");

      await addFrom(await open("/"), { ...emma, edition: "3rd edition" }).expect(303);

      const listed = items(await open("/"));
      expect(listed).toHaveLength(2);
      expect(listed[0]).toContain(edition("3rd edition"));
      expect(listed[1]).toContain(edition("2nd edition"));
    });

    // AC11: a read book is refused in "Unread books" too
    it.each(["", "2nd edition"])(
      "AC11: refuses a read book with the edition %j in the unread view",
      async (typed) => {
        books.add("Emma", "Jane Austen", typed);
        books.add("Dracula", "Bram Stoker");
        markAsRead("Emma");

        const response = await addFrom(await open("/?show=unread"), {
          ...emma,
          edition: typed,
        }).expect(400);

        expect(message(response.text)).toBe(alreadyListed);
        expectCurrentView(response.text, "Unread books");
        expect(titles(response.text)).toEqual(["Dracula"]);
        expect(books.list()).toHaveLength(2);
      },
    );

    // AC13: a missing author is reported first
    it("AC13: reports only the missing author and keeps the title and the edition", async () => {
      books.add("Emma", "Jane Austen");

      const response = await addFrom(await open("/"), {
        title: "Emma",
        author: "",
        edition: "2nd edition",
      }).expect(400);

      expect(message(response.text)).toBe("Please enter an author.");
      expect(formValues(response.text)).toEqual(filledForm("Emma", "", "2nd edition"));
    });

    // AC17: HTML in an edition is plain text
    it("AC17: shows HTML in an edition as text, in the list and in the form", async () => {
      books.add("Emma", "Jane Austen", "<b>2nd</b>");

      const page = await open("/");
      expect(item(page, "Emma")).toContain(edition("&lt;b&gt;2nd&lt;/b&gt;"));
      expect(page).not.toContain("<b>2nd</b>");

      const response = await addFrom(page, { ...emma, edition: "<b>2nd</b>" }).expect(400);
      expect(formValues(response.text)).toEqual(
        filledForm("Emma", "Jane Austen", "&lt;b&gt;2nd&lt;/b&gt;"),
      );
      expect(response.text).not.toContain("<b>2nd</b>");
    });

    // AC19: a page from before the update has no edition field
    it("AC19: adds a book from a form without the edition field", async () => {
      await request(app).post("/books").type("form").send(emma).expect(303);

      const page = await open("/");
      expect(titles(page)).toEqual(["Emma"]);
      expect(item(page, "Emma")).not.toContain(anyEdition);
    });

    // AC20: a read book still shows its edition
    it("AC20: shows the edition of a book that is marked as read", async () => {
      books.add("Emma", "Jane Austen", "2nd edition");

      const response = await click(await open("/"), "Emma", "Mark as read").expect(303);

      const page = await open(response.headers.location!);
      expect(item(page, "Emma")).toContain(readMark);
      expect(item(page, "Emma")).toContain(edition("2nd edition"));
    });

    // AC21: opening the address again after a refusal
    it("AC21: shows the unread view without the message after a refusal", async () => {
      books.add("Emma", "Jane Austen");

      const { page } = await openAgain(await open("/?show=unread"), { ...emma, edition: "" });

      expectCurrentView(page, "Unread books");
      expectNoMessageAndEmptyForm(page);
      expect(formValues(page)).toEqual(emptyForm);
      expect(books.list()).toHaveLength(1);
    });

    // Edge case: quotes in an edition
    it("refuses an edition with quotes again and shows it as typed", async () => {
      const fields = { ...emma, edition: `the "red" one's` };
      await addFrom(await open("/"), fields).expect(303);

      const response = await addFrom(await open("/"), fields).expect(400);

      expect(message(response.text)).toBe(alreadyListed);
      expect(formValues(response.text)).toEqual(
        filledForm("Emma", "Jane Austen", "the &quot;red&quot; one&#39;s"),
      );
    });

    // Edge case: "Add" clicked twice, or two people adding the same book
    it("adds a book only once when it is sent twice at the same time", async () => {
      const page = await open("/");

      const responses = await Promise.all([addFrom(page, emma), addFrom(page, emma)]);

      expect(responses.map((response) => response.status).sort()).toEqual([303, 400]);
      const refused = responses.find((response) => response.status === 400)!;
      expect(message(refused.text)).toBe(alreadyListed);
      expect(books.list()).toHaveLength(1);
    });
  });

  describe("#21: correcting and removing a book", () => {
    const alreadyListed =
      "This book is already on your list. If yours is another edition, enter it under &quot;Edition&quot;.";
    const notFound = "Book not found.";
    const undone = /This can(?:'|&#39;|&rsquo;|’)t be undone\./;
    let db: DatabaseSync;

    beforeEach(() => {
      db = openDatabase(":memory:");
      books = new BookService(db);
      app = createApp(books);
    });

    function idOf(title: string): number {
      return books.list().find((book) => book.title === title)!.id;
    }

    function threeBooks(): void {
      books.add("Emma", "Jane Austen");
      books.add("R.U.R.", "Karel Čapek", "2nd edition");
      books.add("Dracula", "Bram Stoker");
      markAsRead("R.U.R.");
      markAsRead("Dracula");
    }

    function unescape(text: string): string {
      return text
        .replaceAll("&lt;", "<")
        .replaceAll("&gt;", ">")
        .replaceAll("&quot;", '"')
        .replaceAll("&#39;", "'")
        .replaceAll("&amp;", "&");
    }

    function message(html: string): string | undefined {
      return /<p[^>]*role="alert"[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1];
    }

    /** The address a link with this text leads to. */
    function hrefOf(html: string, text: string): string {
      return unescape(/href="([^"]*)"/.exec(link(html, text))![1]!);
    }

    /** Opens the page behind the link "Edit" or "Remove" of a book in the list. */
    function openPage(list: string, title: string, text: "Edit" | "Remove"): Promise<string> {
      return open(hrefOf(item(list, title), text));
    }

    /** The form with this button on a page. */
    function formOf(html: string, label: string): string {
      const forms: string[] = html.match(/<form\b[\s\S]*?<\/form>/g) ?? [];
      const form = forms.find((candidate) => button(label).test(candidate));
      expect(form, `the form with the button "${label}"`).toBeDefined();
      expect(form).toContain('method="post"');
      return form!;
    }

    function actionOf(form: string): string {
      return unescape(/action="([^"]*)"/.exec(form)![1]!);
    }

    /** What the boxes of the form of "Save" hold, as typed (not escaped). */
    function boxes(html: string): Record<string, string> {
      const inputs: string[] = formOf(html, "Save").match(/<input\b[^>]*>/g) ?? [];
      return Object.fromEntries(
        inputs
          .filter((input) => !input.includes('type="hidden"'))
          .map((input) => [
            /name="([^"]*)"/.exec(input)![1]!,
            unescape(/value="([^"]*)"/.exec(input)![1]!),
          ]),
      );
    }

    /** Sends the form with this button, with what is in its boxes, changed by `typed`. */
    function submit(html: string, label: string, typed: Record<string, string> = {}) {
      const form = formOf(html, label);
      const current = label === "Save" ? boxes(html) : {};
      return request(app)
        .post(actionOf(form))
        .type("form")
        .send({ ...hiddenFields(form), ...current, ...typed });
    }

    /** Sends only these fields to the address of the form with this button, as an old page would. */
    function submitOnly(html: string, label: string, fields: Record<string, string>) {
      const form = formOf(html, label);
      return request(app)
        .post(actionOf(form))
        .type("form")
        .send({ ...hiddenFields(form), ...fields });
    }

    function expectBook(title: string, author: string, edition: string): void {
      const book = books.list().find((candidate) => candidate.title === title)!;
      expect(book, `the book "${title}"`).toBeDefined();
      expect(book).toMatchObject({ author, edition });
    }

    // AC1: the page shows the values, the changes are saved trimmed
    it("AC1: opens Edit with the three values and saves a change, trimmed, in the same place", async () => {
      threeBooks();
      const list = await open("/");
      const before = books.list();

      const edit = await openPage(list, "R.U.R.", "Edit");
      expect(edit).toContain("Edit a book");
      expect(boxes(edit)).toEqual({
        title: "R.U.R.",
        author: "Karel Čapek",
        edition: "2nd edition",
      });
      expect(link(edit, "Cancel")).toBeDefined();
      expect(books.list()).toEqual(before);

      const response = await submit(edit, "Save", {
        title: "RUR",
        author: " K. Čapek ",
        edition: "",
      }).expect(303);

      const page = await open(response.headers.location!);
      expect(titles(page)).toEqual(["Dracula", "RUR", "Emma"]);
      expect(item(page, "RUR")).toContain("K. Čapek");
      expect(item(page, "RUR")).not.toContain('class="edition"');
      expect(item(page, "RUR")).toContain(readMark);
    });

    // AC2
    it.each([
      [{ title: "", author: "J. Austen" }, "Please enter a title."],
      [{ title: "Emma", author: "   " }, "Please enter an author."],
      [{ title: "", author: "" }, "Please enter a title."],
    ])("AC2: refuses %j with the message and keeps what was typed", async (typed, expected) => {
      threeBooks();
      const edit = await openPage(await open("/"), "Emma", "Edit");

      const response = await submit(edit, "Save", typed).expect(400);

      expect(message(response.text)).toBe(expected);
      expect(response.text).toContain("Edit a book");
      expect(boxes(response.text)).toMatchObject(typed);
      expectBook("Emma", "Jane Austen", "");
    });

    // AC3
    it("AC3: refuses a change into another book, then saves it with another edition", async () => {
      threeBooks();
      const edit = await openPage(await open("/"), "Emma", "Edit");

      const response = await submit(edit, "Save", {
        title: "DRACULA",
        author: "bram stoker",
      }).expect(400);

      expect(message(response.text)).toBe(alreadyListed);
      expect(boxes(response.text)).toMatchObject({ title: "DRACULA", author: "bram stoker" });
      expectBook("Emma", "Jane Austen", "");

      await submit(response.text, "Save", { edition: "2nd edition" }).expect(303);
      expectBook("DRACULA", "bram stoker", "2nd edition");
    });

    // AC4
    it("AC4: saves a book with only its capital letters changed, and one without a change", async () => {
      books.add("emma", "Jane Austen");

      const edit = await openPage(await open("/"), "emma", "Edit");
      await submit(edit, "Save", { title: "Emma" }).expect(303);
      expectBook("Emma", "Jane Austen", "");

      const again = await openPage(await open("/"), "Emma", "Edit");
      await submit(again, "Save").expect(303);
      expectBook("Emma", "Jane Austen", "");
    });

    // AC5
    it("AC5: leads back to Unread books after Save and after Cancel", async () => {
      threeBooks();
      const list = await open("/?show=unread");

      const edit = await openPage(list, "Emma", "Edit");
      expect(hrefOf(edit, "Cancel")).toBe("/?show=unread");
      const cancelled = await open(hrefOf(edit, "Cancel"));
      expectCurrentView(cancelled, "Unread books");
      expectBook("Emma", "Jane Austen", "");

      const saved = await submit(edit, "Save", { title: "Emma 2" }).expect(303);
      expect(saved.headers.location).toBe("/?show=unread");
    });

    // AC5: the view survives an error
    it("AC5: keeps Unread books in Cancel after an error", async () => {
      threeBooks();
      const edit = await openPage(await open("/?show=unread"), "Emma", "Edit");

      const response = await submit(edit, "Save", { title: "" }).expect(400);

      expect(hrefOf(response.text, "Cancel")).toBe("/?show=unread");
    });

    // AC7
    it("AC7: shows the stored book without the message when the address is opened again", async () => {
      threeBooks();
      const edit = await openPage(await open("/"), "Emma", "Edit");
      const response = await submit(edit, "Save", { title: "", author: "J. Austen" }).expect(400);

      const again = await open(actionOf(formOf(response.text, "Save")));

      expect(again).toContain("Edit a book");
      expect(message(again)).toBeUndefined();
      expect(boxes(again)).toEqual({ title: "Emma", author: "Jane Austen", edition: "" });
    });

    // AC8
    it("AC8: shows HTML and quotes in a title as text on Edit, Remove and after an error", async () => {
      const title = '<b>Emma</b> "1"';
      const escaped = "&lt;b&gt;Emma&lt;/b&gt; &quot;1&quot;";
      books.add(title, "Jane Austen");
      const list = await open("/");

      const edit = await openPage(list, escaped, "Edit");
      expect(edit).toContain(escaped);
      expect(edit).not.toContain("<b>Emma</b>");
      expect(boxes(edit).title).toBe(title);

      const remove = await openPage(list, escaped, "Remove");
      expect(remove).toContain(escaped);
      expect(remove).not.toContain("<b>Emma</b>");

      const refused = await submit(edit, "Save", { author: "" }).expect(400);
      expect(refused.text).toContain(escaped);
      expect(refused.text).not.toContain("<b>Emma</b>");
      expect(boxes(refused.text).title).toBe(title);
    });

    // AC9
    it("AC9: saves an edition of only spaces as none", async () => {
      threeBooks();
      const edit = await openPage(await open("/"), "R.U.R.", "Edit");

      await submit(edit, "Save", { edition: " " }).expect(303);

      expectBook("R.U.R.", "Karel Čapek", "");
    });

    // AC9
    it("AC9: saves a book from a form without the edition as having none", async () => {
      threeBooks();
      const edit = await openPage(await open("/"), "R.U.R.", "Edit");

      await submitOnly(edit, "Save", { title: "R.U.R.", author: "Karel Čapek" }).expect(303);

      expectBook("R.U.R.", "Karel Čapek", "");
    });

    // AC10
    it("AC10: asks first on Remove, and removes only with the button", async () => {
      threeBooks();
      const before = books.list();

      const remove = await openPage(await open("/"), "R.U.R.", "Remove");

      expect(remove).toContain("Remove this book?");
      expect(remove).toContain("R.U.R.");
      expect(remove).toContain("Karel Čapek");
      expect(remove).toContain("2nd edition");
      expect(remove).toMatch(undone);
      expect(link(remove, "Cancel")).toBeDefined();
      expect(books.list()).toEqual(before);

      const response = await submit(remove, "Remove").expect(303);

      const page = await open(response.headers.location!);
      expect(titles(page)).toEqual(["Dracula", "Emma"]);
      expect(page).toContain("2 books");
    });

    // AC11
    it("AC11: leads back to Unread books after Cancel and after Remove", async () => {
      threeBooks();
      const remove = await openPage(await open("/?show=unread"), "Emma", "Remove");

      expect(hrefOf(remove, "Cancel")).toBe("/?show=unread");
      const cancelled = await open(hrefOf(remove, "Cancel"));
      expectCurrentView(cancelled, "Unread books");
      expect(titles(cancelled)).toEqual(["Emma"]);

      const response = await submit(remove, "Remove").expect(303);
      expect(response.headers.location).toBe("/?show=unread");
      expect(await open(response.headers.location!)).toContain(noUnreadBooks);
    });

    // AC12
    it("AC12: says there are no books after the last is removed, and adds it again as unread", async () => {
      books.add("Emma", "Jane Austen");
      markAsRead("Emma");
      const remove = await openPage(await open("/"), "Emma", "Remove");

      const response = await submit(remove, "Remove").expect(303);

      const empty = await open(response.headers.location!);
      expect(empty).toContain(noBooks);
      expect(await open("/?show=unread")).toContain(noBooks);

      const added = await addFrom(empty, { title: "Emma", author: "Jane Austen" }).expect(303);
      const page = await open(added.headers.location!);
      expect(titles(page)).toEqual(["Emma"]);
      expect(item(page, "Emma")).not.toContain(readMark);
    });

    // AC14
    it("AC14: answers 404 for a book removed elsewhere, and leaves the book added since", async () => {
      threeBooks();
      const list = await open("/");
      const edit = await openPage(list, "Dracula", "Edit");
      const remove = await openPage(list, "Dracula", "Remove");
      const unreadForm = formOf(item(list, "Dracula"), "Mark as unread");
      const readAction = actionOf(unreadForm).replace(/\/unread$/, "/read");
      const gone = idOf("Dracula");
      const editAddress = hrefOf(item(list, "Dracula"), "Edit");
      const removeAddress = hrefOf(item(list, "Dracula"), "Remove");

      db.prepare("DELETE FROM books WHERE id = ?").run(gone);
      books.add("Persuasion", "Jane Austen");
      expect(idOf("Persuasion")).not.toBe(gone);

      const responses = [
        await submit(edit, "Save", { title: "Dracula 2" }),
        await submit(remove, "Remove"),
        await submit(item(list, "Dracula"), "Mark as unread"),
        await request(app).post(readAction).type("form").send({}),
        await request(app).get(editAddress),
        await request(app).get(removeAddress),
      ];
      for (const response of responses) {
        expect(response.status).toBe(404);
        expect(response.text).toBe(notFound);
      }
      expectBook("Persuasion", "Jane Austen", "");
      expect(books.get(idOf("Persuasion")).isRead).toBe(false);
      expect(titles(await open("/"))).toEqual(["Persuasion", "R.U.R.", "Emma"]);
    });

    // AC15
    it("AC15: answers 404 for an id that is not a number", async () => {
      threeBooks();

      for (const address of ["/books/abc/edit", "/books/abc/remove"]) {
        for (const response of [
          await request(app).get(address),
          await request(app).post(address).type("form").send({ title: "A", author: "B" }),
        ]) {
          expect(response.status).toBe(404);
          expect(response.text).toBe(notFound);
        }
      }
      expect(books.list()).toHaveLength(3);
    });

    // AC16
    it("AC16: still shows the list, the count, the add form and the mark buttons", async () => {
      threeBooks();

      const page = await open("/");

      expect(titles(page)).toEqual(["Dracula", "R.U.R.", "Emma"]);
      expect(page).toContain("3 books");
      expect(addForm(page).form).toMatch(button("Add"));
      expect(item(page, "Emma")).toMatch(button("Mark as read"));
      expect(item(page, "Dracula")).toMatch(button("Mark as unread"));
      expect(link(item(page, "Emma"), "Edit")).toBeDefined();
      expect(link(item(page, "Emma"), "Remove")).toBeDefined();
    });
  });

  describe("#33: adding several books in a row", () => {
    // An agent keeps the cookies, as a browser does.
    type Agent = ReturnType<typeof request.agent>;
    const dracula = { title: "Dracula", author: "Bram Stoker" };

    function browser(): Agent {
      return request.agent(app);
    }

    async function openAs(agent: Agent, path: string): Promise<string> {
      return (await agent.get(path).expect(200)).text;
    }

    /** Adds from the form on this page and follows the redirect, as a browser does. */
    async function addAndFollow(
      agent: Agent,
      html: string,
      fields: { title: string; author?: string },
    ): Promise<{ location: string; page: string }> {
      const { form, action } = addForm(html);
      const response = await agent
        .post(action)
        .type("form")
        .send({ ...hiddenFields(form), ...fields })
        .expect(303);
      const location = response.headers.location!;
      return { location, page: await openAs(agent, location) };
    }

    /** Submits the button of a book in the list, with the agent, and follows the redirect. */
    async function clickAs(agent: Agent, html: string, title: string, label: string) {
      const forms: string[] = item(html, title).match(/<form\b[\s\S]*?<\/form>/g) ?? [];
      const form = forms.find((candidate) => button(label).test(candidate))!;
      expect(form, `the button "${label}" at "${title}"`).toBeDefined();
      const action = /action="([^"]*)"/.exec(form)![1]!.replaceAll("&amp;", "&");
      const response = await agent.post(action).type("form").send(hiddenFields(form)).expect(303);
      return openAs(agent, response.headers.location!);
    }

    function hrefIn(html: string, text: string): string {
      return /href="([^"]*)"/.exec(link(html, text))![1]!.replaceAll("&amp;", "&");
    }

    function forms(html: string): string[] {
      return html.match(/<form\b[\s\S]*?<\/form>/g) ?? [];
    }

    function inputOf(html: string, name: string): string {
      const found = new RegExp(`<input\\b[^>]*name="${name}"[^>]*>`).exec(addForm(html).form);
      expect(found, `the box "${name}"`).not.toBeNull();
      return found![0];
    }

    /** The cursor is in "Title" and in no other box. */
    function expectTitleSelected(html: string): void {
      expect(inputOf(html, "title")).toContain("autofocus");
      expect(inputOf(html, "author")).not.toContain("autofocus");
      expect(inputOf(html, "edition")).not.toContain("autofocus");
      expect(html.match(/autofocus/g)).toHaveLength(1);
    }

    function expectNoBoxSelected(html: string): void {
      expect(html).not.toContain("autofocus");
    }

    /** Saves "Emma" on "Edit a book" without a change, and follows the redirect. */
    async function saveEmma(agent: Agent, list: string): Promise<string> {
      const edit = await openAs(agent, hrefIn(item(list, "Emma"), "Edit"));
      const form = forms(edit).find((candidate) => button("Save").test(candidate))!;
      const action = /action="([^"]*)"/.exec(form)![1]!.replaceAll("&amp;", "&");
      const response = await agent
        .post(action)
        .type("form")
        .send({ ...hiddenFields(form), title: "Emma", author: "Jane Austen", edition: "" })
        .expect(303);
      return openAs(agent, response.headers.location!);
    }

    // AC1: the cursor is in "Title" after adding in "All books"
    it("AC1: puts the cursor in Title after adding, with the new book on top and an empty form", async () => {
      books.add("Emma", "Jane Austen");
      const agent = browser();

      const { page } = await addAndFollow(agent, await openAs(agent, "/"), dracula);

      expect(titles(page)).toEqual(["Dracula", "Emma"]);
      expectCurrentView(page, "All books");
      expect(page).toMatch(/<input name="title" value=""/);
      expect(page).toMatch(/<input name="author" value=""/);
      expectTitleSelected(page);
    });

    // AC2: the same in "Unread books", which stays the view
    it("AC2: puts the cursor in Title after adding in the unread view, which stays", async () => {
      books.add("Emma", "Jane Austen");
      const agent = browser();

      const { location, page } = await addAndFollow(
        agent,
        await openAs(agent, "/?show=unread"),
        dracula,
      );

      expect(location).toBe("/?show=unread");
      expectCurrentView(page, "Unread books");
      expect(titles(page)).toEqual(["Dracula", "Emma"]);
      expectTitleSelected(page);
    });

    // AC3: several books in a row, from the page that followed
    it("AC3: puts the cursor in Title after each of two adds in a row", async () => {
      books.add("Emma", "Jane Austen");
      const agent = browser();

      const first = await addAndFollow(agent, await openAs(agent, "/"), dracula);
      expectTitleSelected(first.page);
      const second = await addAndFollow(agent, first.page, {
        title: "Ulysses",
        author: "James Joyce",
      });

      expectTitleSelected(second.page);
      expect(titles(second.page)).toEqual(["Ulysses", "Dracula", "Emma"]);
    });

    // AC4: opening the address selects nothing
    it.each(["/", "/?show=unread"])("AC4: selects no box when %s is opened", async (path) => {
      books.add("Emma", "Jane Austen");

      expectNoBoxSelected(await openAs(browser(), path));
    });

    // AC5: reloading right after adding
    it("AC5: selects no box when the page is reloaded after adding, and adds nothing again", async () => {
      books.add("Emma", "Jane Austen");
      const agent = browser();
      const { location, page } = await addAndFollow(agent, await openAs(agent, "/"), dracula);
      expectTitleSelected(page);

      const reloaded = await openAs(agent, location);

      expectNoBoxSelected(reloaded);
      expect(titles(reloaded)).toEqual(["Dracula", "Emma"]);
      expect(books.list()).toHaveLength(2);
    });

    // AC6: another action after adding
    it("AC6: selects no box after marking a book, after the other view and after saving a book", async () => {
      books.add("Emma", "Jane Austen");
      const agent = browser();
      const { page } = await addAndFollow(agent, await openAs(agent, "/"), dracula);
      expectTitleSelected(page);

      const marked = await clickAs(agent, page, "Emma", "Mark as read");
      expectNoBoxSelected(marked);

      const unread = await openAs(agent, hrefIn(marked, "Unread books"));
      expectCurrentView(unread, "Unread books");
      expectNoBoxSelected(unread);

      const saved = await saveEmma(agent, await openAs(agent, "/"));
      expectNoBoxSelected(saved);
    });

    // AC6 (b), (c): the action comes right after the add, without a reload in between
    it("AC6: selects no box on the page after a mark that comes after an add", async () => {
      books.add("Emma", "Jane Austen");
      const agent = browser();
      await addAndFollow(agent, await openAs(agent, "/"), dracula);

      const marked = await clickAs(agent, await openAs(agent, "/"), "Emma", "Mark as read");

      expectNoBoxSelected(marked);
    });

    // AC7: the actions without an add before
    it("AC7: selects no box after marking, cancelling an edit and removing, without an add before", async () => {
      books.add("Emma", "Jane Austen");
      const agent = browser();

      const marked = await clickAs(agent, await openAs(agent, "/"), "Emma", "Mark as read");
      expectNoBoxSelected(marked);

      const edit = await openAs(agent, hrefIn(item(marked, "Emma"), "Edit"));
      expectNoBoxSelected(await openAs(agent, hrefIn(edit, "Cancel")));

      const remove = await openAs(agent, hrefIn(item(marked, "Emma"), "Remove"));
      const form = forms(remove).find((candidate) => button("Remove").test(candidate))!;
      const response = await agent
        .post(/action="([^"]*)"/.exec(form)![1]!.replaceAll("&amp;", "&"))
        .type("form")
        .send(hiddenFields(form))
        .expect(303);
      const emptied = await openAs(agent, response.headers.location!);
      expect(emptied).toContain(noBooks);
      expectNoBoxSelected(emptied);
    });

    // AC8: a failed add, then a successful one
    it("AC8: selects no box after a refused add and keeps the title, then selects Title after a good one", async () => {
      const agent = browser();
      const start = await openAs(agent, "/");
      const { form, action } = addForm(start);

      const refused = await agent
        .post(action)
        .type("form")
        .send({ ...hiddenFields(form), title: "Ulysses", author: "" })
        .expect(400);

      expect(refused.text).toContain("Please enter an author.");
      expect(refused.text).toMatch(/<input name="title" value="Ulysses"/);
      expectNoBoxSelected(refused.text);

      const { page } = await addAndFollow(agent, refused.text, {
        title: "Ulysses",
        author: "James Joyce",
      });
      expectTitleSelected(page);
    });

    // AC9: a book that is already on the list
    it("AC9: selects no box when the book is already on the list", async () => {
      books.add("Emma", "Jane Austen");
      const agent = browser();
      const { form, action } = addForm(await openAs(agent, "/"));

      const refused = await agent
        .post(action)
        .type("form")
        .send({ ...hiddenFields(form), title: "Emma", author: "Jane Austen" })
        .expect(400);

      expect(refused.text).toContain("already on your list");
      expectNoBoxSelected(refused.text);
    });

    // AC10: the first book on an empty list
    it("AC10: puts the cursor in Title after the first book on an empty list", async () => {
      const agent = browser();
      const start = await openAs(agent, "/");
      expect(start).toContain(noBooks);

      const { page } = await addAndFollow(agent, start, {
        title: "Emma",
        author: "Jane Austen",
      });

      expect(titles(page)).toEqual(["Emma"]);
      expectTitleSelected(page);
    });

    // AC11: the address stays, and the other pages select nothing
    it("AC11: redirects to / after adding, and selects no box on Edit and Remove afterwards", async () => {
      books.add("Emma", "Jane Austen");
      const agent = browser();
      const { location, page } = await addAndFollow(agent, await openAs(agent, "/"), dracula);
      expect(location).toBe("/");
      expectTitleSelected(page);

      const edit = await openAs(agent, hrefIn(item(page, "Dracula"), "Edit"));
      expect(edit).toContain("Edit a book");
      expectNoBoxSelected(edit);

      const remove = await openAs(agent, hrefIn(item(page, "Dracula"), "Remove"));
      expect(remove).toContain("Remove this book?");
      expectNoBoxSelected(remove);
    });

    // Edge case: the cursor goes to the browser that added, not to every visitor
    it("selects no box for another browser that opens the list after an add", async () => {
      const adder = browser();
      await addAndFollow(adder, await openAs(adder, "/"), dracula);

      expectNoBoxSelected(await openAs(browser(), "/"));
    });

    // Edge case: a page left open during the update has a form without "show"
    it("puts the cursor in Title after an add from a form without the view", async () => {
      books.add("Emma", "Jane Austen");
      const agent = browser();

      const response = await agent.post("/books").type("form").send(dracula).expect(303);

      const page = await openAs(agent, response.headers.location!);
      expect(titles(page)).toEqual(["Dracula", "Emma"]);
      expectTitleSelected(page);
    });
  });
});

describe("#28: the title in the browser tab", () => {
  let books: BookService;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    books = new BookService(openDatabase(":memory:"));
    app = createApp(books);
    books.add("Emma", "Jane Austen");
  });

  function tabTitle(html: string): string | undefined {
    return /<title>([\s\S]*?)<\/title>/.exec(html)?.[1];
  }

  const id = () => books.list()[0]!.id;

  it("says only the name of the app on the list", async () => {
    for (const path of ["/", "/?show=unread"]) {
      expect(tabTitle((await request(app).get(path).expect(200)).text)).toBe("Reading list");
    }
  });

  it("names the page for correcting a book, also after an error", async () => {
    const page = await request(app).get(`/books/${id()}/edit`).expect(200);
    expect(tabTitle(page.text)).toBe("Edit a book - Reading list");

    const refused = await request(app)
      .post(`/books/${id()}/edit`)
      .type("form")
      .send({ title: "", author: "Jane Austen" })
      .expect(400);
    expect(tabTitle(refused.text)).toBe("Edit a book - Reading list");
  });

  it("names the page for removing a book", async () => {
    const page = await request(app).get(`/books/${id()}/remove`).expect(200);
    expect(tabTitle(page.text)).toBe("Remove this book? - Reading list");
  });
});
