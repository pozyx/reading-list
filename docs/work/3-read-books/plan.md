# Plan: Mark books as read and see only the unread ones (#3)

Status: approved by Martin on 2026-12-27 (in chat)
Spec: [spec.md](spec.md). Made in plan mode.

## Context

After finishing a book there is no way to record it, so the books still to read get lost among the finished ones. This
change adds a read mark to each book and a view with only the unread books.

What it builds on:

- `migrations/001-create-books.sql`: the `books` table. `openDatabase` in `src/database.ts` runs each new migration once.
- `src/books.ts`: `BookService` with `list()` and `add()`, and `InvalidBookError`.
- `src/app.ts`: `GET /` and `POST /books`. Adding answers with a redirect (303); refused input shows the page with status 400.
- `src/page.ts`: `renderPage`, `renderBooks` and `escapeHtml`. The page has no JavaScript.

## Design choices

- **Store a yes/no flag, not a date:** a new column `is_read`, 0 by default. The intent puts recording when a book was
  read out of scope. Turned down: a `read_at` date, which would collect data nobody sees. If the date is wanted later, a
  new migration can add it, but books marked before then won't have one.
- **The view is in the address:** `/` is "All books", `/?show=unread` is "Unread books". So the links are plain links, and
  a reload keeps the view. Any other value of `show` gives "All books". Turned down: a cookie, because the app must always
  open with all books.
- **Forms carry the view along** in a hidden field `show`, only in "Unread books". Turned down: the `Referer` header, which
  a browser may leave out. The redirect goes to one of the two fixed addresses, never to one taken from the request.
- **Two addresses that say the result:** `POST /books/:id/read` and `POST /books/:id/unread`. Sending the same one twice
  gives the same result, as AC13 needs. Turned down: one "toggle" address, where an old page would undo the mark.
- **The filter is in the database query,** in `BookService`, where the rules live. Turned down: filtering in `src/page.ts`.

## Steps

1. **Migration.** Add `migrations/002-add-is-read.sql`: column `is_read INTEGER NOT NULL DEFAULT 0` on `books`. It comes
   before the tests because they need the column. `migrations/` is a protected path, so writing the file asks the user.
   Run the existing tests and commit.
2. **Tests first.** `sdlc:test-writer` writes the tests in the test plan, with throwing stubs for the new members of
   `BookService`. Commit them red, on their own, in the same turn as steps 3 to 5.
3. **Rules, in `src/books.ts`.**
   - `Book` gets `isRead: boolean`.
   - New type `View = "all" | "unread"`. `list(view: View = "all")` returns only unread books for `"unread"`; the order
     stays newest first.
   - `isEmpty()`: whether there are no books at all, to choose between the two messages.
   - `setRead(id: number, isRead: boolean)`: changes that one book. It throws the new `BookNotFoundError` when no book has
     that id. Setting the value a book already has is fine.
4. **Page, in `src/page.ts` and `public/style.css`.**
   - `PageData` gets `view` and `isEmpty`.
   - Between the form (and its error message) and the list: a `<nav>` with the links "All books" (`/`) and "Unread books"
     (`/?show=unread`). The current one has `aria-current="page"`, and is bold without an underline.
   - Each book: `<span class="read">Read</span>` after the author if it's read, then a small form with the button "Mark as
     read" or "Mark as unread".
   - In "Unread books", the add form and the forms of the books have the hidden field `show` with the value `unread`.
   - Messages: "No books yet. Add the first one." if `isEmpty`, else "No unread books." if the list has nothing to show.
   - The stylesheet's `form` rules apply to every form, so the forms in the list get their own rules.
5. **Routes, in `src/app.ts`.**
   - `GET /` reads `show` from the address, the `POST` routes read it from the form.
   - `POST /books` redirects to the view the user was in; with refused input it shows that view with status 400.
   - `POST /books/:id/read` and `/unread` call `setRead` and redirect (303) to the view. `BookNotFoundError`, or an id that
     isn't a whole number, gives status 404 with the text "Book not found."
   - Then build and all tests green; commit.
6. **Product docs.** Update the sections named below; commit.

## Files touched

- New: `migrations/002-add-is-read.sql`
- Code: `src/books.ts`, `src/page.ts`, `src/app.ts`, `public/style.css`
- Tests: `tests/books.test.ts`, `tests/app.test.ts`, `tests/database.test.ts`
- `docs/features.md`: "The list" (what a book shows, the two views, the messages, and "No changes after adding", which is
  no longer true as written), a new section "Read and unread", "Adding a book" (stays in the view), and "Data" (books from
  before the update are unread)
- `docs/user-guide.md`: "See your books" (the two views, and the sentence that a book can't be changed), and a new section
  "Mark a book as read"
- `docs/work/3-read-books/`: `plan.md`, later `verify.md` and `review.md`

Not touched: `package.json` (the maintainer raises the version at the release), `src/database.ts`, `src/server.ts`.

## Test plan

"Service" is `tests/books.test.ts`, "page" is `tests/app.test.ts` (requests through Supertest), "database" is
`tests/database.test.ts` (a real file).

| AC   | Test (where)                                                                                                      |
| ---- | ----------------------------------------------------------------------------------------------------------------- |
| AC1  | page: mark "Emma" as read, follow the redirect to `/`; the word "Read" and the button "Mark as unread"            |
| AC2  | page: mark it as unread again; no word "Read", the button "Mark as read"                                          |
| AC3  | page: `/` shows "Dracula" before "Emma", only "Emma" has "Read", "All books" is current                           |
| AC4  | service: `list("unread")` gives "Ulysses", "Emma"; page: the same at `/?show=unread`, "Unread books" is current   |
| AC5  | page: the link "All books" goes to `/`, which shows all three in order; browser: click it                         |
| AC6  | page: mark "Emma" with `show=unread`; the redirect goes to `/?show=unread`, with "Dracula" and without "Emma"     |
| AC7  | page: "No unread books." and not "No books yet"                                                                   |
| AC8  | page: both views say "No books yet. Add the first one." and have both links                                       |
| AC9  | database: mark, close, open again; "Emma" is read, "Dracula" isn't                                                |
| AC10 | database: make a file with only migration 001 and two books, then open it; order, authors, both unread            |
| AC11 | page: add with `show=unread`; the redirect goes to `/?show=unread`, "Dracula" is on top and the form is empty     |
| AC12 | page: add without an author with `show=unread`; status 400, message, "Ulysses" kept, "Dracula" but not "Emma"     |
| AC13 | service: `setRead` twice with the same value, for read and unread; page: the second request also answers 303      |
| AC14 | service: two equal books, mark the upper one; only that one is read                                               |
| AC15 | service: `setRead` throws `BookNotFoundError`; page: status 404 and "Emma" still has "Mark as read"               |
| AC16 | page: marking answers 303, and loading `/` twice gives the same; browser: reload without a question to send again |
| AC17 | page: a read book `<b>Emma</b>` is escaped at `/`                                                                 |
| —    | page: the last unread book is marked in "Unread books"; "No unread books."                                        |
| —    | page: an unread book `<b>Emma</b>` is escaped at `/?show=unread`                                                  |
| —    | page: an id that isn't a number (`/books/abc/read`) gives 404                                                     |

## Risks

- **"Read" is also part of "Reading list" and close to "Mark as read".** A loose test would pass without the feature. The
  tests look for the whole `<span class="read">Read</span>`, inside the right book's list item.
- **AC15's status 404 is already there today,** because the address doesn't exist yet. The test also checks Emma's button,
  so it is red before the code.
- **The migration changes users' databases** and can't be taken back once released. It only adds a column with a default,
  so version 0.1.0 also still works with an updated database.
- **The new forms could look wrong,** because today's styles are made for the one form at the top. Checked in the browser,
  also at phone width.

## Verification

- `npm run typecheck && npm run build` and `npm test`.
- In the browser, on a throwaway database: add three books, mark one in each view, mark one as unread, switch views, and
  read all books until "No unread books." appears.
- Reload after marking (AC16): the browser doesn't ask to send anything again.
- Start the app with a database made by the code on `main`, and check that its books are there and unread (AC10).
- Look at the page at desktop and phone width: the current view is clear, and long titles don't push the button away.
- Use only the keyboard: the links and buttons can be reached, and the focus is visible.
