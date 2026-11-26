import { dayAt, weekdayOf, type Opportunity, type YearCalendar } from "../engine";

export type Role = "leave" | "holiday" | "weekend" | "work";

export const roleOf = (cal: YearCalendar, n: number, leave: Set<number>): Role => {
  if (leave.has(n)) return "leave";
  const d = dayAt(cal, n);
  if (!d) return weekdayOf(n) === 0 || weekdayOf(n) === 6 ? "weekend" : "work";
  return d.kind;
};

export const ROLE_LABEL: Record<Role, string> = {
  leave: "Annual leave",
  holiday: "Public holiday",
  weekend: "Weekend",
  work: "Working day",
};

export const roleClass: Record<Role, string> = {
  leave: "bg-leave text-white",
  holiday: "bg-holiday text-white",
  weekend: "bg-weekend text-weekend-ink",
  work: "bg-work text-ink-3 ring-1 ring-inset ring-line",
};

export const Legend = ({ className = "" }: { className?: string }) => (
  <ul className={`flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-ink-2 ${className}`}>
    {(["leave", "holiday", "weekend", "work"] as Role[]).map((r) => (
      <li key={r} className="flex items-center gap-2">
        <span className={`inline-block size-3 rounded-[3px] ${roleClass[r]}`} />
        {ROLE_LABEL[r]}
      </li>
    ))}
  </ul>
);

const LETTER = ["S", "M", "T", "W", "T", "F", "S"];

/** One small square per day of a break, so you can see its shape at a glance. */
export const DayStrip = ({
  cal,
  o,
  size = "md",
  animate = false,
}: {
  cal: YearCalendar;
  o: Opportunity;
  size?: "sm" | "md";
  animate?: boolean;
}) => {
  const leave = new Set(o.leaveDates);
  const days = Array.from({ length: o.totalDays }, (_, i) => o.start + i);
  const box = size === "sm" ? "size-[14px] text-[0px]" : "size-6 text-[10px]";
  return (
    <div className="flex flex-wrap gap-[3px]" aria-hidden>
      {days.map((n, i) => {
        const r = roleOf(cal, n, leave);
        return (
          <span
            key={n}
            className={`${box} ${roleClass[r]} grid place-items-center rounded-[3px] font-medium ${animate ? "animate-pop" : ""}`}
            style={animate ? { animationDelay: `${i * 28}ms` } : undefined}
          >
            {LETTER[weekdayOf(n)]}
          </span>
        );
      })}
    </div>
  );
};
