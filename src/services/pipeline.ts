import {
  getBirthDetails,
  getOrderById,
  isOrderProcessed,
  logGenerationError,
  saveBirthChart,
  saveReading,
  updateOrderStatus,
  updateRazorpayPayment,
} from "../db/queries.js";
import { getPackage } from "../constants/packages.js";
import { calculateBirthChart } from "./astrology.js";
import { geocodePlace } from "./geocoding.js";
import { generateReading } from "./gemini.js";
import { generateLuckyNumberReading } from "./lucky-number.js";
import { generatePdf } from "./pdf.js";
import { sendReadingEmail, sendAdminAlert, getPdfLocalPath } from "./email.js";
import { config } from "../config.js";
import type { PackageType } from "../types.js";

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function processOrder(orderId: string): Promise<void> {
  const order = await getOrderById(orderId);
  if (!order) throw new Error(`Order not found: ${orderId}`);

  if (await isOrderProcessed(orderId)) {
    console.log(`Order ${orderId} already processed, skipping`);
    return;
  }

  const details = await getBirthDetails(orderId);
  if (!details) throw new Error(`Birth details not found for order ${orderId}`);

  if (!details.email) throw new Error("Email is required for delivery");

  const packageType = order.package_type as PackageType;
  const pkg = getPackage(packageType);

  try {
    await updateOrderStatus(orderId, "payment_confirmed");

    // DELAY 1: Fake astrologer assignment (5 seconds for testing)
    await delay(5 * 1000);
    await updateOrderStatus(orderId, "astrologer_assigned");

    let lat = details.latitude ? Number(details.latitude) : undefined;
    let lon = details.longitude ? Number(details.longitude) : undefined;
    let tz = details.timezone ?? undefined;

    if (!lat || !lon || !tz) {
      const geo = await geocodePlace(details.place_of_birth);
      lat = geo.latitude;
      lon = geo.longitude;
      tz = geo.timezone;
    }

    const tob = details.time_approximate ? "12:00" : details.time_of_birth;

    const chart = await calculateBirthChart({
      date_of_birth: details.date_of_birth,
      time_of_birth: tob,
      time_approximate: details.time_approximate,
      latitude: lat,
      longitude: lon,
      timezone: tz,
    });

    await saveBirthChart(orderId, chart);

    // DELAY 2: Fake chart analysis (5 seconds for testing)
    await delay(5 * 1000);
    await updateOrderStatus(orderId, "chart_analysis");

    let readingText: string;
    let pdfUrl: string | null = null;

    if (packageType === "lucky_number") {
      readingText = generateLuckyNumberReading(details.full_name, chart);
    } else if (pkg.needsGemini) {
      readingText = await generateReading(details, chart, packageType);
    } else {
      readingText = generateLuckyNumberReading(details.full_name, chart);
    }

    // DELAY 3: Fake reading preparation (5 seconds for testing)
    await delay(5 * 1000);
    await updateOrderStatus(orderId, "reading_in_progress");

    const pdfPath = pkg.needsPdf ? getPdfLocalPath(orderId) : undefined;

    if (pkg.needsPdf) {
      pdfUrl = await generatePdf(orderId, details, chart, readingText, packageType);
    }

    await saveReading(orderId, readingText, pdfUrl);

    // DELAY 4: Final preparation before email (5 seconds for testing)
    await delay(5 * 1000);

    // Delivery: email only
    const delivered = await sendReadingEmail(details.email, details.full_name, orderId, {
      pdfPath: pdfPath && pdfUrl ? pdfPath : undefined,
      textContent: !pkg.needsPdf ? readingText : undefined,
    });

    if (!delivered) {
      throw new Error("Email delivery failed — check RESEND_API_KEY and FROM_EMAIL");
    }

    await updateOrderStatus(orderId, "delivered");
    console.log(`Order ${orderId} delivered to ${details.email}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const step = await getCurrentStep(orderId);
    await logGenerationError(orderId, step, message);
    await updateOrderStatus(orderId, "failed");
    await sendAdminAlert(orderId, step, message);
    throw err;
  }
}

async function getCurrentStep(orderId: string): Promise<string> {
  const order = await getOrderById(orderId);
  return order?.order_status ?? "unknown";
}

export function processOrderAsync(orderId: string): void {
  processOrder(orderId).catch((err) => {
    console.error(`Background processing failed for ${orderId}:`, err);
  });
}

export async function confirmPayment(
  orderId: string,
  paymentId: string,
): Promise<void> {
  await updateRazorpayPayment(orderId, paymentId);
  processOrderAsync(orderId);
}
