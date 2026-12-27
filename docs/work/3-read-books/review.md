# Review: Mark books as read and see only the unread ones (#3)

PR: not opened yet
Reviewed: `28d50c5`

## Findings

| #   | Source                     | Finding                                                                                                                                      | Decision | Why / commit |
| --- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| 1   | `sdlc:code-reviewer` agent | Suggestion: `src/app.ts:51` also accepts other spellings of a number as the id, so `POST /books/0x1/read` marks book 1 instead of giving 404 |          |              |
| 2   | `sdlc:code-reviewer` agent | Suggestion: `verify.md`, step 12, leaves out that the older "Emma" was marked as unread first                                                |          |              |

## Notes

- The reviewer ran neither the build nor the tests, and judged the page from the code and the screenshot.
