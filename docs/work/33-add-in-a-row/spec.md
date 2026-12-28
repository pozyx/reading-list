# Spec: Add several books in a row without clicking into Title (#33)

Status: unattended, to be approved with the PR
Intent: [intent.md](intent.md)

## Behaviour

**After a book was added** with "Add", the list appears as today: in the same view, with the new book on top and an empty
form. New: the cursor is in the box "Title". The user can type the next title at once, press Tab to get to "Author", and
add the next book with Enter or "Add", again and again, without clicking into "Title".

**Every other way of opening the list** stays as today, and no box is selected:

- opening the app's address, a bookmark or the browser's history, in either view;
- the links "All books" and "Unread books";
- reloading the page, also right after a book was added;
- coming back after "Mark as read" or "Mark as unread", after "Save" or "Cancel" on "Edit a book", and after "Remove" or
  "Cancel" on "Remove this book?".

**A failed add** (a missing title or author, or a book that is already on the list) stays as today: the message, what was
typed, and no box selected.

The address in the address bar after adding stays as today (`/` or `/?show=unread`).

## Edge cases

- **Adding in "Unread books":** the cursor is in "Title" there too, and the view stays "Unread books".
- **The first book on an empty list:** the cursor is in "Title" after it was added.
- **Several books in a row:** the cursor is in "Title" after each one.
- **A failed add, then a successful one:** no box is selected after the failed one; after the successful one the cursor is
  in "Title".
- **Reloading right after adding:** no box is selected, and no book is added again.
- **Adding, then another action** (marking a book, going to the other view): no box is selected after that action.
- **A page left open during the update:** adding from it works and puts the cursor in "Title" too.
- **A browser that refuses cookies:** adding works, but no box is selected afterwards (as today). Not tested.

## Acceptance criteria

1. **AC1:** Given "Emma" by Jane Austen is on the list and "All books" is shown, when the user adds "Dracula" by Bram
   Stoker, then the page that follows shows "Dracula" on top, an empty form, and the cursor in "Title" (and in no other
   box).
2. **AC2:** Given "Emma" is on the list and "Unread books" is shown, when the user adds "Dracula" by Bram Stoker, then the
   page that follows is "Unread books", shows "Dracula" on top, and the cursor is in "Title".
3. **AC3:** Given the user has added "Dracula", and then "Ulysses" by James Joyce from the page that followed, then after
   each of the two adds the cursor is in "Title", and the list is "Ulysses", "Dracula", "Emma".
4. **AC4:** Given "Emma" is on the list, when the user opens (a) `/` or (b) `/?show=unread` from the address bar, then
   no box is selected.
5. **AC5:** Given the user has just added "Dracula" and the cursor is in "Title", when they reload the page, then no box
   is selected and "Dracula" is on the list once.
6. **AC6:** Given the user has just added "Dracula", when they then (a) mark "Emma" as read, (b) click "Unread books",
   or (c) save "Emma" on "Edit a book", then the page that follows has no box selected.
7. **AC7:** Given "Emma" is on the list, when the user marks it as read, opens "Edit a book" for it and clicks
   "Cancel", or removes it, without having added a book before, then the list that follows has no box selected.
8. **AC8:** Given the user adds a book with the title "Ulysses" and no author, when the page says "Please enter an
   author.", then no box is selected and the title box still has "Ulysses"; and when they then add "Ulysses" by James
   Joyce, the cursor is in "Title" afterwards.
9. **AC9:** Given "Emma" by Jane Austen is on the list, when the user adds "Emma" by Jane Austen again and the page says
   the book is already on the list, then no box is selected.
10. **AC10:** Given there are no books, when the user adds "Emma" by Jane Austen, then the page that follows shows "Emma"
    and the cursor is in "Title".
11. **AC11:** Given the user has just added "Dracula" in "All books", when they look at the address bar, then it shows
    the same address as before (`/`), and the pages "Edit a book" and "Remove this book?" opened afterwards have no box
    selected.
