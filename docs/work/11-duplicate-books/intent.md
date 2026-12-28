# Intent: Refuse duplicate books, but allow other editions (#11)

Status: approved by Martin on 2026-12-28 (in chat)
Issue: [#11](https://github.com/pozyx/reading-list/issues/11)

## Problem

When someone adds a book that is already on the list, the app adds it again without saying anything. The list then shows
the same book twice, the number of books is too high, and one copy can be marked as read while the other stays unread.
This happens easily when the list is long or when several people add to it.

Version 0.3.0 refused such books, but it went too far: it compared only the title and the author, so nobody could add a
second edition of a book, such as a new translation. The app had no way to say that two books are different editions. The
check was undone in 0.3.1 ([#15](https://github.com/pozyx/reading-list/pull/15)), and duplicates are possible again.

## Who it's for

Someone who adds a book to a list that is long or shared, and doesn't know that it's already there. Also someone who
wants two editions of the same book on the list, and wants to tell them apart.

## Success criteria

- When adding a book, the user can say which edition it is, in their own words, such as "2nd edition" or "translated by
  Jan Novák". They can also leave it out.
- The list shows the edition of each book that has one, so two editions of a book can be told apart.
- A book with the same title, author and edition as one on the list, read or unread, is not added. The user is told:
  "This book is already on your list."
- Two books without an edition count as the same edition. A book with an edition and one without are different.
- Someone who is refused but has another edition can see from the page what to do: fill in the edition.
- Differences that are easy to overlook don't make another book, as in 0.3.0: capital letters, extra spaces, and how an
  accented letter is stored. This holds for the edition too.
- After a refusal, nothing is saved, and what was typed, including the edition, is still in the form.
- After an update, all books from before are still there, unchanged and without an edition. Duplicates among them stay.
- As today: adding a book with only a title and an author works the same way, and so do both views, the number of books,
  the order and the read marks.

## Out of scope

- Adding or changing the edition of a book that is already on the list. Books can't be edited today.
- Removing or merging duplicates that are already on the list.
- Recognising the same edition in other words, such as "2nd edition" and "second edition", or a title with a typo.
- Separate details such as translator, publisher, year or ISBN.
- Suggesting editions, or looking them up elsewhere.
