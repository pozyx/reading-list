# Features: what the app does now

Status: approved by Martin on 2026-12-27 (in chat)

The current behaviour of the app, one section per area, for the team: product owner, tester, developer, and Claude when
it writes a spec ("as today" starts here). Each section links to the work items that shaped it; their `spec.md` has the
acceptance criteria and the reasons. For how to _use_ the app, see the [user guide](user-guide.md).

Kept by the chain: a work item that changes behaviour updates this file on its own branch, and the review checks it.
When this file and the code disagree, that's a bug in one of them. One page for a small app; for a bigger one, a page
per area, linked from here.

Reading list is a small web app for the books someone wants to read. It has one page and one shared list, without
accounts or a login.

## The list

Shaped by [#3](work/3-read-books/spec.md), [#8](https://github.com/pozyx/reading-list/issues/8),
[#11](work/11-duplicate-books/spec.md) and [#21](work/21-edit-remove/spec.md).

- **Two views:** "All books" shows every book, "Unread books" only those not marked as read. Links between the form and
  the list switch between them, and the page shows which one is current. The app opens with "All books".
- **Order:** the book added last is on top, in both views.
- **Number of books:** above the list, each view says how many books it shows: "12 books" in "All books", "3 unread books"
  in "Unread books". With nothing to show, there is no number.
- **What a book shows:** its title and author, its edition if it has one, the word "Read" if it's marked as read, a
  button to change that, and the links "Edit" and "Remove". The time it was added is stored, but not shown.
- **On a narrow screen** (up to 30rem, a phone): the button and the links are below the book instead of next to it, so a
  long title has the full width.
- **Nothing to show:** without any books, both views say "No books yet. Add the first one." When all books are read,
  "Unread books" says "No unread books."

## Read and unread

Shaped by [#3](work/3-read-books/spec.md).

- **Marking:** "Mark as read" and "Mark as unread" change one book, without a question to confirm it. The user stays in
  the view they were in, so a book marked as read in "Unread books" disappears from there.
- **New books** are unread.
- **Marking again:** marking a book as read that is already read changes nothing and is no error. The same goes for unread.
- **A book that doesn't exist,** for example one removed in another tab: the answer is "Book not found." (status 404).
  The same goes for opening, saving and removing it on the pages "Edit" and "Remove", and for an id that isn't a number.
  A book added later never takes the place of a removed one.
- **Not recorded:** when a book was read.

## Adding a book

Shaped by [#5](work/5-reload-error/spec.md), [#11](work/11-duplicate-books/spec.md) and [#33](work/33-add-in-a-row/spec.md).

- **Fields:** title and author, both required, and the edition, which is optional and in the user's own words, such as
  "2nd edition". Spaces around them are removed; an edition of only spaces counts as none.
- **After adding:** the page loads again in the same view, with the new book on top and an empty form. The cursor is in
  "Title", so the next book can be typed at once. Only then: opening or reloading the list in any other way, and the
  page after an error, select no box (on a phone, the keyboard stays closed).
- **Missing title:** "Please enter a title." This also counts when the title is only spaces.
- **Missing author:** "Please enter an author." When both are missing, only the message about the title appears.
- **After an error:** nothing is saved, the form keeps what was typed, and the view stays the same.
- **Opening the address again after an error** (from the address bar): the list in the same view, without the message and
  with an empty form. Nothing is added or changed.
- **A book that is already on the list** is refused: "This book is already on your list. If yours is another edition, enter
  it under "Edition"." This is the case when a book on the list, read or unread, has the same title, author and edition.
  - Capital letters, extra spaces and how an accented letter is stored make no difference. A missing accent or other words
    do.
  - Two books without an edition count as the same edition. One with an edition and one without are different books.
  - A missing title or author is reported first.
- **HTML in a title, author or edition:** shown as plain text.

## Correcting a book

Shaped by [#21](work/21-edit-remove/spec.md).

- **"Edit"** at a book opens the page "Edit a book", with its title, author and edition in the same three boxes as the
  form for adding, the button "Save" and the link "Cancel". Opening it changes nothing. The browser tab says "Edit a
  book - Reading list" ([#28](https://github.com/pozyx/reading-list/issues/28)); on the list it says "Reading list".
- **The rules of adding apply:** spaces around the texts go, the same messages for a missing title or author, and a book
  can't be turned into one that is already on the list. It is compared with the **other** books, so changing only
  capital letters or spaces is saved. A book that stays the same book is always saved, also a duplicate from before #11.
- **After an error** (status 400): nothing is changed, the page shows the message and keeps what was typed. Opening its
  address again shows the book as stored, without the message.
- **What stays:** the read mark and the place of the book in the list.
- **Afterwards,** "Save" and "Cancel" lead back to the list in the view the user came from.

## Removing a book

Shaped by [#21](work/21-edit-remove/spec.md).

- **"Remove"** at a book opens the page "Remove this book?", which names the book by title, author and edition and says
  "This can't be undone." Opening it removes nothing. Only its button "Remove" removes the book; "Cancel" doesn't. The
  browser tab says "Remove this book? - Reading list" ([#28](https://github.com/pozyx/reading-list/issues/28)).
- **Afterwards,** both lead back to the list in the view the user came from. Without books left, it says "No books yet.
  Add the first one."
- **Not possible:** getting a removed book back, and removing several books at once. A removed book can be added again,
  as a new, unread book.

## Data

- **Storage:** books are kept in one database file and are still there after a restart.
- **Updates:** at its start, the app brings an older database up to date by itself. Books from before the read mark existed
  are unread. Books from before the edition existed have none; duplicates among them stay on the list.
  The dates on which books were read, which only version 0.4.0 kept, are deleted; those books stay read.
