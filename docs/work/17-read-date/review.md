# Review: Show when a book was read (#17)

PR: not opened yet
Reviewed: `3918430`

## Findings

| #   | Source                     | Finding                                                                                                                                                                                                   | Decision | Why / commit |
| --- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------ |
| 1   | `sdlc:code-reviewer` agent | Docs: `docs/features.md`, "The list", says that a read book shows "Read on" and the date. A book read before the update shows only "Read", as "Read and unread" says. "Shaped by" of "The list" lacks #17 | Open     |              |
| 2   | `sdlc:code-reviewer` agent | Suggestion: `setRead` in `src/books.ts` reads the clock directly instead of getting it passed in                                                                                                          | Open     |              |

## Notes

- The reviewer read all changed files, but ran neither the build nor the tests, and didn't repeat the browser steps.
