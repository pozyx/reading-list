# Verify: No error when the page is opened again after a failed add (#5)

Status: approved by Martin on 2026-12-27 (in chat)
Spec: [spec.md](spec.md), plan: [plan.md](plan.md). Verified on commit `528fc49`, 2026-12-27.

## Build and tests

`npm run typecheck && npm run build` and `npm test` on `528fc49`: the build passes; 59 tests passed, 0 failed, 0 skipped.

## Acceptance criteria

All tests are in `tests/app.test.ts`, in "#5: opening the page again after a failed add", unless the row says otherwise.

| AC   | Covered by                                                                                                | Result |
| ---- | --------------------------------------------------------------------------------------------------------- | ------ |
| AC1  | "AC1: shows the list again, newest book first", step 2                                                    | Pass   |
| AC2  | "AC2: shows no message and an empty form", step 2                                                         | Pass   |
| AC3  | "AC3: shows the list after a failed add without …" (the title, the author, both fields), steps 2, 8 and 9 | Pass   |
| AC4  | "AC4: stays in the view of …" (both views), steps 2 and 5                                                 | Pass   |
| AC5  | "AC5: adds and changes no book when opened three times", step 9                                           | Pass   |
| AC6  | "AC6: says there are no books yet after a failed add at …" (both views), step 10 (unread view)            | Pass   |
| AC7  | "AC7: redirects to the address of the link to …" (both views), steps 2, 3 and 5                           | Pass   |
| AC8  | "AC12: keeps the unread view when the input is refused" (from #3), step 4                                 | Pass   |
| AC9  | "AC9: adds a book from the page that was opened again", steps 7 and 11                                    | Pass   |
| AC10 | "AC10: stays in the unread view after two failed adds", step 5                                            | Pass   |
| AC11 | 'AC11: says "No unread books." when every book is read', step 8                                           | Pass   |
| AC12 | "AC12: opens the app with all books afterwards", step 6                                                   | Pass   |
| —    | Only spaces typed: "shows the list after a failed add with only spaces" (both fields), step 5 (title)     | Pass   |
| —    | No failed add before it: "redirects … to … without a failed add" (no view, unread, unknown view), step 7  | Pass   |

## Browser smoke test

Driven by Claude in a real browser (Chrome, through the chrome-devtools tools). App: commit `528fc49`, started from the
profile's `app` settings on port 5301, with throwaway data (never the user's own). Setup: "Emma" (read), then "Dracula"
(unread). Step 10 used an empty database on port 5303.

**Control:** the commit before the fix (`da672ad`), port 5302, its own data with the same two books.

"Open the address again" means: load the address that is in the address bar, as a new visit (see Notes).

| #   | Step                                                                                                 | Expected (AC)                                                                                                                                                       | Result                                                                             |
| --- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 1   | In "All books", type the title "Ulysses" and press Enter                                             | "Please enter an author.", "Ulysses" kept, both books listed; the address is `/books`                                                                               | Pass                                                                               |
| 2   | Open the address again                                                                               | "Dracula", then "Emma"; "All books"; no message, empty form; the address is `/` (AC1, AC2, AC3, AC4, AC7)                                                           | Pass. **Control fails:** "Cannot GET /books"                                       |
| 3   | Reload the page                                                                                      | The same view; the reload was a plain GET, so nothing is sent again (AC7)                                                                                           | Pass                                                                               |
| 4   | Click "Unread books", type the title "Ulysses" and press Enter                                       | "Please enter an author.", "Ulysses" kept, only "Dracula" listed; the address is `/books?show=unread` (AC8)                                                         | Pass                                                                               |
| 5   | Replace the title with spaces and press Enter; open the address again; reload                        | First "Please enter a title.", then "Unread books" with only "Dracula", no message, empty form, address `/?show=unread`; the reload is a plain GET (AC4, AC7, AC10) | Pass. **Control fails:** after a failed add in "Unread books", "Cannot GET /books" |
| 6   | Open the app at its normal address                                                                   | "All books" with both books (AC12)                                                                                                                                  | Pass                                                                               |
| 7   | Open `/books?show=unread` directly, then add "Ulysses" by James Joyce                                | "Unread books"; "Ulysses" on top, once, empty form (AC9)                                                                                                            | Pass                                                                               |
| 8   | Mark both unread books as read; type only an author and press Enter; open the address again          | "Please enter a title.", then "No unread books." and an empty form (AC3, AC11)                                                                                      | Pass                                                                               |
| 9   | Mark "Dracula" as unread in "All books"; press Enter in the empty form; open the address three times | "Please enter a title.", then the same three books with the same read marks, no message (AC3, AC5)                                                                  | Pass                                                                               |
| 10  | With an empty database, press Enter in the empty form in "Unread books"; open the address again      | "No books yet. Add the first one." in "Unread books" (AC6)                                                                                                          | Pass                                                                               |
| 11  | At 390px wide, open `/books`, then add "Persuasion" by Jane Austen                                   | "All books" with "Persuasion" on top, once, empty form; no sideways scrolling (AC9)                                                                                 | Pass                                                                               |

## Findings

None.

## Notes

- **The address bar itself wasn't used:** the browser tool can't click into it. It loaded the same address as a new visit
  instead. On the code before the fix this gives the same "Cannot GET /books" as in the issue.
- "The browser doesn't ask to send anything" (AC7) is taken from the requests: after the redirect, the reload was a GET.
- Text was typed as key presses. The fields and the mark buttons were mostly focused by a script, not clicked.
- **AC8 was green before the change,** as planned: it guards what already worked.
- **The new tests were red before the code** (`180e39d`), all because `GET /books` didn't exist. To see that they also
  catch a lost view, the view was left out of the add form's address in a scratch copy: seven tests failed, among them
  AC4, AC7, AC10 and AC11 of #5, and AC11 and AC12 of #3.

Screenshot: [smoke-test.png](smoke-test.png) ("Unread books" after opening the address again and reloading, step 5)
