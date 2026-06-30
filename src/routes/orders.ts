import { Router } from "express";
import {
  createOrder,
  createFreeOrder,
  getOrderById,
  saveBirthDetails,
} from "../db/queries.js";
import { getPackage } from "../constants/packages.js";
import { createRazorpayOrder, verifyPaymentSignature } from "../services/razorpay.js";
import { confirmPayment, processOrderAsync } from "../services/pipeline.js";
import { config } from "../config.js";
import type { CreateOrderInput, PackageType } from "../types.js";

const router = Router();

const SLUG_TO_TYPE: Record<string, PackageType> = {
  "lucky-number": "lucky_number",
  "daily-reading": "daily_reading",
  "weekly-rashifal": "weekly_rashifal",
  "love-marriage": "love_marriage",
  "career-job": "career_job",
  "full-kundli": "full_kundli",
  "annual-prediction": "annual_prediction",
};

router.post("/create", async (req, res) => {
  try {
    const body = req.body as CreateOrderInput & { package_slug?: string };
    const slug = body.package_slug ?? body.package_type;
    const packageType = SLUG_TO_TYPE[slug] ?? (body.package_type as PackageType);

    if (!packageType || !getPackage(packageType)) {
      return res.status(400).json({ error: "Invalid package type" });
    }

    const pkg = getPackage(packageType);

    if (!body.full_name || !body.date_of_birth || !body.email || !body.whatsapp_number) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const input: CreateOrderInput = {
      ...body,
      package_type: packageType,
      time_of_birth: body.time_approximate ? "12:00" : body.time_of_birth || "12:00",
    };

    // Free package — skip Razorpay
    if (pkg.price === 0) {
      const order = await createFreeOrder(input);
      processOrderAsync(order.id);
      return res.json({
        order_id: order.id,
        free: true,
        message: "Free reading processing started",
      });
    }

    const order = await createOrder(packageType, pkg.price, null);
    await saveBirthDetails(order.id, input);

    const razorpayOrder = await createRazorpayOrder(pkg.price, order.id, {
      order_id: order.id,
      package_type: packageType,
      name: body.full_name,
    });

    // Update order with razorpay order id
    const { query } = await import("../db/pool.js");
    await query`
      UPDATE orders SET razorpay_order_id = ${razorpayOrder.id} WHERE id = ${order.id}
    `;

    res.json({
      order_id: order.id,
      razorpay_order_id: razorpayOrder.id,
      razorpay_key_id: config.razorpayKeyId,
      amount: pkg.price,
      currency: "INR",
      package_name: pkg.name,
    });
  } catch (err) {
    console.error("Create order error:", err);
    res.status(500).json({
      error: err instanceof Error ? err.message : "Failed to create order",
    });
  }
});

router.post("/verify-payment", async (req, res) => {
  try {
    const { order_id, razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    if (!order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: "Missing payment details" });
    }

    const valid = verifyPaymentSignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    );

    if (!valid) {
      return res.status(400).json({ error: "Invalid payment signature" });
    }

    await confirmPayment(order_id, razorpay_payment_id);
    res.json({ success: true, order_id });
  } catch (err) {
    console.error("Verify payment error:", err);
    res.status(500).json({ error: "Payment verification failed" });
  }
});

router.get("/:orderId/status", async (req, res) => {
  try {
    const order = await getOrderById(req.params.orderId);
    if (!order) return res.status(404).json({ error: "Order not found" });

    const { queryOne } = await import("../db/pool.js");
    const reading = await queryOne<{ pdf_url: string | null }>`
      SELECT pdf_url FROM readings WHERE order_id = ${req.params.orderId}
    `;

    res.json({
      order_id: order.id,
      status: order.order_status,
      status_updated_at: order.status_updated_at,
      package_type: order.package_type,
      pdf_url: reading?.pdf_url ?? null,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch status" });
  }
});

export default router;
