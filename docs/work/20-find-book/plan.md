# Plan: Find, sort, correct, remove, export and import books (#20)

Status: draft
Spec: [spec.md](spec.md). Made in plan mode.

> **Outdated:** written before #21, #22 and #23 were split off. It still covers all four, and its AC numbers are those of the
> old spec. Cut it down to the current spec before asking for approval, then remove this note.

## Context

A long list is hard to work with: it has one order, no search, books can't be corrected or removed, and there is no way
to get the list out of the app or into it. This change adds all of that in one PR, as decided in the intent.

What it builds on:

- `src/books.ts`: `BookService` with `list(view)`, `isEmpty()`, `setRead()` and `add()`. The private `has()` finds a
  duplicate through `comparable()`, which evens out capital letters, spaces and how accents are stored. `localDay()`
  gives today's date.
- `src/app.ts`: the routes. The view travels as `show=unread`, in the address or in a hidden field, and `toView()` reads
  it. `GET /books` leads back to the list after a failed add (#5).
- `src/page.ts`: `renderPage()` makes the one page there is; `viewUrl()` and `addUrl()` make addresses; `escapeHtml()`.
- `migrations/001-create-books.sql`: the id is `AUTOINCREMENT`, so the id of a removed book is never used again, which AC29
  needs. The database has everything else too: **no migration**.

## Design choices

- **Search and sort in TypeScript, not in SQL.** `list()` reads the books and then filters and sorts them. SQLite ignores
  case only for A to Z and knows nothing about accents; `has()` works this way already. Turned down: extra columns with
  prepared text, which need a migration and have to be kept right. The price: every page reads all books, which is no
  problem for the thousands a person can have.
- **Search text:** `comparable()`, then split into letters and accents (NFD) and without the accents. It's only for
  finding. The duplicate check keeps its own rule, in which accents count (AC44).
- **Sorting with `Intl.Collator("en", { sensitivity: "accent" })`,** which is part of Node. Turned down: Czech rules, which put
  "Č" after all of "C" and "Ch" after "H", against the spec.
- **View, search and order become one value, `ListState`,** with one function that reads it from a request and one that
  makes the address: `/?show=unread&find=emma&sort=title`. Defaults are left out, so today's addresses stay the same.
- **"Edit" and "Remove" are links to pages of their own,** `/books/:id/edit` and `/books/:id/remove`, with the list state in the
  address. `GET` shows the page, `POST` does it. There is no JavaScript in the browser, so a dialog isn't possible.
- **CSV by hand, in a small module.** Reading and writing it is little code, and the spec needs row numbers and its own
  messages. Turned down: a library, the second dependency of the app.
- **The upload is read with Node's own `Response.formData()`** after `express.raw()`; tried in Node 24, with accents in the file
  name and with no file chosen. Turned down: `multer`, for the same reason.
- **All or nothing:** the whole file is read and checked before anything is written, and the books are written in one
  transaction.
- **The result of an import is the answer to the `POST` itself,** without a redirect, so the message is shown once and
  `GET /import` leads to the list without it (AC42). Turned down: the numbers in the address, which would show the
  message each time it's opened. Reloading asks to send the file again; then all its books are skipped.
- **One PR, but a commit for each part,** so that the review can go through it part by part.

## Steps

1. **Tests first.** `sdlc:test-writer` writes the tests in the test plan, in blocks named after #20, with stubs that throw
   for the new members below. The existing tests stay as they are and must stay green. Commit them red, on their own, in
   the same turn as steps 2 to 7.
2. **Rules, in `src/books.ts`.**
   - `type Sort = "newest" | "title" | "author" | "read"`, and `list(view = "all", search = "", sort = "newest")`.
   - `get(id)`: the book, or `BookNotFoundError`.
   - `update(id, title, author, edition)`: first whether the book exists, then the checks of `add()`, moved into a shared
     function. Another book with the same text is refused, unless the text still counts as the same as the book's own
     (AC22, AC24). Changes only the three texts.
   - `remove(id)`: `BookNotFoundError` when nothing was removed.
   - `importBooks(books)`: gives back how many were added and skipped. It goes through them in the order of the file with
     a set of the texts already on the list, so a big file doesn't compare every book with every other. It inserts the
     new ones from the last to the first, so that the first one is on top.
   - `localDay()` is exported, for the file name.
3. **CSV, in `src/csv.ts` (new):** only cells and rows, nothing about books.
   - `writeCsv(rows)`: semicolons, `\r\n`, quotation marks where needed.
   - `parseCsv(text)`: a semicolon in the first row, outside quotation marks, means semicolons, otherwise commas. It gives
     the rows, and the number of the row with an unclosed quotation mark, if any, instead of throwing: a problem in an
     earlier row has to be reported first (AC39).
4. **The file of books, in `src/book-file.ts` (new).**
   - `writeBookFile(books)`: the text with a byte order mark. A text that starts with `=`, `+`, `-` or `@` gets a `'`; so does
     one that has such a character after one or more `'`, so that import always gives back the same text.
   - `readBookFile(bytes)`: strict UTF-8 (`TextDecoder` with `fatal`), and no zero characters. Then the column names, then row by
     row in the order of the table in the spec. It throws `InvalidFileError` with the message for the user. A date has to
     exist, so 30 February is refused.
5. **Routes, in `src/app.ts`.**
   - `toListState()` replaces `toView()`, for the address and for hidden fields. Unknown values mean the defaults.
   - `GET` and `POST` for `/books/:id/edit` and `/books/:id/remove`; `BookNotFoundError` gives 404 as today, in one shared place.
   - `GET /export`: the file, with today's date in its name.
   - `POST /import`: `express.raw()` for `multipart/form-data`, with a limit a little above 5 MB for what surrounds the file; the
     file itself is then checked against 5 MB (5 × 1024 × 1024 bytes). Too large in either place gives the same message.
     `GET /import` leads to the list, like `GET /books`.
   - After a successful add or import, the search is left out of the state.
6. **Pages, in `src/page.ts` and `public/style.css`.**
   - The frame around the page moves into a function that the pages "Edit" and "Remove" use too.
   - The list page gets the search box, the four orders, the line about the matches with "Clear search", "Edit" and "Remove"
     at each book, and below the list "Export" and "Import a file". The add form stays the first form on the page.
   - The search form is a `GET` form with the view and the order in hidden fields. The forms for marking a book get the search
     and the order as hidden fields.
   - Stylesheet: the actions of a book go below its title on a phone, and "Remove" on its page looks different from "Cancel".
7. **Docs.** Update the files named below, run the formatter, and check that build and tests are green.

## Files touched

- Code: `src/books.ts`, `src/app.ts`, `src/page.ts`, `public/style.css`, `src/csv.ts` (new), `src/book-file.ts` (new)
- Tests: `tests/books.test.ts`, `tests/app.test.ts`, `tests/database.test.ts`, `tests/csv.test.ts` (new), `tests/book-file.test.ts`
  (new)
- `docs/features.md`:
  - "The list": the orders, the line above the list, "No editing or removing" goes
  - new sections "Finding a book", "Correcting and removing", "Export and import"
  - "Adding a book": the search is cleared
- `docs/user-guide.md`: "See your books" (finding, sorting; the sentence that you can't edit or remove goes), new sections
  "Correct or remove a book" and "Export and import your list", with how to save as "CSV UTF-8" in Excel
- `CLAUDE.md` and `README.md`: the two new files in their lists of `src/`
- Work item: `docs/work/20-find-book/`

Not touched: `migrations/`, `src/database.ts`, `src/server.ts`, and `package.json`, whose version is raised with the release.

## Test plan

"Service" is `tests/books.test.ts`, "page" is `tests/app.test.ts`, "database" is `tests/database.test.ts`, "csv" is `tests/csv.test.ts`, "file"
is `tests/book-file.test.ts`.

| AC   | Test (where)                                                                                         |
| ---- | ---------------------------------------------------------------------------------------------------- |
| AC1  | Each way of typing it (service); the line and the box (page)                                         |
| AC2  | Several words, in several fields (service)                                                           |
| AC3  | An accent in the search only (service)                                                               |
| AC4  | Follow the links between the views during a search (page)                                            |
| AC5  | Follow "Clear search" (page)                                                                         |
| AC6  | Only spaces (page)                                                                                   |
| AC7  | Each special character (service)                                                                     |
| AC8  | Mark during a search, in both views (page)                                                           |
| AC9  | HTML and quotes in a search (page)                                                                   |
| AC10 | A search on an empty list (page)                                                                     |
| AC11 | The first page (page)                                                                                |
| AC12 | The eight titles (service); "Title" is current (page)                                                |
| AC13 | By author, then by title (service)                                                                   |
| AC14 | Equal titles and authors, for both orders (service)                                                  |
| AC15 | By date read, with a read book without a date (service)                                              |
| AC16 | Order with a search, after switching the view and after marking (page)                               |
| AC17 | An unknown order (page)                                                                              |
| AC18 | Add during a search: added, and refused (page)                                                       |
| AC19 | Open "Edit", save, look at the list (page); what stays (service)                                     |
| AC20 | No title, no author (page)                                                                           |
| AC21 | Change into another book on the list (page, service)                                                 |
| AC22 | Only capital letters, and no change (service)                                                        |
| AC23 | "Save" and "Cancel" lead back to the same state (page)                                               |
| AC24 | Duplicates put into the database directly (service)                                                  |
| AC25 | HTML on both pages (page)                                                                            |
| AC26 | Open "Remove": still there; click: gone (page)                                                       |
| AC27 | "Remove" and "Cancel" lead back to the same state (page)                                             |
| AC28 | Remove the last book, add it again (page)                                                            |
| AC29 | All five requests for a removed book, with a newer book on the list (page)                           |
| AC30 | Name, type, byte order mark and every row, with the date set (page)                                  |
| AC31 | Quotation marks and a formula (file)                                                                 |
| AC32 | An empty list (page)                                                                                 |
| AC33 | Export, import into a second, empty app, compare the lists (page)                                    |
| AC34 | Skipped books, on the list and within the file (service); the message (page)                         |
| AC35 | Commas, order of columns, byte order mark, line ends (file)                                          |
| AC36 | Each combination of "Read" and "Read on" (file); shown on the page (page)                            |
| AC37 | Each problem and its message (file); one of them with status 400 and an unchanged list (page)        |
| AC38 | Rows without text (file)                                                                             |
| AC39 | The first problem, also before an unclosed quotation mark; a line break in a cell (file)             |
| AC40 | Each file and its message, sent as an upload (page)                                                  |
| AC41 | Import during a search: imported, and refused (page)                                                 |
| AC42 | Open the address again, after a successful import and after a failed one (page)                      |
| AC43 | A database made with migrations 001 to 004 (database)                                                |
| AC44 | A missing accent is still another book (service)                                                     |
| —    | Import a file with only the column names: "Books added: 0. Skipped, already on your list: 0." (page) |
| —    | An empty list has "Export" and "Import a file", but no search box and no orders (page)               |
| —    | "ł" and "ø" are found only as typed (service)                                                        |
| —    | Stored as a letter plus an accent: found and sorted the same (service)                               |
| —    | A corrected book that no longer matches isn't shown (page)                                           |
| —    | After an error in "Edit", its address shows the book as on the list (page)                           |
| —    | Duplicates from before #11: export writes both, import adds one (page)                               |
| —    | A line break in a title becomes a space (file)                                                       |
| —    | A text starting with `'=` survives export and import (file)                                          |
| —    | A file of exactly 5 MB is accepted, one byte more is refused (page)                                  |
| —    | Semicolons, quotation marks and line breaks in cells, and rows of different lengths (csv)            |

AC11, AC43 and AC44 are green before the code too, because they say what must stay as it is. Others that turn out so are
named as "not seen red" in `verify.md`.

## Risks

- **It's a big PR.** The commits follow the steps, and the review is asked to cover all of them. If one part turns out much
  harder than expected, it can still become an issue of its own; that would change the intent and the spec.
- **An import damages the list.** Everything is checked before the first write, and the transaction leaves nothing half
  done. Import never changes or removes a book.
- **Excel behaves differently than expected.** Tests can't open Excel. The columns also depend on the region set in Windows.
  Martin opens an exported file in his Excel, changes it, saves it and imports it, before `verify.md` is approved.
- **Removing is for good.** The page asks first, but there is no way back except an export made earlier. The user guide
  says so.
- **Adding and removing books while someone else uses the list:** each action is one step in one process, so none can come
  in between; a book that is gone gives 404.
- **The page gets crowded,** above all on a phone. Checked in the browser at a phone's width.

## Verification

Build and all tests, then in a real browser on a throwaway database:

- Find, sort and switch views in turn, with accented letters; reload, and use the browser's "Back".
- Correct and remove a book from the middle of a search. "Cancel" both.
- Export with accented letters, a semicolon and a formula in the titles. Import the file into an empty database: the
  same list.
- Import with a real file chooser: a good file, one with a mistake, an .xlsx file, no file, and one larger than 5 MB, which
  must show the message and not a broken connection.
- Martin: open the exported file in Excel with a double-click. Columns, accents and dates are right. Change a row, save as
  "CSV UTF-8", import.
- Start with a database made by 0.3.1: all books are there.
- Long titles with all actions, on a wide window and at a phone's width: nothing overlaps.
