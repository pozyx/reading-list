# Intent: No error when the page is opened again after a failed add (#5)

Status: approved by Martin on 2026-12-27 (in chat)
Issue: [#5](https://github.com/pozyx/reading-list/issues/5)

## Problem

When a book is added without a title or an author, the page says what is missing. If the user then clicks into the
address bar and presses Enter, they get a bare "Cannot GET /books" instead of their reading list. It looks as if the app
is broken, and nothing on that page leads back to the list.

## Who it's for

Someone who tried to add a book, got the message about a missing title or author, and wants to start afresh by opening
the page again from the address bar.

## Success criteria

- After a failed add, opening the address in the address bar again shows the reading list, not an error.
- The page then starts afresh: no message about a missing title or author, and nothing filled in from the failed try.
- The user stays in the view they were in: after a failed add in "Unread books", opening the address again shows only the
  unread books; after one in "All books", it shows all books.
- This works the same whether the title, the author or both were missing.
- Opening the page again this way adds no book and changes none.
- As today: right after a failed add, the page says what is missing, keeps what was typed and stays in the same view.
- As today: adding a complete book works the same way.

## Out of scope

- Remembering the view in any other case: opening the app itself still always shows all books.
- The browser's own reload (F5) after a failed add: the browser offers to send the form again, and the same message
  appears.
- The "Book not found." page after marking a book that doesn't exist: opening its address again still gives an error.
- A friendlier page for other addresses that don't exist.
- Changing the messages or the rules for adding a book.
