# Plan: Refuse duplicate books, but allow other editions (#11)

Status: approved by Martin on 2026-12-28 (in chat)
Spec: [spec.md](spec.md). Made in plan mode.

## Context

The app adds a book again when it's already on the list. The check in 0.3.0 stopped that, but it also refused other
editions, so 0.3.1 undid it. This change adds an optional edition, and refuses a book only when title, author and edition
are all the same.

What it builds on:

- `migrations/001-create-books.sql` and `002-add-is-read.sql`: the `books` table. `openDatabase` in `src/database.ts` runs
  each new migration once.
- `src/books.ts`: `BookService.add(title, author)` trims and checks the input and throws `InvalidBookError`.
- `src/app.ts`: `POST /books` shows the message of an `InvalidBookError` with status 400, in the same view, with the form
  as it was typed. `GET /books` leads back to the list, so AC21 needs no new route.
- `src/page.ts`: `renderPage`, `renderBook` and `escapeHtml`.
- The first try, commit `0d79e0e`: its comparison (`isSameText` and `comparable` in `src/books.ts`) already ignores
  capital letters, extra spaces and how accented letters are stored.

**After the pause (2026-12-28):** `main` was merged into the branch, with the read date of #17 (`read_on`, migration 004,
not released yet). Migrations 003 and 004 each add one column and work in either order. In the list, the edition stands
between the author and the read mark.

## Design choices

- **Build it anew, taking over only the old comparison.** Turned down: reverting the undo (merge commit `5b65852`). That
  would bring back the old rule, its tests and its docs, all of which have to change, and the code would be there before
  the tests.
- **The edition is a text column that is never null,** with `''` for "no edition". So the books from before get none by
  themselves, and "both have no edition" needs no special case. Turned down: `NULL`, which would need one in the code.
- **Compared in the code, not by the database.** SQLite ignores case only for the letters A to Z, not for "Č". For a
  personal list, reading all books when one is added is fast enough.
- **No unique index.** It would fail at the update for everyone who has duplicates, and those have to stay. The check and
  the insert run one after the other without a pause in between (`node:sqlite` is synchronous), so two requests can't
  both get through.
- **Stored as typed,** without the spaces around it. Only the comparison ignores the small differences.
- **The edition is shown in italics after the author.** Both are grey, so without a difference they would read as one
  text. Turned down: a label such as "Edition:", because "Edition: 2nd edition" says it twice.

## Steps

1. **Migration.** Add `migrations/003-add-edition.sql`: column `edition TEXT NOT NULL DEFAULT ''` on `books`. It comes
   before the tests because they need the column. `migrations/` is a protected path, so writing the file asks the user.
   Run the existing tests and commit.
2. **Tests first.** `sdlc:test-writer` writes the tests in the test plan, with stubs so that the type check passes: `Book`
   gets `edition` (always `""` for now), and `add` gets a third parameter that throws when it isn't empty. It also
   changes the older test "AC14: marks only one of two equal books" (#3) to put its two books straight into the database,
   because `add` will refuse the second one. Commit them red, on their own, in the same turn as steps 3 to 5.
   Done before the pause. #17 was merged since then, with a test that needs the same change: "AC14: gives each of two equal
   books its own date". Change it and take out the skips marked "paused #11", in one commit before step 3.
3. **Rules, in `src/books.ts`.**
   - `Book` gets `edition: string`, empty when there is none, and `list()` reads it.
   - `add(title: string, author: string, edition = "")` trims the edition and stores it.
   - After the checks for a missing title and author: when a book on the list, read or unread, has the same title, author
     and edition, throw `InvalidBookError` with the message from the spec.
   - The comparison comes from `0d79e0e`: spaces between words become one, then lower case, then one form for accented
     letters (NFC).
4. **Page, in `src/page.ts` and `public/style.css`.**
   - `PageData` gets `edition`. The form gets the field `edition` with the label "Edition (optional)", after the author.
   - A book with an edition gets `<span class="edition">` after the author. Without one, there is no such element.
   - Both go through `escapeHtml`.
   - Stylesheet: `.edition` is grey and in italics. The fields of the form get a smaller minimum width, so that three of
     them and the button fit in one row on a wide screen. On a phone they go below each other, as today.
5. **Route, in `src/app.ts`.** `POST /books` reads `edition` (missing means empty), passes it to `add`, and hands it back
   to the form after an error.
6. **Product docs.** Update the sections named below, run the formatter, and check that build and tests are green.

## Files touched

- Code: `migrations/003-add-edition.sql` (new), `src/books.ts`, `src/page.ts`, `src/app.ts`, `public/style.css`
- Tests: `tests/books.test.ts`, `tests/app.test.ts`, `tests/database.test.ts`
- `docs/features.md`:
  - "The list": what a book shows
  - "Adding a book": the fields, the rule for a book that is already on the list (instead of "Duplicates"), HTML
  - "Data": books from before the edition have none
- `docs/user-guide.md`: "Add a book": the edition, and what to do when the page says that the book is already on the list
- Work item: `docs/work/11-duplicate-books/`

Not touched: `version` in `package.json`, which is raised with the release.

## Test plan

"Service" is `tests/books.test.ts`, "page" is `tests/app.test.ts`, "database" is `tests/database.test.ts`. The new tests are
in blocks named after #11, because their AC numbers are used by older items too.

| AC   | Test (where)                                                                                                        |
| ---- | ------------------------------------------------------------------------------------------------------------------- |
| AC1  | Adding with an edition shows it at the book, and the three fields are empty (page); spaces around it go (service)   |
| AC2  | An empty edition and one of only spaces: added, no edition element (page), `edition` is `""` (service)              |
| AC3  | Same title and author, both without an edition: refused, one book left (service); status 400 and the message (page) |
| AC4  | Same with "2nd edition": refused (service); the form keeps all three fields (page)                                  |
| AC5  | Another edition is added, each book shows its own, the newest on top (page)                                         |
| AC6  | With and without an edition, in both orders: added (service)                                                        |
| AC7  | Other capital letters, also accented, in each field: refused (service)                                              |
| AC8  | Extra spaces between words, typed or on the list: refused (service)                                                 |
| AC9  | Accented letters stored in the other way, in both directions: refused (service)                                     |
| AC10 | One field differs (four cases): added (service)                                                                     |
| AC11 | A read book, added again in "Unread books": refused, same view, only "Dracula" listed (page)                        |
| AC12 | The older of two editions again: refused (service)                                                                  |
| AC13 | No author, with an edition: only the message about the author, the form keeps title and edition (page)              |
| AC14 | A database with migrations 001 and 002 and duplicates: same books, order and read marks, no edition (database)      |
| AC15 | The same database: "Emma" without an edition is refused, with "2nd edition" added (database)                        |
| AC16 | The edition is still there after the database file is closed and opened again (database)                            |
| AC17 | HTML in the edition is shown as text in the list, and in the form after a refusal (page)                            |
| AC18 | "%" and "100\_ new" aren't the same as "100% new": added (service)                                                  |
| AC19 | A form without the edition field: added, no edition (page)                                                          |
| AC20 | Marking a book with an edition as read: "Read" and the edition are both shown (page)                                |
| AC21 | Opening the address again after a refusal: same view, no message, three empty fields, no book added (page)          |
| —    | Quotes in an edition: the same text is refused, and the form shows it as typed (page)                               |
| —    | The same book sent twice at the same time: one is added, the other refused (page)                                   |
| —    | Duplicates from before the update are marked as read separately: the changed tests "AC14" of #3 and #17 (service)   |

## Risks

- **The refusal stops something it shouldn't, as in 0.3.0.** The way out is now on the page, in the message. In the
  smoke test, follow only what the message says.
- **The update of a real database.** The migration only adds a column with a default, and it runs in a transaction. AC14
  covers a database like the one of 0.3.1.
- **Going back to 0.3.1 after the update** works: that version ignores the column, and the default fills it.
- **Two copies of the app on one database** could still add the same book at the same moment. The app isn't meant to be
  run like that, and the result would be one duplicate, as today.

## Verification

Build and all tests, then in a real browser on a throwaway database:

- Add "Emma" by Jane Austen twice. The second time, follow the message: fill in "2nd edition" and click "Add" again. The
  book is added.
- Look at the list with and without editions: the edition can be told apart from the author.
- Mark a book as read, then add it again in "Unread books": the message explains it, although the book isn't in the list.
- Click "Add" twice quickly: the book is there once.
- The form on a wide window and on a phone's width: nothing overlaps, and the label "Edition (optional)" is readable.
- Start the new version with a database made by 0.3.1.
