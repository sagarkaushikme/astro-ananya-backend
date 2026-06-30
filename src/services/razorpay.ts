import crypto from "crypto";
import Razorpay from "razorpay";
import { config } from "../config.js";

let instance: Razorpay | null = null;

function getRazorpay(): Razorpay {
  if (!config.razorpayKeyId || !config.razorpayKeySecret) {
    throw new Error("Razorpay credentials not configured");
  }
  if (!instance) {
    instance = new Razorpay({
      key_id: config.razorpayKeyId,
      key_secret: config.razorpayKeySecret,
    });
  }
  return instance;
}

export async function createRazorpayOrder(
  amountInr: number,
  receipt: string,
  notes: Record<string, string>,
): Promise<{ id: string; amount: number; currency: string }> {
  const razorpay = getRazorpay();
  const order = await razorpay.orders.create({
    amount: amountInr * 100,
    currency: "INR",
    receipt,
    notes,
  });
  return { id: order.id, amount: order.amount as number, currency: order.currency };
}

export function verifyWebhookSignature(body: string, signature: string): boolean {
  if (!config.razorpayWebhookSecret) return true;
  const expected = crypto
    .createHmac("sha256", config.razorpayWebhookSecret)
    .update(body)
    .digest("hex");
  return expected === signature;
}

export function verifyPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string,
): boolean {
  const expected = crypto
    .createHmac("sha256", config.razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  return expected === signature;
}
