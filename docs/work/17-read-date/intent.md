# Intent: Show when a book was read (#17)

Status: dropped on 2026-12-28: the app should not keep when someone read a book
Issue: [#17](https://github.com/pozyx/reading-list/issues/17)

## Problem

A book marked as read only says "Read". The list doesn't say when that was, and the app doesn't keep it, so there is no
way to look back at what you read this month or last year.

## Who it's for

Someone who keeps their books in the app and looks back at what they have read.

## Success criteria

- A book marked as read shows the date it was marked, for example "Read on 28 Dec 2026".
- The date is still the same on later days and after a restart of the app.
- Marking a book as unread removes its date. Marking it as read again shows the date of the new marking.
- Marking a book as read that is already read keeps its first date.
- After an update, all books from before are still there. Those already marked as read stay read and say only "Read",
  because nobody knows when they were read.
- As today: unread books show no date, both views show the same books in the same order, and marking a book works the
  same way.

## Out of scope

- Entering or changing the date by hand, also for books that were marked as read before the update.
- Showing the time of day.
- Sorting, filtering or counting books by the date they were read.
- A history of several readings: only the latest marking counts.
- Showing when a book was added.
- Other date formats or languages.
- A time zone per user: the date is the day it was where the app runs.
