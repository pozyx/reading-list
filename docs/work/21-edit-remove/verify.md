# Verify: Correct or remove a book (#21)

Status: unattended, to be approved with the PR
Spec: [spec.md](spec.md), plan: [plan.md](plan.md). Verified on commit `d6dc194`, 2026-12-28.

## Build and tests

`npm run typecheck && npm run build` and `npm test` on `d6dc194`: the build passes; 140 tests passed, 0 failed, 0
skipped (106 from before, unchanged, and 34 new).

## Acceptance criteria

Tests are in `tests/books.test.ts` (service) and `tests/app.test.ts` (page), in the blocks "#21: correcting and removing
a book". Their names start with the AC.

| AC   | Covered by                                                                                                                     | Result |
| ---- | ------------------------------------------------------------------------------------------------------------------------------ | ------ |
| AC1  | page "AC1: opens Edit with the three values and saves a change, trimmed, in the same place", service AC1, steps 1, 3           | Pass   |
| AC2  | page "AC2: refuses … with the message and keeps what was typed" (three cases), service AC2, step 2                             | Pass   |
| AC3  | page "AC3: refuses a change into another book, then saves it with another edition", service AC3, step 5                        | Pass   |
| AC4  | page "AC4: saves a book with only its capital letters changed, and one without a change", service AC4                          | Pass   |
| AC5  | page "AC5: leads back to Unread books after Save and after Cancel", "AC5: keeps Unread books in Cancel after an error", step 4 | Pass   |
| AC6  | service "AC6: saves one of two equal books without a change, and with another edition"                                         | Pass   |
| AC7  | page "AC7: shows the stored book without the message when the address is opened again", step 6                                 | Pass   |
| AC8  | page "AC8: shows HTML and quotes in a title as text on Edit, Remove and after an error"                                        | Pass   |
| AC9  | page "AC9: saves an edition of only spaces as none", "AC9: saves a book from a form without the edition …", step 3             | Pass   |
| AC10 | page "AC10: asks first on Remove, and removes only with the button", service AC10, step 7                                      | Pass   |
| AC11 | page "AC11: leads back to Unread books after Cancel and after Remove", step 8                                                  | Pass   |
| AC12 | page "AC12: says there are no books after the last is removed, and adds it again as unread", service AC12, step 10             | Pass   |
| AC13 | service AC13                                                                                                                   | Pass   |
| AC14 | page "AC14: answers 404 for a book removed elsewhere, and leaves the book added since", service AC14, step 9                   | Pass   |
| AC15 | page "AC15: answers 404 for an id that is not a number", service AC15                                                          | Pass   |
| AC16 | page "AC16: still shows the list, the count, the add form and the mark buttons"; the 106 older tests, unchanged                | Pass   |
| AC17 | Browser only (the layout is CSS, which the tests can't see): step 12, with a control on the code before                        | Pass   |

## Browser smoke test

Driven by Claude in a real browser (Chrome, through chrome-devtools). App: the code of `d6dc194`, started from the
profile's `app` settings on port 5321, with a throwaway database in a new temp folder. Setup (curl): the three books of
the spec. **Control:** none: this is a new feature, and every step needs the new links or pages, which don't exist
without it.

| #   | Step                                                                                              | Expected (AC)                                                                                                                                                            | Result |
| --- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| 1   | Click "Edit" at "R.U.R."                                                                          | "Edit a book" with "R.U.R.", "Karel Čapek", "2nd edition" (AC1)                                                                                                          | Pass   |
| 2   | Empty the title (Ctrl+A, Backspace), press Enter                                                  | "Please enter a title.", author and edition kept (AC2)                                                                                                                   | Pass   |
| 3   | Type "RUR", empty the edition, click "Save"                                                       | List: "Dracula", "RUR" by Karel Čapek, no edition, "Read", "Emma" (AC1, AC9)                                                                                             | Pass   |
| 4   | In "Unread books", click "Edit" at "Emma"                                                         | Address and "Cancel" carry `?show=unread` (AC5)                                                                                                                          | Pass   |
| 5   | Type "DRACULA" and "bram stoker", press Enter                                                     | The message about a book already on the list, the boxes keep the typing (AC3)                                                                                            | Pass   |
| 6   | Open the address of the page again                                                                | "Emma", "Jane Austen", empty edition, no message (AC7)                                                                                                                   | Pass   |
| 7   | Open "Remove" of "Emma" in "Unread books"                                                         | "Remove this book?", "Emma", "Jane Austen", "This can't be undone." (AC10)                                                                                               | Pass   |
| 8   | Click "Remove"                                                                                    | Back in "Unread books": "No unread books." (AC11)                                                                                                                        | Pass   |
| 9   | In a second tab opened on "Edit" of "Emma" before step 8, click "Save"                            | "Book not found." (AC14)                                                                                                                                                 | Pass   |
| 10  | Add "Emma" by Jane Austen again, and a book with a long title, author and edition (curl)          | Added, unread, on top (AC12)                                                                                                                                             | Pass   |
| 11  | The list at 390px and 1000px, the pages "Edit" and "Remove" at 1000px                             | Nothing overlaps, no sideways scrolling, "Cancel" level with the button                                                                                                  | Pass   |
| 12  | The list at 390px (phone emulation) and 1000px, with a book with a long title, author and edition | 390px: the actions of each book below it, in one row, the book the full 358px of the list, no sideways scrolling; 1000px: the actions next to the book, as before (AC17) | Pass   |

## Findings

1. Step 11, first look: "Cancel" stood higher than the button next to it. Fixed in `d6dc194` (stylesheet only); seen
   level on the page "Remove" afterwards.

## Notes

- Text was typed with real key presses; boxes were emptied with Ctrl+A and Backspace. Setup and step 10 used curl.
- All 34 new tests were seen red before the code (commit `4663eb4`: 34 failed, 106 passed).
- Steps 1 to 10 ran on the code of `578f4ff`; `d6dc194` changes only the stylesheet, so they hold for it.
- Superseded by AC17: at 390px the three actions of a book used to take about half the width, so long titles wrapped
  into a narrow column. Martin asked on the PR to put them below the book; see step 12 and "Re-verification".
- AC4, AC6, AC8, AC13 and AC15 were checked by tests only.

Screenshots: [smoke-test.png](smoke-test.png) (the list at 1000px with the links "Edit" and "Remove"),
[smoke-test-390.png](smoke-test-390.png) (the list at 390px, the actions below each book)

## Re-verification

| Commit    | Date       | What changed                                                | Re-checked                                                                                                                                                                                                                                                                                                   |
| --------- | ---------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `98ccaa8` | 2026-12-28 | AC17, asked on the PR: the actions below the book at ≤30rem | Build passes, 140 tests pass. Step 12 in Chrome on port 5322, throwaway database. **Control** on `a7d9061` (stylesheet before): at 390px the long title's column was 124px of 358px, the actions beside it. After: 358px, actions below, one row. Steps 1 to 11 are unaffected: only the stylesheet changed. |
