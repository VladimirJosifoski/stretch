import { monthOf } from "./dates";
import { dayAt, isFree, type YearCalendar } from "./calendar";
import type { Objective, Opportunity } from "./types";

export type FindOptions = {
  /** never suggest a single break that needs more leave than this */
  maxLeave: number;
  preferredMonths?: number[];
};

/**
 * Steps 3–5: every way of booking a run of consecutive working days as leave,
 * stretched out to swallow the free days on either side.
 *
 * A break is always "maximal": it starts the day after a working day and ends the
 * day before one. Booking Thu–Fri next to a weekend gives Thu–Sun, never Thu–Sat.
 */
export const findOpportunities = (cal: YearCalendar, opts: FindOptions): Opportunity[] => {
  const preferred = new Set(opts.preferredMonths ?? []);
  const workDays = cal.days.filter((d) => d.inYear && d.kind === "work").map((d) => d.n);
  const result: Opportunity[] = [];

  for (let i = 0; i < workDays.length; i++) {
    for (let j = i; j < workDays.length && j - i + 1 <= opts.maxLeave; j++) {
      let start = workDays[i];
      let end = workDays[j];
      while (isFree(dayAt(cal, start - 1))) start--;
      while (isFree(dayAt(cal, end + 1))) end++;

      const leaveDates = workDays.slice(i, j + 1);
      const totalDays = end - start + 1;
      if (totalDays === leaveDates.length) continue; // no free days gained at all

      result.push(describe(cal, start, end, leaveDates, preferred));
    }
  }
  return result;
};

const describe = (
  cal: YearCalendar,
  start: number,
  end: number,
  leaveDates: number[],
  preferred: Set<number>,
): Opportunity => {
  let holidaysOnWorkdays = 0;
  let holidaysOnWeekends = 0;
  let weekendDays = 0;
  let preferredDays = 0;
  const holidayNames: string[] = [];

  for (let n = start; n <= end; n++) {
    const d = dayAt(cal, n)!;
    if (d.kind === "holiday") {
      if (d.isWorkWeekday) holidaysOnWorkdays++;
      else holidaysOnWeekends++;
      holidayNames.push(d.holidayName!);
    } else if (d.kind === "weekend") {
      weekendDays++;
    }
    if (preferred.has(monthOf(n))) preferredDays++;
  }

  const totalDays = end - start + 1;
  return {
    id: `${start}-${end}`,
    start,
    end,
    totalDays,
    leaveDays: leaveDates.length,
    holidaysOnWorkdays,
    holidaysOnWeekends,
    weekendDays,
    efficiency: totalDays / leaveDates.length,
    leaveDates,
    holidayNames,
    preferredDays,
  };
};

/** Short breaks: at most this many leave days. */
export const SHORT_BREAK_MAX_LEAVE = 4;

/** How much a break is worth when it is ranked on its own (step 6). */
export const scoreOpportunity = (o: Opportunity, objective: Objective, hasPreference: boolean): number => {
  const preferenceBoost = hasPreference ? 1 + (0.5 * o.preferredDays) / o.totalDays : 1;
  switch (objective) {
    case "short-breaks":
      // the best ratio of days off to leave, slightly favouring the longer of two equal ratios
      return (o.efficiency + o.totalDays / 1000) * preferenceBoost;
    case "longest":
      // the longest break, and among equally long ones the cheapest
      return (o.totalDays - o.leaveDays / 100) * preferenceBoost;
    case "most-days":
    default:
      // efficiency, but a 9-day break at 2.25x beats a 3-day weekend at 3x:
      // ratio × log(length) rewards breaks that are both efficient and worth taking
      return o.efficiency * Math.log(o.totalDays) * preferenceBoost;
  }
};

export const eligibleFor = (o: Opportunity, objective: Objective): boolean =>
  objective === "short-breaks" ? o.leaveDays <= SHORT_BREAK_MAX_LEAVE : true;

export const overlaps = (a: Opportunity, b: Opportunity): boolean => a.start <= b.end && b.start <= a.end;

/**
 * The list of suggestions shown to the user: highest score first, and never two
 * versions of the same holiday (overlapping breaks are folded into "alternatives").
 */
export const topSuggestions = (
  all: Opportunity[],
  objective: Objective,
  hasPreference: boolean,
  limit = 12,
): Opportunity[] => {
  const ranked = all
    .filter((o) => eligibleFor(o, objective))
    .map((o) => ({ o, s: scoreOpportunity(o, objective, hasPreference) }))
    .sort((a, b) => b.s - a.s || a.o.start - b.o.start);

  const picked: Opportunity[] = [];
  for (const { o } of ranked) {
    if (picked.length >= limit) break;
    if (picked.some((p) => overlaps(p, o))) continue;
    picked.push(o);
  }
  return picked;
};

/** Other ways to take roughly the same holiday: shorter, longer, cheaper. */
export const alternativesFor = (all: Opportunity[], target: Opportunity, limit = 4): Opportunity[] =>
  all
    .filter((o) => o.id !== target.id && overlaps(o, target))
    .sort((a, b) => b.efficiency - a.efficiency || b.totalDays - a.totalDays)
    .reduce<Opportunity[]>((acc, o) => {
      // one alternative per leave cost keeps the list readable
      if (!acc.some((a) => a.leaveDays === o.leaveDays)) acc.push(o);
      return acc;
    }, [])
    .sort((a, b) => a.leaveDays - b.leaveDays)
    .slice(0, limit);
