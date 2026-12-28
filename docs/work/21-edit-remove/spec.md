# Spec: Correct or remove a book (#21)

Status: unattended, to be approved with the PR
Intent: [intent.md](intent.md)

Taken over from the approved spec of #20 (commit `ec17768`), sections "Correcting" and "Removing" and their ACs 19 to 29,
without the search, the order and the read date, which this app doesn't have.

## Behaviour

### Correcting

Each book in the list has a link "Edit", next to its button "Mark as read" or "Mark as unread". It opens a page "Edit a
book" with the title, author and edition of the book in three boxes, labelled as in the form for adding ("Title",
"Author", "Edition (optional)"), and with the button "Save" and the link "Cancel".

- "Save" changes the book and leads back to the list. "Cancel" leads back without a change.
- The rules and messages are those of adding a book: spaces around the texts are removed, "Please enter a title.",
  "Please enter an author." (when both are missing, only the one about the title), and "This book is already on your
  list. If yours is another edition, enter it under "Edition"." A book is compared with the **other** books, so changing
  only capital letters or spaces of the same book is saved, and so is a book saved without a change.
- After an error (status 400) the page "Edit a book" is shown again with the message, the boxes keep what was typed, and
  nothing is changed.
- The read mark and the place of the book in the list stay as they were.

### Removing

Each book has a link "Remove". It opens a page "Remove this book?" that names the book by title, author and edition
(when it has one), says "This can't be undone.", and has the button "Remove" and the link "Cancel". Only the button
"Remove" on that page removes the book. Both lead back to the list.

### On a narrow screen

On a screen up to 30rem wide (a phone, 480px), the actions of a book ("Mark as read" or "Mark as unread", "Edit",
"Remove") are below its title, author and edition, so a long title has the full width. On a wider screen they stay next
to it. Added on the PR, at Martin's request.

### Back to the list

After "Save", "Remove" or "Cancel", the user is back in the view they came from: "All books" or "Unread books".

## Edge cases

- **A book removed in the meantime** (in another tab, say): opening its page "Edit" or "Remove", saving it, removing it,
  or marking it as read or unread answers "Book not found." (status 404). A book added later never takes its place,
  also not on a page that was left open.
- **An address with an id that isn't a number** answers "Book not found." (status 404), as marking does today.
- **Opening the address of "Edit" or "Remove"** changes nothing. After an error on "Edit", opening the address in the
  address bar again shows the page "Edit a book" with the book as it is on the list, without the message.
- **Duplicates from before #11** stay. One of them can be saved without a change, and corrected into another edition.
  Removing one of them leaves the other.
- **A removed book** can be added again, as a new, unread book on top of the list.
- **The last book removed:** both views say "No books yet. Add the first one."
- **Marking a corrected book in "Unread books" as read:** it disappears from there, as today.
- **An edition of only spaces** counts as none, also when correcting.
- **Capital letters, extra spaces and accents** are compared as when adding: "Karel Capek" is another author than
  "Karel Čapek", and a book can be corrected into that.
- **HTML and quotes** in a book, on the pages "Edit" and "Remove" and in the boxes after an error, are shown as plain
  text.
- **A form sent without the edition** (a page left open during an update) saves the book without an edition, as adding
  does.

## Acceptance criteria

"The three books" are, added in this order: "Emma" by Jane Austen, unread; "R.U.R." by Karel Čapek with the edition "2nd
edition", read; "Dracula" by Bram Stoker, read. The list shows them as "Dracula", "R.U.R.", "Emma".

### Correcting

1. **AC1:** Given the three books, when the user clicks "Edit" at "R.U.R.", then the page "Edit a book" has "R.U.R.",
   "Karel Čapek" and "2nd edition" in its boxes. When they save the title "RUR", the author " K. Čapek " and an empty
   edition, then the list shows "RUR" by "K. Čapek" without an edition, still marked "Read", and still between "Dracula"
   and "Emma".
2. **AC2:** Given the page "Edit" of "Emma", when the user empties the title, types the author "J. Austen" and saves,
   then the page says "Please enter a title." (status 400), the author box still has "J. Austen", and "Emma" by Jane
   Austen on the list is unchanged. The same holds for an author of only spaces with "Please enter an author.", and when
   both are empty, only the message about the title is shown.
3. **AC3:** Given the three books, when the user changes "Emma" by Jane Austen to "DRACULA" by "bram stoker", then the
   page says "This book is already on your list. If yours is another edition, enter it under "Edition"." (status 400),
   the boxes keep "DRACULA" and "bram stoker", and "Emma" is unchanged. When they add the edition "2nd edition", then
   it's saved.
4. **AC4:** Given "emma" by Jane Austen, when the user changes the title to "Emma", then it's saved. The same holds when
   nothing is changed.
5. **AC5:** Given the three books in "Unread books", when the user clicks "Edit" at "Emma" and then "Save" or "Cancel",
   then they are back in "Unread books". After "Cancel", "Emma" is unchanged.
6. **AC6:** Given "Emma" by Jane Austen is on the list twice, from before duplicates were refused, when the user saves
   the newer one without a change, then there is no error. When they give it the edition "2nd edition", then it's saved,
   and the other one is unchanged.
7. **AC7:** Given the page "Edit" of "Emma" after "Please enter a title.", when the user opens the address in the address
   bar again, then the page "Edit a book" shows "Emma", "Jane Austen" and an empty edition, without the message.
8. **AC8:** Given a book with the title `<b>Emma</b> "1"`, when the user opens "Edit" or "Remove" at it, then the title is
   shown as that text, also in the box after an error.
9. **AC9:** Given the three books, when the user saves "R.U.R." with the edition " ", or from a form without the
   edition, then "R.U.R." has no edition.

### Removing

10. **AC10:** Given the three books, when the user clicks "Remove" at "R.U.R.", then a page "Remove this book?" shows
    "R.U.R.", "Karel Čapek", "2nd edition" and "This can't be undone.", and the book is still on the list. When they
    click "Remove" there, then the list shows "Dracula" and "Emma" with "2 books".
11. **AC11:** Given the three books in "Unread books", when the user clicks "Remove" at "Emma" and then "Cancel", then
    they are back in "Unread books" and "Emma" is still there. When they click "Remove" and "Remove", then they are back
    in "Unread books", which says "No unread books."
12. **AC12:** Given "Emma" is the only book, when the user removes it, then the page says "No books yet. Add the first
    one." When they add "Emma" by Jane Austen again, then it's added and unread.
13. **AC13:** Given "Emma" by Jane Austen is on the list twice, from before duplicates were refused, when the user
    removes the newer one, then the older one is still there.

### A book that is gone

14. **AC14:** Given "Dracula", the newest book, was removed while its pages "Edit" and "Remove" and the list were open
    elsewhere, and "Persuasion" by Jane Austen was added since, when the user saves, removes, or marks "Dracula" as read
    or unread there, or opens one of its pages, then the answer is "Book not found." (status 404), and "Persuasion" is
    unchanged and unread.
15. **AC15:** Given the three books, when the address of "Edit" or "Remove" of a book with the id `abc` is opened, or
    such a form is sent, then the answer is "Book not found." (status 404).

### On a narrow screen

17. **AC17:** Given the three books and a book with a long title, when the list is shown 390px wide, then the actions of
    each book are below its title, author and edition, the title uses the full width of the list, nothing overlaps and
    nothing scrolls sideways. At 1000px the actions are next to the book, as before.

### Unchanged

16. **AC16:** Given the three books, when the user opens the app, then the list, the number of books, the add form and
    the buttons to mark a book are as before, and all tests from before this change still pass unchanged.
