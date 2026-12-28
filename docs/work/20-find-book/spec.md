# Spec: Find, sort, correct, remove, export and import books (#20)

Status: approved by Martin on 2026-12-28 (in chat)
Intent: [intent.md](intent.md)

## Behaviour

### Finding

Above the list is a box "Find a book" with the button "Find". The page then shows only the books that match:

- What was typed is split into words at the spaces. A book matches when **every** word is somewhere in its title, author
  or edition. The words can be in any order and in different fields, and a part of a word is enough: "aust emm" finds
  "Emma" by Jane Austen.
- Capital letters and accents make no difference, in what is typed and in the book: "capek" finds "Čapek", and "čapek"
  finds "Capek".
- Only spaces, or nothing, is no search: the whole list is shown.

The box keeps what was typed. The line above the list says what is shown, and the link "Clear search" next to it leads
back to the whole list, in the same view and order:

| View         | One book                        | More books                     | None                             |
| ------------ | ------------------------------- | ------------------------------ | -------------------------------- |
| All books    | `1 book matches "capek"`        | `2 books match "capek"`        | `No books match "capek".`        |
| Unread books | `1 unread book matches "capek"` | `2 unread books match "capek"` | `No unread books match "capek".` |

### Sorting

Above the list are four links, "Newest first", "Title", "Author" and "Date read". The current one is marked like the
current view. The app opens with "Newest first".

| Order        | On top                        | When equal                       |
| ------------ | ----------------------------- | -------------------------------- |
| Newest first | the book added last, as today | –                                |
| Title        | A, then to Z                  | by author, then the newest first |
| Author       | A, then to Z                  | by title, then the newest first  |
| Date read    | the latest date               | the newest first                 |

- Capital letters make no difference. A letter with an accent is next to the same letter without it. Digits come before
  letters.
- The text is sorted as it was typed: "The Trial" is under "T", "Karel Čapek" under "K".
- In "Date read", books without a date come after all the others, the newest first. In "Unread books" no book has a
  date, so the order there is the newest first.

### View, search and order together

The view, the search and the order are kept when one of them changes, and after a book is marked, corrected or removed.
They are part of the page's address, so reloading the page keeps them. Two actions clear the search, because it could
hide the new books: adding a book and importing a file, when they succeed. The view and the order stay then too.

### Correcting

Each book has a link "Edit". It opens a page with the title, author and edition of the book in three boxes, and with
"Save" and "Cancel". "Save" changes the book and leads back to the list, "Cancel" leads back without a change.

The rules and messages are those of adding a book: "Please enter a title.", "Please enter an author.", and "This book is
already on your list. If yours is another edition, enter it under "Edition"." After an error (status 400) nothing is
changed and the boxes keep what was typed. A book is compared with the **other** books, so changing only capital letters
or spaces works.

The read mark, the date and the place in "Newest first" stay.

### Removing

Each book has a link "Remove". It opens a page that names the book by title, author and edition, says "This can't be
undone.", and has "Remove" and "Cancel". Only the button "Remove" on that page removes the book. Both lead back to the
list.

### Export

The link "Export" saves the whole list as a file, whatever view, search or order is on the page. Its name has the day,
such as `reading-list-2026-12-28.csv`. It is a CSV file with semicolons, in UTF-8 marked so that Excel shows accented
letters:

```
Title;Author;Edition;Read;Read on
R.U.R.;Karel Čapek;2nd edition;yes;2026-12-28
Emma;Jane Austen;;no;
```

- One row for each book, the newest first. "Read" is "yes" or "no". "Read on" is empty when no date is known.
- A text with a semicolon, a quotation mark or a line break is in quotation marks, as usual in CSV.
- A text that a spreadsheet would run as a formula, because it starts with `=`, `+`, `-` or `@`, gets a `'` in front.
  Import takes it away again.

### Import

Under "Import a file", the user chooses a file and clicks "Import". The page then shows the list with a message such as
"Books added: 3. Skipped, already on your list: 2."

**What the file needs.** A CSV file in UTF-8, with semicolons or commas, and the column names in the first row. "Title"
and "Author" are required; "Edition", "Read" and "Read on" can be missing. The columns can be in any order, capital
letters in their names make no difference, and other columns are ignored. Rows without any text are ignored.

**What is read from a row.**

- Title, author and edition follow the rules of adding a book. A line break in them becomes a space.
- "Read" is "yes" or "no", in capital or small letters; empty means "no", or "yes" when there is a date.
- "Read on" is a date like `2026-12-28`, or like `28.12.2026` or `28. 12. 2026`, which is what a spreadsheet may make of
  it. A book that is read, without a date, says only "Read".

**What is added.** A book with the same title, author and edition as one on the list, or as an earlier row in the file, is
skipped, by the same comparison as when adding a book. The one on the list stays as it is, also when its read mark is
different in the file. The added books are above all the others in "Newest first", in the order of the file: its first
book is on top.

**When something is wrong,** nothing is imported (status 400), and the page shows one message, about the first problem.
Rows are counted as in a spreadsheet, the row with the column names being row 1.

| Problem                                          | Message                                                                                                         |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| No file was chosen                               | Please choose a file.                                                                                           |
| Larger than 5 MB                                 | Nothing was imported. The file is larger than 5 MB.                                                             |
| Not text in UTF-8, such as an .xlsx file         | Nothing was imported. The file can't be read. Save it as "CSV UTF-8" in your spreadsheet program and try again. |
| No column "Title" or "Author", or an empty file  | Nothing was imported. Row 1: the columns "Title" and "Author" are needed.                                       |
| One of the five columns is there twice           | Nothing was imported. Row 1: the column "Title" is there twice.                                                 |
| No title, or no author (the title is said first) | Nothing was imported. Row 3: the title is missing. / Row 3: the author is missing.                              |
| Another word in "Read"                           | Nothing was imported. Row 3: "Read" must be "yes" or "no".                                                      |
| Not a date, or one that doesn't exist            | Nothing was imported. Row 3: "Read on" must be a date such as 2026-12-28 or 28.12.2026.                         |
| "no" in "Read", but a date in "Read on"          | Nothing was imported. Row 3: "Read" is "no", but there is a date in "Read on".                                  |
| Text in more cells than there are columns        | Nothing was imported. Row 3: there are more cells than columns.                                                 |
| A quotation mark that is never closed            | Nothing was imported. Row 3: a quotation mark isn't closed.                                                     |

## Edge cases

- **An empty list:** both views say "No books yet. Add the first one.", also when the address has a search. The search
  box and the orders aren't shown; "Export" and "Import a file" are. The exported file has only the column names, and
  importing it says "Books added: 0. Skipped, already on your list: 0."
- **Special characters** in a search, such as `%`, `_`, `*` and quotes, have no special meaning.
- **How an accented letter is stored** (one character, or letter + accent) makes no difference when finding or sorting.
- **Letters that aren't a letter with an accent,** such as "ł" or "ø", are found only when typed as they are.
- **HTML** in a search, or in a book on the pages "Edit" and "Remove", is shown as plain text.
- **An unknown order in the address** means "Newest first".
- **Marking a found book as read in "Unread books":** it disappears, as today, and the search stays.
- **A corrected book that no longer matches the search** isn't shown any more until the search is cleared.
- **Adding a book is refused during a search:** the view, the search and the order stay.
- **Duplicates from before #11** stay. One of them can be saved without changing its text, and corrected into another
  book. Export writes both. Import adds only one of them, because it never adds a duplicate.
- **A book that was removed in the meantime:** opening "Edit" or "Remove", saving, removing or marking it says "Book not
  found." (status 404). A new book never takes its place, also not on a page that was left open.
- **Opening the address of "Edit" or "Remove"** changes nothing. After an error in "Edit", opening the address again
  shows the book as it is on the list. After an import, it shows the list without the message, and nothing is imported
  again.
- **A removed book** can be added again, as a new, unread book.
- **What a spreadsheet changes by itself** when it saves the file, such as the title "007" into "7", can't be noticed by
  the import.
- **The time a book was added** isn't in the file, as it isn't shown. Imported books get the time of the import.
- **Books from before the update** are all there, unchanged, and can be found, sorted, corrected, removed and exported.

## Acceptance criteria

"The three books" are, added in this order: "Emma" by Jane Austen, unread; "R.U.R." by Karel Čapek with the edition "2nd
edition", read on 2026-12-28; "Dracula" by Bram Stoker, read on 2026-11-05.

### Finding

1. **AC1:** Given the three books, when the user finds "capek", then only "R.U.R." is shown, the page says
   `1 book matches "capek"`, and the box still has "capek". The same holds for "ČAPEK", for "ape", and for "čapek" with
   the accented letter stored as a letter plus an accent.
2. **AC2:** Given the three books, when the user finds "aust emm", then only "Emma" is shown. For "2nd", only "R.U.R." is
   shown. For "emma stoker", no book is shown.
3. **AC3:** Given "Capek" is the author of a book, when the user finds "čapek", then the book is shown.
4. **AC4:** Given the three books and the search "r" in "All books", when the user clicks "Unread books", then no book is
   shown, the page says `No unread books match "r".`, and the box still has "r". When they click "All books", then
   "Dracula" and "R.U.R." are shown, "Dracula" on top, with `2 books match "r"`.
5. **AC5:** Given the search "xyz" in "Unread books", sorted by title, when the user clicks "Clear search", then "Unread
   books" is shown with "Emma" and "1 unread book", still sorted by title, and the box is empty.
6. **AC6:** Given the three books, when the user finds only spaces, then all three are shown with "3 books", without
   "Clear search".
7. **AC7:** Given the three books and a book with the title `100% _new_ *`, when the user finds `%`, `_` or `*`, then only
   that book is shown.
8. **AC8:** Given the search "emma" in "All books", when the user clicks "Mark as read" at "Emma", then "Emma" is shown as
   read, and the search is still "emma". In "Unread books", the page says `No unread books match "emma".` instead.
9. **AC9:** Given the search `<b>"x"</b>`, then the box and the line above the list show it as that text.
10. **AC10:** Given an empty list, when the user opens the address of a search, then the page says "No books yet. Add the
    first one."

### Sorting

11. **AC11:** Given the three books, when the user opens the app, then "Newest first" is the current order and the list is
    "Dracula", "R.U.R.", "Emma".
12. **AC12:** Given books with the titles "Zorro", "émile", "Dracula", "Čapek", "Emma", "cider", "1984" and "The Trial",
    when the user clicks "Title", then the order is "1984", "Čapek", "cider", "Dracula", "émile", "Emma", "The Trial",
    "Zorro", and "Title" is marked as current.
13. **AC13:** Given the three books and then "Persuasion" by Jane Austen, when the user clicks "Author", then the order is
    "Dracula", "Emma", "Persuasion", "R.U.R."
14. **AC14:** Given two books "Emma" by Jane Austen, first the "1st edition" and then the "2nd edition", when the user
    sorts by title or by author, then the "2nd edition" is above the "1st edition".
15. **AC15:** Given the three books and then "Faust" by J. W. Goethe, read without a known date, when the user clicks "Date
    read", then the order is "R.U.R.", "Dracula", "Faust", "Emma".
16. **AC16:** Given the three books in "All books", sorted by title, when the user finds "r", then the order is "Dracula",
    "R.U.R.", and "Title" is still current. The same holds after switching to "Unread books" and back, and after marking
    "Dracula" as unread.
17. **AC17:** Given an address with an unknown order, when the user opens it, then the list is shown with "Newest first".

### Adding

18. **AC18:** Given the search "emma" in "Unread books", sorted by title, when the user adds "Persuasion" by Jane Austen,
    then "Unread books" shows "Emma" and "Persuasion", sorted by title, and the search is empty. When adding is refused
    because the title is missing, then the search is still "emma", and the view and the order stay.

### Correcting

19. **AC19:** Given the three books, when the user clicks "Edit" at "R.U.R.", then the boxes have "R.U.R.", "Karel Čapek" and
    "2nd edition". When they save the title "RUR", the author "K. Čapek" and an empty edition, then the list shows those
    without an edition, still with "Read on 28 Dec 2026" and still between "Dracula" and "Emma".
20. **AC20:** Given the page "Edit" of "Emma", when the user empties the title, types the author "J. Austen" and saves, then
    the page says "Please enter a title." (status 400), the author box still has "J. Austen", and the book on the list is
    unchanged. The same holds for the author with "Please enter an author."
21. **AC21:** Given the three books, when the user changes "Emma" by Jane Austen to "DRACULA" by "bram stoker", then the
    page says "This book is already on your list. If yours is another edition, enter it under "Edition"." (status 400),
    and "Emma" is unchanged.
22. **AC22:** Given "emma" by Jane Austen, when the user changes the title to "Emma", then it's saved. The same holds when
    nothing is changed.
23. **AC23:** Given the search "emma" in "Unread books", sorted by title, when the user edits "Emma" and clicks "Save" or
    "Cancel", then they are back in "Unread books" with the same search and order. After "Cancel", the book is unchanged.
24. **AC24:** Given "Emma" by Jane Austen is on the list twice, from before duplicates were refused, when the user saves one
    of them without a change, then there is no error. When they give it the edition "2nd edition", then it's saved, and
    the other one is unchanged.
25. **AC25:** Given a book with the title "<b>Emma</b>", when the user opens "Edit" or "Remove" at it, then the title is
    shown as that text.

### Removing

26. **AC26:** Given the three books, when the user clicks "Remove" at "R.U.R.", then a page shows "R.U.R.", "Karel Čapek",
    "2nd edition" and "This can't be undone.", and the book is still on the list. When they click "Remove" there, then the
    list shows "Dracula" and "Emma" with "2 books".
27. **AC27:** Given the search "r" in "All books", sorted by title, when the user clicks "Remove" at "Dracula" and then
    "Remove" or "Cancel", then they are back in "All books" with the same search and order. After "Cancel", "Dracula" is
    still there.
28. **AC28:** Given "Emma" is the only book, when the user removes it, then the page says "No books yet. Add the first one."
    When they add "Emma" by Jane Austen again, then it's added and unread.
29. **AC29:** Given "Dracula", the newest book, was removed while its pages "Edit" and "Remove" and the list were open
    elsewhere, and "Persuasion" was added since, when the user saves, removes or marks "Dracula" there, or opens one of
    its pages, then the answer is "Book not found." (status 404), and "Persuasion" is unchanged.

### Export

30. **AC30:** Given the three books and the search "emma" in "Unread books", when the user clicks "Export" on 28 Dec 2026,
    then a file `reading-list-2026-12-28.csv` is saved. It's UTF-8 with a byte order mark and has the rows
    `Title;Author;Edition;Read;Read on`, `Dracula;Bram Stoker;;yes;2026-11-05`,
    `R.U.R.;Karel Čapek;2nd edition;yes;2026-12-28` and `Emma;Jane Austen;;no;`, in this order.
31. **AC31:** Given a book `Say "hi"; bye` by "=1+1", when the user exports the list, then its row starts with
    `"Say ""hi""; bye";'=1+1;`.
32. **AC32:** Given an empty list, when the user exports it, then the file has only the row with the column names.

### Import

33. **AC33:** Given a file exported from a list with the three books, "Faust" read without a known date, and the book of
    AC31, when the user imports it into an empty list, then the page says "Books added: 5. Skipped, already on your list:
    0.", and the list has the same books, editions, read marks, dates and order as the exported one.
34. **AC34:** Given "Emma" by Jane Austen, unread, is on the list, when the user imports a file with "Persuasion" by Jane
    Austen, "EMMA" by Jane Austen marked as read, "Dracula" by Bram Stoker, and "Dracula" by Bram Stoker again, then the
    page says "Books added: 2. Skipped, already on your list: 2.", and the list is "Persuasion", "Dracula", "Emma", with
    "Emma" unread.
35. **AC35:** Given an empty list, when the user imports a file with commas, the first row `author,Notes,TITLE` and the row
    `"Austen, Jane",gift,Emma`, then "Emma" by "Austen, Jane" is added, unread and without an edition. The same holds with
    and without a byte order mark, and with Windows or Unix line ends.
36. **AC36:** Given an empty list, when the user imports books with these cells, then they are shown like this: "Read" `YES`
    and "Read on" `28.12.2026`: "Read on 28 Dec 2026"; `yes` and `5. 1. 2026`: "Read on 5 Jan 2026"; empty and `2026-12-28`:
    "Read on 28 Dec 2026"; `yes` and empty: "Read"; `No` and empty: unread; both empty: unread.
37. **AC37:** Given "Emma" is on the list, when the user imports a file whose row 2 is right and whose row 3 has one of
    these problems, then the page shows the message for it from the table under "Import" (status 400), and the list still
    has only "Emma": no title; no author; neither (the title is said); "maybe" in "Read"; "2026-02-30", "12/28/2026" or
    "soon" in "Read on"; "no" in "Read" with a date; a sixth cell with text when there are five columns; a quotation mark
    that is never closed.
38. **AC38:** Given a file where row 3 has no text in any cell and row 4 has no title but an author, when the user imports
    it, then the message is about row 4. Without row 4, the file is imported.
39. **AC39:** Given a file with a wrong date in row 4 and no title in row 6, when the user imports it, then the message is
    only about row 4. When an earlier book has a line break inside a cell, the row number is the same.
40. **AC40:** Given "Emma" is on the list, when the user imports nothing (no file chosen), an empty file, a file without the
    column "Author", a file with "Title" twice, a file in Windows-1250 with "Čapek", an .xlsx file, or a file larger than
    5 MB, then the page shows the message for it from the table under "Import" (status 400), and the list still has only
    "Emma".
41. **AC41:** Given the search "emma" in "Unread books", sorted by title, when the user imports a file with a new unread
    book, then "Unread books" shows all unread books sorted by title, and the search is empty. When the import fails, the
    search is still "emma", and the view and the order stay.
42. **AC42:** Given a file was imported, when the user opens the address in the address bar again, then the list is shown
    without the message about the import, and no book is added.

### Unchanged

43. **AC43:** Given a database from version 0.3.1 with the three books, when the new version starts with it, then "All books"
    shows them in the same order with "3 books" and "Unread books" shows "Emma" with "1 unread book", each with the same
    edition, read mark and date as before.
44. **AC44:** Given "R.U.R." by Karel Čapek is on the list, when the user adds "R.U.R." by "Karel Capek", then it's added.
