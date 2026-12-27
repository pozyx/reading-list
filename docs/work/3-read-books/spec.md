# Spec: Mark books as read and see only the unread ones (#3)

Status: approved by Martin on 2026-12-27 (in chat)
Intent: [intent.md](intent.md)

## Behaviour

**Marking a book.** Every book on the list has a button. For an unread book it says "Mark as read", for a read book
"Mark as unread". One click changes the book, without a question to confirm it, and the page loads again in the same
view.

**What a read book looks like.** Its title and author are shown as today, with the word "Read" next to them. An unread
book has no such word. The difference is never shown by colour alone.

**Two views.** Between the form and the list there are two links, "All books" and "Unread books". The page shows which
of the two is the current one.

- "All books" shows every book. The app opens with this view.
- "Unread books" shows only the books that aren't marked as read. A book marked as read here disappears from the list.

In both views the book added last is on top. Marking a book doesn't change its place.

**Adding a book** works as today, in both views: same fields, same messages. A new book is unread. After adding, or
after an error, the user stays in the view they were in.

**When there is nothing to show:**

| Books on the list        | "All books"                        | "Unread books"                     |
| ------------------------ | ---------------------------------- | ---------------------------------- |
| None at all              | "No books yet. Add the first one." | "No books yet. Add the first one." |
| Some, all marked as read | the books                          | "No unread books."                 |

The two links are there in every case.

## Edge cases

- **The last unread book** is marked as read in "Unread books": the page says "No unread books."
- **The same book twice:** two books with the same title and author are marked separately.
- **An old page:** the same list is open in two tabs, and a book already marked as read in one is marked as read in the
  other. It stays read, without an error. The same goes for marking as unread.
- **Reloading the page** after marking a book doesn't change anything again.
- **A book that doesn't exist** (only possible with a hand-made request, since books can't be removed): the answer is
  "not found" (status 404), and no book changes.
- **Refused input in "Unread books":** the message appears, the form keeps what was typed, and the list still shows only
  the unread books.
- **Books from before the update** are all there, in the same order, and unread.
- **HTML in a title or author** is shown as plain text in both views, also for a read book.

## Acceptance criteria

1. **AC1:** Given the unread book "Emma" by Jane Austen, when the user clicks "Mark as read" at "Emma" in "All books",
   then "All books" is shown again, "Emma" has the word "Read" and its button says "Mark as unread".
2. **AC2:** Given "Emma" is marked as read, when the user clicks "Mark as unread" at "Emma" in "All books", then "All
   books" is shown again, "Emma" no longer has the word "Read" and its button says "Mark as read".
3. **AC3:** Given "Emma" and then "Dracula" were added and only "Emma" is marked as read, when the user opens the app,
   then "All books" is the current view and shows "Dracula" first and "Emma" second, and only "Emma" has the word "Read".
4. **AC4:** Given "Emma", "Dracula" and "Ulysses" were added in this order and only "Dracula" is marked as read, when the
   user clicks "Unread books", then the page shows "Ulysses" first and "Emma" second, doesn't show "Dracula", and
   "Unread books" is the current view.
5. **AC5:** Given the situation of AC4 with "Unread books" shown, when the user clicks "All books", then the page shows
   "Ulysses", "Dracula" and "Emma" in this order, and "All books" is the current view.
6. **AC6:** Given "Emma" and "Dracula" are unread and "Unread books" is shown, when the user clicks "Mark as read" at
   "Emma", then "Unread books" is shown again, with "Dracula" and without "Emma".
7. **AC7:** Given "Emma" is the only book and is marked as read, when the user opens "Unread books", then the page says
   "No unread books." and doesn't say "No books yet".
8. **AC8:** Given there are no books, when the user opens "All books" or "Unread books", then the page says "No books
   yet. Add the first one." and shows both links.
9. **AC9:** Given "Emma" is marked as read and "Dracula" isn't, when the app is stopped and started again with the same
   database, then "Emma" is still read and "Dracula" still unread.
10. **AC10:** Given a database from before this change with "Emma" and then "Dracula" in it, when the new version starts
    with it, then "All books" shows "Dracula" first and "Emma" second, with their authors, and both are unread.
11. **AC11:** Given "Unread books" is shown, when the user adds "Dracula" by Bram Stoker, then "Unread books" is shown
    again with "Dracula" on top, unread, and an empty form.
12. **AC12:** Given "Emma" is marked as read, "Dracula" is unread and "Unread books" is shown, when the user adds a book
    with the title "Ulysses" and no author, then the page says "Please enter an author." (status 400), the title field
    still has "Ulysses", and the list shows "Dracula" but not "Emma".
13. **AC13:** Given "Emma" is already marked as read, when "Mark as read" is sent for it again from an old page, then
    there is no error and "Emma" is still read. Given "Emma" is unread, the same holds for "Mark as unread": it stays
    unread.
14. **AC14:** Given two books "Emma" by Jane Austen, when the user marks the upper one as read, then only the upper one
    has the word "Read".
15. **AC15:** Given "Emma" is the only book, when a request marks a book that doesn't exist as read, then the answer has
    status 404 and "Emma" is still unread.
16. **AC16:** Given "Emma" was just marked as read, when the user reloads the page, then "Emma" is still read and the
    browser doesn't ask to send anything again.
17. **AC17:** Given a book with the title "<b>Emma</b>" that is marked as read, when the user opens "All books", then the
    title is shown as the text "<b>Emma</b>".
