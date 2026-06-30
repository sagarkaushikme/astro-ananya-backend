import type { PackageType } from "../types.js";

export interface PackageConfig {
  slug: PackageType;
  frontendSlug: string;
  name: string;
  price: number; // INR
  needsPdf: boolean;
  needsGemini: boolean;
  wordRange: [number, number];
}

export const PACKAGES: Record<PackageType, PackageConfig> = {
  lucky_number: {
    slug: "lucky_number",
    frontendSlug: "lucky-number",
    name: "Lucky Number",
    price: 0,
    needsPdf: false,
    needsGemini: false,
    wordRange: [50, 100],
  },
  daily_reading: {
    slug: "daily_reading",
    frontendSlug: "daily-reading",
    name: "Daily Reading",
    price: 99,
    needsPdf: false,
    needsGemini: true,
    wordRange: [300, 400],
  },
  weekly_rashifal: {
    slug: "weekly_rashifal",
    frontendSlug: "weekly-rashifal",
    name: "Weekly Rashifal",
    price: 299,
    needsPdf: true,
    needsGemini: true,
    wordRange: [600, 800],
  },
  love_marriage: {
    slug: "love_marriage",
    frontendSlug: "love-marriage",
    name: "Love & Marriage",
    price: 599,
    needsPdf: true,
    needsGemini: true,
    wordRange: [1200, 1500],
  },
  career_job: {
    slug: "career_job",
    frontendSlug: "career-job",
    name: "Career & Job",
    price: 599,
    needsPdf: true,
    needsGemini: true,
    wordRange: [1200, 1500],
  },
  full_kundli: {
    slug: "full_kundli",
    frontendSlug: "full-kundli",
    name: "Full Kundli",
    price: 1499,
    needsPdf: true,
    needsGemini: true,
    wordRange: [1800, 2200],
  },
  annual_prediction: {
    slug: "annual_prediction",
    frontendSlug: "annual-prediction",
    name: "Annual Prediction",
    price: 1499,
    needsPdf: true,
    needsGemini: true,
    wordRange: [2200, 2800],
  },
};

export function getPackageByFrontendSlug(slug: string): PackageConfig | undefined {
  return Object.values(PACKAGES).find((p) => p.frontendSlug === slug);
}

export function getPackage(type: PackageType): PackageConfig {
  return PACKAGES[type];
}
