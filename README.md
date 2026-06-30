# Astro Ananya Backend

Node.js API for the Astro Ananya astrology report system.

## Features

- Real Vedic birth chart (Swiss Ephemeris + Lahiri Ayanamsa)
- Vimshottari Dasha timing
- Gemini Hinglish readings (package-specific)
- Branded PDF generation (Puppeteer)
- Razorpay payments
- Neon Postgres
- **Email delivery only** (Resend)
- Order status polling API

## Setup

```bash
cd backend
npm install
cp ../.env.example ../.env   # fill DATABASE_URL, API keys
npm run db:migrate
npm run dev
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/orders/create` | Create order + Razorpay checkout |
| POST | `/api/orders/verify-payment` | Verify payment |
| GET | `/api/orders/:id/status` | Poll order status |
| GET | `/api/places/search?q=` | Place autocomplete |
| POST | `/webhook/razorpay` | Payment webhook |
| GET | `/health` | Health check |

## Delivery

All readings are delivered via **email only**:
- PDF packages → PDF attachment
- Text packages (lucky number, daily) → reading in email body
