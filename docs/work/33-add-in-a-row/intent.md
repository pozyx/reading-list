# Intent: Add several books in a row without clicking into Title (#33)

Status: unattended, to be approved with the PR
Issue: [#33](https://github.com/pozyx/reading-list/issues/33)

## Problem

When the user adds several books one after another, they have to click into "Title" again after each one before they
can type the next book. It slows down adding a batch of books, for example after a visit to a bookshop.

## Who it's for

Someone who adds several books in one go, on a computer or on a phone.

## Success criteria

- Right after a book was added, the cursor is in "Title", so the user can type the next book straight away, without
  clicking or tapping first.
- This works in both views, "All books" and "Unread books".
- As today: when the user just opens the list (from the address bar, a bookmark, the links "All books" and "Unread
  books", or by reloading the page), no box is selected, and on a phone the keyboard stays closed.
- As today: after marking a book as read or unread, saving or cancelling "Edit a book", and removing a book or
  cancelling that, no box is selected.
- As today: adding a book works the same otherwise: the new book is on top, the form is empty, and the user stays in the
  view they were in.

## Out of scope

- Where the cursor is after a failed add (a missing title or author, or a book already on the list): as today, no box is
  selected.
- The cursor on the pages "Edit a book" and "Remove this book?".
- Whether a phone opens its keyboard by itself after adding: some phones' browsers never do that for a page that has just
  loaded. The cursor is in "Title" there too, and one tap opens the keyboard.
- JavaScript in the browser, and any other change to the form.
