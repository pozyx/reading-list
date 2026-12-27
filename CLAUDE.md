# Reading list

A small web app for the books you want to read. How to run and configure it: [README.md](README.md).

## Commands

- Type check and build: `npm run typecheck && npm run build` (the build alone doesn't check `tests/`)
- All tests: `npm test`
- One test file: `npm test -- tests/books.test.ts`; one test: `npm test -- -t "lists the newest book first"`
- Format: `npm run format`
- Run the app: `npm run dev`, then <http://localhost:3000>. `PORT` and `DATABASE_FILE` change the port and the database.

## Architecture

Express renders HTML on the server; there is no JavaScript in the browser. Books are kept in SQLite, through Node's built-in `node:sqlite`. A request goes through `src/app.ts` to `BookService`, which reads or writes the database; `src/page.ts` turns the result into HTML.

The business rules live in `src/books.ts`. It throws `InvalidBookError` with the message for the user, and `src/app.ts` shows that message with status 400.

- `src/server.ts`: the entry point; reads the environment variables and starts the server
- `src/app.ts`: the routes
- `src/books.ts`: the reading list and its rules
- `src/page.ts`: the HTML; everything a user typed goes through `escapeHtml`
- `src/database.ts`: opens the database and runs the migrations it hasn't seen yet
- `migrations/`: numbered SQL files, run in the order of their names. Add a new one; never change one that was released.
- `public/`: static files (the stylesheet)
- `tests/`: Vitest, one file per source file it tests; Supertest for the routes, `:memory:` databases where possible

## Releases

Users get a merge with the next version. The maintainer releases it by hand: raise `version` in `package.json`, merge that, then publish a GitHub release with a tag like `v0.2.0`. Users update their copy to that tag. No workflow does any of this.

## Process

Additions to the sdlc plugin (0.13.0). Each one can go once the plugin says the same.

- Open a PR in separate commands: push the branch, write the PR's text to a file, then run `gh pr create … --body-file <file>` on its own. The review gate refuses it when it is combined with anything else.
- `/sdlc:review-work`, step 6, solo mode only (not for unattended items): commit the finished `review.md`, but don't push it, and go straight to the merge approval (step 7), with a link to the local file. It is pushed together with the approval line, and the checks on that push must pass before the merge. A fix that has to be pushed takes it along earlier. On "continue", don't push it either when it is all that is unpushed: go on at step 7.
- Ask about Auto-fix only when a PR will stay open or others review it. Otherwise leave it off without asking.
