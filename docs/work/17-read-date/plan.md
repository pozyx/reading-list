# Plan: Show when a book was read (#17)

Status: approved by Martin on 2026-12-28 (in chat)
Spec: [spec.md](spec.md). Made in plan mode.

## Context

A read book only says "Read", and the app doesn't keep when it was marked. This change stores the day and shows it, for
example "Read on 28 Dec 2026".

What it builds on:

- `migrations/001-create-books.sql` and `002-add-is-read.sql`: the `books` table. `openDatabase` in `src/database.ts` runs
  each migration that a database hasn't seen yet, by its file name.
- `src/books.ts`: `BookService.setRead(id, isRead)` changes one book and throws `BookNotFoundError` when no book has the id.
  `list()` reads the books.
- `src/page.ts`: `renderBook` shows `<span class="read">Read</span>` at a read book.
- `src/app.ts`: `POST /books/:id/read` and `/unread` call `setRead`. They need no change.

## Design choices

- **Store the day, not the moment:** a text column `read_on` with a date such as `2026-12-28`, taken from the local clock
  when the book is marked. So a date never changes with the time zone (AC12). Turned down: a UTC time like `added_at`, which
  would be turned into a day again at each display. The price: the time of day is lost for good.
- **Empty (`NULL`) means "no date known".** `is_read` stays and still says whether a book is read, so books from before the
  update are read without a date. Turned down: replacing `is_read` by the date, which can't express those books.
- **The rule for the first date is in the one `UPDATE` statement:** a book that is already read keeps what it has, also when
  that is no date (AC6, AC9). Turned down: reading the book first and then deciding, which takes two steps.
- **Month names are a fixed list in `src/page.ts`.** Turned down: `Intl.DateTimeFormat`, because British English gives "Sept"
  in current Node versions, American English puts the month first, and the result can change with a Node update.
- **The clock is `new Date()`, as in `add`.** The tests set it with Vitest's fake timers. Turned down: passing a clock to
  `BookService`, which only the tests would use.
- **The migration has the number 004.** The paused #11 already has `003-add-edition.sql` on its branch, with tests and a plan
  that name it. Until #11 is merged there is a gap, which does no harm: migrations are found by name. The two only add a
  column each, so they work in either order.

## Steps

1. **Migration.** Add `migrations/004-add-read-on.sql`: column `read_on TEXT` on `books`, without a default. It comes before
   the tests because they need the column. `migrations/` is a protected path, so writing the file asks the user. Run the
   existing tests and commit.
2. **Tests first.** `sdlc:test-writer` writes the tests in the test plan, in blocks named after #17. `Book` gets
   `readOn: string | null` (always `null` for now), so that the type check passes. The older tests in `tests/app.test.ts`
   look for exactly `<span class="read">Read</span>`; their constant `readMark` becomes the beginning, `<span class="read">Read`,
   so that they still tell a read book from an unread one. Commit them red, on their own, in the same turn as steps 3 and 4.
3. **Rules, in `src/books.ts`.**
   - `list()` reads `read_on` into `readOn`.
   - `setRead(id, true)`: sets `read_on` to today's local date only if the book was unread, and `is_read` to 1.
   - `setRead(id, false)`: sets `is_read` to 0 and `read_on` to `NULL`.
   - A small function makes the local date as `YYYY-MM-DD` from the local year, month and day, not from `toISOString()`, which
     gives the day in UTC.
4. **Page, in `src/page.ts` and `public/style.css`.**
   - The read mark says "Read on 28 Dec 2026" with a date and "Read" without one, in the same `<span class="read">`.
   - A small function turns `2026-12-28` into "28 Dec 2026" by splitting the text, without a `Date`, so no time zone comes in.
   - Stylesheet: `.read` doesn't break within the text, because it's longer now.
5. **Product docs.** Update the sections named below, run the formatter, and check that build and tests are green.

## Files touched

- Code: `migrations/004-add-read-on.sql` (new), `src/books.ts`, `src/page.ts`, `public/style.css`
- Tests: `tests/books.test.ts`, `tests/app.test.ts`, `tests/database.test.ts`
- `docs/features.md`:
  - "The list": what a book shows
  - "Read and unread": the rules for the date, instead of "Not recorded"; marking again; "Shaped by" gets #17
  - "Data": books read before the update have no date
- `docs/user-guide.md`: "Mark a book as read": the date, and how a book from before the update gets one
- Work item: `docs/work/17-read-date/`

Not touched: `src/app.ts`, and `version` in `package.json`, which is raised with the release.

## Test plan

"Service" is `tests/books.test.ts`, "page" is `tests/app.test.ts`, "database" is `tests/database.test.ts`. Only the date is
faked, not the timers, so that Supertest keeps working. Except in AC11 and AC12, the clock is set to noon local time, so the
tests give the same result in every time zone.

| AC   | Test (where)                                                                                                                                                                    |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC1  | Click "Mark as read" at "Emma" on 28 Dec 2026: back at `/`, "Read on 28 Dec 2026" (page)                                                                                        |
| AC2  | Open the page on 3 Jan 2027: the date is the same (page)                                                                                                                        |
| AC3  | "Read on 5 Jan 2027" and "Read on 30 Sep 2027"; also one book per month, for all twelve names (page)                                                                            |
| AC4  | Mark as unread: no read mark (page), `readOn` is `null` (service)                                                                                                               |
| AC5  | Read, unread, read on 3 Jan 2027: the new date (service)                                                                                                                        |
| AC6  | "Mark as read" sent twice, on two days: status 303 and the first date (page); the same in the service                                                                           |
| AC7  | Mark, close the database, open it again: the same date (database)                                                                                                               |
| AC8  | A database with only migrations 001 and 002: order, authors and read marks are kept, "Emma" has no date (database); the page says exactly "Read" (page, with `read_on` emptied) |
| AC9  | The same database, "Emma" marked as read again: still no date (database)                                                                                                        |
| AC10 | The same database, "Emma" marked as unread, then as read: the date of that day (database)                                                                                       |
| AC11 | In Europe/Prague, marked at 23:59:59 and at 00:00:00: two different days (service)                                                                                              |
| AC12 | Marked at 00:30 in Europe/Prague, opened again in America/New_York: the same date (database); the page's text is made without a time zone (page, in both zones)                 |
| AC13 | Mark in "Unread books": only "Dracula" and no read mark there, the date in "All books" (page)                                                                                   |
| AC14 | Two equal books marked on two days: each has its own date (service)                                                                                                             |
| AC15 | A book that doesn't exist: status 404, "Book not found.", "Emma" has no read mark (page)                                                                                        |
| AC16 | "Mark as unread" sent for an unread book: status 303, no read mark (page)                                                                                                       |
| —    | A page left open over midnight: opened on 28 Dec, clicked on 29 Dec, the date is 29 Dec (page)                                                                                  |

AC15 and AC16 are green before the code too, because they say what must stay as it is. The other tests that can pass
without the code (AC4's page, AC9) check the date before the change as well, or are named as "not seen red" in `verify.md`.

## Risks

- **The time zone in the tests.** Setting `process.env.TZ` works while the tests run only if Vitest uses processes, its
  default, and not threads. The tests of AC11 and AC12 first check that the time zone really changed, so they can't pass
  by accident, and they put it back afterwards.
- **The server's time zone isn't the user's.** In a container it is often UTC, so a book marked shortly after midnight can
  get the day before. The spec accepts that; `TZ` in the environment changes it.
- **The update of a real database.** The migration only adds an empty column, in a transaction. AC8 covers a database like
  the one of 0.3.1.
- **Going back to 0.3.1 after the update** works, since that version ignores the column. A book marked as unread and read
  again there would show its old date after the next update. Rare, and marking it again puts it right.
- **#11 changes the same places** (`list()`, `renderBook`, `tests/`). When it goes on, merging `main` into its branch will need
  some conflicts solved by hand.

## Verification

Build and all tests, then in a real browser on a throwaway database:

- Mark a book as read: it shows today's date. Reload, and restart the app: the date is still there.
- Mark it as unread and as read again, in both views.
- Start the new version with a database made by 0.3.1 with a read and an unread book: the read one says only "Read".
- Look at a long title and author with the date, on a wide window and at a phone's width: nothing overlaps, and the date
  stays on one line.
