# Verify: Mark books as read and see only the unread ones (#3)

Status: approved by Martin on 2026-12-27 (in chat)
Spec: [spec.md](spec.md), plan: [plan.md](plan.md). Verified on commit `a06d056`, 2026-12-27.

## Build and tests

`npm run typecheck && npm run build` and `npm test` on `a06d056`: the build passes; 39 tests passed, 0 failed, 0 skipped.

## Acceptance criteria

Tests are in `tests/app.test.ts` (page), `tests/books.test.ts` (service) and `tests/database.test.ts` (database). Their
names start with the AC.

| AC   | Covered by                                                                                                                                      | Result |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| AC1  | page "AC1: marks a book as read", step 2                                                                                                        | Pass   |
| AC2  | page "AC2: marks a read book as unread again", step 4                                                                                           | Pass   |
| AC3  | page "AC3: opens with all books and shows which of them are read", steps 1 and 2                                                                | Pass   |
| AC4  | service "AC4: lists only the unread books, the newest first", page "AC4: shows only the unread books in the unread view", step 14               | Pass   |
| AC5  | page "AC5: goes back from the unread view to all books", step 15                                                                                | Pass   |
| AC6  | page "AC6: removes a book from the unread view when it is marked as read", step 5                                                               | Pass   |
| AC7  | page 'AC7: says "No unread books." when every book is read', step 9                                                                             | Pass   |
| AC8  | page "AC8: says there are no books yet at …, with both links" (both views), step 11 (unread view)                                               | Pass   |
| AC9  | database "AC9: keeps which books are read when the database is opened again", step 15                                                           | Pass   |
| AC10 | database "AC10: shows the books of a database from before the read mark as unread", step 1                                                      | Pass   |
| AC11 | page "AC11: stays in the unread view after adding a book", step 8                                                                               | Pass   |
| AC12 | page "AC12: keeps the unread view when the input is refused", step 7                                                                            | Pass   |
| AC13 | service "AC13: keeps a book read / unread when it is marked … twice", page "AC13: accepts marking a book as … twice", step 6 (read)             | Pass   |
| AC14 | service "AC14: marks only one of two equal books", step 12                                                                                      | Pass   |
| AC15 | service "AC15: refuses to mark a book that doesn't exist, and changes no book", page "AC15: answers 404 for a book that doesn't exist", step 10 | Pass   |
| AC16 | page "AC16: redirects after marking, so that reloading changes nothing", step 3                                                                 | Pass   |
| AC17 | page "AC17: shows HTML in the title of a read book as text", step 13                                                                            | Pass   |
| —    | Last unread book: page 'says "No unread books." after the last unread book is marked', step 9                                                   | Pass   |
| —    | HTML in the unread view: page "shows HTML in a title as text in the unread view"                                                                | Pass   |
| —    | An id that isn't a number: page "answers 404 for /books/abc/…", step 10                                                                         | Pass   |

## Browser smoke test

Driven by Claude in a real browser (Chrome, through the chrome-devtools tools). App: commit `a06d056`, started from the
profile's `app` settings on port 5301, with throwaway data (never the user's own). Setup: a database made by the version
on `main` (`876e252`, port 5302), with "Emma" and then "Dracula" added there. Step 11 used an empty database on port 5303.

**Control:** none needed for a new feature; the tests were red before the code (`c1144b7`). The version on `main` was
seen to have no links, no read mark and no buttons in the list.

| #   | Step                                                                                                    | Expected (AC)                                                                                | Result |
| --- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------ |
| 1   | Start the new version with the old version's database and open it                                       | "Dracula", then "Emma", with authors, both unread; "All books" is current (AC3, AC10)        | Pass   |
| 2   | Click "Mark as read" at "Emma"                                                                          | Same view; only "Emma" has "Read" and "Mark as unread" (AC1, AC3)                            | Pass   |
| 3   | Reload the page                                                                                         | Still read, no question to send again; the reload was a plain GET (AC16)                     | Pass   |
| 4   | Click "Mark as unread" at "Emma"                                                                        | "Read" is gone, the button says "Mark as read" (AC2)                                         | Pass   |
| 5   | Click "Unread books", then "Mark as read" at "Emma"                                                     | Still "Unread books", only "Dracula" left (AC6)                                              | Pass   |
| 6   | In a second tab that still shows the old page, click "Mark as read" at "Emma"                           | No error, "Emma" is read (AC13)                                                              | Pass   |
| 7   | In "Unread books", type the title "Ulysses" and press Enter                                             | "Please enter an author.", "Ulysses" kept, "Dracula" listed, "Emma" not (AC12)               | Pass   |
| 8   | Type the author and press Enter                                                                         | "Unread books" with "Ulysses" on top, empty form (AC11)                                      | Pass   |
| 9   | Mark "Dracula" as read; reach the button at "Ulysses" with Tab only and press Enter                     | The focus is visible; "No unread books.", not "No books yet" (AC7, last unread book)         | Pass   |
| 10  | Send requests (curl) that mark the books `999` and `abc`                                                | Status 404, "Book not found." (AC15)                                                         | Pass   |
| 11  | Open "Unread books" with an empty database                                                              | "No books yet. Add the first one." and both links (AC8)                                      | Pass   |
| 12  | Add a second "Emma" by Jane Austen, mark the older one as unread again, then mark the upper one as read | Only the upper one has "Read" (AC14)                                                         | Pass   |
| 13  | Mark the book `<b>Emma</b>` as read                                                                     | The title is shown as that text, with "Read" (AC17)                                          | Pass   |
| 14  | Click "Unread books" with two unread and four read books                                                | Only the two unread ones, newest first, "Unread books" is current (AC4)                      | Pass   |
| 15  | Stop and start the app, then click "All books"                                                          | All six books in order; the same four are read, two unread (AC5, AC9)                        | Pass   |
| 16  | Look at the page at 1000px and 390px wide, with a very long title                                       | The current view is clear, the title wraps, the buttons stay in place, no sideways scrolling | Pass   |

## Findings

None.

## Notes

- Text in the form was typed key by key; buttons and links were clicked, or reached with the keyboard in step 9.
- "No question to send again" (AC16) was judged by the request the reload made: a GET of `/`, not a POST. A browser only asks
  for a POST.
- The books of steps 12 and 13 and the long title were added with curl, through the same address as the form.
- The browser asks for `/favicon.ico` and gets a 404. The version on `main` has no icon either; not part of this change.

Screenshot: [smoke-test.png](smoke-test.png) ("All books" after step 13, with read and unread books and a long title)
