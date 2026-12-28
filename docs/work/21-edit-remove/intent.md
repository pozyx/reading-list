# Intent: Correct or remove a book (#21)

Status: unattended, to be approved with the PR
Issue: [#21](https://github.com/pozyx/reading-list/issues/21)

## Problem

After a book is added, only its read mark can be changed. A typing mistake stays on the list for good, and so does a
book that was added by accident or is no longer wanted.

Split off from #20. Its intent, approved by Martin on 2026-12-28 (commit `ec17768`), already had this part; this intent
takes it over, without what belongs to other items or no longer exists: searching and sorting (#20), export and import,
and the date a book was read, which was dropped with #17.

## Who it's for

Someone who keeps their reading list in the app and wants it to be right: without typing mistakes and without books
they don't want.

## Success criteria

### Correcting

- The user can correct the title, author and edition of a book. Its read mark and its place in the order in which books
  were added stay the same.
- The rules are the same as for adding: title and author are required, and a book can't be turned into one that is
  already on the list. After an error nothing is changed, and what was typed is kept.
- A correction that changes only capital letters or spaces of the same book is possible.

### Removing

- The user can remove a book. The app asks first, naming the book, so that one wrong click removes nothing.
- A removed book can be added again later, as a new book.

### Both

- Afterwards the user is back at the list as they left it: in the same view ("All books" or "Unread books").
- A book that was removed in the meantime, for example in another browser tab, isn't changed or confused with another
  book; the user is told that it's not found.

### Unchanged

- Everything else works as it does now: both views show the same books, order and number, and adding and marking books
  follow the same rules.

## Out of scope

- Getting a removed book back (no undo, no bin), and removing several books at once.
- Changing when a book was added, or its place in the list.
- Searching and sorting (#20), export and import of the list.
- Recording when a book was read (dropped with #17).
- Correcting a book right inside the list, without a page of its own.
