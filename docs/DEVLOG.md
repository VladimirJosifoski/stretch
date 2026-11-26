# Stretch — development log

Real issues found while building, in the order they happened. Used as the source for the video's
"testing and refinement" section; nothing here is invented.

## 1. The "optimal" plan was 20 long weekends
- **When:** first run of the full-year optimiser (UK 2027, 20 leave days, objective "most days off").
- **What happened:** the dynamic programme returned 68 days off — 20 separate breaks, almost all of
  them "take a Friday, get a 3-day weekend". Mathematically correct: any single leave day next to a
  weekend is worth 3 days, so spreading leave thin always maximises the count.
- **Why it's wrong as a product:** nobody plans a year as 20 Fridays. A vacation plan needs a sense of
  how many trips you actually want.
- **Fix:** added "how many breaks" (default 4) as a third dimension of the DP:
  best[k][budget][breaks]. The greedy comparison respects the same limit.

## 2. "All ideas" was twelve copies of the same three-week holiday
- **When:** first look at the "All ideas" tab in the browser (UK 2027, objective "most days off").
- **What happened:** single breaks were ranked by "free days captured" (days off minus leave). Longer
  breaks always capture more weekends, so the list was 23-day breaks costing 13–15 leave days, one per
  month — technically valid, useless as ideas.
- **Fix:** rank individual ideas by efficiency × log(length). A 5-day Easter for 1 leave day now comes
  first, ordinary 3-day weekends rank low, and long breaks only rank high when holidays help them.

## 3. Offline fallback, exercised for real
- The development sandbox has no internet, so every load of the app hit the "API failed" path.
  The app fell back to the bundled Nager.Date list and said so in the UI ("Offline — using the built-in
  list"). Not a bug — but it showed the fallback works and that the message is needed.

## 4. "5 days off for 1 days of leave"
- **When:** recording the "one leave day left" test in the browser.
- **What happened:** the headline pluralised "days" unconditionally. Tiny, but it's the biggest text on
  the screen, exactly in the edge case where someone has one day left.
- **Fix:** singular/plural in the summary headline.

## 5. Design refinements after the first look
- Hero headline broke as "Make your / leave / go further." at desktop width → kept "Make your leave" on
  one line and adjusted the type scale.
- Break cards: the right-hand stats column was too narrow and the "already free" line wrapped onto four
  lines → widened the ticket stub.
- Compare view: the first version drew the year as 365 one-pixel columns. It read like a barcode →
  replaced with a timeline: a thin line for the year, month initials, and each break as a block of
  coloured days placed at its real position.

## 6. An added holiday vanished below the list
- **When:** recording the "add your own day off" flow (North Macedonia, adding a company day off in November).
- **What happened:** the holiday list is a short scrolling box sorted by date, so a November entry was
  added out of sight. The count went from 12 to 13, but you couldn't see what had happened.
- **Fix:** after adding, the list scrolls to the new entry and highlights it for a moment.
