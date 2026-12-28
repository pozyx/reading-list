# Intent: Find, sort, correct, remove, export and import books (#20)

Status: approved by Martin on 2026-12-28 (in chat)
Issue: [#20](https://github.com/pozyx/reading-list/issues/20)

## Problem

A long list is hard to work with, and what is on it can't be changed:

- **Finding:** the list shows every book, the newest first, and the only way to make it shorter is "Unread books". Once
  there are many books, getting to one of them means scrolling and reading through the list.
- **Sorting:** the order is always the same. It doesn't help to see all books by one author together, to go through the
  titles alphabetically, or to see what was read last.
- **Correcting and removing:** after a book is added, only its read mark can be changed. A typing mistake stays for good,
  and so does a book that was added by accident or is no longer wanted.
- **Export and import:** the list exists only in the app's own database. There is no simple way to keep a copy, move the
  list to another computer, or add many books at once.

The issue describes only the first point. The others were added by Martin on 2026-12-28, who decided to keep them all in
this item instead of splitting them into issues of their own.

## Who it's for

Someone with a long reading list who:

- remembers only part of a book, such as a word from its title or its author, and wants to get to it: to mark it as
  read, or to check whether it's already on the list;
- wants to look through the list in another order;
- wants the list to be right: without mistakes and without books they don't want;
- wants a copy of the list outside the app, or has a list in a spreadsheet and wants it in the app.

## Success criteria

### Finding

- Knowing only part of a book's title, author or edition, the user gets to the book without reading through the list.
- Capital letters and accents don't matter: "capek" finds a book by "Karel Čapek".
- The user can look among the unread books only, or among all books. Switching between the two views keeps what they were
  looking for.
- It's clear that only the matching books are shown, how many there are, and how to get back to the whole list.
- When nothing matches, the page says so, and it can't be mistaken for an empty list.
- A book that was found can be marked as read or unread right there, and the user can go on with the same search.

### Sorting

- The user can sort the list by title, by author or by the date read, and go back to the order of today, the newest
  first. The page shows which order is current.
- Titles and authors go from A to Z. Capital letters make no difference, and accented letters are where a reader looks
  for them: "Čapek" is near "C", not after "Z".
- By date read, the book read last is on top. Books without a date come after all the others.
- Sorting works in both views and together with a search. Switching the view, searching, or changing a book keeps the
  order.

### Correcting and removing

- The user can correct the title, author and edition of a book. Its read mark, its date and its place in the order in
  which books were added stay the same.
- The rules are the same as for adding: title and author are required, and a book can't be turned into one that is
  already on the list. After an error nothing is changed, and what was typed is kept.
- The user can remove a book. The app asks first, naming the book, so that one wrong click removes nothing.
- Afterwards the user is back at the list as they left it: the same view, search and order.

### Export and import

- The user can save the whole list as one file, whatever view, search or order is on the page. It has everything the
  user sees about a book: title, author, edition, whether it's read, and the date.
- The file opens in a spreadsheet program such as Excel, with each book in a row of its own and accented letters intact.
- A file saved by the app, imported into an empty list, gives the same list: the same books, read marks, dates and order.
- A list prepared or changed in a spreadsheet can be imported too. Only title and author are required.
- Import only adds. Books already on the list stay as they are, and a book from the file with the same title, author and
  edition is skipped.
- After an import, the user sees how many books were added and how many were skipped.
- If something in the file is wrong, nothing is imported, and the message says what is wrong and in which row.

### Unchanged

- Everything else works as it does now: without a search or another order, both views show the same books, order and
  number as today, and adding a book follows the same rules. A missing accent still makes it a different book there.

## Out of scope

- Sorting by surname. An author is one text, so "Karel Čapek" is sorted under "K".
- Other orders, such as by edition, and turning an order around.
- Showing the list in parts (pages).
- Forgiving typing mistakes: "Capk" doesn't find "Čapek".
- Finding books by when they were added or read.
- Results that change while typing.
- Remembering a search or an order for the next time the app is opened.
- Changing the date a book was read by hand.
- Getting a removed book back, and removing several books at once.
- An import that replaces the list, or changes or removes books already on it.
- Files from other apps in their own layout, and automatic backups.
