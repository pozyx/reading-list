# Review: Mark books as read and see only the unread ones (#3)

PR: [#4](https://github.com/pozyx/reading-list/pull/4)
Reviewed: `28d50c5`
Approved for merge by Martin on 2026-12-27 (in chat)

## Findings

Martin agreed to the decisions on findings 1 and 2 on 2026-12-27 (in chat).

| #   | Source                     | Finding                                                                                                                                      | Decision | Why / commit                                                                               |
| --- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------ |
| 1   | `sdlc:code-reviewer` agent | Suggestion: `src/app.ts:51` also accepts other spellings of a number as the id, so `POST /books/0x1/read` marks book 1 instead of giving 404 | Waived   | The page never sends such an id, and it only marks a book that exists, which can be undone |
| 2   | `sdlc:code-reviewer` agent | Suggestion: `verify.md`, step 12, leaves out that the older "Emma" was marked as unread first                                                | Fixed    | `068ca0d`, only the document changed                                                       |
| —   | CI `build-and-test`        | Pass on `470e134` (2026-12-27T10:04:49Z)                                                                                                     | —        |                                                                                            |
| —   | `claude-review`            | Pass on `470e134` (2026-12-27T10:05:51Z), PR comment: "No issues found. Checked for bugs and CLAUDE.md compliance."                          | —        | It really ran                                                                              |

## Notes

- The reviewer ran neither the build nor the tests, and judged the page from the code and the screenshot.
