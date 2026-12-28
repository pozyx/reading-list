# Review: Refuse duplicate books, but allow other editions (#11)

PR: [#19](https://github.com/pozyx/reading-list/pull/19)
Reviewed: `b9e6822`
Approved for merge by Martin on 2026-12-28 (in chat)

## Findings

Martin decided on finding 1 on 2026-12-28.

| #   | Source                     | Finding                                                                                                                                                                       | Decision | Why / commit         |
| --- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | -------------------- |
| 1   | `sdlc:code-reviewer` agent | Docs: `docs/user-guide.md`, "Add a book", says "Each book can be on the list only once." Several editions of a book can be listed, and duplicates from before the update stay | Fixed    | `0135c2e`, docs only |
| —   | CI `build-and-test`        | Pass on `bfe5687` (2026-12-28T14:08:22Z)                                                                                                                                      | —        |                      |
| —   | `claude-review`            | Pass on `bfe5687` (2026-12-28T14:09:40Z), PR comment: "No new issues found. Checked for bugs and CLAUDE.md compliance."                                                       | —        | It really ran        |

## Notes

- The reviewer read all changed files, but ran neither the build nor the tests, and didn't repeat the browser steps.
- The first try (0.3.0) was undone because it refused other editions. This one was built anew, with the edition.
- The item was paused after its tests were written. #17 was merged meanwhile, with a test that added the same book twice, so the
  plan was changed and approved again before the build went on.
