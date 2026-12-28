# Plan: Find a book in a long list (#20)

Status: draft
Spec: [spec.md](spec.md). Made in plan mode.

## Context

A long list can only be made shorter with "Unread books". This change adds a search box that finds books by a part of their
title, author or edition. It replaces an older draft that also covered sorting, export and import (now #22 and #23).

What it builds on:

- `src/books.ts`: `BookService.list(view)` reads the books of a view, the newest first; `isEmpty()`. The private `has()`
  finds duplicates through `comparable()`, which evens out capital letters, spaces and how accents are stored.
- `src/app.ts`: the routes. The view travels as `show=unread`, in the address or, when marking a book, in a hidden field;
  `toView()` reads it. `GET /books` leads back to the list after a failed add (#5). The cookie `added` puts the cursor in
  "Title" after an add (#33).
- `src/page.ts`: `renderPage()`, `renderEditPage()` and `renderRemovePage()`. The addresses are made by `viewUrl()`,
  `addUrl()` and `bookUrl()`; `renderViewField()` makes the hidden field; `escapeHtml()`.
- **No migration:** nothing new is stored.

## Design choices

- **Search in TypeScript, not in SQL.** `list()` reads the books of the view and then filters them. SQLite ignores case only
  for A to Z and knows nothing about accents; `has()` works this way already. It also means that `%` and `_` have no
  special meaning. Turned down: extra columns with prepared text, which need a migration and have to be kept right. The
  price: a search reads the whole view, which is no problem for the thousands of books a person can have.
- **Accents are left out only for finding:** `comparable()`, then letters and accents split (NFD), then the accents U+0300 to
  U+036F removed. "ł" and "ø" have no such split, so they stay, as the spec wants. The duplicate check keeps its own rule,
  in which accents count (AC16). Turned down: removing every Unicode mark (`\p{M}`), which would also remove vowels in some
  other scripts.
- **View and search become one value, `ListState`** (`{ view, search }`), with one function that reads it from a request and one
  that makes the query of an address: `/?show=unread&find=emma`. Every address and form then keeps both, and none can
  forget one. Defaults are left out, so today's addresses stay the same. Turned down: a second parameter next to `view`
  everywhere.
- **The search form is a `GET` form,** so the search is in the address, and reloading, bookmarks and "Back" work without
  JavaScript.
- **The box is between the two views and the number of books.** The form for adding stays the first on the page.

## Steps

1. **Tests first.** `sdlc:test-writer` writes the tests in the test plan, in blocks named after #20. The only stub: `list()`
   gets an optional second parameter that it ignores, so that the type check passes. The existing tests stay unchanged and
   green. Commit the red tests on their own, in the same turn as steps 2 to 4.
2. **Rules, in `src/books.ts`.** `list(view = "all", search = "")`: the search is split into words at the spaces, and a book
   stays when every word is in its title, author or edition, all compared without capitals and accents. No words: every
   book of the view. The order doesn't change.
3. **Routes, in `src/app.ts`.**
   - `toListState(source)` replaces `toView()`, for the address and for the body of the forms that mark a book. `find` that is
     missing, isn't a single text, or has only spaces means no search.
   - Every route passes the state on: the list, `GET /books`, marking, "Edit" and "Remove", and the page after an error.
   - Only a successful add leads to the view without the search. The cookie for the cursor stays as it is.
4. **Pages, in `src/page.ts` and `public/style.css`.**
   - `ListState` and `listUrl(state)` replace `viewUrl()`. `addUrl()` and `bookUrl()` use the same query, made with
     `URLSearchParams` and escaped with `escapeHtml()` in the HTML. The links to the two views keep the search, and the
     hidden fields for marking a book hold the view and the search.
   - The search form: the label "Find a book", a box `find` with what was typed, the button "Find", and the view in a hidden
     field. It isn't shown when there are no books at all.
   - During a search, the line above the list has the text from the table in the spec, with the search without the spaces
     around it, and the link "Clear search" to the same view.
   - Stylesheet: a long search text wraps instead of making the page wider; "Clear search" has the colour of the other links.
5. **Docs.** Update the sections named below, run the formatter, and check that type check, build and tests are green.

## Files touched

- Code: `src/books.ts`, `src/app.ts`, `src/page.ts`, `public/style.css`
- Tests: `tests/books.test.ts`, `tests/app.test.ts`, `tests/database.test.ts`
- `docs/features.md`: a new section "Finding a book"; "The list" (the number of books, the views); one line each in "Read and
  unread", "Adding a book", "Correcting a book" and "Removing a book" on what happens to the search
- `docs/user-guide.md`: a new section "Find a book" after "See your books"; "Add a book" (the hint for a book you can't see)
- Work item: `docs/work/20-find-book/`

Not touched: `migrations/`, `src/database.ts`, `src/server.ts`, `CLAUDE.md`, and `package.json`, whose version is raised with the
release.

## Test plan

"Service" is `tests/books.test.ts`, "page" is `tests/app.test.ts`, "database" is `tests/database.test.ts`.

| AC   | Test (where)                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------------- |
| AC1  | Each way of typing it (service); the line and the box (page)                                            |
| AC2  | Several words, in several fields, and a word of the edition (service)                                   |
| AC3  | An accent only in the search (service)                                                                  |
| AC4  | Follow the links between the views during a search (page)                                               |
| AC5  | Follow "Clear search" in "Unread books" (page)                                                          |
| AC6  | Only spaces (page)                                                                                      |
| AC7  | Each special character (service); `%` typed in the box (page)                                           |
| AC8  | Mark as read and as unread during a search, in both views (page)                                        |
| AC9  | HTML and quotes in a search, in the box, the line, the links and the hidden fields (page)               |
| AC10 | The address of a search on an empty list, in both views (page)                                          |
| AC11 | Add during a search: the search is gone, the view stays, the cursor is in "Title" (page)                |
| AC12 | A refused add during a search, then its address opened again (page)                                     |
| AC13 | "ł" and "ø" are found only as typed (service)                                                           |
| AC14 | Extra spaces, and "2026" (service); the line without the spaces around the search (page)                |
| AC15 | A database made with migrations 001 and 002 (database); the lines above the list (page)                 |
| AC16 | A missing accent is still another book (service)                                                        |
| AC17 | "Edit" from a search: "Cancel", "Save", and a title that no longer matches (page)                       |
| AC18 | "Remove" from a search: "Cancel", "Remove", then "Clear search" (page)                                  |
| AC19 | An error on "Edit" during a search, then "Cancel"; its address opened again, then "Cancel" (page)       |
| —    | All six texts of the line above the list, for one, more and no books in both views (page)               |
| —    | All books are read: a search in "Unread books" says that none match, not "No unread books." (page)      |
| —    | A book stored as a letter plus an accent is found (service)                                             |
| —    | "read" doesn't find a book because it's marked as read (service)                                        |
| —    | The last book on the list is removed during a search: "No books yet. Add the first one." (page)         |
| —    | Quotes and `*` have no special meaning (service)                                                        |
| —    | `find` twice in the address, or a form for marking without `find`, means no search, not an error (page) |

AC16 is green before the code, because it says what must stay as it is. It and any other test that turns out so are named as
"not seen red" in `verify.md`.

## Risks

- **An address or form forgets the search.** That is why there is one value for both; AC4, AC8, AC12 and AC17 to AC19 follow
  the real links and forms of the page instead of made-up addresses.
- **What the user typed gets into HTML in new places** (box, line, links, hidden fields). All go through `escapeHtml()`; AC9 checks
  each one.
- **A user expects the browser's "Back" to clear or keep a search.** It does what the address says; checked in the browser.
- **The page gets crowded on a phone.** Checked in the browser at 390px.

## Verification

Type check, build and all tests, then in a real browser on a throwaway database:

- Find with accented letters and several words; switch the views, clear the search, reload, use "Back".
- Mark, correct and remove a book from the middle of a search; "Cancel" both pages.
- Add a book during a search and go on typing: the cursor is in "Title". Then try to add one without a title.
- Search for `<b>"x"</b>`, `100%` and a very long word: shown as typed, and nothing scrolls sideways.
- The page at 390px and at 1000px wide: nothing overlaps.
- Start with a database made by 0.3.1: all books are there and can be found.
