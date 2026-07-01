import dotenv from "dotenv";

dotenv.config({ path: "../.env" });
dotenv.config();

function required(key: string, fallback?: string): string {
  const val = process.env[key] ?? fallback;
  if (!val) throw new Error(`Missing required env: ${key}`);
  return val;
}

export const config = {
  port: parseInt(process.env.PORT ?? "3001", 10),
  databaseUrl: process.env.DATABASE_URL ?? "",
  geminiApiKey: process.env.GEMINI_API_KEY ?? "",
  razorpayKeyId: process.env.RAZORPAY_KEY_ID ?? "",
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET ?? "",
  razorpayWebhookSecret:
    process.env.RAZORPAY_WEBHOOK_SECRET ?? process.env.RAZORPAY_KEY_SECRET ?? "",
  waPhoneNumberId: process.env.WA_PHONE_NUMBER_ID ?? "",
  waAccessToken: process.env.WA_ACCESS_TOKEN ?? "",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  fromEmail: process.env.FROM_EMAIL ?? "readings@astroananya.com",
  frontendUrl: process.env.FRONTEND_URL ?? "http://localhost:5173",
  pdfStorageDir: process.env.PDF_STORAGE_DIR ?? "./storage/pdfs",
  publicBaseUrl: process.env.PUBLIC_BASE_URL ?? "http://localhost:3001",
  adminEmail: process.env.ADMIN_EMAIL ?? "",
  processingDelayMinutes: parseInt(process.env.PROCESSING_DELAY_MINUTES ?? "10", 10),
};

export const isConfigured = {
  db: () => Boolean(config.databaseUrl),
  gemini: () => Boolean(config.geminiApiKey),
  razorpay: () => Boolean(config.razorpayKeyId && config.razorpayKeySecret),
  whatsapp: () => Boolean(config.waPhoneNumberId && config.waAccessToken),
  email: () => Boolean(config.resendApiKey),
};
