# Review: Show when a book was read (#17)

PR: [#18](https://github.com/pozyx/reading-list/pull/18)
Undone on 2026-12-28: the app should not keep when someone read a book
Reviewed: `3918430`
Approved for merge by Martin on 2026-12-28 (in chat)

## Findings

Martin decided on findings 1 and 2 on 2026-12-28.

| #   | Source                     | Finding                                                                                                                                                                                                   | Decision | Why / commit                                                                  |
| --- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------- |
| 1   | `sdlc:code-reviewer` agent | Docs: `docs/features.md`, "The list", says that a read book shows "Read on" and the date. A book read before the update shows only "Read", as "Read and unread" says. "Shaped by" of "The list" lacks #17 | Fixed    | `8f14a12`, docs only                                                          |
| 2   | `sdlc:code-reviewer` agent | Suggestion: `setRead` in `src/books.ts` reads the clock directly instead of getting it passed in                                                                                                          | Waived   | Chosen in the approved plan; `add` does the same, and the tests set the clock |
| —   | CI `build-and-test`        | Pass on `4284782` (2026-12-28T13:47:58Z)                                                                                                                                                                  | —        |                                                                               |
| —   | `claude-review`            | Pass on `4284782` (2026-12-28T13:49:28Z), PR comment: "No issues found. Checked for bugs and CLAUDE.md compliance."                                                                                       | —        | It really ran                                                                 |

## Notes

- The reviewer read all changed files, but ran neither the build nor the tests, and didn't repeat the browser steps.
- The change looked small at first, but it stores new data, so it went the full way.
- #11 is paused on its own branch and changes the same places. When it goes on, `main` has to be merged into it.
