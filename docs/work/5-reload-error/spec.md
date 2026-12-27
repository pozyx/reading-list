# Spec: No error when the page is opened again after a failed add (#5)

Status: approved by Martin on 2026-12-27 (in chat)
Intent: [intent.md](intent.md)

## Behaviour

**A failed add** works as today: the page says "Please enter a title." or "Please enter an author.", the form keeps what
was typed, and the view stays the same. The address bar then shows an address with `/books` in it. After a failed add in
"Unread books", that address also says that it was this view.

**Opening that address again** (clicking into the address bar and pressing Enter) shows the reading list in the view the user
was in:

- After a failed add in "All books", that is the current view, with every book. After one in "Unread books", that is the
  current view, with only the unread books. In both, the book added last is on top.
- There is no message about a missing title or author.
- The title and author fields are empty.
- The address bar shows the normal address of that view, the same as after clicking "All books" or "Unread books".
  Reloading the page from then on shows the same view again, and the browser doesn't ask to send anything.

"Cannot GET /books" no longer appears.

**Adding a complete book** works as today. So does opening the app itself: it always shows "All books".

## Edge cases

- **The failed add was in "Unread books", and all books are read:** opening the address again says "No unread books."
- **Several failed adds in a row in "Unread books":** the view is still "Unread books" when the address is opened again.
- **Both fields were missing, or only spaces were typed:** the same as with one missing field.
- **No books yet:** the page says "No books yet. Add the first one.", in both views.
- **Opened several times:** no book is added and none changes, however often the address is opened.
- **Opened without a failed add before it**, for example from a bookmark or the browser's history: the list appears in the
  view the address says, and in "All books" if it says none or one that doesn't exist.
- **Adding after opening it again:** the form works as usual, and the new book is on top.

## Acceptance criteria

1. **AC1:** Given "Emma" by Jane Austen and then "Dracula" by Bram Stoker are on the list, and adding a book with the
   title "Ulysses" and no author just failed with "Please enter an author.", when the user clicks into the address bar
   and presses Enter, then the page shows "Dracula" first and "Emma" second, and "Cannot GET /books" doesn't appear.
2. **AC2:** Given the situation of AC1, when the user has opened the address again, then the page doesn't say "Please
   enter an author.", and the title and author fields are both empty.
3. **AC3:** Given adding a book failed because (a) only the title, (b) only the author, or (c) both were missing, when
   the user opens the address again, then in each case the reading list appears without a message and with an empty form.
4. **AC4:** Given "Emma" is marked as read, "Dracula" is unread, and an add just failed, when the user opens the address
   again, then the view is the one the add failed in: (a) in "Unread books", that is the current view and shows "Dracula"
   but not "Emma"; (b) in "All books", that is the current view and shows both.
5. **AC5:** Given "Emma" is marked as read and "Dracula" is unread, when the user opens the address again three times
   after a failed add in "All books", then the list still has exactly these two books, "Emma" read and "Dracula" unread.
6. **AC6:** Given there are no books and an add just failed, when the user opens the address again, then the page says "No
   books yet. Add the first one."
7. **AC7:** Given the user has opened the address again after a failed add, when they look at the address bar, then it
   shows the same address as after clicking the link of that view, "All books" or "Unread books"; and when they reload
   the page, the same view appears again and the browser doesn't ask to send anything.
8. **AC8:** Given "Unread books" is shown with the unread "Dracula", and "Emma" is marked as read, when the user adds a
   book with the title "Ulysses" and no author, then, as today, the page says "Please enter an author." (status 400), the
   title field still has "Ulysses", and the list shows "Dracula" but not "Emma".
9. **AC9:** Given the user has opened the address again after a failed add, when they add "Ulysses" by James Joyce, then
   "Ulysses" is on top of the list, once, and the form is empty.
10. **AC10:** Given "Emma" is marked as read, "Dracula" is unread, and two adds in a row failed in "Unread books", when
    the user opens the address again, then "Unread books" is the current view and shows "Dracula" but not "Emma".
11. **AC11:** Given "Emma" is the only book and is marked as read, and an add in "Unread books" just failed, when the user
    opens the address again, then the page says "No unread books."
12. **AC12:** Given "Emma" is marked as read, "Dracula" is unread, and the user has opened the address again after a
    failed add in "Unread books", when they open the app at its normal address, then, as today, "All books" is the
    current view and shows both.
