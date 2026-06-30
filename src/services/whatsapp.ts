import { readFileSync } from "fs";
import { config } from "../config.js";

async function uploadMediaToWhatsApp(filePath: string): Promise<string | null> {
  const url = `https://graph.facebook.com/v21.0/${config.waPhoneNumberId}/media`;
  const fileBuffer = readFileSync(filePath);
  const blob = new Blob([fileBuffer], { type: "application/pdf" });

  const form = new FormData();
  form.append("file", blob, "reading.pdf");
  form.append("type", "document");
  form.append("messaging_product", "whatsapp");

  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.waAccessToken}` },
    body: form,
  });

  if (!res.ok) {
    console.error("WhatsApp media upload failed:", await res.text());
    return null;
  }

  const data = (await res.json()) as { id: string };
  return data.id;
}

export async function sendReadingWhatsApp(
  phone: string,
  pdfPath: string,
  customerName: string,
  messageText?: string,
): Promise<boolean> {
  if (!config.waPhoneNumberId || !config.waAccessToken) {
    console.warn("WhatsApp credentials not configured");
    return false;
  }

  const cleanPhone = phone.replace(/[+\s-]/g, "");
  const mediaId = await uploadMediaToWhatsApp(pdfPath);

  if (!mediaId) {
    return sendTextWhatsApp(
      cleanPhone,
      messageText ??
        `Hi ${customerName}! 💕\n\nAapki Astro Ananya reading taiyaar hai! PDF upload mein thodi dikkat aayi — hum jald email bhej denge.\n\n— Astro Ananya 🔮`,
    );
  }

  const url = `https://graph.facebook.com/v21.0/${config.waPhoneNumberId}/messages`;
  const caption =
    messageText ??
    `Hi ${customerName}! 💕\n\nThank you for your payment. Yeh rahi aapki personalized Vedic astrology reading. 🔮✨\n\n— Astro Ananya`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.waAccessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: cleanPhone,
      type: "document",
      document: {
        id: mediaId,
        caption,
        filename: `Reading_${customerName.replace(/\s+/g, "_")}.pdf`,
      },
    }),
  });

  if (!res.ok) {
    console.error("WhatsApp send failed:", await res.text());
    return false;
  }

  return true;
}

export async function sendTextWhatsApp(phone: string, text: string): Promise<boolean> {
  if (!config.waPhoneNumberId || !config.waAccessToken) return false;

  const cleanPhone = phone.replace(/[+\s-]/g, "");
  const url = `https://graph.facebook.com/v21.0/${config.waPhoneNumberId}/messages`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.waAccessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: cleanPhone,
      type: "text",
      text: { body: text },
    }),
  });

  return res.ok;
}
