# Intent: Mark books as read and see only the unread ones (#3)

Status: approved by Martin on 2026-12-27 (in chat)
Issue: [#3](https://github.com/pozyx/reading-list/issues/3)

## Problem

The reading list shows every book ever added, and a book can't be changed once it's there. After finishing a book, there
is no way to record that. The books still to read get lost among the ones already finished, and the longer the list
grows, the harder it is to pick the next one.

## Who it's for

Someone who keeps their books in the app, at two moments: when they have just finished a book, and when they are
choosing what to read next.

## Success criteria

- A book on the list can be marked as read.
- A book marked as read can be marked as unread again, so a mistake can be put right.
- When all books are shown, it's clear which ones are read.
- The user can choose to see only the unread books, and go back to seeing all of them.
- When only unread books are shown and there are none, the page says so, and doesn't claim that the list is empty when it
  isn't.
- Whether a book is read is still known after a restart of the app.
- After an update, all books from before are still there, and count as unread.
- As today: opening the app shows all books, the book added last is on top in either view, and adding a book works the
  same way. A new book is unread.

## Out of scope

- Recording or showing when a book was read.
- A view with only the read books.
- Other states, such as "reading now" or "gave up".
- Editing or removing a book.
- Marking several books at once.
- Remembering the chosen view for the next visit: the app always opens with all books.
- Separate read marks per person: there is still one shared list, without accounts.
