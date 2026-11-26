/**
 * Bundled public holidays for 2027 — the offline fallback.
 *
 * Source: Nager.Date public holiday API (https://date.nager.at), fetched 25 Nov 2026.
 * Only nationwide public holidays are included; regional ones (a single state,
 * province or nation within the country) are left out and can be added by hand.
 * Where a holiday falls on a weekend and the country moves it, the date below is
 * the day actually taken off, as published by the source.
 *
 * Always double-check against your government's or employer's official calendar.
 */
export type CountryHolidays = {
  code: string;
  name: string;
  /** which holidays are covered, shown to the user */
  scope: string;
  holidays: [date: string, name: string][];
};

export const HOLIDAY_SOURCE = {
  name: "Nager.Date",
  url: "https://date.nager.at",
  fetched: "2026-11-25",
};

export const BUNDLED_YEAR = 2027;

export const COUNTRIES: CountryHolidays[] = [
  {
    code: "GB",
    name: "United Kingdom",
    scope: "England & Wales bank holidays",
    holidays: [
      ["2027-01-01", "New Year's Day"],
      ["2027-03-26", "Good Friday"],
      ["2027-03-29", "Easter Monday"],
      ["2027-05-03", "Early May bank holiday"],
      ["2027-05-31", "Spring bank holiday"],
      ["2027-08-30", "Summer bank holiday"],
      ["2027-12-27", "Christmas Day (substitute day)"],
      ["2027-12-28", "Boxing Day (substitute day)"],
    ],
  },
  {
    code: "US",
    name: "United States",
    scope: "Federal holidays (observed dates)",
    holidays: [
      ["2027-01-01", "New Year's Day"],
      ["2027-01-18", "Martin Luther King Jr. Day"],
      ["2027-02-15", "Presidents' Day"],
      ["2027-05-31", "Memorial Day"],
      ["2027-06-18", "Juneteenth (observed)"],
      ["2027-07-05", "Independence Day (observed)"],
      ["2027-09-06", "Labor Day"],
      ["2027-10-11", "Columbus Day"],
      ["2027-11-11", "Veterans Day"],
      ["2027-11-25", "Thanksgiving Day"],
      ["2027-12-24", "Christmas Day (observed)"],
    ],
  },
  {
    code: "MK",
    name: "North Macedonia",
    scope: "Public holidays for all citizens",
    holidays: [
      ["2027-01-01", "New Year's Day"],
      ["2027-01-07", "Orthodox Christmas"],
      ["2027-04-30", "Good Friday (Orthodox)"],
      ["2027-05-01", "Labour Day"],
      ["2027-05-02", "Easter Sunday (Orthodox)"],
      ["2027-05-03", "Easter Monday (Orthodox)"],
      ["2027-05-24", "Saints Cyril and Methodius Day"],
      ["2027-08-02", "Day of the Republic"],
      ["2027-09-08", "Independence Day"],
      ["2027-10-11", "Revolution Day"],
      ["2027-10-23", "Day of the Macedonian Revolutionary Struggle"],
      ["2027-12-08", "Saint Clement of Ohrid Day"],
    ],
  },
  {
    code: "DE",
    name: "Germany",
    scope: "Nationwide holidays",
    holidays: [
      ["2027-01-01", "New Year's Day"],
      ["2027-03-26", "Good Friday"],
      ["2027-03-29", "Easter Monday"],
      ["2027-05-01", "Labour Day"],
      ["2027-05-06", "Ascension Day"],
      ["2027-05-17", "Whit Monday"],
      ["2027-10-03", "German Unity Day"],
      ["2027-12-25", "Christmas Day"],
      ["2027-12-26", "St. Stephen's Day"],
    ],
  },
  {
    code: "FR",
    name: "France",
    scope: "National public holidays",
    holidays: [
      ["2027-01-01", "New Year's Day"],
      ["2027-03-29", "Easter Monday"],
      ["2027-05-01", "Labour Day"],
      ["2027-05-06", "Ascension Day"],
      ["2027-05-08", "Victory in Europe Day"],
      ["2027-05-17", "Whit Monday"],
      ["2027-07-14", "Bastille Day"],
      ["2027-08-15", "Assumption Day"],
      ["2027-11-01", "All Saints' Day"],
      ["2027-11-11", "Armistice Day"],
      ["2027-12-25", "Christmas Day"],
    ],
  },
  {
    code: "ES",
    name: "Spain",
    scope: "National holidays (regional ones not included)",
    holidays: [
      ["2027-01-01", "New Year's Day"],
      ["2027-01-06", "Epiphany"],
      ["2027-03-26", "Good Friday"],
      ["2027-05-01", "Labour Day"],
      ["2027-08-15", "Assumption"],
      ["2027-10-12", "National Day of Spain"],
      ["2027-11-01", "All Saints' Day"],
      ["2027-12-06", "Constitution Day"],
      ["2027-12-08", "Immaculate Conception"],
      ["2027-12-25", "Christmas Day"],
    ],
  },
  {
    code: "IT",
    name: "Italy",
    scope: "National public holidays",
    holidays: [
      ["2027-01-01", "New Year's Day"],
      ["2027-01-06", "Epiphany"],
      ["2027-03-28", "Easter Sunday"],
      ["2027-03-29", "Easter Monday"],
      ["2027-04-25", "Liberation Day"],
      ["2027-05-01", "Labour Day"],
      ["2027-06-02", "Republic Day"],
      ["2027-08-15", "Assumption Day"],
      ["2027-10-04", "St. Francis of Assisi's Day"],
      ["2027-11-01", "All Saints' Day"],
      ["2027-12-08", "Immaculate Conception"],
      ["2027-12-25", "Christmas Day"],
      ["2027-12-26", "St. Stephen's Day"],
    ],
  },
  {
    code: "NL",
    name: "Netherlands",
    scope: "Public holidays",
    holidays: [
      ["2027-01-01", "New Year's Day"],
      ["2027-03-28", "Easter Sunday"],
      ["2027-03-29", "Easter Monday"],
      ["2027-04-27", "King's Day"],
      ["2027-05-06", "Ascension Day"],
      ["2027-05-16", "Whit Sunday"],
      ["2027-05-17", "Whit Monday"],
      ["2027-12-25", "Christmas Day"],
      ["2027-12-26", "Boxing Day"],
    ],
  },
  {
    code: "CA",
    name: "Canada",
    scope: "Nationwide holidays (provincial ones not included)",
    holidays: [
      ["2027-01-01", "New Year's Day"],
      ["2027-03-26", "Good Friday"],
      ["2027-05-24", "Victoria Day"],
      ["2027-07-01", "Canada Day"],
      ["2027-09-06", "Labour Day"],
      ["2027-09-30", "National Day for Truth and Reconciliation"],
      ["2027-10-11", "Thanksgiving"],
      ["2027-12-25", "Christmas Day"],
    ],
  },
  {
    code: "HR",
    name: "Croatia",
    scope: "Public holidays",
    holidays: [
      ["2027-01-01", "New Year's Day"],
      ["2027-01-06", "Epiphany"],
      ["2027-03-28", "Easter Sunday"],
      ["2027-03-29", "Easter Monday"],
      ["2027-05-01", "International Workers' Day"],
      ["2027-05-27", "Corpus Christi"],
      ["2027-05-30", "Statehood Day"],
      ["2027-06-22", "Anti-Fascist Struggle Day"],
      ["2027-08-05", "Victory and Homeland Thanksgiving Day"],
      ["2027-08-15", "Assumption Day"],
      ["2027-11-01", "All Saints' Day"],
      ["2027-11-18", "Remembrance Day"],
      ["2027-12-25", "Christmas Day"],
      ["2027-12-26", "St. Stephen's Day"],
    ],
  },
  {
    code: "RS",
    name: "Serbia",
    scope: "Public holidays",
    holidays: [
      ["2027-01-01", "New Year's Day"],
      ["2027-01-02", "New Year's Day (2nd day)"],
      ["2027-01-07", "Orthodox Christmas"],
      ["2027-02-15", "Statehood Day"],
      ["2027-02-16", "Statehood Day (2nd day)"],
      ["2027-04-30", "Good Friday (Orthodox)"],
      ["2027-05-01", "Labour Day"],
      ["2027-05-02", "Easter Sunday (Orthodox)"],
      ["2027-05-03", "Easter Monday (Orthodox) · Labour Day (moved)"],
      ["2027-11-11", "Armistice Day"],
    ],
  },
];

export const findCountry = (code: string) => COUNTRIES.find((c) => c.code === code);
