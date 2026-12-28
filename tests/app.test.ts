import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { BookService } from "../src/books.js";
import { openDatabase } from "../src/database.js";

// Only the beginning: a read book may have a date after "Read".
const readMark = '<span class="read">Read';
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

  // paused #11: take out this skip when the build goes on
  describe.skip("#11: duplicate books and editions", () => {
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

  describe("#17: the date a book was marked as read", () => {
    const timeZone = process.env.TZ;
    let db: ReturnType<typeof openDatabase>;

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"] });
      setDay(2026, 12, 28);
      db = openDatabase(":memory:");
      books = new BookService(db);
      app = createApp(books);
    });

    afterEach(() => {
      vi.useRealTimers();
      if (timeZone === undefined) delete process.env.TZ;
      else process.env.TZ = timeZone;
    });

    /** Sets the clock to noon local time. The month counts from 1. */
    function setDay(year: number, month: number, day: number): void {
      vi.setSystemTime(new Date(year, month - 1, day, 12));
    }

    /** What the read mark in this list item says, or undefined without a mark. */
    function mark(listItem: string): string | undefined {
      return /<span class="read">(.*?)<\/span>/.exec(listItem)?.[1]?.trim();
    }

    /** The list item shows neither "Read" nor a date. */
    function expectNoMark(listItem: string): void {
      expect(mark(listItem)).toBeUndefined();
      expect(listItem).not.toMatch(/\bRead\b|\b20\d\d\b/);
    }

    function pathOf(title: string, action: "read" | "unread"): string {
      return `/books/${books.list().find((book) => book.title === title)!.id}/${action}`;
    }

    // AC1: marking shows the date
    it('AC1: shows "Read on" and the date after "Mark as read"', async () => {
      books.add("Emma", "Jane Austen");

      const response = await click(await open("/"), "Emma", "Mark as read").expect(303);

      expect(response.headers.location).toBe("/");
      const page = await open("/");
      expectCurrentView(page, "All books");
      expect(mark(item(page, "Emma"))).toBe("Read on 28 Dec 2026");
    });

    // AC2: the date stays on later days
    it("AC2: shows the same date on a later day", async () => {
      books.add("Emma", "Jane Austen");
      markAsRead("Emma");

      setDay(2027, 1, 3);

      expect(mark(item(await open("/"), "Emma"))).toBe("Read on 28 Dec 2026");
    });

    // AC3: day without a leading zero, short month, year with four digits
    it("AC3: writes the day without a leading zero and the month as three letters", async () => {
      books.add("Emma", "Jane Austen");
      books.add("Dracula", "Bram Stoker");
      setDay(2027, 1, 5);
      markAsRead("Emma");
      setDay(2027, 9, 30);
      markAsRead("Dracula");

      const page = await open("/");

      expect(mark(item(page, "Emma"))).toBe("Read on 5 Jan 2027");
      expect(mark(item(page, "Dracula"))).toBe("Read on 30 Sep 2027");
    });

    // AC3: all twelve month names
    it("AC3: names all twelve months", async () => {
      const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
      for (const [index, month] of months.entries()) {
        books.add(month, "Someone");
        setDay(2027, index + 1, 15);
        markAsRead(month);
      }

      const page = await open("/");

      expect(months.map((month) => mark(item(page, month)))).toEqual(
        months.map((month) => `Read on 15 ${month} 2027`),
      );
    });

    // AC4: marking as unread removes "Read" and the date
    it('AC4: shows neither "Read" nor a date after "Mark as unread"', async () => {
      books.add("Emma", "Jane Austen");
      markAsRead("Emma");
      const before = await open("/");
      expect(mark(item(before, "Emma"))).toBe("Read on 28 Dec 2026");

      await click(before, "Emma", "Mark as unread").expect(303);

      expectNoMark(item(await open("/"), "Emma"));
    });

    // AC6: "Mark as read" from an old page keeps the first date
    it("AC6: keeps the first date when an old page marks the book again", async () => {
      books.add("Emma", "Jane Austen");
      const oldPage = await open("/");
      await click(oldPage, "Emma", "Mark as read").expect(303);

      setDay(2027, 1, 3);
      await click(oldPage, "Emma", "Mark as read").expect(303);

      expect(mark(item(await open("/"), "Emma"))).toBe("Read on 28 Dec 2026");
    });

    // AC8: a book read before the update says only "Read"
    it('AC8: says only "Read" for a read book without a date', async () => {
      books.add("Emma", "Jane Austen");
      books.add("Dracula", "Bram Stoker");
      markAsRead("Emma");
      // As the update leaves a book that was read before it.
      db.exec("UPDATE books SET read_on = NULL");

      const page = await open("/");

      expect(titles(page)).toEqual(["Dracula", "Emma"]);
      expect(mark(item(page, "Emma"))).toBe("Read");
      expectNoMark(item(page, "Dracula"));
    });

    // AC12: the page's text doesn't depend on the time zone
    it("AC12: shows the same date in another time zone", async () => {
      process.env.TZ = "Europe/Prague";
      expect(new Date("2026-12-28T12:00:00Z").getTimezoneOffset()).toBe(-60);
      // 00:30 on 29 December in Prague, still 28 December in UTC and in New York.
      vi.setSystemTime(new Date("2026-12-29T00:30:00+01:00"));
      books.add("Emma", "Jane Austen");
      markAsRead("Emma");
      expect(mark(item(await open("/"), "Emma"))).toBe("Read on 29 Dec 2026");

      process.env.TZ = "America/New_York";
      expect(new Date("2026-12-28T12:00:00Z").getTimezoneOffset()).toBe(300);

      expect(mark(item(await open("/"), "Emma"))).toBe("Read on 29 Dec 2026");
    });

    // AC13: marking in "Unread books" shows no date there
    it('AC13: shows the date in "All books" only, after marking in "Unread books"', async () => {
      books.add("Emma", "Jane Austen");
      books.add("Dracula", "Bram Stoker");

      const response = await click(await open("/?show=unread"), "Emma", "Mark as read").expect(303);

      expect(response.headers.location).toBe("/?show=unread");
      const unread = await open("/?show=unread");
      expectCurrentView(unread, "Unread books");
      expect(titles(unread)).toEqual(["Dracula"]);
      expectNoMark(item(unread, "Dracula"));
      expect(mark(item(await open("/"), "Emma"))).toBe("Read on 28 Dec 2026");
    });

    // AC15: a book that doesn't exist
    it("AC15: gives no book a date when the book doesn't exist", async () => {
      books.add("Emma", "Jane Austen");

      const response = await request(app).post(`/books/${books.list()[0]!.id + 1}/read`);

      expect(response.status).toBe(404);
      expect(response.text).toContain("Book not found.");
      expectNoMark(item(await open("/"), "Emma"));
    });

    // AC16: "Mark as unread" from an old page for an unread book
    it("AC16: accepts marking an unread book as unread, and shows no date", async () => {
      books.add("Emma", "Jane Austen");

      await request(app).post(pathOf("Emma", "unread")).expect(303);

      expectNoMark(item(await open("/"), "Emma"));
    });

    // Edge case: a page left open over midnight
    it("takes the day of the click, not the day the page was opened", async () => {
      books.add("Emma", "Jane Austen");
      vi.setSystemTime(new Date(2026, 11, 28, 23, 59));
      const openedPage = await open("/");

      vi.setSystemTime(new Date(2026, 11, 29, 0, 1));
      await click(openedPage, "Emma", "Mark as read").expect(303);

      expect(mark(item(await open("/"), "Emma"))).toBe("Read on 29 Dec 2026");
    });
  });
});
