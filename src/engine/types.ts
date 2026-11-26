import type { IsoDate } from "./dates";

export type Holiday = {
  date: IsoDate;
  name: string;
  /** "api" = fetched live, "bundled" = shipped with the app, "manual" = added by the user */
  source: "api" | "bundled" | "manual";
};

/**
 * What a single day is, before any leave is booked.
 *  - work:     an ordinary working day (leave would be needed)
 *  - weekend:  a non-working day from the user's work-week settings
 *  - holiday:  a public holiday (on a working day or on a weekend)
 *
 * Days just outside the planning year are kept with `inYear: false`: only their
 * weekend status is known, and leave can't be booked on them.
 */
export type DayKind = "work" | "weekend" | "holiday";

export type Day = {
  n: number; // day number
  kind: DayKind;
  /** true when the day is a working day according to the work week (ignoring holidays) */
  isWorkWeekday: boolean;
  holidayName?: string;
  inYear: boolean;
};

export type Preferences = {
  year: number;
  leaveBalance: number;
  /** weekdays (0 = Sun … 6 = Sat) that are normally worked */
  workingWeekdays: number[];
  holidays: Holiday[];
  /** months (0–11) the user would like to travel in; empty = no preference */
  preferredMonths: number[];
  /** how many separate breaks the yearly plan may contain */
  maxBreaks: number;
  objective: Objective;
};

export type Objective = "most-days" | "longest" | "short-breaks";

export type Opportunity = {
  id: string;
  start: number;
  end: number;
  totalDays: number;
  leaveDays: number;
  /** public holidays inside the break that fall on a working day (they save leave) */
  holidaysOnWorkdays: number;
  /** public holidays inside the break that fall on a weekend (no extra day) */
  holidaysOnWeekends: number;
  /** non-working days from the work week (weekends), not counting holidays */
  weekendDays: number;
  /** totalDays / leaveDays */
  efficiency: number;
  /** the leave days to book, as day numbers */
  leaveDates: number[];
  holidayNames: string[];
  /** days of the break that fall in a preferred month */
  preferredDays: number;
};

export type Plan = {
  breaks: Opportunity[];
  leaveUsed: number;
  totalDaysOff: number;
  leaveLeft: number;
};
