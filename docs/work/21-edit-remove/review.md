# Review: Correct or remove a book (#21)

PR: not opened yet
Reviewed: `9473591`
Merge approval: on GitHub, 1 required, requested from pozyx on 2026-12-28

## Findings

Unattended run: the decisions below were taken by Claude and are open to change on the PR.

| #   | Source                     | Finding                                                                                                                | Decision | Why / commit                                                                                                                |
| --- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------- |
| 1   | Verify                     | "Cancel" stood higher than the button next to it                                                                       | Fixed    | `d6dc194`, stylesheet only                                                                                                  |
| 2   | `sdlc:code-reviewer` agent | Suggestion: `docs/features.md`, "The list": "#8 and #11 and #21", a doubled "and"                                      | Fixed    | Docs only, in the commit of this file                                                                                       |
| 3   | `sdlc:code-reviewer` agent | Suggestion: `verify.md` points to "the review's waived suggestions", but there was no `review.md` yet                  | Fixed    | This file lists it, as row 4                                                                                                |
| 4   | Verify                     | Suggestion: at 390px the three actions of a book take about half the width, so a long title wraps into a narrow column | Waived   | Readable, nothing overlaps or scrolls sideways; putting the actions below the book on a phone is a separate layout decision |

## Notes

- The reviewer read all changed files, but ran neither the build nor the tests, and didn't repeat the browser steps.
- The intent and spec were taken over from the approved #20 spec (commit `ec17768`), without search, sort and the read
  date, which was dropped with #17.
- One rule needed more than #20's spec said: a duplicate from before #11 can be saved unchanged although an equal book
  is on the list. The code allows a save whenever the book stays the same book, by the duplicate comparison.
