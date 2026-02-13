# QuantOS - Institutional Analytics Platform

## Overview
QuantOS is a production-grade analytics dashboard featuring R-Factor scoring, Options Scanning, and Risk Metrics (Aladdin-lite).

## 🚀 Live Data Setup
To activate real-time data:
1.  Deploy the app (or run locally).
2.  Navigate to **Settings** (Gear Icon).
3.  Enter your **Alpha Vantage** and **Financial Modeling Prep (FMP)** API keys.
4.  Click **Save**.

## 🛠 Troubleshooting
If data appears "Simulated" or is not updating:
-   See [DEBUG_GUIDE.md](./DEBUG_GUIDE.md) for step-by-step diagnostics.
-   Ensure you are not hitting rate limits (AlphaVantage Free Tier = 5 calls/min).

## Development
-   `npm run dev`: Start local server
-   `npm run build`: Build for production
-   `npm run deploy`: Deploy to Cloudflare Workers
