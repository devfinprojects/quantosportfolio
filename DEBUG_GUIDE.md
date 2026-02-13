# Troubleshooting Live Data

If you are seeing "Simulated" data even after entering API keys, follow these steps:

1.  **Verify API Keys**:
    *   Go to **Settings**.
    *   Click the "Eye" icon to reveal your keys.
    *   Ensure there are no extra spaces.
    *   AlphaVantage keys are free but have strict rate limits (5 calls/minute). If you exceed this, the app will fallback to simulated data.

2.  **Check Network Traffic**:
    *   Open Developer Tools (F12).
    *   Go to the **Network** tab.
    *   Refresh the page.
    *   Look for requests to `alphavantage.co` or `financialmodelingprep.com`.
    *   If they are red (Failed), click them to see the error (e.g., 429 Too Many Requests, 403 Forbidden).

3.  **Cross-Origin (CORS) Issues**:
    *   Some institutional APIs block browser-based requests. We use a proxy logic where possible, but strict browser security settings may block direct calls.
    *   If this happens, the app automatically switches to simulated mode to keep the dashboard functional.

4.  **Data Freshness**:
    *   Spot prices update every 5 seconds.
    *   R-Factor scores update when you type a new symbol (debounced by 1 second).
