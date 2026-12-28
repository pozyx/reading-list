# Review: Show when a book was read (#17)

PR: not opened yet
Reviewed: `3918430`

## Findings

Martin decided on findings 1 and 2 on 2026-12-28.

| #   | Source                     | Finding                                                                                                                                                                                                   | Decision | Why / commit                                                                  |
| --- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------- |
| 1   | `sdlc:code-reviewer` agent | Docs: `docs/features.md`, "The list", says that a read book shows "Read on" and the date. A book read before the update shows only "Read", as "Read and unread" says. "Shaped by" of "The list" lacks #17 | Fixed    | `8f14a12`, docs only                                                          |
| 2   | `sdlc:code-reviewer` agent | Suggestion: `setRead` in `src/books.ts` reads the clock directly instead of getting it passed in                                                                                                          | Waived   | Chosen in the approved plan; `add` does the same, and the tests set the clock |

## Notes

- The reviewer read all changed files, but ran neither the build nor the tests, and didn't repeat the browser steps.
