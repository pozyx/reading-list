# Spec: Refuse duplicate books, but allow other editions (#11)

Status: approved by Martin on 2026-12-28 (in chat)
Intent: [intent.md](intent.md)

## Behaviour

**Adding a book.** The form has a third field after "Title" and "Author", with the label "Edition (optional)". The user
types the edition in their own words, or leaves the field empty. Spaces around it are removed, and an edition of only
spaces counts as none. After a book is added, the form is empty again, the edition too.

**In the list.** A book with an edition shows it after the author, in both views, also when the book is read. A book
without an edition looks as it does today: nothing is shown in its place.

**A book that is already on the list.** A book is refused when one on the list, read or unread, has the same title, the
same author and the same edition. The page then says:

> This book is already on your list. If yours is another edition, enter it under "Edition".

Nothing is saved. As after other errors today, the status is 400, the view stays the same, and all three fields keep
what was typed.

**What counts as the same.** Title, author and edition are each compared with the same field of the other book:

| Difference                                                           | Result       |
| -------------------------------------------------------------------- | ------------ |
| Capital or small letters, with or without accents ("Č" and "č")      | same book    |
| Extra spaces, around the text or between words                       | same book    |
| How an accented letter is stored (one character, or letter + accent) | same book    |
| Both have no edition                                                 | same book    |
| One has an edition, the other has none                               | another book |
| Any other difference, such as a missing accent or other words        | another book |

**Order of the messages.** A missing title is reported first, then a missing author, as today, and only then a book that
is already on the list.

## Edge cases

- **A read book in "Unread books":** a book that is on the list but marked as read is refused there too, although the
  list below the message doesn't show it.
- **Several editions:** any number of editions of a book can be on the list. A new one is compared with all of them.
- **Special characters:** `%`, `_`, `*` and quotes have no special meaning when books are compared.
- **HTML in an edition** is shown as plain text, in the list and in the form after an error.
- **Books from before the update** are all there, in the same order, with the same read marks and without an edition.
  They count when a new book is compared. Duplicates among them stay, and are marked as read separately, as today.
- **A page left open during the update** has no edition field. A book added from it has no edition, and there is no error.
- **"Add" clicked twice, or two people adding the same book:** the book is added once, and the second attempt is refused
  with the message.
- **Opening the address again after a refusal** (from the address bar): as after other errors today, the list in the same
  view, without the message and with an empty form.
- **After a restart** of the app, the editions are still there.

## Acceptance criteria

1. **AC1:** Given an empty list, when the user adds "Emma" by Jane Austen with the edition "2nd edition", then the list
   shows "Emma", "Jane Austen" and "2nd edition", and all three fields of the form are empty.
2. **AC2:** Given an empty list, when the user adds "Emma" by Jane Austen and leaves the edition empty or types only
   spaces, then the book is added, and the list shows its title and author and no edition.
3. **AC3:** Given "Emma" by Jane Austen without an edition is on the list, when the user adds "Emma" by Jane Austen
   without an edition, then the page says "This book is already on your list. If yours is another edition, enter it under
   "Edition"." (status 400), and the list still has one book.
4. **AC4:** Given "Emma" by Jane Austen with the edition "2nd edition" is on the list, when the user adds the same title,
   author and edition, then it's refused as in AC3, and the form still has "Emma", "Jane Austen" and "2nd edition".
5. **AC5:** Given "Emma" by Jane Austen with the edition "2nd edition" is on the list, when the user adds "Emma" by Jane
   Austen with the edition "3rd edition", then the list shows both books, each with its own edition, the "3rd edition" on
   top.
6. **AC6:** Given "Emma" by Jane Austen without an edition is on the list, when the user adds "Emma" by Jane Austen with
   the edition "2nd edition", then it's added. The same holds the other way round: with only the "2nd edition" on the
   list, "Emma" without an edition is added.
7. **AC7:** Given "Émile" by Karel Čapek with the edition "Vydání Č. 2" is on the list, when the user adds "émile" by
   "KAREL ČAPEK" with the edition "vydání č. 2", then it's refused as in AC3.
8. **AC8:** Given "War and Peace" by Leo Tolstoy with the edition "New translation" is on the list, when the user adds
   " War and Peace" by "Leo Tolstoy " with the edition "New translation", each with two or more spaces between the words,
   then it's refused as in AC3. The same holds when the extra spaces are in the book on the list.
9. **AC9:** Given "Émile" by Karel Čapek with the edition "Vydání Č. 2" is on the list, with each accented letter stored
   as one character, when the user adds the same text with each accented letter stored as a letter plus an accent, then
   it's refused as in AC3. The same holds the other way round.
10. **AC10:** Given "Emma" by Jane Austen with the edition "2nd edition" is on the list, when the user adds a book that
    differs in one field only, namely the title "Persuasion", the title "Emmá", the author "Alexander McCall Smith" or the
    edition "second edition", then it's added.
11. **AC11:** Given "Emma" is marked as read, "Dracula" is unread and "Unread books" is shown, when the user adds "Emma"
    again with the same author and edition, then it's refused as in AC3, "Unread books" is still the current view, and it
    shows only "Dracula".
12. **AC12:** Given "Emma" by Jane Austen with the "1st edition" and then with the "2nd edition" were added, when the user
    adds the "1st edition" again, then it's refused as in AC3.
13. **AC13:** Given "Emma" by Jane Austen is on the list, when the user sends the title "Emma", no author and the edition
    "2nd edition", then the page says only "Please enter an author.", and the form still has "Emma" and "2nd edition".
14. **AC14:** Given a database from version 0.3.1 with "Emma" by Jane Austen twice, the first one marked as read, and then
    "Dracula" by Bram Stoker, when the new version starts with it, then "All books" shows "Dracula" and both "Emma" in the
    same order as before, only the first "Emma" is read, and no book shows an edition.
15. **AC15:** Given the situation of AC14, when the user adds "Emma" by Jane Austen without an edition, then it's refused
    as in AC3, and when they add it with the edition "2nd edition", then it's added.
16. **AC16:** Given "Emma" with the edition "2nd edition" is on the list, when the app is stopped and started again with
    the same database, then the list still shows "2nd edition" at "Emma".
17. **AC17:** Given a book with the edition "<b>2nd</b>" is on the list, when the user opens the list, then the edition is
    shown as the text "<b>2nd</b>". When the user adds the same book again, the form shows it as the same text.
18. **AC18:** Given "Emma" by Jane Austen with the edition "100% new" is on the list, when the user adds "Emma" by Jane
    Austen with the edition "%" or "100_ new", then it's added.
19. **AC19:** Given an empty list, when a form without the edition field sends "Emma" by Jane Austen, then the book is
    added and shows no edition.
20. **AC20:** Given "Emma" by Jane Austen with the edition "2nd edition" is on the list and unread, when the user clicks
    "Mark as read" at it, then it has the word "Read" and still shows "2nd edition".
21. **AC21:** Given adding "Emma" was refused as in AC3 in "Unread books", when the user opens the same address again from
    the address bar, then "Unread books" is shown without the message and with an empty form, and no book was added.
