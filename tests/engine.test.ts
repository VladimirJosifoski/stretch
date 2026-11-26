import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analyse,
  buildCalendar,
  dayAt,
  findOpportunities,
  optimisePlan,
  toDayNumber,
  toIso,
  topSuggestions,
  weekdayOf,
  type Holiday,
  type Opportunity,
  type Preferences,
} from "../src/engine/index";
import { COUNTRIES } from "../src/data/holidays2027";

const MON_FRI = [1, 2, 3, 4, 5];
const h = (date: string, name = "Holiday"): Holiday => ({ date, name, source: "manual" });
const d = toDayNumber;
const countryHolidays = (code: string) =>
  COUNTRIES.find((c) => c.code === code)!.holidays.map(([date, name]) => h(date, name));

const prefs = (over: Partial<Preferences> = {}): Preferences => ({
  year: 2027,
  leaveBalance: 20,
  workingWeekdays: MON_FRI,
  holidays: [],
  preferredMonths: [],
  maxBreaks: 4,
  objective: "most-days",
  ...over,
});

const find = (all: Opportunity[], startIso: string, endIso: string) =>
  all.find((o) => o.start === d(startIso) && o.end === d(endIso));

// ---------------------------------------------------------------- dates

test("day numbers are exact across daylight-saving changes", () => {
  // EU clocks change on 28 Mar and 31 Oct 2027; US on 14 Mar and 7 Nov.
  for (const iso of ["2027-03-14", "2027-03-28", "2027-10-31", "2027-11-07"]) {
    assert.equal(d(iso) + 1 - d(iso), 1);
    assert.equal(toIso(d(iso)), iso);
  }
  assert.equal(d("2027-12-31") - d("2027-01-01"), 364);
  assert.equal(weekdayOf(d("2027-01-01")), 5); // a Friday
});

// ---------------------------------------------------------------- classification

test("each day is classified as work, weekend or holiday", () => {
  const cal = buildCalendar(2027, MON_FRI, [h("2027-05-03", "Early May")]);
  assert.equal(dayAt(cal, d("2027-05-03"))!.kind, "holiday");
  assert.equal(dayAt(cal, d("2027-05-04"))!.kind, "work");
  assert.equal(dayAt(cal, d("2027-05-08"))!.kind, "weekend");
});

test("two holidays on one date are merged, not double-counted", () => {
  const cal = buildCalendar(2027, MON_FRI, [h("2027-05-03", "A"), h("2027-05-03", "B"), h("2027-05-03", "A")]);
  assert.equal(dayAt(cal, d("2027-05-03"))!.holidayName, "A · B");
});

test("holidays from another year are ignored", () => {
  const cal = buildCalendar(2027, MON_FRI, [h("2028-01-03")]);
  assert.equal(dayAt(cal, d("2028-01-03"))!.kind, "work");
});

// ---------------------------------------------------------------- opportunities

test("a Thursday holiday plus one day of leave on Friday gives a four-day weekend", () => {
  // 11 Nov 2027 is a Thursday
  const cal = buildCalendar(2027, MON_FRI, [h("2027-11-11")]);
  const all = findOpportunities(cal, { maxLeave: 5 });
  const o = find(all, "2027-11-11", "2027-11-14")!;
  assert.ok(o, "Thu–Sun break should exist");
  assert.equal(o.leaveDays, 1);
  assert.equal(o.totalDays, 4);
  assert.equal(o.holidaysOnWorkdays, 1);
  assert.equal(o.weekendDays, 2);
  assert.deepEqual(o.leaveDates, [d("2027-11-12")]);
});

test("breaks are maximal: leave next to a weekend always includes the whole weekend", () => {
  const cal = buildCalendar(2027, MON_FRI, []);
  const all = findOpportunities(cal, { maxLeave: 2 });
  for (const o of all) {
    assert.equal(dayAt(cal, o.start - 1)!.kind, "work");
    assert.equal(dayAt(cal, o.end + 1)!.kind, "work");
  }
});

test("a holiday on a weekend creates no extra day off", () => {
  // 1 May 2027 is a Saturday
  const withHoliday = findOpportunities(buildCalendar(2027, MON_FRI, [h("2027-05-01")]), { maxLeave: 1 });
  const o = find(withHoliday, "2027-04-30", "2027-05-02")!;
  assert.equal(o.totalDays, 3);
  assert.equal(o.leaveDays, 1);
  assert.equal(o.holidaysOnWorkdays, 0);
  assert.equal(o.holidaysOnWeekends, 1);
  assert.equal(o.weekendDays, 1); // Sunday; Saturday is counted once, as the holiday
});

test("several holidays close together are bridged", () => {
  // Thu 25 Mar and Tue 30 Mar as holidays: taking Fri 26 and Mon 29 gives Thu–Tue (6 days)
  const cal = buildCalendar(2027, MON_FRI, [h("2027-03-25"), h("2027-03-30")]);
  const o = find(findOpportunities(cal, { maxLeave: 3 }), "2027-03-25", "2027-03-30")!;
  assert.equal(o.leaveDays, 2);
  assert.equal(o.totalDays, 6);
});

test("a year with no public holidays still finds long weekends", () => {
  const a = analyse(prefs({ holidays: [], objective: "short-breaks" }));
  assert.ok(a.suggestions.length > 0);
  assert.equal(Math.max(...a.all.map((o) => o.efficiency)), 3); // Fri or Mon -> 3 days
});

test("a Sunday–Thursday working week treats Friday and Saturday as the weekend", () => {
  const cal = buildCalendar(2027, [0, 1, 2, 3, 4], []);
  assert.equal(dayAt(cal, d("2027-05-07"))!.kind, "weekend"); // Friday
  assert.equal(dayAt(cal, d("2027-05-09"))!.kind, "work"); // Sunday
  const o = find(findOpportunities(cal, { maxLeave: 1 }), "2027-05-06", "2027-05-08")!;
  assert.equal(o.leaveDays, 1); // Thursday + Fri/Sat weekend
});

test("a four-day week makes a single day of leave worth four days", () => {
  const a = analyse(prefs({ workingWeekdays: [1, 2, 3, 4], objective: "short-breaks" }));
  assert.equal(Math.max(...a.all.map((o) => o.efficiency)), 4);
});

test("breaks can run past 31 December, but leave is only booked inside the year", () => {
  const cal = buildCalendar(2027, MON_FRI, []);
  const all = findOpportunities(cal, { maxLeave: 3 });
  // Wed 29 – Fri 31 Dec as leave, then the weekend of 1–2 Jan 2028
  const o = find(all, "2027-12-29", "2028-01-02")!;
  assert.ok(o);
  assert.equal(o.leaveDays, 3);
  assert.equal(o.totalDays, 5);
  for (const o2 of all) for (const n of o2.leaveDates) assert.ok(n >= d("2027-01-01") && n <= d("2027-12-31"));
});

test("breaks can start before 1 January", () => {
  // 1 Jan 2027 is a Friday holiday; Mon 4 Jan as leave gives Fri–Mon.
  const all = findOpportunities(buildCalendar(2027, MON_FRI, [h("2027-01-01")]), { maxLeave: 1 });
  assert.ok(find(all, "2027-01-01", "2027-01-04"));
  // and with Thu 31 Dec 2026 outside the year, no break can book it
  assert.ok(all.every((o) => o.start >= d("2026-12-26")));
});

test("the suggestion list never shows two overlapping breaks", () => {
  for (const c of COUNTRIES) {
    for (const objective of ["most-days", "longest", "short-breaks"] as const) {
      const s = analyse(prefs({ holidays: countryHolidays(c.code), objective })).suggestions;
      for (let i = 0; i < s.length; i++)
        for (let j = i + 1; j < s.length; j++)
          assert.ok(s[i].end < s[j].start || s[j].end < s[i].start, `${c.code} ${objective}`);
    }
  }
});

// ---------------------------------------------------------------- plans

const planIsValid = (p: { breaks: Opportunity[]; leaveUsed: number }, budget: number, maxBreaks: number) => {
  assert.ok(p.leaveUsed <= budget, "within leave balance");
  assert.ok(p.breaks.length <= maxBreaks, "within trip limit");
  const sorted = [...p.breaks].sort((a, b) => a.start - b.start);
  for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i - 1].end < sorted[i].start, "no overlap");
  assert.equal(
    p.leaveUsed,
    p.breaks.reduce((s, b) => s + b.leaveDays, 0),
  );
};

test("every plan, for every country and objective, respects balance, trips and overlap", () => {
  for (const c of COUNTRIES)
    for (const budget of [0, 1, 5, 12, 25])
      for (const maxBreaks of [1, 3, 6])
        for (const objective of ["most-days", "longest", "short-breaks"] as const) {
          const a = analyse(prefs({ holidays: countryHolidays(c.code), leaveBalance: budget, maxBreaks, objective }));
          planIsValid(a.plan, budget, maxBreaks);
          planIsValid(a.greedy, budget, maxBreaks);
        }
});

test("with one leave day left, the plan is the single best break", () => {
  const a = analyse(prefs({ holidays: countryHolidays("GB"), leaveBalance: 1 }));
  assert.equal(a.plan.breaks.length, 1);
  assert.equal(a.plan.leaveUsed, 1);
  assert.equal(a.plan.totalDaysOff, 5); // Thu 25 Mar + Good Friday … Easter Monday, or Christmas
});

test("with no leave, there is no plan", () => {
  const a = analyse(prefs({ leaveBalance: 0, holidays: countryHolidays("GB") }));
  assert.equal(a.plan.breaks.length, 0);
  assert.equal(a.all.length, 0);
});

test("the dynamic programme matches brute force on small random cases", () => {
  let seed = 7;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  for (let round = 0; round < 300; round++) {
    const items: Opportunity[] = Array.from({ length: 9 }, (_, i) => {
      const start = Math.floor(rand() * 40);
      const len = 2 + Math.floor(rand() * 8);
      const leave = 1 + Math.floor(rand() * 5);
      return { id: String(i), start, end: start + len - 1, totalDays: len, leaveDays: leave } as Opportunity;
    });
    const budget = 1 + Math.floor(rand() * 10);
    const maxBreaks = 1 + Math.floor(rand() * 3);
    const value = (o: Opportunity) => o.totalDays;

    let bestBrute = 0;
    for (let mask = 0; mask < 1 << items.length; mask++) {
      const set = items.filter((_, i) => mask & (1 << i));
      if (set.length > maxBreaks) continue;
      if (set.reduce((s, o) => s + o.leaveDays, 0) > budget) continue;
      if (set.some((a, i) => set.some((b, j) => i < j && a.start <= b.end && b.start <= a.end))) continue;
      bestBrute = Math.max(bestBrute, set.reduce((s, o) => s + value(o), 0));
    }
    const dp = optimisePlan(items, budget, maxBreaks, value);
    assert.equal(dp.reduce((s, o) => s + value(o), 0), bestBrute, `round ${round}`);
  }
});

test("the optimised plan is never worse than picking the most efficient breaks greedily", () => {
  for (const c of COUNTRIES) {
    const a = analyse(prefs({ holidays: countryHolidays(c.code) }));
    assert.ok(a.plans["most-days"].totalDaysOff >= a.greedy.totalDaysOff, c.code);
  }
});

test("preferred months pull the plan towards them", () => {
  const base = analyse(prefs({ holidays: countryHolidays("GB"), maxBreaks: 2 }));
  const summer = analyse(prefs({ holidays: countryHolidays("GB"), maxBreaks: 2, preferredMonths: [6, 7] }));
  const summerDays = summer.plan.breaks.reduce((s, b) => s + b.preferredDays, 0);
  assert.ok(summerDays > 0);
  assert.notDeepEqual(
    summer.plan.breaks.map((b) => b.id),
    base.plan.breaks.map((b) => b.id),
  );
});

test("short-break suggestions never need more than four days of leave", () => {
  const a = analyse(prefs({ holidays: countryHolidays("DE"), objective: "short-breaks" }));
  assert.ok(a.suggestions.every((o) => o.leaveDays <= 4));
  assert.ok(topSuggestions(a.all, "short-breaks", false).every((o) => o.leaveDays <= 4));
});

test("the 'without a plan' baseline books plain weeks: five days of leave give nine days off", async () => {
  const { baselineDaysOff } = await import("../src/engine/index");
  assert.equal(baselineDaysOff(MON_FRI, 5, 1), 9);
  assert.equal(baselineDaysOff(MON_FRI, 20, 4), 36);
  assert.equal(baselineDaysOff(MON_FRI, 0, 4), 0);
});
