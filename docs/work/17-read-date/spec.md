# Spec: Show when a book was read (#17)

Status: approved by Martin on 2026-12-28 (in chat)
Intent: [intent.md](intent.md)

## Behaviour

**What a read book looks like.** Where a read book says "Read" today, it says "Read on" and the date it was marked as
read, for example "Read on 28 Dec 2026". An unread book shows neither, as today.

**The date** is the day on which "Mark as read" was clicked, by the clock and time zone of the computer the app runs on.
It is set once and then stays: later days, a restart or another time zone on that computer don't change it.

It is written as day, month and year:

- the day without a leading zero: "5 Jan 2027", not "05 Jan 2027"
- the month as one of Jan, Feb, Mar, Apr, May, Jun, Jul, Aug, Sep, Oct, Nov, Dec, whatever the language of the computer
- the year with four digits

**Marking as unread** removes the date for good. Marking the book as read again gives it the date of that day.

**Books marked as read before the update** have no date. They say "Read", as today. To get a date, the user can mark such
a book as unread and then as read; it gets the date of that day.

Everything else stays as it is: the buttons, the two views, the order, the number of books, and adding a book.

## Edge cases

- **Around midnight:** a book marked at 23:59:59 has that day's date, one marked at 00:00:00 the new day's. This also holds
  where the day in UTC is a different one.
- **A page left open over midnight:** the day of the click counts, not the day the page was opened.
- **An old page:** a book that is already read is marked as read again on a later day. It keeps its first date, without an
  error.
- **An old page, for a book read before the update:** marked as read again, it still says only "Read".
- **An old page, for an unread book:** marked as unread again, it stays unread and shows no date.
- **The same book twice:** each of the two has its own date.
- **"Unread books"** never shows a date. A book marked as read there disappears, and "All books" shows it with its date.
- **A book that doesn't exist:** the answer is "Book not found." (status 404), as today, and no book gets a date.

## Acceptance criteria

1. **AC1:** Given the unread book "Emma" and the date 28 December 2026, when the user clicks "Mark as read" at "Emma" in
   "All books", then "All books" is shown again and "Emma" says "Read on 28 Dec 2026".
2. **AC2:** Given "Emma" was marked as read on 28 December 2026, when the user opens the app on 3 January 2027, then "Emma"
   says "Read on 28 Dec 2026".
3. **AC3:** Given a book marked as read on 5 January 2027 and one marked on 30 September 2027, when the user opens "All
   books", then they say "Read on 5 Jan 2027" and "Read on 30 Sep 2027".
4. **AC4:** Given "Emma" says "Read on 28 Dec 2026", when the user clicks "Mark as unread" at "Emma", then "Emma" shows
   neither "Read" nor a date.
5. **AC5:** Given "Emma" was marked as read on 28 December 2026 and then as unread, when the user marks it as read on 3
   January 2027, then "Emma" says "Read on 3 Jan 2027".
6. **AC6:** Given "Emma" was marked as read on 28 December 2026, when "Mark as read" is sent for it again from an old page
   on 3 January 2027, then there is no error and "Emma" says "Read on 28 Dec 2026".
7. **AC7:** Given "Emma" was marked as read on 28 December 2026, when the app is stopped and started again with the same
   database, then "Emma" says "Read on 28 Dec 2026".
8. **AC8:** Given a database from before this change in which "Emma" is read and "Dracula", added after it, is unread, when
   the new version starts with it, then "All books" shows "Dracula" first and "Emma" second, with their authors, "Emma"
   says "Read" without "on" or a date, and "Dracula" is unread.
9. **AC9:** Given "Emma" from AC8, when "Mark as read" is sent for it again from an old page, then there is no error and
   "Emma" still says "Read" without a date.
10. **AC10:** Given "Emma" from AC8, when the user marks it as unread and then, on 3 January 2027, as read, then "Emma" says
    "Read on 3 Jan 2027".
11. **AC11:** Given the app runs on a computer in the time zone Europe/Prague (one hour ahead of UTC in winter), when a book
    is marked as read there at 23:59:59 on 28 December 2026 and another at 00:00:00 on 29 December 2026, then they say "Read
    on 28 Dec 2026" and "Read on 29 Dec 2026".
12. **AC12:** Given a book was marked as read at 00:30 on 29 December 2026 in the time zone Europe/Prague, when the app is
    started again in the time zone America/New_York, then the book still says "Read on 29 Dec 2026".
13. **AC13:** Given "Emma" and "Dracula" are unread, when the user clicks "Mark as read" at "Emma" in "Unread books" on 28
    December 2026, then "Unread books" is shown again with only "Dracula" and without a date, and "All books" shows "Emma"
    with "Read on 28 Dec 2026".
14. **AC14:** Given two books "Emma" by Jane Austen, when the upper one is marked as read on 28 December 2026 and the lower
    one on 3 January 2027, then the upper one says "Read on 28 Dec 2026" and the lower one "Read on 3 Jan 2027".
15. **AC15:** Given "Emma" is the only book and is unread, when a request marks a book that doesn't exist as read, then the
    answer is "Book not found." with status 404, and "Emma" shows neither "Read" nor a date.
16. **AC16:** Given "Emma" is unread, when "Mark as unread" is sent for it again from an old page, then there is no error
    and "Emma" shows neither "Read" nor a date.
