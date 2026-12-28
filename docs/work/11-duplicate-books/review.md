# Review: Refuse duplicate books, but allow other editions (#11)

PR: not opened yet
Reviewed: `b9e6822`

## Findings

Martin decided on finding 1 on 2026-12-28.

| #   | Source                     | Finding                                                                                                                                                                       | Decision | Why / commit         |
| --- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | -------------------- |
| 1   | `sdlc:code-reviewer` agent | Docs: `docs/user-guide.md`, "Add a book", says "Each book can be on the list only once." Several editions of a book can be listed, and duplicates from before the update stay | Fixed    | `0135c2e`, docs only |

## Notes

- The reviewer read all changed files, but ran neither the build nor the tests, and didn't repeat the browser steps.
- The first try (0.3.0) was undone because it refused other editions. This one was built anew, with the edition.
