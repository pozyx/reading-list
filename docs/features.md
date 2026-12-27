# Features: what the app does now

Status: draft

The current behaviour of the app, one section per area, for the team: product owner, tester, developer, and Claude when
it writes a spec ("as today" starts here). Each section links to the work items that shaped it; their `spec.md` has the
acceptance criteria and the reasons. For how to _use_ the app, see the [user guide](user-guide.md).

Kept by the chain: a work item that changes behaviour updates this file on its own branch, and the review checks it.
When this file and the code disagree, that's a bug in one of them. One page for a small app; for a bigger one, a page
per area, linked from here.

Reading list is a small web app for the books someone wants to read. It has one page and one shared list, without
accounts or a login.

## The list

- **Order:** the book added last is on top.
- **What a book shows:** its title and author. The time it was added is stored, but not shown.
- **Empty list:** the page says "No books yet. Add the first one."
- **No changes after adding:** a book can't be edited or removed.

## Adding a book

- **Fields:** title and author, both required. Spaces around them are removed.
- **After adding:** the page loads again with the new book on top and an empty form.
- **Missing title:** "Please enter a title." This also counts when the title is only spaces.
- **Missing author:** "Please enter an author." When both are missing, only the message about the title appears.
- **After an error:** nothing is saved, and the form keeps what was typed.
- **Duplicates:** the same book can be added more than once.
- **HTML in a title or author:** shown as plain text.

## Data

- **Storage:** books are kept in one database file and are still there after a restart.
- **Updates:** at its start, the app brings an older database up to date by itself.
