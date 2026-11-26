import { useMemo, useState } from "react";
import { dayAt, formatShort, MONTH_LONG, toDayNumber, weekdayOf, type Opportunity, type YearCalendar as Cal } from "../engine";
import { Legend, ROLE_LABEL, roleOf, type Role } from "./days";

const cellColour: Record<Role, string> = {
  leave: "bg-leave text-white font-semibold",
  holiday: "bg-holiday text-white font-semibold",
  weekend: "bg-weekend/70 text-weekend-ink",
  work: "text-ink-2",
};

export const YearCalendar = ({
  cal,
  breaks,
  selectedId,
  onSelect,
  preferredMonths,
}: {
  cal: Cal;
  breaks: Opportunity[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  preferredMonths: number[];
}) => {
  const [hover, setHover] = useState<number | null>(null);
  const leave = useMemo(() => new Set(breaks.flatMap((b) => b.leaveDates)), [breaks]);
  const breakOf = useMemo(() => {
    const m = new Map<number, Opportunity>();
    for (const b of breaks) for (let n = b.start; n <= b.end; n++) m.set(n, b);
    return m;
  }, [breaks]);

  const hovered = hover !== null ? dayAt(cal, hover) : undefined;
  const hoveredBreak = hover !== null ? breakOf.get(hover) : undefined;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Legend />
        <p className="min-h-5 text-[13px] text-ink-2" aria-live="polite">
          {hovered && hover !== null ? (
            <>
              <span className="font-medium text-ink">{formatShort(hover)}</span> ·{" "}
              {hovered.holidayName ?? ROLE_LABEL[roleOf(cal, hover, leave)]}
              {hoveredBreak && ` · part of a ${hoveredBreak.totalDays}-day break`}
            </>
          ) : (
            "Hover a day for details"
          )}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-x-8 gap-y-8 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {MONTH_LONG.map((name, m) => {
          const first = toDayNumber(`${cal.year}-${String(m + 1).padStart(2, "0")}-01`);
          const next = m === 11 ? toDayNumber(`${cal.year + 1}-01-01`) : toDayNumber(`${cal.year}-${String(m + 2).padStart(2, "0")}-01`);
          const lead = (weekdayOf(first) + 6) % 7; // Monday-first grid
          const cells: (number | null)[] = [...Array(lead).fill(null)];
          for (let n = first; n < next; n++) cells.push(n);
          return (
            <section key={m} aria-label={name}>
              <h4 className="mb-2 flex items-baseline justify-between">
                <span className="font-display text-[17px] text-ink">{name}</span>
                {preferredMonths.includes(m) && (
                  <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-sun">preferred</span>
                )}
              </h4>
              <div className="grid grid-cols-7 gap-[3px] text-center text-[10px] uppercase tracking-wide text-ink-3">
                {["M", "T", "W", "T", "F", "S", "S"].map((l, i) => (
                  <span key={i} className="pb-1">{l}</span>
                ))}
                {cells.map((n, i) => {
                  if (n === null) return <span key={`e${i}`} />;
                  const role = roleOf(cal, n, leave);
                  const b = breakOf.get(n);
                  const isSel = b && b.id === selectedId;
                  return (
                    <button
                      key={n}
                      type="button"
                      onMouseEnter={() => setHover(n)}
                      onMouseLeave={() => setHover(null)}
                      onFocus={() => setHover(n)}
                      onClick={() => b && onSelect?.(b.id)}
                      title={`${formatShort(n)} — ${dayAt(cal, n)?.holidayName ?? ROLE_LABEL[role]}`}
                      className={`relative grid aspect-square place-items-center rounded-[3px] text-[11px] normal-case tracking-normal tabular transition-transform duration-150 hover:scale-110 ${cellColour[role]} ${
                        b ? "after:absolute after:inset-x-0 after:-bottom-[2px] after:h-[2px] after:bg-ink/70" : ""
                      } ${isSel ? "z-10 scale-110 shadow-[0_0_0_2px_var(--color-ink)]" : ""}`}
                    >
                      {new Date(n * 86_400_000).getUTCDate()}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
