# Verify: Refuse duplicate books, but allow other editions (#11)

Status: approved by Martin on 2026-12-28 (in chat)
Spec: [spec.md](spec.md), plan: [plan.md](plan.md). Verified on commit `25b501c`, 2026-12-28.

## Build and tests

`npm run typecheck && npm run build` and `npm test` on `25b501c`: the build passes; 126 tests passed, 0 failed, 0 skipped.

## Acceptance criteria

Tests are in `tests/books.test.ts` (service), `tests/app.test.ts` (page) and `tests/database.test.ts` (database), in the
blocks "#11: duplicate books and editions". Their names start with the AC.

| AC   | Covered by                                                                                                                                                                       | Result |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| AC1  | page "AC1: shows the edition of an added book and empties all three fields", service "AC1: removes spaces around the edition", step 3                                            | Pass   |
| AC2  | page "AC2: shows no edition for a book added with …", service "AC2: adds a book with the edition … as one without" (both: empty, only spaces)                                    | Pass   |
| AC3  | service "AC3: refuses the same title and author, both without an edition", page "AC3: says that the book is already on the list", step 2                                         | Pass   |
| AC4  | service "AC4: refuses the same title, author and edition", page "AC4: keeps all three fields when the same edition is refused", steps 4 and 6                                    | Pass   |
| AC5  | page "AC5: lists another edition on top, each with its own edition", step 9                                                                                                      | Pass   |
| AC6  | service "AC6: adds an edition of a book that is listed without one" and "AC6: adds a book without an edition when only an edition of it is listed", step 3 (the first direction) | Pass   |
| AC7  | service "AC7: refuses a book that differs only in capital letters", step 4 (without accents)                                                                                     | Pass   |
| AC8  | service "AC8: refuses a listed book typed with extra spaces" and "AC8: refuses a book that is listed with extra spaces", step 4                                                  | Pass   |
| AC9  | service "AC9: refuses a book listed in … and typed in …" (both directions)                                                                                                       | Pass   |
| AC10 | service "AC10: adds a book with another …" (four cases)                                                                                                                          | Pass   |
| AC11 | page "AC11: refuses a read book with the edition … in the unread view" (with and without one), step 6                                                                            | Pass   |
| AC12 | service "AC12: refuses the older of two editions"                                                                                                                                | Pass   |
| AC13 | page "AC13: reports only the missing author and keeps the title and the edition", step 8                                                                                         | Pass   |
| AC14 | database "AC14: keeps the books of version 0.3.1, without an edition", step 1                                                                                                    | Pass   |
| AC15 | database "AC15: compares a new book with the books of version 0.3.1", steps 2 and 3                                                                                              | Pass   |
| AC16 | database "AC16: keeps the edition when the database is opened again", step 11                                                                                                    | Pass   |
| AC17 | page "AC17: shows HTML in an edition as text, in the list and in the form", steps 9 and 13                                                                                       | Pass   |
| AC18 | service "AC18: adds the edition … as another book" (`%`, `100_ new`, `*`)                                                                                                        | Pass   |
| AC19 | page "AC19: adds a book from a form without the edition field", step 10                                                                                                          | Pass   |
| AC20 | page "AC20: shows the edition of a book that is marked as read", step 5                                                                                                          | Pass   |
| AC21 | page "AC21: shows the unread view without the message after a refusal", step 7                                                                                                   | Pass   |
| —    | Quotes: page "refuses an edition with quotes again and shows it as typed", step 13                                                                                               | Pass   |
| —    | Sent twice: page "adds a book only once when it is sent twice at the same time", step 9                                                                                          | Pass   |
| —    | Old duplicates marked separately: service "AC14: marks only one of two equal books" (#3) and "AC14: gives each of two equal books its own date" (#17)                            | Pass   |

## Browser smoke test

Driven by Claude in a real browser (Chrome, through chrome-devtools). App: commit `25b501c`, started with the profile's
settings on port 5321, with throwaway data. Setup: a database made by version 0.3.1 with "Emma" by Jane Austen (read),
"Emma" by Jane Austen again (unread), and "Dracula" by Bram Stoker. **Control:** `main` without this change (`db0063e`),
port 5322, with a copy of that database.

| #   | Step                                                                                       | Expected (AC)                                                                                                                                          | Result                                                   |
| --- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| 1   | Start the new version with the database of 0.3.1 and open it                               | "Dracula", then both "Emma"; only the first added is read; no editions (AC14)                                                                          | Pass                                                     |
| 2   | Type "Emma" and "Jane Austen", press Enter                                                 | Status 400, the message, still 3 books, the form keeps the text (AC3, AC15)                                                                            | Pass. **Control fails:** "Emma" was added again, 4 books |
| 3   | Do what the message says: type "2nd edition" under "Edition (optional)", click "Add"       | Added on top with "2nd edition", the form is empty (AC1, AC6, AC15)                                                                                    | Pass                                                     |
| 4   | Add " EMMA" by "jane austen", edition "2ND Edition"                                        | Refused, the form keeps all three as typed (AC4, AC7, AC8)                                                                                             | Pass                                                     |
| 5   | Click "Mark as read" at the 2nd edition                                                    | It says "2nd edition" and "Read on 28 Dec 2026" (AC20)                                                                                                 | Pass                                                     |
| 6   | In "Unread books", add "Emma", "Jane Austen", "2nd edition"                                | Refused, still "Unread books", which doesn't list that edition (AC4, AC11)                                                                             | Pass                                                     |
| 7   | Open `/books?show=unread` again by its address                                             | "Unread books", no message, empty form, nothing added (AC21)                                                                                           | Pass                                                     |
| 8   | Add "Emma" without an author, edition `<b>3rd</b> "red"`                                   | Only "Please enter an author."; title and edition stay (AC13)                                                                                          | Pass                                                     |
| 9   | Type the author and double-click "Add"                                                     | Added once, on top, with the edition as plain text (AC5, AC17)                                                                                         | Pass                                                     |
| 10  | Send "Ulysses" by James Joyce without the edition field (curl)                             | Added, no edition (AC19)                                                                                                                               | Pass                                                     |
| 11  | Stop the app and start it again                                                            | All editions are still there (AC16)                                                                                                                    | Pass                                                     |
| 12  | Look at the page at 1000px and 390px, with a long title, author and edition marked as read | Wide: three fields and "Add" in one row. Narrow: fields below each other, no sideways scrolling. Nothing overlaps; the edition differs from the author | Pass                                                     |
| 13  | Add `<b>3rd</b> "red"` again                                                               | Refused, the form shows the same text (AC17)                                                                                                           | Pass                                                     |

## Findings

None.

## Notes

- Text was typed with real key presses. Steps 10 and the setup used curl.
- Of the 38 tests of #11, 33 were seen red before the code. The other five were seen failing in a scratch copy with the
  code broken on purpose, except one: service "AC2" with an empty edition was not seen red. The page test of the same case was.
- One older test was changed: "AC14: gives each of two equal books its own date" (#17) now puts its two books straight into
  the database, because adding the second one is refused.
- In step 9 the browser showed the list without a message. When both requests of a double click reach the app, the second
  one gets the refusal, as the spec says; the test covers that.
- AC9, AC10, AC12 and AC18 were checked by tests only.

Screenshot: [smoke-test.png](smoke-test.png) (step 13: the refusal, with editions in the list)
