import { mkdirSync, existsSync } from "fs";
import { join } from "path";
import puppeteer from "puppeteer";
import { marked } from "marked";
import { config } from "../config.js";
import type { BirthChart, BirthDetailsInput, PackageType } from "../types.js";

function buildKundliSvg(chart: BirthChart): string {
  const size = 280;
  const cell = size / 4;
  const houses = [
    [4, 5, 6, 7],
    [3, null, null, 8],
    [2, null, null, 9],
    [1, 12, 11, 10],
  ];

  let svg = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">`;
  svg += `<rect width="${size}" height="${size}" fill="#FAF8F3" stroke="#C9A84C" stroke-width="2"/>`;

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const house = houses[r][c];
      if (house === null) continue;
      const x = c * cell;
      const y = r * cell;
      svg += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="none" stroke="#C9A84C" stroke-width="1"/>`;
      const planets = chart.houses[house] ?? [];
      const planetText = planets.length ? planets.map((p) => p.slice(0, 2)).join(",") : "";
      svg += `<text x="${x + cell / 2}" y="${y + cell / 2 - 6}" text-anchor="middle" font-size="10" fill="#0D0B1E" font-weight="bold">${house}</text>`;
      if (planetText) {
        svg += `<text x="${x + cell / 2}" y="${y + cell / 2 + 10}" text-anchor="middle" font-size="9" fill="#666">${planetText}</text>`;
      }
    }
  }
  svg += "</svg>";
  return svg;
}

function buildHtml(
  details: BirthDetailsInput,
  chart: BirthChart,
  readingHtml: string,
  packageType: PackageType,
): string {
  const generatedDate = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const showFullChart = !["weekly_rashifal", "daily_reading"].includes(packageType);
  const kundliSvg = showFullChart ? buildKundliSvg(chart) : "";

  return `<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8">
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Lato:wght@400;700&display=swap" rel="stylesheet">
  <style>
    @page { margin: 0; size: A4; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Lato', sans-serif; color: #333; }
    .cover {
      height: 100vh; background: #0D0B1E; color: #FAF8F3;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      text-align: center; padding: 60px; page-break-after: always;
      border: 3px solid #C9A84C;
    }
    .cover h1 { font-family: 'Cinzel', serif; font-size: 36px; color: #C9A84C; margin: 20px 0; }
    .cover .name { font-family: 'Cinzel', serif; font-size: 28px; color: #C9A84C; margin: 16px 0; }
    .cover .subtitle { font-size: 14px; opacity: 0.8; margin-top: 8px; }
    .cover .logo { font-family: 'Cinzel', serif; font-size: 24px; color: #C9A84C; letter-spacing: 4px; }
    .chart-page {
      background: #FAF8F3; padding: 40px; page-break-after: always; min-height: 100vh;
    }
    .chart-page h2 { font-family: 'Cinzel', serif; color: #C9A84C; font-size: 24px; margin-bottom: 24px; border-bottom: 1px solid #C9A84C; padding-bottom: 8px; }
    .chart-grid { display: flex; gap: 40px; align-items: flex-start; }
    .summary-table { flex: 1; }
    .summary-table table { width: 100%; border-collapse: collapse; }
    .summary-table td { padding: 10px 12px; border-bottom: 1px solid #e0dcd4; font-size: 13px; }
    .summary-table td:first-child { font-weight: 700; color: #0D0B1E; width: 40%; }
    .content-page { background: #FAF8F3; padding: 40px 50px; }
    .content-page h2 { font-family: 'Cinzel', serif; color: #C9A84C; font-size: 20px; margin: 28px 0 12px; border-bottom: 1px solid #C9A84C; padding-bottom: 6px; }
    .content-page p { font-size: 13px; line-height: 1.8; margin-bottom: 12px; color: #444; }
    .content-page ul, .content-page ol { margin: 12px 0 12px 24px; font-size: 13px; line-height: 1.8; }
  </style>
</head>
<body>
  <div class="cover">
    <div class="logo">✦ ASTRO ANANYA ✦</div>
    <h1>Your Personal Vedic Reading</h1>
    <div class="name">${details.full_name}</div>
    <div class="subtitle">Prepared exclusively for ${details.full_name}</div>
    <div class="subtitle" style="margin-top: 40px;">${generatedDate}</div>
  </div>

  ${showFullChart ? `
  <div class="chart-page">
    <h2>Your Cosmic Blueprint</h2>
    <div class="chart-grid">
      <div>${kundliSvg}</div>
      <div class="summary-table">
        <table>
          <tr><td>Ascendant (Lagna)</td><td>${chart.ascendant.sign} (${chart.ascendant.degree}°)</td></tr>
          <tr><td>Moon Sign</td><td>${chart.moon.sign}</td></tr>
          <tr><td>Nakshatra</td><td>${chart.moon.nakshatra ?? "—"} Pada ${chart.moon.pada ?? "—"}</td></tr>
          <tr><td>Sun Sign</td><td>${chart.sun.sign}</td></tr>
          <tr><td>Current Mahadasha</td><td>${chart.current_mahadasha.planet} (${chart.current_mahadasha.started} → ${chart.current_mahadasha.ends})</td></tr>
          <tr><td>Current Antardasha</td><td>${chart.current_antardasha.planet} (${chart.current_antardasha.started} → ${chart.current_antardasha.ends})</td></tr>
        </table>
      </div>
    </div>
  </div>
  ` : ""}

  <div class="content-page">
    ${readingHtml}
  </div>

  <div class="cover" style="height: auto; min-height: 50vh; page-break-before: always;">
    <div class="logo">✦ ASTRO ANANYA ✦</div>
    <p style="margin-top: 24px; font-size: 16px;">Thank you for trusting Astro Ananya</p>
    <p style="margin-top: 16px; font-size: 12px; opacity: 0.6; max-width: 400px;">
      This reading is for guidance and entertainment purposes based on Vedic astrology principles.
      ${chart.time_approximate ? " Birth time was approximate — some house-level predictions may have reduced precision." : ""}
    </p>
  </div>
</body>
</html>`;
}

export async function generatePdf(
  orderId: string,
  details: BirthDetailsInput,
  chart: BirthChart,
  readingMarkdown: string,
  packageType: PackageType,
): Promise<string> {
  if (!existsSync(config.pdfStorageDir)) {
    mkdirSync(config.pdfStorageDir, { recursive: true });
  }

  const readingHtml = await marked.parse(readingMarkdown);
  const html = buildHtml(details, chart, readingHtml, packageType);
  const outputPath = join(config.pdfStorageDir, `reading_${orderId}.pdf`);

  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    await page.pdf({
      path: outputPath,
      format: "A4",
      printBackground: true,
      margin: { top: "0", right: "0", bottom: "0", left: "0" },
    });
  } finally {
    await browser.close();
  }

  return `${config.publicBaseUrl}/pdfs/reading_${orderId}.pdf`;
}
