import { firstDayOfYear, lastDayOfYear, toDayNumber, weekdayOf } from "./dates";
import type { Day, Holiday } from "./types";

/** How many days either side of the planning year we look at, so a break can run into them. */
export const YEAR_MARGIN = 10;

export type YearCalendar = {
  year: number;
  /** day number of days[0] */
  offset: number;
  days: Day[];
  firstInYear: number;
  lastInYear: number;
};

/**
 * Step 1 + 2 of the algorithm: lay the year out as a row of days and
 * label each one as a working day, a weekend day or a public holiday.
 */
export const buildCalendar = (
  year: number,
  workingWeekdays: number[],
  holidays: Holiday[],
): YearCalendar => {
  const firstInYear = firstDayOfYear(year);
  const lastInYear = lastDayOfYear(year);
  const offset = firstInYear - YEAR_MARGIN;
  const working = new Set(workingWeekdays);

  const holidayNames = new Map<number, string[]>();
  for (const h of holidays) {
    const n = toDayNumber(h.date);
    if (n < firstInYear || n > lastInYear) continue; // only this year's holidays are known
    holidayNames.set(n, [...(holidayNames.get(n) ?? []), h.name]);
  }

  const days: Day[] = [];
  for (let n = offset; n <= lastInYear + YEAR_MARGIN; n++) {
    const isWorkWeekday = working.has(weekdayOf(n));
    const names = holidayNames.get(n);
    const inYear = n >= firstInYear && n <= lastInYear;
    days.push({
      n,
      inYear,
      isWorkWeekday,
      kind: names ? "holiday" : isWorkWeekday ? "work" : "weekend",
      holidayName: names ? [...new Set(names)].join(" · ") : undefined,
    });
  }
  return { year, offset, days, firstInYear, lastInYear };
};

export const dayAt = (cal: YearCalendar, n: number): Day | undefined => cal.days[n - cal.offset];

/** A day you don't have to work, before booking any leave. */
export const isFree = (d: Day | undefined): boolean => !!d && d.kind !== "work";
