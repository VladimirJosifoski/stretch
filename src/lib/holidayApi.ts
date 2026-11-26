import { BUNDLED_YEAR, COUNTRIES, findCountry, HOLIDAY_SOURCE } from "../data/holidays2027";
import type { Holiday } from "../engine";

export type HolidayLoad = {
  holidays: Holiday[];
  status: "live" | "cached" | "bundled" | "unavailable";
  message: string;
};

type NagerHoliday = {
  date: string;
  localName: string;
  name: string;
  global: boolean;
  counties: string[] | null;
  types: string[];
};

/** Which regional holidays count as "the country" for countries that split by region. */
const REGION_FOR: Record<string, string> = { GB: "GB-ENG" };

const cacheKey = (country: string, year: number) => `stretch:holidays:${country}:${year}`;

const fromBundle = (country: string, year: number): Holiday[] | null => {
  if (year !== BUNDLED_YEAR) return null;
  const c = findCountry(country);
  return c ? c.holidays.map(([date, name]) => ({ date, name, source: "bundled" as const })) : null;
};

const normalise = (country: string, list: NagerHoliday[]): Holiday[] => {
  const region = REGION_FOR[country];
  const seen = new Map<string, Holiday>();
  for (const h of list) {
    const isDayOff = h.types.includes("Public") || h.types.includes("Bank");
    const applies = h.global || (region !== undefined && (h.counties ?? []).includes(region));
    if (!isDayOff || !applies) continue;
    const existing = seen.get(h.date);
    if (existing) {
      if (!existing.name.includes(h.name)) existing.name += ` · ${h.name}`;
    } else {
      seen.set(h.date, { date: h.date, name: h.name, source: "api" });
    }
  }
  return [...seen.values()].sort((a, b) => a.date.localeCompare(b.date));
};

/**
 * Public holidays for a country and year.
 * Order of preference: live API → this browser's cache → the bundled 2027 list → nothing
 * (in which case the user adds holidays by hand).
 */
export const loadHolidays = async (country: string, year: number, signal?: AbortSignal): Promise<HolidayLoad> => {
  try {
    const res = await fetch(`${HOLIDAY_SOURCE.url}/api/v3/PublicHolidays/${year}/${country}`, { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const holidays = normalise(country, (await res.json()) as NagerHoliday[]);
    try {
      localStorage.setItem(cacheKey(country, year), JSON.stringify(holidays));
    } catch {
      /* storage full or blocked: fine, we just won't cache */
    }
    return { holidays, status: "live", message: `Loaded from ${HOLIDAY_SOURCE.name}` };
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
  }

  try {
    const cached = localStorage.getItem(cacheKey(country, year));
    if (cached) return { holidays: JSON.parse(cached), status: "cached", message: "Offline — using holidays saved earlier" };
  } catch {
    /* ignore */
  }

  const bundled = fromBundle(country, year);
  if (bundled) {
    return {
      holidays: bundled,
      status: "bundled",
      message: `Offline — using the built-in list (${HOLIDAY_SOURCE.name}, ${HOLIDAY_SOURCE.fetched})`,
    };
  }
  return { holidays: [], status: "unavailable", message: "Couldn't load holidays — add them below" };
};

export const guessCountry = (): string => {
  const langs = typeof navigator !== "undefined" ? navigator.languages ?? [navigator.language] : [];
  for (const l of langs) {
    const region = l.split("-")[1]?.toUpperCase();
    if (region && COUNTRIES.some((c) => c.code === region)) return region;
  }
  return "GB";
};
