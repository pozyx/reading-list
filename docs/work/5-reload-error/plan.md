# Plan: No error when the page is opened again after a failed add (#5)

Status: approved by Martin on 2026-12-27 (in chat)
Spec: [spec.md](spec.md). Made in plan mode.

## Context

After a failed add, the browser's address is the one the form was sent to, `/books`. The app only answers `POST` there,
so opening the address again gives "Cannot GET /books". This change makes that address lead back to the list, in the view
the user was in.

What it builds on:

- `src/app.ts`: `GET /` shows a view, `POST /books` adds a book. Refused input shows the page with status 400, without a
  redirect. `toView` turns anything unknown into "All books".
- `src/page.ts`: `viewUrl` gives the address of a view (`/` or `/?show=unread`). The add form is sent to `/books`, with the
  view in the hidden field `show` (`renderViewField`). A hidden field isn't part of the address, so the view is lost when
  the address is opened again.

## Design choices

- **`GET /books` redirects to the view** (`viewUrl`), instead of showing the list itself. The address bar then has the
  view's normal address, and a reload is harmless (AC7). Turned down: showing the page at `/books`, which would give the
  list two addresses.
- **A temporary redirect (302).** Turned down: a permanent one (301), because browsers remember it for a long time, which
  would get in the way if `/books` ever shows something itself.
- **The add form carries the view in its address:** `/books?show=unread` in "Unread books", `/books` in "All books". It's
  the same `show` as in the view's own address. Turned down: a cookie, and redirecting after a failed add, which would
  have to put the message and the typed text in the address.
- **The add form's hidden field goes away,** and `POST /books` reads the view from the address, so there is one place that
  says it. The forms for marking a book keep their hidden field; they aren't part of this change.

## Steps

1. **Tests first.** `sdlc:test-writer` writes the tests in the test plan, in a `describe` block of their own for #5 inside
   "the page" in `tests/app.test.ts`, because that file already has AC numbers from #3. The helper `addFrom` now sends the
   form to the address in its `action`, as a browser does, instead of always to `/books`. The tests from #3 must still
   pass with that helper before the code changes. Commit the red tests on their own, in the same turn as steps 2 and 3.
2. **Page, in `src/page.ts`.** The add form's `action` is `/books?show=unread` in "Unread books" and `/books` in "All
   books". Remove `renderViewField` from this form only.
3. **Routes, in `src/app.ts`.**
   - `POST /books` reads the view from the address (`request.query.show`) instead of the form.
   - New `GET /books`: redirect (302) to `viewUrl(toView(request.query.show))`. It reads and changes no books.
   - Then build and all tests green; commit.
4. **Product docs.** Update the section named below; commit.

## Files touched

- Code: `src/page.ts`, `src/app.ts`
- Tests: `tests/app.test.ts`
- `docs/features.md`: "Adding a book" (what opening the address again after an error does), with a link to this work item
- `docs/work/5-reload-error/`: `plan.md`, later `verify.md` and `review.md`

Not touched: `docs/user-guide.md` (what a user does stays the same), `src/books.ts` (no rule changes), `migrations/`
(no stored data changes), `package.json` (the maintainer raises the version at the release).

## Test plan

All tests are in `tests/app.test.ts` ("page", requests through Supertest). "Open again" means: send the add form from the
page, then `GET` the address it was sent to and follow the redirect. "Browser" is checked in `verify.md`.

| AC   | Test (where)                                                                                                              |
| ---- | ------------------------------------------------------------------------------------------------------------------------- |
| AC1  | page: failed add in "All books", open again; status 200, "Dracula" before "Emma", no "Cannot GET"; browser: address bar   |
| AC2  | page: after opening again no "Please enter an author." and both fields empty                                              |
| AC3  | page: for only a title, only an author, and neither: the list, no message, an empty form                                  |
| AC4  | page: for each view: the same view is current after opening again, with its books                                         |
| AC5  | page: open again three times; the same two books, "Emma" read and "Dracula" unread                                        |
| AC6  | page: without books, in both views: "No books yet. Add the first one."                                                    |
| AC7  | page: the redirect goes to `/` or `/?show=unread`, the addresses of the two links; browser: the address bar, then reload  |
| AC8  | page: AC12 of #3 already tests this and stays; it passes before the change too                                            |
| AC9  | page: open again, then add "Ulysses" from that page; it's on top, once, and the form is empty                             |
| AC10 | page: add from the page of the first failed add, which fails too; open again; "Unread books" without "Emma"               |
| AC11 | page: "Emma" is read, failed add in "Unread books", open again; "No unread books."                                        |
| AC12 | page: failed add in "Unread books", open again, then open `/`; "All books" is current, with both books                    |
| —    | page: only spaces typed in both fields, open again; the list, no message, an empty form                                   |
| —    | page: `GET /books`, `/books?show=unread` and `/books?show=other` without a failed add; to "All", "Unread" and "All books" |

## Risks

- **The view could get lost on a normal add,** because the form now carries it in another place. AC11 and AC12 of #3 test
  adding in "Unread books", with a helper that sends the form as the browser does.
- **A page left open during the update** still has the old form. An add from it in "Unread books" works, but then shows
  "All books". It happens once and loses nothing, so it gets no code of its own.
- **AC8 is green before the change,** since it guards what works today. `verify.md` says so.
- **Supertest isn't a browser:** it can't show that pressing Enter in the address bar does a plain `GET`, or that a reload
  doesn't ask to send the form again. Both are checked in a real browser.

## Verification

- `npm run typecheck && npm run build` and `npm test`.
- In the browser, on a throwaway database with one read and one unread book: the steps from the issue in "All books", then
  the same in "Unread books". Each time look at the view, the empty form and the address bar, then reload.
- Two failed adds in a row in "Unread books", then open the address again.
- After that, add a complete book in each view, and mark a book as read in "Unread books": both work as before.
