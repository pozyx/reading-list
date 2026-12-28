# Plan: Correct or remove a book (#21)

Status: unattended, to be approved with the PR
Spec: [spec.md](spec.md). Written directly, without plan mode (unattended run).

## Context

- `src/books.ts`: `BookService` with `list(view)`, `isEmpty()`, `setRead(id, isRead)` (throws `BookNotFoundError`) and
  `add(title, author, edition)`, which trims, checks title and author, and refuses a duplicate through the private
  `has()` and `isSameText()`.
- `src/app.ts`: `GET /`, `GET /books` (leads back after a failed add), `POST /books`, `POST /books/:id/read|unread`. The
  view comes from `show` in the query or the form (`toView`). `BookNotFoundError` becomes 404 with the plain text "Book
  not found.", `InvalidBookError` 400.
- `src/page.ts`: `renderPage` (one page), `renderBook`, `viewUrl`, `escapeHtml`.
- `migrations/001-create-books.sql`: `id INTEGER PRIMARY KEY AUTOINCREMENT`, so SQLite never gives the id of a removed
  book to a new one. AC14 rests on that; no migration is needed.

## Design choices

- **A page of its own for "Edit" and "Remove",** at `/books/<id>/edit` and `/books/<id>/remove`, each sent with `POST`
  to its own address. So opening the address again after an error shows the page with the book as stored (AC7), with no
  extra redirect route. The browser has no JavaScript, so a confirmation needs a page; turned down: editing inside the
  list, which the intent leaves out.
- **The view goes in the query string** of these addresses (`?show=unread`), as in the add form. So it survives an error
  and a reload. "Cancel" is a link to the list in that view.
- **`POST` for removing,** not `DELETE`: HTML forms can only send `GET` and `POST`.
- **One check for adding and saving.** The trimming and the checks of `add()` move into a private method that both use.
  The duplicate check takes the id of the book that is being saved and leaves that one out, so a book is compared with
  the **other** books (AC4, AC6).
- **Book not found comes first.** Saving a removed book answers 404 even when the input would be refused, because there
  is nothing to correct.
- **`get(id)`** on the service, for the two pages. It reads one row, not the list.
- **The pages share their frame** (head, heading "Reading list") with the list page, through one function in
  `src/page.ts`.

## Steps

1. **Tests first.** `sdlc:test-writer` writes the tests in the test plan, with throwing stubs for `get`, `update` and
   `remove` in `src/books.ts`. Commit them red, on their own.
2. **Rules, in `src/books.ts`.**
   - `get(id): Book`, throws `BookNotFoundError("Book not found.")` when there is no such book.
   - `update(id, title, author, edition = "")`: book not found first, then the same checks as `add`, the duplicate check
     leaving out this book; then change title, author and edition only.
   - `remove(id)`: deletes the row; `BookNotFoundError` when nothing was deleted.
   - `add` uses the same private check as `update`.
3. **Pages, in `src/page.ts`.**
   - `renderBook` gets the links "Edit" and "Remove", with the view in their address.
   - `renderEditPage({ book id, view, title, author, edition, error })`: heading "Edit a book", the three labelled
     boxes, "Save", "Cancel" (a link to `viewUrl(view)`), the message as in the list page.
   - `renderRemovePage({ book, view })`: heading "Remove this book?", title, author and edition, "This can't be
     undone.", the button "Remove", the link "Cancel".
   - Everything a user typed goes through `escapeHtml`. A shared frame for all three pages.
   - `public/style.css`: the links in a list item next to the button, and the "Cancel" link next to "Save" or "Remove".
   - On a screen up to 30rem wide (the same breakpoint as the add form), a list item becomes a column: the actions go
     below the book (AC17, added on the PR).
4. **Routes, in `src/app.ts`.** `GET` and `POST` `/books/:id/edit`, `GET` and `POST` `/books/:id/remove`, with 404 for
   `BookNotFoundError` and 400 with the edit page for `InvalidBookError`; 303 to `viewUrl(view)` after success. A
   missing edition in the form means none, as when adding.
5. **Product docs.** Update the sections named below, run the formatter, and check that build and tests are green.

## Files touched

- Code: `src/books.ts`, `src/page.ts`, `src/app.ts`, `public/style.css`
- Tests: `tests/books.test.ts`, `tests/app.test.ts`
- `docs/features.md`: "The list" (what a book shows; "No editing or removing" goes), new sections "Correcting a book" and
  "Removing a book"; "Read and unread": a book that doesn't exist also applies to the new actions
- `docs/user-guide.md`: "See your books" (the sentence that editing isn't possible goes), new sections "Correct a book"
  and "Remove a book"
- Work item: `docs/work/21-edit-remove/`

Not touched: `migrations/` (none needed), `version` in `package.json`, which is raised with the release.

## Test plan

"Service" is `tests/books.test.ts`, "page" is `tests/app.test.ts`, in blocks named after #21.

| AC   | Test (where)                                                                                                                                           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AC1  | "Edit" at "R.U.R." shows its three values; saving changes them, trimmed; still read, same place (page); `update` keeps `isRead`, `addedAt` (service)   |
| AC2  | Empty title, author of only spaces, both empty: 400, the message, the boxes keep what was typed, book unchanged (page, service)                        |
| AC3  | Changing into "DRACULA" by "bram stoker": 400, message, boxes kept, unchanged; with "2nd edition" saved (page, service)                                |
| AC4  | Only capital letters changed, and nothing changed: saved (service, page)                                                                               |
| AC5  | "Edit" in "Unread books": the link carries the view; "Save" and "Cancel" lead back to `/?show=unread` (page)                                           |
| AC6  | Two equal books put straight into the database: the newer saved unchanged, then with an edition; the other unchanged (service)                         |
| AC7  | After a refusal, `GET` of the address it was sent to shows the stored book, no message (page)                                                          |
| AC8  | HTML and quotes in a title on "Edit", "Remove" and in the box after an error: escaped (page)                                                           |
| AC9  | Edition of only spaces and a form without the edition: none (page)                                                                                     |
| AC10 | "Remove" at "R.U.R." shows the confirmation and removes nothing; the button removes it, "2 books" (page); `remove` (service)                           |
| AC11 | "Remove" in "Unread books": "Cancel" and "Remove" lead back to `/?show=unread`, "No unread books." (page)                                              |
| AC12 | Removing the only book: "No books yet"; adding it again: unread (page, service)                                                                        |
| AC13 | Two equal books: removing the newer leaves the older (service)                                                                                         |
| AC14 | Removed "Dracula", then "Persuasion" added: all six actions answer 404 "Book not found.", "Persuasion" unchanged (page, service)                       |
| AC15 | Id `abc` on the four addresses: 404 (page)                                                                                                             |
| AC16 | The existing tests pass unchanged; the list page still has the add form and mark buttons (page)                                                        |
| AC17 | Browser only: the layout is CSS, which the tests (Supertest, no browser) can't see. At 390px and 1000px, with a control on the code before (verify.md) |
| —    | Opening "Edit" or "Remove" changes nothing (page, covered in AC1 and AC10)                                                                             |

## Risks

- **A wrong click removes a book.** Only the button on the confirmation page removes it; the link "Remove" in the list
  only opens that page (`GET` changes nothing).
- **A book is saved into another one's place** if ids were reused. `AUTOINCREMENT` prevents that; AC14 tests it.
- **The add form's test helper** finds the form by an action of `/books` or `/books?…`. The new forms are sent to
  `/books/<id>/…`, which it doesn't match.

## Verification

Build and all tests, then in a real browser on a throwaway database: correct a book with a typing mistake, try to make
it a duplicate, cancel, remove a book and cancel, remove it for real, both in "All books" and "Unread books"; a removed
book in a second tab; the pages on a wide window and on a phone's width.
