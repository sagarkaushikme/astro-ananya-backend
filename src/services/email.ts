import { Resend } from "resend";
import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { marked } from "marked";
import { config } from "../config.js";

let resend: Resend | null = null;

function getResend(): Resend {
  if (!config.resendApiKey) throw new Error("RESEND_API_KEY not configured");
  if (!resend) resend = new Resend(config.resendApiKey);
  return resend;
}

export async function sendReadingEmail(
  to: string,
  name: string,
  orderId: string,
  options: { pdfPath?: string; textContent?: string } = {},
): Promise<boolean> {
  try {
    const client = getResend();
    const attachments: Array<{ filename: string; content: Buffer }> = [];

    if (options.pdfPath && existsSync(options.pdfPath)) {
      attachments.push({
        filename: `AstroAnanya_Reading_${name.replace(/\s+/g, "_")}.pdf`,
        content: readFileSync(options.pdfPath),
      });
    }

    let bodyHtml = `
      <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 32px; color: #333;">
        <h1 style="color: #C9A84C;">Namaste ${name}! 🙏</h1>
        <p>Aapki personalized Vedic astrology reading taiyaar ho gayi hai!</p>
    `;

    if (options.textContent) {
      const readingHtml = await marked.parse(options.textContent);
      bodyHtml += `
        <div style="margin-top: 24px; padding: 24px; background: #FAF8F3; border-left: 3px solid #C9A84C; line-height: 1.8;">
          ${readingHtml}
        </div>
      `;
    } else if (options.pdfPath) {
      bodyHtml += `<p>Humne aapki reading PDF ke saath attach ki hai. Download karke padhiye.</p>`;
    }

    bodyHtml += `
        <p style="color: #888; font-size: 12px; margin-top: 32px;">
          Order ID: ${orderId}<br>
          — Team Astro Ananya
        </p>
      </div>
    `;

    await client.emails.send({
      from: `Astro Ananya <${config.fromEmail}>`,
      to,
      subject: "Your Personal Astro Ananya Reading is Ready 🔮",
      html: bodyHtml,
      attachments: attachments.length ? attachments : undefined,
    });

    return true;
  } catch (err) {
    console.error("Email delivery failed:", err);
    return false;
  }
}

export async function sendAdminAlert(
  orderId: string,
  step: string,
  error: string,
): Promise<void> {
  if (!config.adminEmail || !config.resendApiKey) return;

  try {
    const client = getResend();
    await client.emails.send({
      from: `Astro Ananya Alerts <${config.fromEmail}>`,
      to: config.adminEmail,
      subject: `[Astro Ananya] Generation failed — Order ${orderId}`,
      text: `Step: ${step}\nError: ${error}\nOrder: ${orderId}`,
    });
  } catch {
    // non-critical
  }
}

export function getPdfLocalPath(orderId: string): string {
  return join(config.pdfStorageDir, `reading_${orderId}.pdf`);
}
