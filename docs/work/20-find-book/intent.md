# Intent: Find a book in a long list (#20)

Status: approved by Martin on 2026-12-28 (in chat)
Issue: [#20](https://github.com/pozyx/reading-list/issues/20)

## Problem

The list shows every book, the newest first, and the only way to make it shorter is "Unread books". Once there are many
books, getting to one of them means scrolling and reading through the list.

## Who it's for

Someone with a long reading list who remembers only part of a book, such as a word from its title or its author, and
wants to get to it: to mark it as read, or to check whether it's already on the list.

## Success criteria

- Knowing only part of a book's title, author or edition, the user gets to the book without reading through the list.
- Capital letters and accents don't matter: "capek" finds a book by "Karel Čapek".
- The user can look among the unread books only, or among all books. Switching between the two views keeps what they were
  looking for.
- It's clear that only the matching books are shown, how many there are, and how to get back to the whole list.
- When nothing matches, the page says so, and it can't be mistaken for an empty list.
- A book that was found can be marked as read or unread right there, and the user can go on with the same search.
- Everything else works as it does now: without a search, both views show the same books, order and number as today, and
  adding a book follows the same rules. A missing accent still makes it a different book there.

## Out of scope

- Correcting and removing books: [#21](https://github.com/pozyx/reading-list/issues/21).
- Other orders, such as by author or title: [#22](https://github.com/pozyx/reading-list/issues/22). Found books are in the
  same order as today, the newest first.
- Export and import: [#23](https://github.com/pozyx/reading-list/issues/23).
- Showing the list in parts (pages).
- Forgiving typing mistakes: "Capk" doesn't find "Čapek".
- Finding books by when they were added or read.
- Results that change while typing.
- Remembering a search for the next time the app is opened.
