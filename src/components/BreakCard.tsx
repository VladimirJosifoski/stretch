import { formatShort, type Opportunity, type YearCalendar } from "../engine";
import { DayStrip } from "./days";

/**
 * The leave to book. The leave days of a break are every working day between the
 * first and the last one, so a single range always describes them.
 */
export const leaveRanges = (dates: number[]): string => {
  if (dates.length === 0) return "";
  const first = dates[0];
  const last = dates[dates.length - 1];
  return first === last ? formatShort(first) : `${formatShort(first)} – ${formatShort(last)}`;
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const freeDaysLine = (o: Opportunity) => {
  const bits: string[] = [];
  if (o.holidaysOnWorkdays) bits.push(plural(o.holidaysOnWorkdays, "public holiday"));
  const weekend = o.weekendDays + o.holidaysOnWeekends;
  if (weekend) bits.push(plural(weekend, "weekend day"));
  return bits.join(" + ");
};

export const BreakCard = ({
  cal,
  o,
  index,
  selected,
  onSelect,
  footer,
  year,
}: {
  cal: YearCalendar;
  o: Opportunity;
  index?: number;
  selected?: boolean;
  onSelect?: () => void;
  footer?: React.ReactNode;
  year: number;
}) => {
  const endsNextYear = new Date(o.end * 86_400_000).getUTCFullYear() !== year;
  return (
    <article
      className={`group relative flex animate-rise flex-col bg-white transition-shadow duration-300 sm:flex-row ${
        selected ? "shadow-[0_0_0_2px_var(--color-ink)]" : "shadow-[0_0_0_1px_var(--color-line)] hover:shadow-[0_0_0_1px_var(--color-ink-3),0_8px_24px_-12px_rgba(29,26,22,0.25)]"
      }`}
      style={index !== undefined ? { animationDelay: `${index * 70}ms` } : undefined}
    >
      <button
        type="button"
        onClick={onSelect}
        className="flex flex-1 flex-col gap-4 p-5 text-left sm:p-6"
        aria-pressed={selected}
      >
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="font-display text-[22px] leading-tight tracking-[-0.01em] text-ink sm:text-[26px]">
            {formatShort(o.start)} <span className="text-ink-3">→</span> {formatShort(o.end)}
            {endsNextYear && <span className="ml-2 align-middle font-sans text-xs text-ink-3">{year + 1}</span>}
          </h3>
        </div>
        <DayStrip cal={cal} o={o} animate={selected} />
        <dl className="grid gap-1 text-[14px] text-ink-2">
          <div>
            <dt className="sr-only">Book as leave</dt>
            <dd>
              <span className="font-medium text-ink">Book </span>
              {leaveRanges(o.leaveDates)}
            </dd>
          </div>
          {o.holidayNames.length > 0 && (
            <div>
              <dt className="sr-only">Public holidays</dt>
              <dd className="text-holiday">{[...new Set(o.holidayNames)].join(", ")}</dd>
            </div>
          )}
        </dl>
      </button>

      <div className="perforation mx-0 hidden self-stretch sm:block" />
      <div className="h-px bg-line sm:hidden" />

      <div className="flex shrink-0 flex-row items-end justify-between gap-6 p-5 sm:w-56 sm:flex-col sm:items-start sm:justify-between sm:p-6">
        <div>
          <div className="font-display text-[44px] leading-none text-ink tabular">{o.totalDays}</div>
          <div className="mt-1 text-[13px] text-ink-2">days off in a row</div>
        </div>
        <div className="text-right sm:text-left">
          <div className="text-[15px] font-semibold text-leave tabular">{plural(o.leaveDays, "day")} of leave</div>
          <div className="text-[13px] text-ink-3">{freeDaysLine(o)} already free</div>
        </div>
      </div>
      {footer}
    </article>
  );
};
