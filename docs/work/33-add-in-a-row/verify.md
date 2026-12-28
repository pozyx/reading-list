# Verify: Add several books in a row without clicking into Title (#33)

Status: unattended, to be approved with the PR
Spec: [spec.md](spec.md), plan: [plan.md](plan.md). Verified on commit `85142dd`, 2026-12-28.

## Build and tests

`npm run typecheck && npm run build` and `npm test` on `85142dd`: the build passes; 158 tests passed, 0 failed, 0 skipped.
The 9 tests for the new behaviour were committed red first (`2c4eb1e`): each failed because the title box had no
`autofocus`. The other #33 tests guard today's behaviour and were green before the code too.

## Acceptance criteria

All tests are in `tests/app.test.ts`, in "#33: adding several books in a row". "Selected" in a test means `autofocus`;
in the browser it means `document.activeElement`.

| AC   | Covered by                                                                                                                                | Result |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| AC1  | "AC1: puts the cursor in Title after adding, with the new book on top and an empty form", step 2                                          | Pass   |
| AC2  | "AC2: puts the cursor in Title after adding in the unread view, which stays", step 5                                                      | Pass   |
| AC3  | "AC3: puts the cursor in Title after each of two adds in a row", step 2 (three in a row)                                                  | Pass   |
| AC4  | "AC4: selects no box when %s is opened" (`/`, `/?show=unread`), steps 1 and 4                                                             | Pass   |
| AC5  | "AC5: selects no box when the page is reloaded after adding, and adds nothing again", step 3                                              | Pass   |
| AC6  | "AC6: selects no box after marking a book, after the other view and after saving a book", "AC6: … a mark that comes after an add", step 6 | Pass   |
| AC7  | "AC7: selects no box after marking, cancelling an edit and removing, without an add before", step 7                                       | Pass   |
| AC8  | "AC8: selects no box after a refused add and keeps the title, then selects Title after a good one", steps 4-5                             | Pass   |
| AC9  | "AC9: selects no box when the book is already on the list"                                                                                | Pass   |
| AC10 | "AC10: puts the cursor in Title after the first book on an empty list", step 2 (first book "Emma")                                        | Pass   |
| AC11 | "AC11: redirects to / after adding, and selects no box on Edit and Remove afterwards", step 2 (address `/`)                               | Pass   |
| —    | Old form without the view: "puts the cursor in Title after an add from a form without the view"                                           | Pass   |
| —    | Another browser opening the list after someone's add: "selects no box for another browser that opens the list after an add"               | Pass   |

## Browser smoke test

Driven by Claude in a real browser (Chrome, through the chrome-devtools tools, an isolated browser context). App: commit
`85142dd`, started with `start_app.py 1` (the profile's `app`) on port 5301, with an empty throwaway database. Focus was
read with `document.activeElement` after every page load; text was typed with key events, not filled.

| Step | What was done                                                                                                                                           | Seen                                                                                              | Result |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------ |
| 1    | Open `/` on the empty list                                                                                                                              | Focus on `BODY`, no box selected                                                                  | Pass   |
| 2    | Click into Title once; type "Emma", Tab, "Jane Austen", Enter; then, without clicking, "Dracula"/"Bram Stoker" and "Ulysses"/"James Joyce" the same way | After each add: focus in Title, address `/`; list Ulysses, Dracula, Emma                          | Pass   |
| 3    | Reload the page                                                                                                                                         | Focus on `BODY`; still three books, none twice                                                    | Pass   |
| 4    | Open `/?show=unread`, focus Title, type "Ulysses", Enter (no author)                                                                                    | Before: focus on `BODY`. After: "Please enter an author.", Title keeps "Ulysses", focus on `BODY` | Pass   |
| 5    | Type "Middlemarch", Tab, "George Eliot", Enter                                                                                                          | "Unread books" current, Middlemarch on top, focus in Title                                        | Pass   |
| 6    | Right after that, click "Mark as read" at Emma                                                                                                          | Emma gone from "Unread books", focus on `BODY`                                                    | Pass   |
| 7    | Open "Edit a book" for Dracula, click "Cancel"                                                                                                          | No box selected on the edit page, nor on the list after it                                        | Pass   |
| 8    | Window 390px wide: add "Persuasion" by Jane Austen                                                                                                      | Persuasion on top, focus in Title                                                                 | Pass   |

Screenshot after step 2: [smoke-test.png](smoke-test.png) (the cursor in Title, three books).

## Notes

- **Phone keyboard: not checked.** Only a phone shows whether its keyboard opens by itself after adding; some phone
  browsers (iOS Safari in particular) don't open it for a page that has just loaded, though the cursor is in Title. The
  intent leaves this out of scope. To check: on a phone, add a book and see where the cursor is.
- **No control instance:** this is a new feature, not a bug fix; the red tests at `2c4eb1e` show that the page had no
  `autofocus` before.
- A browser that refuses cookies gets no selected box after adding (as before); not tested.
