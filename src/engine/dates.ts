/**
 * Date helpers that work on whole calendar days in UTC.
 *
 * Every day is represented two ways:
 *  - an ISO string ("2027-05-03") for storage and display
 *  - a day number (days since 1970-01-01) for arithmetic
 *
 * Working in UTC means daylight-saving changes can never turn
 * "one day later" into 23 or 25 hours.
 */

const MS_PER_DAY = 86_400_000;

export type IsoDate = string;

export const toDayNumber = (iso: IsoDate): number => {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / MS_PER_DAY);
};

export const toIso = (dayNumber: number): IsoDate =>
  new Date(dayNumber * MS_PER_DAY).toISOString().slice(0, 10);

/** 0 = Sunday … 6 = Saturday */
export const weekdayOf = (dayNumber: number): number =>
  new Date(dayNumber * MS_PER_DAY).getUTCDay();

export const monthOf = (dayNumber: number): number =>
  new Date(dayNumber * MS_PER_DAY).getUTCMonth();

export const yearOf = (dayNumber: number): number =>
  new Date(dayNumber * MS_PER_DAY).getUTCFullYear();

export const firstDayOfYear = (year: number): number => toDayNumber(`${year}-01-01`);
export const lastDayOfYear = (year: number): number => toDayNumber(`${year}-12-31`);

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTH_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const weekdayShort = (dayNumber: number): string => WEEKDAY_SHORT[weekdayOf(dayNumber)];

/** "Fri 30 Apr" */
export const formatShort = (dayNumber: number): string => {
  const d = new Date(dayNumber * MS_PER_DAY);
  return `${WEEKDAY_SHORT[d.getUTCDay()]} ${d.getUTCDate()} ${MONTH_SHORT[d.getUTCMonth()]}`;
};

/** "30 Apr – 3 May" (adds the year only when it differs from `year`) */
export const formatRange = (start: number, end: number, year?: number): string => {
  const s = new Date(start * MS_PER_DAY);
  const e = new Date(end * MS_PER_DAY);
  const part = (d: Date) => {
    const base = `${d.getUTCDate()} ${MONTH_SHORT[d.getUTCMonth()]}`;
    return year !== undefined && d.getUTCFullYear() !== year ? `${base} ${d.getUTCFullYear()}` : base;
  };
  return start === end ? part(s) : `${part(s)} – ${part(e)}`;
};
