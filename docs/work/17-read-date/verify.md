# Verify: Show when a book was read (#17)

Status: approved by Martin on 2026-12-28 (in chat)
Spec: [spec.md](spec.md), plan: [plan.md](plan.md). Verified on commit `3ae1bf4`, 2026-12-28.

## Build and tests

`npm run typecheck && npm run build` and `npm test` on `3ae1bf4`: the build passes; 88 tests passed, 0 failed, 0 skipped.

## Acceptance criteria

Tests are in `tests/app.test.ts` (page), `tests/books.test.ts` (service) and `tests/database.test.ts` (database), in the
blocks "#17: the date a book was marked as read". Their names start with the AC.

| AC   | Covered by                                                                                                                                                   | Result |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| AC1  | page 'AC1: shows "Read on" and the date after "Mark as read"', step 4                                                                                        | Pass   |
| AC2  | page "AC2: shows the same date on a later day", step 6                                                                                                       | Pass   |
| AC3  | page "AC3: writes the day without a leading zero and the month as three letters" and "AC3: names all twelve months"                                          | Pass   |
| AC4  | service "AC4: removes the date when a book is marked as unread", page 'AC4: shows neither "Read" nor a date after "Mark as unread"', step 10                 | Pass   |
| AC5  | service "AC5: gives the date of the new day when a book is marked as read again"                                                                             | Pass   |
| AC6  | service "AC6: keeps the first date when a read book is marked as read again", page "AC6: keeps the first date when an old page marks the book again", step 7 | Pass   |
| AC7  | database "AC7: keeps the date when the database is opened again", step 6                                                                                     | Pass   |
| AC8  | database "AC8: keeps the books of an old database, the read one without a date", page 'AC8: says only "Read" for a read book without a date', step 1         | Pass   |
| AC9  | database "AC9: gives no date to a book read before the update that is marked as read again", step 2                                                          | Pass   |
| AC10 | database "AC10: dates a book read before the update after it is marked as unread and read", step 8                                                           | Pass   |
| AC11 | service "AC11: takes the local day on both sides of midnight in Europe/Prague"                                                                               | Pass   |
| AC12 | database "AC12: keeps the date when the app is started again in another time zone", page "AC12: shows the same date in another time zone", step 6            | Pass   |
| AC13 | page 'AC13: shows the date in "All books" only, after marking in "Unread books"', step 3                                                                     | Pass   |
| AC14 | service "AC14: gives each of two equal books its own date", step 9                                                                                           | Pass   |
| AC15 | page "AC15: gives no book a date when the book doesn't exist", step 12                                                                                       | Pass   |
| AC16 | page "AC16: accepts marking an unread book as unread, and shows no date", step 11                                                                            | Pass   |
| —    | A page left open over midnight: page "takes the day of the click, not the day the page was opened"                                                           | Pass   |

## Browser smoke test

Driven by Claude in a real browser (Chrome, through the chrome-devtools tools). App: commit `3ae1bf4`, started from the
profile's `app` settings on port 5301, with throwaway data (never the user's own). Setup: a database made by version 0.3.1
(`1674289`, port 5302), with "Emma" added and marked as read, and then "Dracula" added.

To get a later day without changing the computer's clock, the app was started again after step 5 in the time zone
Pacific/Kiritimati, where it was already 29 December.

**Control:** none needed for a new feature; the tests were red before the code (`747107e`). Version 0.3.1 was seen to say
only "Read" for the same data.

| #   | Step                                                                                                             | Expected (AC)                                                                                                        | Result |
| --- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | Start the new version with the database of 0.3.1 and open it                                                     | "Dracula", then "Emma", with authors; "Emma" says only "Read", "Dracula" is unread (AC8)                             | Pass   |
| 2   | Send "Mark as read" for "Emma" again (curl)                                                                      | Status 303, still only "Read" (AC9)                                                                                  | Pass   |
| 3   | Add "Ulysses" by James Joyce twice (curl); click "Mark as read" at "Dracula" in "Unread books", then "All books" | "Unread books" again, with the two "Ulysses" and no date; in "All books" "Dracula" says "Read on 28 Dec 2026" (AC13) | Pass   |
| 4   | Click "Mark as read" at the upper "Ulysses" in "All books"                                                       | Same view, "Read on 28 Dec 2026", the lower one unread (AC1)                                                         | Pass   |
| 5   | Reload the page                                                                                                  | Nothing changes                                                                                                      | Pass   |
| 6   | Stop the app and start it where it is already 29 December                                                        | "Dracula" and the upper "Ulysses" still say 28 Dec 2026 (AC2, AC7, AC12)                                             | Pass   |
| 7   | In the page left open since step 1, click "Mark as read" at "Dracula"                                            | No error, still 28 Dec 2026 (AC6)                                                                                    | Pass   |
| 8   | Click "Mark as unread" and then "Mark as read" at "Emma"                                                         | First no "Read", then "Read on 29 Dec 2026" (AC10)                                                                   | Pass   |
| 9   | Click "Mark as read" at the lower "Ulysses"                                                                      | It says 29 Dec 2026, the upper one still 28 Dec 2026 (AC14)                                                          | Pass   |
| 10  | Click "Mark as unread" at "Dracula"                                                                              | Neither "Read" nor a date (AC4)                                                                                      | Pass   |
| 11  | In another page left open since step 5, click "Mark as unread" at "Dracula"                                      | No error, still unread and without a date (AC16)                                                                     | Pass   |
| 12  | Send "Mark as read" for the book `999` (curl)                                                                    | Status 404, "Book not found.", no other book changes (AC15)                                                          | Pass   |
| 13  | Look at the page at 1000px and 390px wide, with a very long title and author marked as read                      | The date stays on one line, nothing overlaps, no sideways scrolling                                                  | Pass   |

## Findings

None.

## Notes

- AC8, AC15 and AC16 were green before the code too, because they say what must stay as it is. For AC8, treating "no date"
  as a date was tried in a scratch copy, once in `src/page.ts` and once in `src/books.ts`: the page test failed both times,
  the database test the second time. AC15 and AC16 were not seen red.
- AC3, AC11 and the page left open over midnight need set dates and times, so only the tests check them, with a set clock.
- AC5 was seen in the browser only for "Emma", which had no date before (step 8).
- "Whatever the language of the computer" wasn't tried under another language. The month names are a fixed list in the code.
- The browser asks for `/favicon.ico` and gets a 404. Version 0.3.1 has no icon either; not part of this change.

Screenshot: [smoke-test.png](smoke-test.png) ("All books" after step 13, with books read on two days and a long title)
