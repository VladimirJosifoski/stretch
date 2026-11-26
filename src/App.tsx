import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { alternativesFor, analyse, baselineDaysOff, formatRange, type Objective, type Opportunity } from "./engine";
import { HOLIDAY_SOURCE } from "./data/holidays2027";
import { guessCountry, loadHolidays, type HolidayLoad } from "./lib/holidayApi";
import { usePersistentState } from "./lib/usePersistentState";
import { BreakCard } from "./components/BreakCard";
import { Compare } from "./components/Compare";
import { PreferencesPanel, type Settings } from "./components/PreferencesPanel";
import { Summary } from "./components/Summary";
import { YearCalendar } from "./components/YearCalendar";

type Stored = Settings & { holidaysKey: string; generated: boolean };

const defaults = (): Stored => ({
  year: 2027,
  country: guessCountry(),
  leaveBalance: 20,
  workingWeekdays: [1, 2, 3, 4, 5],
  holidays: [],
  holidaysKey: "",
  preferredMonths: [],
  maxBreaks: 4,
  objective: "most-days",
  generated: false,
});

type Tab = "plan" | "calendar" | "ideas" | "compare";
const TABS: { id: Tab; label: string }[] = [
  { id: "plan", label: "Your plan" },
  { id: "calendar", label: "Calendar" },
  { id: "ideas", label: "All ideas" },
  { id: "compare", label: "Compare" },
];

/** The example from the top of the page: a Thursday holiday and one day of leave. */
const HeroExample = () => {
  const days = [
    { l: "Wed", r: "work" },
    { l: "Thu", r: "holiday" },
    { l: "Fri", r: "leave" },
    { l: "Sat", r: "weekend" },
    { l: "Sun", r: "weekend" },
    { l: "Mon", r: "work" },
  ] as const;
  const cls = {
    work: "bg-white text-ink-3 ring-1 ring-inset ring-line",
    holiday: "bg-holiday text-white",
    leave: "bg-leave text-white",
    weekend: "bg-weekend text-weekend-ink",
  };
  return (
    <figure className="w-full max-w-[420px]">
      <div className="flex gap-1.5">
        {days.map((d, i) => (
          <div key={d.l} className="flex flex-1 flex-col items-center gap-2">
            <span
              className={`grid aspect-[3/4] w-full animate-pop place-items-center rounded-[4px] text-[13px] font-semibold ${cls[d.r]}`}
              style={{ animationDelay: `${300 + i * 90}ms` }}
            >
              {d.l}
            </span>
          </div>
        ))}
      </div>
      <div className="relative mx-[calc(100%/6)] mt-2 h-5 border-x-2 border-b-2 border-ink/80" aria-hidden />
      <figcaption className="mt-3 text-[14px] leading-snug text-ink-2">
        A Thursday holiday plus <span className="font-semibold text-leave">one day of leave</span> on Friday ={" "}
        <span className="font-semibold text-ink">four days off in a row</span>.
      </figcaption>
    </figure>
  );
};

const Alternatives = ({ all, o, year }: { all: Opportunity[]; o: Opportunity; year: number }) => {
  const alts = alternativesFor(all, o);
  if (alts.length === 0) return null;
  return (
    <div className="animate-rise border-x border-b border-line bg-paper-2/60 px-5 py-4 sm:px-6">
      <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-2">Other ways to take it</p>
      <ul className="grid gap-1.5 text-[14px]">
        {alts.map((a) => (
          <li key={a.id} className="flex flex-wrap justify-between gap-2">
            <span className="text-ink-2 tabular">{formatRange(a.start, a.end, year)}</span>
            <span className="text-ink tabular">
              {a.totalDays} days off for <span className="font-semibold text-leave">{a.leaveDays} leave</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export const App = () => {
  const [s, setS] = usePersistentState<Stored>("stretch:settings:v1", defaults);
  const set = useCallback((patch: Partial<Stored>) => setS((prev) => ({ ...prev, ...patch })), [setS]);
  const [load, setLoad] = useState<HolidayLoad | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<Tab>("plan");
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const [reloadToken, setReloadToken] = useState(0);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Load public holidays whenever the country or year changes (or on request).
  const key = `${s.country}:${s.year}`;
  useEffect(() => {
    if (s.holidaysKey === key && reloadToken === 0) return;
    const ctrl = new AbortController();
    setLoading(true);
    loadHolidays(s.country, s.year, ctrl.signal)
      .then((res) => {
        setLoad(res);
        set({ holidays: res.holidays, holidaysKey: key });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reloadToken]);

  const result = useMemo(() => analyse(s), [s]);
  const baseline = useMemo(
    () => baselineDaysOff(s.workingWeekdays, result.plan.leaveUsed || s.leaveBalance, Math.max(1, result.plan.breaks.length || s.maxBreaks)),
    [s.workingWeekdays, s.leaveBalance, s.maxBreaks, result.plan],
  );

  const generate = () => {
    set({ generated: true });
    setTab("plan");
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const pickObjective = (objective: Objective) => set({ objective });
  const selectFromCalendar = (id: string) => {
    setSelectedId(id);
  };

  return (
    <div className="grain min-h-dvh">
      <header className="mx-auto flex max-w-[1240px] items-center justify-between px-5 pt-6 sm:px-8">
        <span className="flex items-baseline gap-1 font-display text-[26px] tracking-[-0.02em] text-ink">
          Stretch<span className="inline-block size-2 translate-y-[-2px] rounded-full bg-sun" aria-hidden />
        </span>
        <p className="text-[13px] text-ink-2">Annual leave planner</p>
      </header>

      <section className="mx-auto grid max-w-[1240px] items-end gap-10 px-5 pb-12 pt-14 sm:px-8 md:grid-cols-[1.25fr_1fr] md:pt-20">
        <div>
          <h1 className="font-display text-[46px] leading-[0.98] tracking-[-0.025em] text-ink sm:text-[68px] xl:text-[84px]">
            <span className="whitespace-nowrap">Make your leave</span>
            <br />
            go <span className="text-leave">further.</span>
          </h1>
          <p className="mt-6 max-w-[46ch] text-[17px] leading-relaxed text-ink-2">
            Stretch lines your annual leave up with weekends and public holidays, so every day you book comes with free
            days attached.
          </p>
        </div>
        <HeroExample />
      </section>

      <main className="mx-auto grid max-w-[1240px] gap-10 px-5 pb-24 sm:px-8 lg:grid-cols-[380px_1fr] lg:gap-14">
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="border-t-2 border-ink pt-6">
            <PreferencesPanel
              s={s}
              set={set}
              load={load}
              loading={loading}
              reloadHolidays={() => setReloadToken((t) => t + 1)}
            />
            <button
              type="button"
              onClick={generate}
              className="group mt-8 flex h-14 w-full items-center justify-between rounded-[6px] bg-ink px-6 text-[16px] font-semibold text-paper transition hover:bg-[#2c2822] active:scale-[0.99]"
            >
              {s.generated ? "Refresh my breaks" : "Find my breaks"}
              <span className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden>
                →
              </span>
            </button>
          </div>
        </aside>

        <div ref={resultsRef} className="min-w-0 scroll-mt-6 border-t-2 border-ink pt-6">
          {!s.generated ? (
            <div className="grid min-h-[420px] place-items-center bg-paper-2/60 p-10 text-center">
              <div className="max-w-[40ch]">
                <p className="font-display text-[30px] leading-tight text-ink">Your year is waiting.</p>
                <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
                  Check your country, leave and working week, then press <span className="font-semibold text-ink">Find my breaks</span>.
                  Stretch looks at every way to book your leave in {s.year} and shows you the best ones.
                </p>
              </div>
            </div>
          ) : (
            <div key={`${s.objective}-${s.country}-${s.year}`}>
              <Summary plan={result.plan} year={s.year} baseline={baseline} />

              <nav className="mt-10 flex gap-1 overflow-x-auto border-b border-line" role="tablist">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className={`relative shrink-0 px-4 pb-3 pt-2 text-[15px] font-medium transition ${
                      tab === t.id ? "text-ink" : "text-ink-3 hover:text-ink-2"
                    }`}
                  >
                    {t.label}
                    {tab === t.id && <span className="absolute inset-x-3 -bottom-px h-[2px] bg-ink" />}
                  </button>
                ))}
              </nav>

              <div className="pt-8" role="tabpanel">
                {tab === "plan" && (
                  <div className="grid gap-4">
                    {result.plan.breaks.map((b, i) => (
                      <BreakCard
                        key={b.id}
                        cal={result.calendar}
                        o={b}
                        index={i}
                        year={s.year}
                        selected={selectedId === b.id}
                        onSelect={() => setSelectedId(selectedId === b.id ? undefined : b.id)}
                      />
                    ))}
                    {result.plan.breaks.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setTab("calendar")}
                        className="justify-self-start text-[14px] font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-ink"
                      >
                        See the plan on the calendar →
                      </button>
                    )}
                  </div>
                )}

                {tab === "calendar" && (
                  <YearCalendar
                    cal={result.calendar}
                    breaks={result.plan.breaks}
                    selectedId={selectedId}
                    onSelect={selectFromCalendar}
                    preferredMonths={s.preferredMonths}
                  />
                )}

                {tab === "ideas" && (
                  <div className="grid gap-4">
                    <p className="max-w-[60ch] text-[14px] text-ink-2">
                      The best individual breaks for “{s.objective === "most-days" ? "most days off" : s.objective === "longest" ? "one big trip" : "short breaks"}”,
                      one per holiday. Pick one to see cheaper and longer versions of it.
                    </p>
                    {result.suggestions.map((o, i) => {
                      const open = selectedId === o.id;
                      return (
                        <div key={o.id} className="grid">
                          <BreakCard
                            cal={result.calendar}
                            o={o}
                            index={i}
                            year={s.year}
                            selected={open}
                            onSelect={() => setSelectedId(open ? undefined : o.id)}
                          />
                          {open && <Alternatives all={result.all} o={o} year={s.year} />}
                        </div>
                      );
                    })}
                  </div>
                )}

                {tab === "compare" && (
                  <Compare
                    cal={result.calendar}
                    plans={result.plans}
                    active={s.objective}
                    onPick={pickObjective}
                    greedy={result.greedy}
                    baseline={baseline}
                    maxBreaks={s.maxBreaks}
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-4 px-5 py-8 text-[12px] leading-relaxed text-ink-3 sm:px-8">
          <p className="max-w-[70ch]">
            Public holidays from{" "}
            <a className="underline underline-offset-2 hover:text-ink" href={HOLIDAY_SOURCE.url} target="_blank" rel="noreferrer">
              {HOLIDAY_SOURCE.name}
            </a>
            , nationwide only. Always check dates with your employer before booking. Your settings stay in this browser.
          </p>
          <p>Built for Vladimir Techlog · From Problem to Product, ep. 01</p>
        </div>
      </footer>
    </div>
  );
};
