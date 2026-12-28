# Plan: Add several books in a row without clicking into Title (#33)

Status: unattended, to be approved with the PR
Spec: [spec.md](spec.md). Written directly (unattended run, no plan mode).

## Context

- `src/app.ts`: `POST /books` adds a book and redirects (303) to the view (`viewUrl`: `/` or `/?show=unread`); a refused
  add answers 400 with the page itself. `GET /` shows a view through the local helper `page()`.
- `src/page.ts`: `renderPage` draws the add form with `renderBookFields`, which "Edit a book" uses too. No input has
  `autofocus` today, so no box is selected on any page.
- There is no JavaScript in the browser (CLAUDE.md), so the cursor can only be placed with HTML's `autofocus`.

## Design choices

- **`autofocus` on the title box** of the add form, only on the list that follows a successful add. It is plain HTML,
  so there is still no JavaScript. Turned down: a script that focuses the box (the project has none in the browser).
- **A short-lived cookie tells the next page that a book was just added.** `POST /books` sets `added=1` (path `/`,
  `HttpOnly`, `SameSite=Lax`, no expiry date) on its redirect. `GET /` reads it, puts `autofocus` on "Title" and
  deletes the cookie in the same answer. So the address stays as today, and reloading the page, or any later visit,
  shows no selected box (AC5, AC11). Turned down: a parameter in the address such as `/?added=1`, which would change the
  address after adding (existing tests and #5 rely on it), and which a reload or a bookmark would repeat, against the
  issue's "when I just open the list, nothing changes".
- **The cookie is read by hand** from the `Cookie` header with a small regular expression, because it is the only cookie;
  no new dependency such as `cookie-parser`. Deleting it uses Express's `response.clearCookie` with the same path.
- **`renderPage` gets a flag `focusTitle`** in `PageData`; `renderBookFields` gets an optional flag that adds
  `autofocus` to the title input, after its `value`. "Edit a book" never passes it.
- **A failed add sets no cookie**, so the page with the error has no selected box, as today (AC8, AC9).

## Steps

1. **Tests first.** `sdlc:test-writer` writes the tests in the test plan, in a `describe` block of their own for #33 in
   `tests/app.test.ts`. They use `request.agent(app)`, which keeps cookies as a browser does. Commit the red tests on
   their own, in the same turn as steps 2 and 3.
2. **Page, in `src/page.ts`.** `PageData.focusTitle?: boolean`; `renderBookFields` takes an optional `focusTitle` and
   writes `<input name="title" value="…" autofocus />` when it's set.
3. **Routes, in `src/app.ts`.** On a successful `POST /books`, set the cookie before the redirect. In `GET /`, if the
   request has `added=1`, clear the cookie and render with `focusTitle: true`. Then build and all tests green; commit.
4. **Product docs.** `docs/features.md`, "Adding a book", the line "After adding"; `docs/user-guide.md`, "Add a book"
   (the user can type the next one right away). Commit.

## Files touched

- Code: `src/page.ts`, `src/app.ts`
- Tests: `tests/app.test.ts`
- `docs/features.md`: "Adding a book" ("After adding"), with a link to this work item
- `docs/user-guide.md`: "Add a book", one sentence after "The book appears at the top of the list."
- `docs/work/33-add-in-a-row/`: `plan.md`, later `verify.md` and `review.md`

Not touched: `src/books.ts` (no rule changes), `migrations/` (no stored data), `public/style.css` (the browser shows the
focus itself), `package.json` (the maintainer raises the version at the release).

## Test plan

All tests are in `tests/app.test.ts` ("page", Supertest with an agent that keeps cookies). "Selected" means the HTML has
`autofocus` on that input; "no box selected" means no `autofocus` anywhere in the page. "Browser" is checked in
`verify.md`.

| AC   | Test (where)                                                                                                     |
| ---- | ---------------------------------------------------------------------------------------------------------------- |
| AC1  | page: add in "All books", follow the redirect; "Dracula" on top, empty form, `autofocus` on title only; browser  |
| AC2  | page: the same in "Unread books"; that view is current, `autofocus` on title; browser                           |
| AC3  | page: two adds in a row from the page that followed; `autofocus` after each, order Ulysses, Dracula, Emma         |
| AC4  | page: `GET /` and `/?show=unread` with a fresh agent: no `autofocus`                                             |
| AC5  | page: add, follow, then open the same address again: no `autofocus`, "Dracula" once; browser: reload            |
| AC6  | page: add, follow, then mark "Emma", open `/?show=unread`, save "Emma" on "Edit a book": no `autofocus` after each |
| AC7  | page: mark as read, edit and cancel, remove, without an add before: no `autofocus`                               |
| AC8  | page: add without an author: 400, no `autofocus`, title kept; then a complete add: `autofocus` after it          |
| AC9  | page: add a duplicate: 400, no `autofocus`                                                                       |
| AC10 | page: empty list, add "Emma", follow: `autofocus` on title                                                       |
| AC11 | page: the redirect after an add goes to `/`; "Edit a book" and "Remove this book?" afterwards have no `autofocus` |
| —    | page: an add from the old form (POST `/books` with no `show`): the page that follows has `autofocus`            |

## Risks

- **A cookie that isn't cleared** would select "Title" on a later visit. The deletion is in the same answer that uses it;
  AC5 and AC6 test the visits after it.
- **The existing tests check `value=""` right after `name="title"`**: `autofocus` goes after `value` so they stay valid.
- **Supertest isn't a browser:** it can't show that the cursor really is in "Title", or what a phone does with its
  keyboard. Checked in a real browser, also at a phone's width; the phone keyboard itself can't be checked here.
- **Some phone browsers (iOS Safari) don't open the keyboard for `autofocus`.** Out of scope in the intent; noted in the PR.

## Verification

- `npm run typecheck && npm run build` and `npm test`.
- In the browser, on a throwaway database: add three books in a row with only the keyboard (type, Tab, type, Enter);
  check where the focus is after each (`document.activeElement`). The same in "Unread books".
- Open `/` fresh, reload after an add, mark a book, and use "Edit"/"Cancel": no element focused.
