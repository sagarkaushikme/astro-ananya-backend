import type {
  BirthChart,
  BirthDetailsInput,
  CreateOrderInput,
  OrderRecord,
  OrderStatus,
} from "../types.js";
import { query, queryOne } from "./pool.js";

export async function createOrder(
  packageType: string,
  amount: number,
  razorpayOrderId: string | null,
): Promise<OrderRecord> {
  const row = await queryOne<OrderRecord>`
    INSERT INTO orders (package_type, amount, razorpay_order_id, order_status)
    VALUES (${packageType}, ${amount}, ${razorpayOrderId}, 'payment_pending')
    RETURNING *
  `;
  if (!row) throw new Error("Failed to create order");
  return row;
}

export async function saveBirthDetails(
  orderId: string,
  details: BirthDetailsInput,
): Promise<void> {
  await query`
    INSERT INTO birth_details (
      order_id, full_name, date_of_birth, time_of_birth, time_approximate,
      place_of_birth, latitude, longitude, timezone, gender, email,
      whatsapp_number, main_question, focus_area, relationship_status, occupation
    ) VALUES (
      ${orderId}, ${details.full_name}, ${details.date_of_birth},
      ${details.time_of_birth}, ${details.time_approximate},
      ${details.place_of_birth}, ${details.latitude ?? null},
      ${details.longitude ?? null}, ${details.timezone ?? null},
      ${details.gender}, ${details.email}, ${details.whatsapp_number},
      ${details.main_question}, ${details.focus_area},
      ${details.relationship_status ?? null}, ${details.occupation ?? null}
    )
  `;
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<void> {
  await query`
    UPDATE orders
    SET order_status = ${status}, status_updated_at = now()
    WHERE id = ${orderId}
  `;
}

export async function updateRazorpayPayment(
  orderId: string,
  paymentId: string,
): Promise<void> {
  await query`
    UPDATE orders
    SET razorpay_payment_id = ${paymentId}
    WHERE id = ${orderId}
  `;
}

export async function getOrderById(orderId: string): Promise<OrderRecord | null> {
  return queryOne<OrderRecord>`SELECT * FROM orders WHERE id = ${orderId}`;
}

export async function getOrderByRazorpayId(
  razorpayOrderId: string,
): Promise<OrderRecord | null> {
  return queryOne<OrderRecord>`
    SELECT * FROM orders WHERE razorpay_order_id = ${razorpayOrderId}
  `;
}

export async function getBirthDetails(
  orderId: string,
): Promise<(BirthDetailsInput & { id: string; order_id: string }) | null> {
  return queryOne`
    SELECT * FROM birth_details WHERE order_id = ${orderId}
  `;
}

export async function saveBirthChart(
  orderId: string,
  chart: BirthChart,
): Promise<void> {
  await query`
    INSERT INTO birth_charts (order_id, chart_json)
    VALUES (${orderId}, ${JSON.stringify(chart)}::jsonb)
  `;
}

export async function saveReading(
  orderId: string,
  text: string,
  pdfUrl: string | null,
): Promise<void> {
  await query`
    INSERT INTO readings (order_id, gemini_raw_text, pdf_url, delivered_at)
    VALUES (${orderId}, ${text}, ${pdfUrl}, ${pdfUrl ? new Date().toISOString() : null})
  `;
}

export async function logGenerationError(
  orderId: string,
  step: string,
  message: string,
): Promise<void> {
  await query`
    INSERT INTO generation_errors (order_id, step_failed, error_message)
    VALUES (${orderId}, ${step}, ${message})
  `;
}

export async function isOrderProcessed(orderId: string): Promise<boolean> {
  const row = await queryOne<{ count: string }>`
    SELECT COUNT(*)::text as count FROM readings WHERE order_id = ${orderId}
  `;
  return parseInt(row?.count ?? "0", 10) > 0;
}

export async function createFreeOrder(
  input: CreateOrderInput,
): Promise<OrderRecord> {
  const order = await createOrder(input.package_type, 0, null);
  await saveBirthDetails(order.id, input);
  return order;
}
