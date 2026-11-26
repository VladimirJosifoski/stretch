import { useEffect, useRef, useState } from "react";
import { COUNTRIES } from "../data/holidays2027";
import { formatShort, toDayNumber, type Holiday, type Objective, type Preferences } from "../engine";
import type { HolidayLoad } from "../lib/holidayApi";

export type Settings = Preferences & { country: string };

const WEEK = [
  { d: 1, l: "Mon" },
  { d: 2, l: "Tue" },
  { d: 3, l: "Wed" },
  { d: 4, l: "Thu" },
  { d: 5, l: "Fri" },
  { d: 6, l: "Sat" },
  { d: 0, l: "Sun" },
];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SEASONS: { name: string; months: number[] }[] = [
  { name: "Spring", months: [2, 3, 4] },
  { name: "Summer", months: [5, 6, 7] },
  { name: "Autumn", months: [8, 9, 10] },
  { name: "Winter", months: [11, 0, 1] },
];
export const OBJECTIVES: { id: Objective; title: string; blurb: string }[] = [
  { id: "most-days", title: "Most days off", blurb: "Squeeze the most time off out of your leave" },
  { id: "longest", title: "One big trip", blurb: "The longest break you can make, then the rest" },
  { id: "short-breaks", title: "Short breaks", blurb: "Long weekends that cost one to four days" },
];

const Label = ({ children, hint }: { children: React.ReactNode; hint?: React.ReactNode }) => (
  <div className="mb-3 flex items-baseline justify-between gap-3">
    <h3 className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-2">{children}</h3>
    {hint && <span className="text-[12px] text-ink-3">{hint}</span>}
  </div>
);

const Stepper = ({
  value,
  min,
  max,
  onChange,
  unit,
  label,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
  unit: string;
  label: string;
}) => (
  <div className="flex items-center gap-4">
    <button
      type="button"
      aria-label={`Fewer ${label}`}
      onClick={() => onChange(Math.max(min, value - 1))}
      className="grid size-10 place-items-center rounded-full border border-line text-xl text-ink transition hover:border-ink active:scale-90 disabled:opacity-30"
      disabled={value <= min}
    >
      −
    </button>
    <label className="flex items-baseline gap-2">
      <input
        type="number"
        inputMode="numeric"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n)) onChange(Math.max(min, Math.min(max, Math.round(n))));
        }}
        className="w-[2.2ch] bg-transparent text-center font-display text-[44px] leading-none text-ink tabular outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        style={{ width: `${Math.max(1, String(value).length) * 0.62 + 0.2}em` }}
      />
      <span className="text-[14px] text-ink-2">{unit}</span>
    </label>
    <button
      type="button"
      aria-label={`More ${label}`}
      onClick={() => onChange(Math.min(max, value + 1))}
      className="grid size-10 place-items-center rounded-full border border-line text-xl text-ink transition hover:border-ink active:scale-90 disabled:opacity-30"
      disabled={value >= max}
    >
      +
    </button>
  </div>
);

const Chip = ({
  on,
  onClick,
  children,
  label,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
  label?: string;
}) => (
  <button
    type="button"
    aria-pressed={on}
    aria-label={label}
    onClick={onClick}
    className={`h-9 rounded-[6px] border text-[13px] font-medium transition active:scale-95 ${
      on ? "border-ink bg-ink text-paper" : "border-line bg-white text-ink-2 hover:border-ink-3"
    }`}
  >
    {children}
  </button>
);

const HolidayEditor = ({
  holidays,
  year,
  load,
  loading,
  onChange,
  onReload,
}: {
  holidays: Holiday[];
  year: number;
  load: HolidayLoad | null;
  loading: boolean;
  onChange: (h: Holiday[]) => void;
  onReload: () => void;
}) => {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!justAdded) return;
    const li = listRef.current?.querySelector<HTMLElement>(`[data-date="${justAdded}"]`);
    if (li && listRef.current) {
      listRef.current.scrollTo({ top: li.offsetTop - listRef.current.clientHeight / 2, behavior: "smooth" });
    }
    const t = setTimeout(() => setJustAdded(null), 2200);
    return () => clearTimeout(t);
  }, [justAdded]);
  const inYear = holidays.filter((h) => h.date.startsWith(String(year)));
  const sorted = [...inYear].sort((a, b) => a.date.localeCompare(b.date));

  const add = () => {
    if (!date.startsWith(String(year))) return;
    onChange([...holidays.filter((h) => h.date !== date), { date, name: name.trim() || "Day off", source: "manual" }]);
    setJustAdded(date);
    setDate("");
    setName("");
  };

  return (
    <div className="mt-3 border-t border-line pt-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between text-left text-[14px]"
      >
        <span>
          <span className="font-semibold text-ink">{loading ? "Loading holidays…" : `${inYear.length} public holidays`}</span>
          {load && !loading && (
            <span className={`ml-2 text-[12px] ${load.status === "live" ? "text-holiday" : "text-ink-3"}`}>{load.message}</span>
          )}
        </span>
        <span className="text-[13px] font-medium text-ink underline decoration-line underline-offset-4">
          {open ? "Done" : "Review"}
        </span>
      </button>

      {open && (
        <div className="mt-3 animate-rise">
          <ul ref={listRef} className="relative max-h-64 divide-y divide-line overflow-auto border-y border-line text-[13px]">
            {sorted.length === 0 && <li className="py-3 text-ink-3">No holidays yet. Add your own below.</li>}
            {sorted.map((h) => (
              <li
                key={h.date}
                data-date={h.date}
                className={`group flex items-center gap-3 py-2 transition-colors duration-700 ${justAdded === h.date ? "bg-sun/25" : ""}`}
              >
                <span className="w-24 shrink-0 text-ink-2 tabular">{formatShort(toDayNumber(h.date))}</span>
                <span className="flex-1 text-ink">
                  {h.name}
                  {h.source === "manual" && <span className="ml-2 text-[11px] text-leave">added by you</span>}
                </span>
                <button
                  type="button"
                  onClick={() => onChange(holidays.filter((x) => x.date !== h.date))}
                  className="text-ink-3 opacity-60 transition hover:text-leave group-hover:opacity-100"
                  aria-label={`Remove ${h.name}`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              type="date"
              value={date}
              min={`${year}-01-01`}
              max={`${year}-12-31`}
              onChange={(e) => setDate(e.target.value)}
              className="h-9 rounded-[6px] border border-line bg-white px-2 text-[13px]"
              aria-label="Holiday date"
            />
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && add()}
              placeholder="Name (e.g. company day off)"
              className="h-9 min-w-0 flex-1 rounded-[6px] border border-line bg-white px-3 text-[13px]"
              aria-label="Holiday name"
            />
            <button
              type="button"
              onClick={add}
              disabled={!date}
              className="h-9 rounded-[6px] bg-ink px-4 text-[13px] font-medium text-paper disabled:opacity-30"
            >
              Add
            </button>
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-ink-3">
            Only nationwide holidays are included. Check your employer's calendar and add regional or company days off
            here.{" "}
            <button type="button" onClick={onReload} className="underline underline-offset-2 hover:text-ink">
              Reload the official list
            </button>
          </p>
        </div>
      )}
    </div>
  );
};

export const PreferencesPanel = ({
  s,
  set,
  load,
  loading,
  reloadHolidays,
}: {
  s: Settings;
  set: (patch: Partial<Settings>) => void;
  load: HolidayLoad | null;
  loading: boolean;
  reloadHolidays: () => void;
}) => {
  const toggleDay = (d: number) =>
    set({
      workingWeekdays: s.workingWeekdays.includes(d)
        ? s.workingWeekdays.filter((x) => x !== d)
        : [...s.workingWeekdays, d].sort(),
    });
  const toggleMonth = (m: number) =>
    set({
      preferredMonths: s.preferredMonths.includes(m)
        ? s.preferredMonths.filter((x) => x !== m)
        : [...s.preferredMonths, m].sort((a, b) => a - b),
    });
  const toggleSeason = (months: number[]) => {
    const all = months.every((m) => s.preferredMonths.includes(m));
    set({
      preferredMonths: all
        ? s.preferredMonths.filter((m) => !months.includes(m))
        : [...new Set([...s.preferredMonths, ...months])].sort((a, b) => a - b),
    });
  };

  return (
    <div className="divide-y divide-line">
      <section className="pb-7">
        <Label>Where &amp; when</Label>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <select
            value={s.country}
            onChange={(e) => set({ country: e.target.value })}
            aria-label="Country"
            className="h-11 rounded-[6px] border border-line bg-white px-3 text-[15px] text-ink"
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
          <div className="flex rounded-[6px] border border-line bg-white p-1" role="radiogroup" aria-label="Year">
            {[2026, 2027, 2028].map((y) => (
              <button
                key={y}
                type="button"
                role="radio"
                aria-checked={s.year === y}
                onClick={() => set({ year: y })}
                className={`rounded-[4px] px-3 text-[14px] font-medium transition ${
                  s.year === y ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"
                }`}
              >
                {y}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-2 text-[12px] text-ink-3">{COUNTRIES.find((c) => c.code === s.country)?.scope}</p>
        <HolidayEditor
          holidays={s.holidays}
          year={s.year}
          load={load}
          loading={loading}
          onChange={(holidays) => set({ holidays })}
          onReload={reloadHolidays}
        />
      </section>

      <section className="py-7">
        <Label hint="for the whole year">Annual leave</Label>
        <Stepper value={s.leaveBalance} min={0} max={60} unit="days to spend" label="leave days" onChange={(leaveBalance) => set({ leaveBalance })} />
      </section>

      <section className="py-7">
        <Label hint={`${s.workingWeekdays.length}-day week`}>I work on</Label>
        <div className="grid grid-cols-7 gap-1.5">
          {WEEK.map(({ d, l }) => (
            <Chip key={d} on={s.workingWeekdays.includes(d)} onClick={() => toggleDay(d)}>
              {l}
            </Chip>
          ))}
        </div>
      </section>

      <section className="py-7">
        <Label hint="in the yearly plan">How many breaks</Label>
        <Stepper value={s.maxBreaks} min={1} max={10} unit={s.maxBreaks === 1 ? "break" : "breaks"} label="breaks" onChange={(maxBreaks) => set({ maxBreaks })} />
      </section>

      <section className="py-7">
        <Label hint={s.preferredMonths.length ? `${s.preferredMonths.length} selected` : "optional"}>Best time to travel</Label>
        <div className="mb-2 grid grid-cols-4 gap-1.5">
          {SEASONS.map((season) => (
            <Chip
              key={season.name}
              on={season.months.every((m) => s.preferredMonths.includes(m))}
              onClick={() => toggleSeason(season.months)}
            >
              {season.name}
            </Chip>
          ))}
        </div>
        <div className="grid grid-cols-6 gap-1.5">
          {MONTHS.map((m, i) => (
            <Chip key={m} on={s.preferredMonths.includes(i)} onClick={() => toggleMonth(i)}>
              {m}
            </Chip>
          ))}
        </div>
      </section>

      <section className="pt-7">
        <Label>What matters most</Label>
        <div className="grid gap-2" role="radiogroup" aria-label="Goal">
          {OBJECTIVES.map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={s.objective === o.id}
              onClick={() => set({ objective: o.id })}
              className={`flex items-center gap-3 rounded-[6px] border px-4 py-3 text-left transition ${
                s.objective === o.id ? "border-ink bg-white" : "border-line hover:border-ink-3"
              }`}
            >
              <span
                className={`grid size-4 shrink-0 place-items-center rounded-full border ${
                  s.objective === o.id ? "border-ink" : "border-ink-3"
                }`}
              >
                {s.objective === o.id && <span className="size-2 rounded-full bg-ink" />}
              </span>
              <span>
                <span className="block text-[15px] font-semibold text-ink">{o.title}</span>
                <span className="block text-[13px] text-ink-2">{o.blurb}</span>
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
