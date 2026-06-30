import { GoogleGenerativeAI } from "@google/generative-ai";
import { config } from "../config.js";
import type { BirthChart, BirthDetailsInput, PackageType } from "../types.js";
import { getPackage } from "../constants/packages.js";

const SYSTEM_PROMPT = `You are an expert Vedic astrologer with 20+ years of experience, writing a personalized astrology reading for a client. You have deep knowledge of:
- Vedic astrology (Jyotish) principles
- House (Bhava) significations
- Planetary aspects and combinations (yogas)
- Nakshatra characteristics
- Vimshottari Dasha interpretation
- Lal Kitab remedial suggestions

You will be given REAL calculated birth chart data. Your job is to INTERPRET this data accurately according to classical Vedic astrology texts (Brihat Parashara Hora Shastra, Lal Kitab) — not to invent positions or facts.

Write in HINGLISH (Hindi words in Roman script mixed with English) — warm, personal, conversational tone, like a trusted family astrologer speaking directly to the client. Avoid overly formal Sanskrit terms without explanation — explain technical terms in simple language.

Be specific, not vague. Avoid generic statements that could apply to anyone. Reference the actual planetary positions, houses, and dasha periods given to you.

Structure the reading to directly address the client's stated question and focus area, while also covering the standard life areas.

Include practical remedies (gemstone, mantra, simple rituals) where relevant — these should be genuinely connected to the chart's weak points, not random.

Format with clear section headers using markdown (## for headers).`;

function getPackageSections(packageType: PackageType): string {
  const sections: Record<PackageType, string> = {
    lucky_number: "Not applicable — rule-based only",
    daily_reading: `
1. OPENING — Personal greeting (1-2 sentences)
2. AAJ KA ENERGY — Today's planetary energy for their chart
3. EK PRACTICAL TIP — One actionable remedy or advice for today`,
    weekly_rashifal: `
1. OPENING — Personal greeting
2. WEEK OVERVIEW — 7-day energy summary
3. LOVE THIS WEEK — Relationship outlook
4. CAREER THIS WEEK — Work/money outlook
5. LUCKY DAYS — Best days this week
6. EK REMEDY — One simple remedy`,
    love_marriage: `
1. OPENING — Acknowledge their love/marriage question
2. COSMIC BLUEPRINT (brief) — Ascendant, Moon, Nakshatra
3. 7TH HOUSE DEEP ANALYSIS — Marriage house
4. VENUS POSITION — Love planet analysis
5. CURRENT DASHA TIMING — Relationship timing
6. MARRIAGE TIMING WINDOW — When marriage likely
7. PARTNER CHARACTERISTICS — What partner may be like
8. REMEDIES FOR LOVE — 2-3 remedies
9. CLOSING`,
    career_job: `
1. OPENING — Acknowledge career question
2. COSMIC BLUEPRINT (brief)
3. 10TH HOUSE DEEP ANALYSIS — Career house
4. 6TH HOUSE — Obstacles and competition
5. CURRENT DASHA CAREER IMPACT
6. BEST TIMING — Job change/promotion windows
7. PROFESSIONAL STRENGTHS
8. CAREER REMEDIES
9. CLOSING`,
    full_kundli: `
1. OPENING — Personal greeting
2. YOUR COSMIC BLUEPRINT — Ascendant, Moon, Nakshatra
3. DIRECT ANSWER TO THEIR QUESTION — 2-3 paragraphs
4. FOCUS AREA ANALYSIS — Based on their focus_area
5. CURRENT PERIOD ANALYSIS — Mahadasha/Antardasha
6. STRENGTHS — 3-4 specific strengths
7. AREAS OF CAUTION — 2-3 constructive cautions
8. REMEDIES — 2-3 practical remedies
9. CLOSING`,
    annual_prediction: `
1. OPENING — Personal greeting for the year ahead
2. COSMIC BLUEPRINT — Brief chart summary
3. YEAR OVERVIEW — Major themes for the year
4. MONTH BY MONTH — Jan through Dec, 2-3 sentences each (love/career/health)
5. BEST MONTHS — Top 3 months
6. CHALLENGING MONTHS — Months to be careful
7. ANNUAL REMEDIES
8. CLOSING`,
  };
  return sections[packageType];
}

export async function generateReading(
  details: BirthDetailsInput,
  chart: BirthChart,
  packageType: PackageType,
): Promise<string> {
  if (!config.geminiApiKey) {
    throw new Error("GEMINI_API_KEY not configured");
  }

  const pkg = getPackage(packageType);
  const genAI = new GoogleGenerativeAI(config.geminiApiKey);
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash-lite",
    systemInstruction: SYSTEM_PROMPT,
  });

  const timeNote = details.time_approximate ? "(approximate — some house positions may vary)" : "";
  const disclaimer = chart.time_approximate
    ? "\n\nNote: Birth time was approximate. Mention this caveat briefly regarding house cusp precision."
    : "";

  const userPrompt = `Generate a complete personalized Vedic astrology reading for:

CLIENT DETAILS:
Name: ${details.full_name}
Date of Birth: ${details.date_of_birth}
Time of Birth: ${details.time_of_birth} ${timeNote}
Place of Birth: ${details.place_of_birth}
Gender: ${details.gender}
Occupation: ${details.occupation ?? "Not specified"}
Relationship Status: ${details.relationship_status ?? "Not specified"}

CLIENT'S MAIN QUESTION:
"${details.main_question}"

FOCUS AREA: ${details.focus_area}

PACKAGE TYPE: ${packageType}

CALCULATED BIRTH CHART DATA (use this as ground truth — do NOT invent different positions):
${JSON.stringify(chart, null, 2)}

---

Generate the reading with these sections:
${getPackageSections(packageType)}

Write entirely in Hinglish. Target length: ${pkg.wordRange[0]}-${pkg.wordRange[1]} words.${disclaimer}`;

  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const result = await model.generateContent(userPrompt);
      const text = result.response.text();
      if (!text?.trim()) throw new Error("Empty response from Gemini");
      return text.trim();
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < 2) await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
    }
  }

  throw lastError ?? new Error("Gemini generation failed");
}
