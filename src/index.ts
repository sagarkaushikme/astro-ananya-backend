import express from "express";
import cors from "cors";
import { join } from "path";
import { existsSync, mkdirSync } from "fs";
import { config } from "./config.js";
import ordersRouter from "./routes/orders.js";
import webhooksRouter from "./routes/webhooks.js";
import placesRouter from "./routes/places.js";

const app = express();

app.use(
  cors({
    origin: [config.frontendUrl, "http://localhost:5173", "http://localhost:3000"],
    credentials: true,
  }),
);

// Webhook needs raw body — mount before json parser
app.use("/webhook", webhooksRouter);

app.use(express.json());

app.use("/api/orders", ordersRouter);
app.use("/api/places", placesRouter);

// Serve generated PDFs
if (!existsSync(config.pdfStorageDir)) {
  mkdirSync(config.pdfStorageDir, { recursive: true });
}
app.use("/pdfs", express.static(config.pdfStorageDir));

app.get("/health", (_req, res) => {
  res.json({
    status: "healthy",
    service: "astro-ananya-backend",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

app.listen(config.port, () => {
  console.log(`Astro Ananya backend running on http://localhost:${config.port}`);
});
