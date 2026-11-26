import { buildCalendar, dayAt, isFree } from "./calendar";
import { toDayNumber } from "./dates";

/**
 * The "before" picture: what the same leave gets you if you book it without
 * looking at public holidays — whole blocks starting on the first working day
 * of a week, in a stretch of the calendar with no holidays at all.
 *
 * Leave is split as evenly as possible across `breaks` trips.
 */
export const baselineDaysOff = (workingWeekdays: number[], leave: number, breaks: number): number => {
  if (leave <= 0 || breaks <= 0 || workingWeekdays.length === 0) return 0;
  const cal = buildCalendar(2027, workingWeekdays, []);
  // first working day after a free day, from early February (no holidays involved)
  let start = toDayNumber("2027-02-01");
  while (!(dayAt(cal, start)?.kind === "work" && isFree(dayAt(cal, start - 1)))) start++;

  const trips = Math.min(breaks, leave);
  let total = 0;
  for (let t = 0; t < trips; t++) {
    const l = Math.floor(leave / trips) + (t < leave % trips ? 1 : 0);
    let n = start;
    let booked = 0;
    while (booked < l) {
      if (dayAt(cal, n)!.kind === "work") booked++;
      n++;
    }
    let end = n - 1;
    while (isFree(dayAt(cal, end + 1))) end++;
    let s = start;
    while (isFree(dayAt(cal, s - 1))) s--;
    total += end - s + 1;
  }
  return total;
};
