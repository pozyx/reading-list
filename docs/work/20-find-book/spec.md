# Spec: Find a book in a long list (#20)

Status: approved by Martin on 2026-12-28 (in chat)
Intent: [intent.md](intent.md)

## Behaviour

**Finding.** Above the list is a box "Find a book" with the button "Find". The page then shows only the books that match, in
the same order as today, the newest first:

- What was typed is split into words at the spaces. A book matches when **every** word is somewhere in its title, author
  or edition. The words can be in any order and in different fields, and a part of a word is enough: "aust emm" finds
  "Emma" by Jane Austen.
- Capital letters and accents make no difference, in what is typed and in the book: "capek" finds "Čapek", and "čapek"
  finds "Capek".
- Only spaces, or nothing, is no search: the whole list is shown.

**What the page says.** The box keeps what was typed. During a search, the line above the list says how many books match,
in place of the number of books, and the link "Clear search" next to it leads back to the whole list in the same view:

| View         | One book                        | More books                     | None                             |
| ------------ | ------------------------------- | ------------------------------ | -------------------------------- |
| All books    | `1 book matches "capek"`        | `2 books match "capek"`        | `No books match "capek".`        |
| Unread books | `1 unread book matches "capek"` | `2 unread books match "capek"` | `No unread books match "capek".` |

**View and search together.** Switching between "All books" and "Unread books" keeps the search, and so does marking a book
as read or unread. The search is part of the page's address, so reloading the page keeps it.

**Correcting and removing during a search.** "Edit" and "Remove" at a found book open their pages as today. "Save", "Remove"
and "Cancel" there lead back to the list in the same view with the same search.

**Adding a book during a search.** When the book is added, the search is cleared, because it could hide the new book. The
view stays, with the new book on top and the cursor in "Title", as today. When it's refused, the search stays too.

## Edge cases

- **An empty list:** both views say "No books yet. Add the first one.", also when the address has a search. The search
  box isn't shown.
- **All books are read:** a search in "Unread books" says `No unread books match "emma".`, not "No unread books."
- **Special characters** in a search, such as `%`, `_`, `*` and quotes, have no special meaning.
- **How an accented letter is stored** (one character, or letter + accent) makes no difference.
- **Letters that aren't a letter with an accent,** such as "ł" or "ø", are found only when typed as they are, in capital or
  small letters.
- **HTML** in a search is shown as plain text.
- **Extra spaces** around the words and between them make no difference. The line above the list leaves out the ones
  around them.
- **Marking a found book as read in "Unread books":** it disappears, as today, and the search stays.
- **Opening the address again after a refused book** (from the address bar): the list in the same view and with the same
  search, without the message and with an empty form.
- **A found book that is corrected** so that it no longer matches isn't shown afterwards; the search stays.
- **The only found book is removed:** the page says that no books match, and the search stays. When it was the last book on
  the list, the page says "No books yet. Add the first one."
- **An error on "Edit a book" during a search:** the search is kept, also when the address of that page is opened again.
- **The read mark and the time a book was added** aren't searched: "read" or "2026" finds only books with that in their
  title, author or edition.
- **Books from before the update** are all there, unchanged, and can be found.

## Acceptance criteria

"The three books" are, added in this order: "Emma" by Jane Austen, unread; "R.U.R." by Karel Čapek with the edition "2nd
edition", read; "Dracula" by Bram Stoker, read.

1. **AC1:** Given the three books, when the user finds "capek", then only "R.U.R." is shown, the page says
   `1 book matches "capek"`, and the box still has "capek". The same holds for "ČAPEK", for "ape", and for "čapek" with
   the accented letter stored as a letter plus an accent.
2. **AC2:** Given the three books, when the user finds "aust emm", then only "Emma" is shown. For "2nd", only "R.U.R." is
   shown. For "emma stoker", no book is shown.
3. **AC3:** Given "Capek" is the author of a book, when the user finds "čapek", then the book is shown.
4. **AC4:** Given the three books and the search "r" in "All books", when the user clicks "Unread books", then no book is
   shown, the page says `No unread books match "r".`, and the box still has "r". When they click "All books", then
   "Dracula" and "R.U.R." are shown, "Dracula" on top, with `2 books match "r"`.
5. **AC5:** Given the three books and the search "xyz" in "Unread books", when the user clicks "Clear search", then "Unread
   books" is shown with "Emma" and "1 unread book", and the box is empty.
6. **AC6:** Given the three books, when the user finds only spaces, then all three are shown with "3 books", without
   "Clear search".
7. **AC7:** Given the three books and a book with the title `100% _new_ *`, when the user finds `%`, `_` or `*`, then only
   that book is shown.
8. **AC8:** Given the three books and the search "emma" in "All books", when the user clicks "Mark as read" at "Emma", then
   "Emma" is shown as read, and the search is still "emma". When they click "Mark as unread", then "Emma" is shown as
   unread, still with that search. When they click "Mark as read" in "Unread books" with the same search, then the page
   says `No unread books match "emma".`
9. **AC9:** Given the three books and the search `<b>"x"</b>`, then the box and the line above the list show it as that
   text.
10. **AC10:** Given an empty list, when the user opens the address of a search in either view, then the page says "No books
    yet. Add the first one.", and there is no search box.
11. **AC11:** Given the three books and the search "emma" in "Unread books", when the user adds "Persuasion" by Jane
    Austen, then "Unread books" shows "Persuasion" and "Emma", "Persuasion" on top, the search box is empty, and the cursor is in "Title".
12. **AC12:** Given the three books and the search "emma" in "Unread books", when the user adds a book without a
    title, then the page says "Please enter a title." (status 400), and "Unread books" still shows only "Emma" with
    the search "emma". When they open the address again from the address bar, then the same view and search are shown
    without the message.
13. **AC13:** Given the three books and a book "Łódź" by J. Ørsted, when the user finds "łodz" or "ørs", then only that book
    is shown. For "lodz" or "ors", no book is shown.
14. **AC14:** Given the three books, when the user finds "emma austen" with extra spaces in front, behind and between
    the words, then only "Emma" is shown. For "2026", no book is shown.
15. **AC15:** Given a database from version 0.3.1, which has no editions yet, with "Emma" by Jane Austen,
    unread, and then "R.U.R." by Karel Čapek, marked as read, when the new version starts with it, then "All books"
    shows "R.U.R." and "Emma" with "2 books", "Unread books" shows "Emma" with "1 unread book", and finding "capek"
    shows only "R.U.R.", with the word "Read".
16. **AC16:** Given "R.U.R." by Karel Čapek is on the list, when the user adds "R.U.R." by "Karel Capek", then it's added.
17. **AC17:** Given the three books and the search "emma" in "Unread books", when the user clicks "Edit" at "Emma" and then
    "Cancel", or "Save" with the edition "2nd edition", then "Unread books" shows only "Emma" with the search "emma". When
    they save the title "Persuasion" instead, then the page says `No unread books match "emma".`
18. **AC18:** Given the three books and the search "emma" in "All books", when the user clicks "Remove" at "Emma" and then
    "Cancel", then only "Emma" is shown with the search "emma". When they click "Remove" and "Remove", then the page says
    `No books match "emma".`, and after "Clear search" the list shows "Dracula" and "R.U.R." with "2 books".
19. **AC19:** Given the page "Edit a book" of "Emma", opened from the search "emma" in "Unread books", when the user saves
    it without a title, then the page says "Please enter a title." (status 400). When they then click "Cancel", or open
    the address again from the address bar and click "Cancel" there, then "Unread books" shows only "Emma" with the search
    "emma".
