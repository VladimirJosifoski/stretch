import { eligibleFor, overlaps, scoreOpportunity } from "./opportunities";
import type { Objective, Opportunity, Plan } from "./types";

/**
 * How much a break contributes to a whole-year plan.
 * Unlike the single-break score this must add up sensibly across breaks.
 */
const planValue = (o: Opportunity, hasPreference: boolean): number => {
  const days = hasPreference ? o.totalDays + 0.5 * o.preferredDays : o.totalDays;
  // A tiny penalty per leave day: when two plans give the same days off, keep the cheaper one.
  return days - o.leaveDays * 1e-3;
};

const summarise = (breaks: Opportunity[], budget: number): Plan => {
  const sorted = [...breaks].sort((a, b) => a.start - b.start);
  const leaveUsed = sorted.reduce((s, b) => s + b.leaveDays, 0);
  return {
    breaks: sorted,
    leaveUsed,
    totalDaysOff: sorted.reduce((s, b) => s + b.totalDays, 0),
    leaveLeft: budget - leaveUsed,
  };
};

/**
 * Step 7: choose breaks that don't overlap, fit in the leave budget and don't exceed
 * the number of trips the user wants, maximising the total value.
 *
 * This is weighted interval scheduling with two budgets, solved with dynamic programming:
 *
 *   best[k][b][c] = best plan using only the first k breaks (sorted by end date),
 *                   at most b leave days and at most c breaks
 *
 *   best[k][b][c] = max( best[k-1][b][c],                                   // skip break k
 *                        best[prev(k)][b - leave(k)][c - 1] + value(k) )    // take break k
 *
 * where prev(k) is the number of breaks that end before break k starts.
 */
export const optimisePlan = (
  candidates: Opportunity[],
  budget: number,
  maxBreaks: number,
  value: (o: Opportunity) => number,
): Opportunity[] => {
  if (budget <= 0 || maxBreaks <= 0) return [];
  const items = candidates.filter((o) => o.leaveDays <= budget).sort((a, b) => a.end - b.end);
  const K = items.length;
  const B = budget + 1;
  const C = maxBreaks + 1;
  const at = (k: number, b: number, c: number) => (k * B + b) * C + c;

  // prev[k] = how many items (from the start of the sorted list) end strictly before item k starts
  const ends = items.map((o) => o.end);
  const prev = items.map((o) => {
    let lo = 0;
    let hi = K;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (ends[mid] < o.start) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  });

  const best = new Float64Array((K + 1) * B * C);
  const took = new Uint8Array((K + 1) * B * C);
  for (let k = 1; k <= K; k++) {
    const o = items[k - 1];
    const v = value(o);
    for (let b = 0; b < B; b++) {
      for (let c = 0; c < C; c++) {
        const skip = best[at(k - 1, b, c)];
        const take = o.leaveDays <= b && c >= 1 ? best[at(prev[k - 1], b - o.leaveDays, c - 1)] + v : -Infinity;
        if (take > skip + 1e-9) {
          best[at(k, b, c)] = take;
          took[at(k, b, c)] = 1;
        } else {
          best[at(k, b, c)] = skip;
        }
      }
    }
  }

  const chosen: Opportunity[] = [];
  let k = K;
  let b = budget;
  let c = maxBreaks;
  while (k > 0) {
    if (took[at(k, b, c)]) {
      const o = items[k - 1];
      chosen.push(o);
      b -= o.leaveDays;
      c -= 1;
      k = prev[k - 1];
    } else {
      k--;
    }
  }
  return chosen.reverse();
};

/** The plan the app recommends for a given objective. */
export const buildPlan = (
  all: Opportunity[],
  budget: number,
  maxBreaks: number,
  objective: Objective,
  hasPreference: boolean,
): Plan => {
  const value = (o: Opportunity) => planValue(o, hasPreference);

  if (objective === "longest") {
    // Secure the single longest break first, then spend what's left as well as possible.
    const longest = [...all]
      .filter((o) => o.leaveDays <= budget)
      .sort(
        (a, b) =>
          scoreOpportunity(b, "longest", hasPreference) - scoreOpportunity(a, "longest", hasPreference) ||
          a.start - b.start,
      )[0];
    if (!longest || maxBreaks <= 0) return summarise([], budget);
    const rest = all.filter((o) => !overlaps(o, longest));
    return summarise(
      [longest, ...optimisePlan(rest, budget - longest.leaveDays, maxBreaks - 1, value)],
      budget,
    );
  }

  const pool = all.filter((o) => eligibleFor(o, objective));
  return summarise(optimisePlan(pool, budget, maxBreaks, value), budget);
};

/**
 * The obvious approach, kept for comparison: take the most efficient breaks
 * one by one until the leave or the trips run out. Fast, but it can paint itself into a corner.
 */
export const greedyPlan = (all: Opportunity[], budget: number, maxBreaks: number): Plan => {
  const ranked = [...all].sort((a, b) => b.efficiency - a.efficiency || b.totalDays - a.totalDays);
  const chosen: Opportunity[] = [];
  let left = budget;
  for (const o of ranked) {
    if (chosen.length >= maxBreaks || left === 0) break;
    if (o.leaveDays > left) continue;
    if (chosen.some((c) => overlaps(c, o))) continue;
    chosen.push(o);
    left -= o.leaveDays;
  }
  return summarise(chosen, budget);
};
