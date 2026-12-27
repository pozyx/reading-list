# Process log

Open process ideas: something in the process that got in the way, or an idea to improve it, noticed during any work.
One dated line each, with where it was seen. Don't stop the work to fix it; `/sdlc:retro` handles the lines later and
moves each one to its record in `docs/retros/`. Fix it at once only if it blocks the work or is unsafe. A line a retro
finds too big for itself stays here, marked "needs its own design", until it gets one.

Format: `- <date>: <what happened or the idea> (<where: issue, PR, file>)`

## Open

- 2026-12-27: `/sdlc:review-work` step 4 could say that `gh pr create` must be a command of its own: the review gate refuses
  it when it is combined with `git push` (#5, PR #6)
