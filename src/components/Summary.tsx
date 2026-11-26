import type { Plan } from "../engine";
import { useCountUp } from "../lib/useCountUp";

export const composition = (p: Plan) => {
  const holidays = p.breaks.reduce((s, b) => s + b.holidaysOnWorkdays, 0);
  const weekends = p.breaks.reduce((s, b) => s + b.weekendDays + b.holidaysOnWeekends, 0);
  return { leave: p.leaveUsed, holidays, weekends, free: holidays + weekends };
};

export const Summary = ({ plan, year, baseline }: { plan: Plan; year: number; baseline: number }) => {
  const total = useCountUp(plan.totalDaysOff);
  const c = composition(plan);
  const parts = [
    { key: "leave", n: c.leave, cls: "bg-leave", label: "your leave" },
    { key: "holidays", n: c.holidays, cls: "bg-holiday", label: "public holidays" },
    { key: "weekends", n: c.weekends, cls: "bg-weekend", label: "weekend days" },
  ];

  if (plan.breaks.length === 0) {
    return (
      <div className="animate-rise">
        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-2">Your {year}</p>
        <h2 className="mt-2 font-display text-[36px] leading-[1.05] text-ink">Nothing to plan yet.</h2>
        <p className="mt-3 max-w-prose text-[15px] text-ink-2">
          Add at least one day of annual leave and a working day or two, and Stretch will find where it goes furthest.
        </p>
      </div>
    );
  }

  return (
    <div className="animate-rise">
      <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-2">Your {year}, stretched</p>
      <h2 className="mt-2 font-display text-[40px] leading-[1.02] tracking-[-0.015em] text-ink sm:text-[56px]">
        <span className="tabular">{total}</span> {plan.totalDaysOff === 1 ? "day" : "days"} off
        <span className="block text-ink-3 sm:inline"> for {plan.leaveUsed} {plan.leaveUsed === 1 ? "day" : "days"} of leave.</span>
      </h2>

      <div className="mt-7 flex h-3 w-full overflow-hidden rounded-full bg-paper-2" role="img" aria-label={`${c.leave} leave days, ${c.holidays} public holidays, ${c.weekends} weekend days`}>
        {parts.map((p, i) =>
          p.n > 0 ? (
            <span
              key={p.key}
              className={`${p.cls} h-full origin-left animate-[grow_700ms_cubic-bezier(0.2,0.7,0.2,1)_both]`}
              style={{ width: `${(p.n / plan.totalDaysOff) * 100}%`, animationDelay: `${150 + i * 120}ms` }}
            />
          ) : null,
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[13px] text-ink-2">
        {parts.map((p) => (
          <li key={p.key} className="flex items-center gap-2">
            <span className={`size-2.5 rounded-full ${p.cls}`} />
            <span className="font-semibold text-ink tabular">{p.n}</span> {p.label}
          </li>
        ))}
      </ul>

      <p className="mt-5 max-w-[62ch] text-[15px] leading-relaxed text-ink-2">
        {c.free} of those days were already yours. Stretch doesn't create days off. It puts your leave right next to
        them, so they join up into {plan.breaks.length === 1 ? "one longer break" : `${plan.breaks.length} longer breaks`}.
        {baseline > 0 && baseline < plan.totalDaysOff && (
          <>
            {" "}
            Booked as ordinary weeks, the same leave would give about{" "}
            <span className="font-semibold text-ink">{baseline} days</span>.
          </>
        )}
        {plan.leaveLeft > 0 && (
          <>
            {" "}
            <span className="text-leave">
              {plan.leaveLeft} {plan.leaveLeft === 1 ? "day" : "days"} of leave left over
            </span>{" "}
            — allow more breaks to use {plan.leaveLeft === 1 ? "it" : "them"}.
          </>
        )}
      </p>
    </div>
  );
};
