import { buildCalendar, type YearCalendar } from "./calendar";
import { findOpportunities, topSuggestions } from "./opportunities";
import { buildPlan, greedyPlan } from "./plan";
import type { Objective, Opportunity, Plan, Preferences } from "./types";

export * from "./types";
export * from "./dates";
export { buildCalendar, dayAt, isFree } from "./calendar";
export type { YearCalendar } from "./calendar";
export { findOpportunities, topSuggestions, alternativesFor, scoreOpportunity } from "./opportunities";
export { buildPlan, greedyPlan, optimisePlan } from "./plan";
export { baselineDaysOff } from "./baseline";

/** No single suggested break needs more leave than this, however large the balance. */
export const MAX_LEAVE_PER_BREAK = 15;

export type Analysis = {
  calendar: YearCalendar;
  all: Opportunity[];
  suggestions: Opportunity[];
  plan: Plan;
  /** the recommended plan under every objective, for the comparison view */
  plans: Record<Objective, Plan>;
  greedy: Plan;
};

export const analyse = (prefs: Preferences): Analysis => {
  const calendar = buildCalendar(prefs.year, prefs.workingWeekdays, prefs.holidays);
  const maxLeave = Math.max(0, Math.min(prefs.leaveBalance, MAX_LEAVE_PER_BREAK));
  const all = maxLeave > 0 ? findOpportunities(calendar, { maxLeave, preferredMonths: prefs.preferredMonths }) : [];
  const hasPreference = prefs.preferredMonths.length > 0;
  const plans = {
    "most-days": buildPlan(all, prefs.leaveBalance, prefs.maxBreaks, "most-days", hasPreference),
    longest: buildPlan(all, prefs.leaveBalance, prefs.maxBreaks, "longest", hasPreference),
    "short-breaks": buildPlan(all, prefs.leaveBalance, prefs.maxBreaks, "short-breaks", hasPreference),
  } satisfies Record<Objective, Plan>;

  return {
    calendar,
    all,
    suggestions: topSuggestions(all, prefs.objective, hasPreference),
    plan: plans[prefs.objective],
    plans,
    greedy: greedyPlan(all, prefs.leaveBalance, prefs.maxBreaks),
  };
};
