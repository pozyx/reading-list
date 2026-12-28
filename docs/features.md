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
[#17](work/17-read-date/spec.md) and [#11](work/11-duplicate-books/spec.md).

- **Two views:** "All books" shows every book, "Unread books" only those not marked as read. Links between the form and
  the list switch between them, and the page shows which one is current. The app opens with "All books".
- **Order:** the book added last is on top, in both views.
- **Number of books:** above the list, each view says how many books it shows: "12 books" in "All books", "3 unread books"
  in "Unread books". With nothing to show, there is no number.
- **What a book shows:** its title and author, its edition if it has one, "Read on" and the date if it's marked as read
  (only "Read" when no date is known), and a button to change that. The time it was added is stored, but not shown.
- **Nothing to show:** without any books, both views say "No books yet. Add the first one." When all books are read,
  "Unread books" says "No unread books."
- **No editing or removing:** after adding, only the read mark of a book can be changed.

## Read and unread

Shaped by [#3](work/3-read-books/spec.md) and [#17](work/17-read-date/spec.md).

- **Marking:** "Mark as read" and "Mark as unread" change one book, without a question to confirm it. The user stays in
  the view they were in, so a book marked as read in "Unread books" disappears from there.
- **New books** are unread.
- **The date:** the day on which the book was marked as read, by the clock and time zone of the computer the app runs on,
  for example "Read on 28 Dec 2026". The month is always one of Jan, Feb, Mar, Apr, May, Jun, Jul, Aug, Sep, Oct, Nov, Dec.
  Once set, the date stays, also when that time zone changes. The time of day isn't stored.
- **Marking as unread** removes the date. Marking the book as read again gives it the date of that day.
- **Marking again:** marking a book as read that is already read changes nothing, not even the date, and is no error.
  The same goes for unread.
- **A book that doesn't exist:** the answer is "Book not found." (status 404).
- **No date known:** a book marked as read before the app kept the date says only "Read".

## Adding a book

Shaped by [#5](work/5-reload-error/spec.md) and [#11](work/11-duplicate-books/spec.md).

- **Fields:** title and author, both required, and the edition, which is optional and in the user's own words, such as
  "2nd edition". Spaces around them are removed; an edition of only spaces counts as none.
- **After adding:** the page loads again in the same view, with the new book on top and an empty form.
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

## Data

- **Storage:** books are kept in one database file and are still there after a restart.
- **Updates:** at its start, the app brings an older database up to date by itself. Books from before the read mark existed
  are unread. Books marked as read before the app kept the date stay read, without a date. Books from before the edition
  existed have none; duplicates among them stay on the list.
