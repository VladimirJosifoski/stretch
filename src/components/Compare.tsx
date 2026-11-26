import { formatRange, type Objective, type Plan, type YearCalendar } from "../engine";
import { roleOf, roleClass } from "./days";
import { OBJECTIVES } from "./PreferencesPanel";

const MONTH_INITIAL = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

/** The year as a timeline, with each break drawn as a block of coloured days. */
const YearStrip = ({ cal, plan }: { cal: YearCalendar; plan: Plan }) => {
  const span = cal.lastInYear - cal.firstInYear + 1 + 7; // room for a break running into January
  const pct = (n: number) => `${((n - cal.firstInYear) / span) * 100}%`;
  const leave = new Set(plan.breaks.flatMap((b) => b.leaveDates));
  return (
    <div aria-hidden>
      <div className="relative h-7">
        <div className="absolute inset-x-0 top-1/2 h-px bg-line" />
        {plan.breaks.map((b) => (
          <div
            key={b.id}
            className="absolute top-0 flex h-full origin-left animate-[grow_600ms_cubic-bezier(0.2,0.7,0.2,1)_both] gap-px"
            style={{ left: pct(b.start), width: `calc(${((b.end - b.start + 1) / span) * 100}% )` }}
          >
            {Array.from({ length: b.totalDays }, (_, i) => b.start + i).map((n) => (
              <span key={n} className={`flex-1 rounded-[1px] ${roleClass[roleOf(cal, n, leave)].split(" ")[0]}`} />
            ))}
          </div>
        ))}
      </div>
      <div className="relative mt-1 h-3 text-[10px] text-ink-3">
        {MONTH_INITIAL.map((m, i) => {
          const first = cal.firstInYear + Math.round((i * 365) / 12);
          return (
            <span key={i} className="absolute" style={{ left: pct(first) }}>
              {m}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export const Compare = ({
  cal,
  plans,
  active,
  onPick,
  greedy,
  baseline,
  maxBreaks,
}: {
  cal: YearCalendar;
  plans: Record<Objective, Plan>;
  active: Objective;
  onPick: (o: Objective) => void;
  greedy: Plan;
  baseline: number;
  maxBreaks: number;
}) => {
  const rows = OBJECTIVES.map((o) => ({ ...o, plan: plans[o.id] }));
  const best = Math.max(...rows.map((r) => r.plan.totalDaysOff));
  return (
    <div className="grid gap-10">
      <div className="grid gap-3">
        {rows.map((r) => {
          const longest = Math.max(0, ...r.plan.breaks.map((b) => b.totalDays));
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => onPick(r.id)}
              className={`grid gap-4 border bg-white p-5 text-left transition sm:p-6 ${
                active === r.id ? "border-ink" : "border-line hover:border-ink-3"
              }`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <h3 className="font-display text-[22px] text-ink">{r.title}</h3>
                  <p className="text-[13px] text-ink-2">{r.blurb}</p>
                </div>
                <dl className="flex gap-6 text-right">
                  <div>
                    <dt className="text-[11px] uppercase tracking-[0.1em] text-ink-3">Days off</dt>
                    <dd className={`font-display text-[28px] leading-none tabular ${r.plan.totalDaysOff === best ? "text-leave" : "text-ink"}`}>
                      {r.plan.totalDaysOff}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-[0.1em] text-ink-3">Longest</dt>
                    <dd className="font-display text-[28px] leading-none text-ink tabular">{longest}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-[0.1em] text-ink-3">Leave</dt>
                    <dd className="font-display text-[28px] leading-none text-ink tabular">{r.plan.leaveUsed}</dd>
                  </div>
                </dl>
              </div>
              <YearStrip cal={cal} plan={r.plan} />
              <p className="text-[12px] text-ink-3">
                {r.plan.breaks.map((b) => `${formatRange(b.start, b.end, cal.year)} (${b.totalDays})`).join(" · ") || "No breaks"}
              </p>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 border-t border-line pt-8 sm:grid-cols-2">
        <div>
          <h4 className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-2">Without a plan</h4>
          <p className="mt-2 font-display text-[32px] leading-none text-ink tabular">{baseline} days</p>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-2">
            The same leave and number of breaks, booked as plain weeks that don't touch a public holiday.
          </p>
        </div>
        <div>
          <h4 className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-2">Best breaks first</h4>
          <p className="mt-2 font-display text-[32px] leading-none text-ink tabular">{greedy.totalDaysOff} days</p>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-2">
            {greedy.leaveLeft > 0 && greedy.breaks.length >= maxBreaks
              ? `Taking the most efficient breaks one at a time fills all ${maxBreaks} breaks with only ${greedy.leaveUsed} days of leave, and the rest goes unused.`
              : "Taking the most efficient breaks one at a time, without planning the whole year together."}
            {greedy.totalDaysOff < best && " Planning the whole year at once does better."}
          </p>
        </div>
      </div>
    </div>
  );
};
