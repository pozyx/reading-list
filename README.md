# Reading list

> [!NOTE]
> **This is a test project, not a real product.** It was made only to try out the [AI SDLC plugin](https://github.com/pozyx/ai-sdlc-plugin) for Claude Code: its normal way of working, and all its special cases. Claude wrote the code.
> The app is small and simple on purpose, nobody uses it, and it isn't developed further.

A small web app for the books you want to read. You add a book with its title and author, and the newest one is on top.

## Run it

Needs [Node.js](https://nodejs.org) 24 or newer.

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>. The books are kept in `reading-list.db` in this folder.

| Variable        | What it sets               | Default           |
| --------------- | -------------------------- | ----------------- |
| `PORT`          | The port of the web server | `3000`            |
| `DATABASE_FILE` | The database file          | `reading-list.db` |

## Work on it

```bash
npm run typecheck
npm test
npm run build
npm run format
```

- `src/books.ts` holds the rules, `src/page.ts` the HTML, `src/app.ts` the routes, `src/database.ts` the database.
- To change the database, add a file to `migrations/` with the next number. The app runs it at its next start. Don't change a migration that was already released.
