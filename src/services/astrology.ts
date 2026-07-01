import {
  calc_ut,
  constants,
  houses_ex2,
  set_sid_mode,
  utc_to_jd,
} from "sweph";
import type { BirthChart } from "../types.js";

const RASHIS = [
  "Mesh", "Vrishabh", "Mithun", "Kark", "Singh", "Kanya",
  "Tula", "Vrishchik", "Dhanu", "Makar", "Kumbh", "Meen",
];

const NAKSHATRAS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
  "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni",
  "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha",
  "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];

const DASHA_LORDS = [
  "Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury",
];

const DASHA_YEARS: Record<string, number> = {
  Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7,
  Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17,
};

const PLANET_IDS: Record<string, number> = {
  Sun: constants.SE_SUN,
  Moon: constants.SE_MOON,
  Mercury: constants.SE_MERCURY,
  Venus: constants.SE_VENUS,
  Mars: constants.SE_MARS,
  Jupiter: constants.SE_JUPITER,
  Saturn: constants.SE_SATURN,
  Rahu: constants.SE_TRUE_NODE,
};

let sidModeSet = false;

function ensureSidereal() {
  if (!sidModeSet) {
    set_sid_mode(constants.SE_SIDM_LAHIRI, 0, 0);
    sidModeSet = true;
  }
}

function normalizeDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function getSign(deg: number): string {
  return RASHIS[Math.floor(normalizeDeg(deg) / 30)];
}

function getSignIndex(deg: number): number {
  return Math.floor(normalizeDeg(deg) / 30);
}

function getDegreeInSign(deg: number): number {
  return Math.round((normalizeDeg(deg) % 30) * 10) / 10;
}

function getNakshatra(deg: number): { name: string; pada: number } {
  const normalized = normalizeDeg(deg);
  const nakIndex = Math.floor(normalized / (360 / 27));
  const pada = Math.floor((normalized % (360 / 27)) / (360 / 108)) + 1;
  return { name: NAKSHATRAS[nakIndex % 27], pada };
}

function getHouse(planetDeg: number, ascDeg: number): number {
  const planetSign = getSignIndex(planetDeg);
  const ascSign = getSignIndex(ascDeg);
  return ((planetSign - ascSign + 12) % 12) + 1;
}

interface DashaPeriod {
  planet: string;
  started: string;
  ends: string;
}

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function calcDashaPeriods(moonDeg: number, birthDate: Date): {
  mahadasha: DashaPeriod;
  antardasha: DashaPeriod;
} {
  const nakSpan = 360 / 27;
  const normalized = normalizeDeg(moonDeg);
  const nakIndex = Math.floor(normalized / nakSpan);
  const nakLord = DASHA_LORDS[nakIndex % 9];
  const elapsedInNak = normalized % nakSpan;
  const remainingFraction = 1 - elapsedInNak / nakSpan;
  const mahadashaRemainingYears = DASHA_YEARS[nakLord] * remainingFraction;

  const birthMs = birthDate.getTime();
  const now = new Date();
  let lordIndex = DASHA_LORDS.indexOf(nakLord);
  let periodStart = new Date(birthMs);
  let firstPeriodYears = mahadashaRemainingYears;
  let mahaLord = nakLord;
  let mahaStartDate = new Date(birthMs);
  let totalYears = mahadashaRemainingYears;

  let idx = lordIndex;
  while (true) {
    const lord = DASHA_LORDS[idx % 9];
    const years = idx === lordIndex ? firstPeriodYears : DASHA_YEARS[lord];
    const periodEnd = new Date(periodStart.getTime() + years * 365.25 * 24 * 3600 * 1000);
    if (now < periodEnd) {
      mahaLord = lord;
      mahaStartDate = periodStart;
      totalYears = years;
      break;
    }
    periodStart = periodEnd;
    idx++;
    if (idx > lordIndex + 20) break;
  }

  const mahaEndDate = new Date(mahaStartDate.getTime() + totalYears * 365.25 * 24 * 3600 * 1000);
  const currentMaha: DashaPeriod = {
    planet: mahaLord,
    started: formatDate(mahaStartDate),
    ends: formatDate(mahaEndDate),
  };

  const mahaTotalYears = DASHA_YEARS[mahaLord];
  const antarIdx = DASHA_LORDS.indexOf(mahaLord);
  let antarStart = new Date(mahaStartDate);
  let currentAntar: DashaPeriod = { planet: mahaLord, started: formatDate(antarStart), ends: "" };

  for (let i = 0; i < 9; i++) {
    const antarLord = DASHA_LORDS[(antarIdx + i) % 9];
    const antarYears = (DASHA_YEARS[antarLord] / 120) * mahaTotalYears;
    const antarEnd = new Date(antarStart.getTime() + antarYears * 365.25 * 24 * 3600 * 1000);
    if (now < antarEnd) {
      currentAntar = {
        planet: antarLord,
        started: formatDate(antarStart),
        ends: formatDate(antarEnd),
      };
      break;
    }
    antarStart = antarEnd;
  }

  return { mahadasha: currentMaha, antardasha: currentAntar };
}

function parseBirthUtc(
  dateOfBirth: string | Date,
  timeOfBirth: string,
  timezone: string,
): { year: number; month: number; day: number; hour: number; minute: number; utcDate: Date } {
  // Convert to string in case database returns Date object
  let dateStr: string;
  if (dateOfBirth instanceof Date) {
    // If it's a Date object, convert to ISO format and extract date part
    dateStr = dateOfBirth.toISOString().split('T')[0];
  } else {
    dateStr = String(dateOfBirth);
  }
  
  const [year, month, day] = dateStr.split("-").map(Number);
  const [hour, minute] = timeOfBirth.split(":").map(Number);

  // Convert local birth time to UTC using timezone offset
  const local = new Date(`${dateStr}T${timeOfBirth}:00`);
  const utcStr = local.toLocaleString("en-US", { timeZone: timezone });
  const utcDate = new Date(utcStr);

  // Use utc_to_jd with the local time components — sweph handles timezone via UT
  // Better: compute UTC hour/minute from timezone
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  });
  const parts = formatter.formatToParts(new Date(Date.UTC(year, month - 1, day, hour, minute)));
  const get = (t: string) => parseInt(parts.find((p) => p.type === t)?.value ?? "0", 10);

  const utcHour = get("hour") % 24;
  const utcMin = get("minute");

  // Approximate UTC by computing offset
  const localMs = Date.UTC(year, month - 1, day, hour, minute);
  const tzMs = Date.UTC(get("year"), get("month") - 1, get("day"), utcHour, utcMin);
  const offsetMs = tzMs - localMs;
  const birthUtc = new Date(localMs - offsetMs);

  return {
    year: birthUtc.getUTCFullYear(),
    month: birthUtc.getUTCMonth() + 1,
    day: birthUtc.getUTCDate(),
    hour: birthUtc.getUTCHours(),
    minute: birthUtc.getUTCMinutes(),
    utcDate: birthUtc,
  };
}

export interface ChartInput {
  date_of_birth: string;
  time_of_birth: string;
  time_approximate: boolean;
  latitude: number;
  longitude: number;
  timezone: string;
}

export async function calculateBirthChart(input: ChartInput): Promise<BirthChart> {
  ensureSidereal();

  const birth = parseBirthUtc(input.date_of_birth, input.time_of_birth, input.timezone);
  const jdResult = utc_to_jd(
    birth.year, birth.month, birth.day,
    birth.hour, birth.minute, 0,
    constants.SE_GREG_CAL,
  );

  if (jdResult.flag !== constants.OK) {
    throw new Error(`Julian day calculation failed: ${jdResult.error}`);
  }

  const jdUt = jdResult.data[1];
  const flags = constants.SEFLG_MOSEPH | constants.SEFLG_SIDEREAL | constants.SEFLG_SPEED;

  const houseResult = houses_ex2(jdUt, flags, input.latitude, input.longitude, "P");
  if (houseResult.flag !== constants.OK) {
    throw new Error(`House calculation failed: ${houseResult.error}`);
  }

  const ascDeg = houseResult.data.points[0];

  const planets: Record<string, { deg: number; retrograde: boolean }> = {};

  for (const [name, id] of Object.entries(PLANET_IDS)) {
    const result = calc_ut(jdUt, id, flags);
    if (!result.data || result.data.length < 4) {
      throw new Error(`Planet ${name} calc failed: ${result.error ?? "no data"}`);
    }
    planets[name] = {
      deg: result.data[0],
      retrograde: result.data[3] < 0,
    };
  }

  const rahuDeg = planets.Rahu.deg;
  const ketuDeg = normalizeDeg(rahuDeg + 180);

  function buildPlanet(name: string, deg: number, retrograde?: boolean) {
    const nak = getNakshatra(deg);
    const pos: BirthChart["moon"] = {
      sign: getSign(deg),
      house: getHouse(deg, ascDeg),
      degree: getDegreeInSign(deg),
      retrograde,
    };
    if (name === "Moon") {
      pos.nakshatra = nak.name;
      pos.pada = nak.pada;
    }
    return pos;
  }

  const moonDeg = planets.Moon.deg;
  const dashas = calcDashaPeriods(moonDeg, birth.utcDate);

  const houseMap: Record<number, string[]> = {};
  for (let h = 1; h <= 12; h++) houseMap[h] = [];

  const allPlanets: [string, number, boolean?][] = [
    ["Sun", planets.Sun.deg],
    ["Moon", planets.Moon.deg],
    ["Mars", planets.Mars.deg, planets.Mars.retrograde],
    ["Mercury", planets.Mercury.deg, planets.Mercury.retrograde],
    ["Jupiter", planets.Jupiter.deg, planets.Jupiter.retrograde],
    ["Venus", planets.Venus.deg, planets.Venus.retrograde],
    ["Saturn", planets.Saturn.deg, planets.Saturn.retrograde],
    ["Rahu", rahuDeg],
    ["Ketu", ketuDeg],
  ];

  for (const [name, deg] of allPlanets) {
    houseMap[getHouse(deg, ascDeg)].push(name);
  }

  return {
    ascendant: { sign: getSign(ascDeg), degree: getDegreeInSign(ascDeg) },
    moon: buildPlanet("Moon", moonDeg),
    sun: buildPlanet("Sun", planets.Sun.deg),
    mars: buildPlanet("Mars", planets.Mars.deg, planets.Mars.retrograde),
    mercury: buildPlanet("Mercury", planets.Mercury.deg, planets.Mercury.retrograde),
    jupiter: buildPlanet("Jupiter", planets.Jupiter.deg, planets.Jupiter.retrograde),
    venus: buildPlanet("Venus", planets.Venus.deg, planets.Venus.retrograde),
    saturn: buildPlanet("Saturn", planets.Saturn.deg, planets.Saturn.retrograde),
    rahu: buildPlanet("Rahu", rahuDeg),
    ketu: buildPlanet("Ketu", ketuDeg),
    current_mahadasha: dashas.mahadasha,
    current_antardasha: dashas.antardasha,
    houses: houseMap,
    time_approximate: input.time_approximate,
    calculated_at: new Date().toISOString(),
  };
}

export { RASHIS, NAKSHATRAS };
