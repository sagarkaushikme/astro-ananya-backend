import type { BirthChart } from "../types.js";

const LUCKY_COLORS: Record<string, string> = {
  Mesh: "Red", Vrishabh: "White", Mithun: "Green", Kark: "White",
  Singh: "Orange", Kanya: "Green", Tula: "White", Vrishchik: "Red",
  Dhanu: "Yellow", Makar: "Black", Kumbh: "Blue", Meen: "Yellow",
};

const LUCKY_NUMBERS: Record<string, number[]> = {
  Mesh: [1, 9], Vrishabh: [2, 6], Mithun: [3, 5], Kark: [2, 7],
  Singh: [1, 4], Kanya: [3, 5], Tula: [6, 9], Vrishchik: [4, 9],
  Dhanu: [3, 9], Makar: [8, 10], Kumbh: [4, 8], Meen: [3, 7],
};

export function generateLuckyNumberReading(
  name: string,
  chart: BirthChart,
): string {
  const moonSign = chart.moon.sign;
  const nakshatra = chart.moon.nakshatra ?? "Unknown";
  const numbers = LUCKY_NUMBERS[moonSign] ?? [7];
  const color = LUCKY_COLORS[moonSign] ?? "Gold";
  const luckyNum = numbers[0] + (chart.moon.pada ?? 1);

  return `Namaste ${name}! 🌟

Aapka Moon Sign: ${moonSign} | Nakshatra: ${nakshatra}
Aapka Lucky Number: ${luckyNum}
Lucky Colour: ${color}
Lucky Day: ${getLuckyDay(moonSign)}

Yeh number aapke naam aur janam chart se nikala gaya hai. Astro Ananya par detailed reading ke liye humein contact karein! 🔮`;
}

function getLuckyDay(sign: string): string {
  const days: Record<string, string> = {
    Mesh: "Tuesday", Vrishabh: "Friday", Mithun: "Wednesday", Kark: "Monday",
    Singh: "Sunday", Kanya: "Wednesday", Tula: "Friday", Vrishchik: "Tuesday",
    Dhanu: "Thursday", Makar: "Saturday", Kumbh: "Saturday", Meen: "Thursday",
  };
  return days[sign] ?? "Thursday";
}
