import { Router } from "express";
import express from "express";
import { verifyWebhookSignature } from "../services/razorpay.js";
import { getOrderByRazorpayId } from "../db/queries.js";
import { confirmPayment } from "../services/pipeline.js";

const router = Router();

router.post(
  "/razorpay",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    try {
      const signature = req.headers["x-razorpay-signature"] as string;
      const body = req.body as Buffer;

      if (!verifyWebhookSignature(body.toString(), signature)) {
        return res.status(400).json({ error: "Invalid signature" });
      }

      const payload = JSON.parse(body.toString()) as {
        event: string;
        payload: {
          payment: {
            entity: {
              id: string;
              order_id: string;
              status: string;
            };
          };
        };
      };

      if (payload.event !== "payment.captured") {
        return res.json({ status: "ignored" });
      }

      const payment = payload.payload.payment.entity;
      const order = await getOrderByRazorpayId(payment.order_id);

      if (!order) {
        console.warn(`No order found for Razorpay order ${payment.order_id}`);
        return res.json({ status: "order_not_found" });
      }

      await confirmPayment(order.id, payment.id);
      res.json({ status: "success" });
    } catch (err) {
      console.error("Webhook error:", err);
      res.status(500).json({ error: "Webhook processing failed" });
    }
  },
);

export default router;
