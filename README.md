# 💱 Currency Converter & 30-Day History Chart

A beginner-friendly **Currency Converter** with a **30-day exchange rate history chart**, built with plain HTML, CSS, and JavaScript (no frameworks, no build step, no npm).

The exact same files work both as a **plain website** 🌐 and as a **Chrome Extension (Manifest V3)** 🧩.

---

## ✨ Features

- 💵 **Live Currency Conversion:** Enter an amount, choose **From** and **To** currencies, and see the converted value plus the exact unit rate used.
- 🔄 **Swap Button:** Flip the **From** and **To** currencies in one click and immediately re-convert.
- ✅ **Inline Validation:** Checks that the amount is a number greater than `0` and that **From** and **To** are different, showing clear inline error messages without `alert()`.
- 📈 **30-Day History Chart:** Displays a 30-day line chart of the selected currency pair using a local copy of [Chart.js](https://www.chartjs.org/).
- ⏳ **Loading & Error States:** Disables controls and shows a status message while fetching, or displays a friendly error if the network/API fails.
- 💾 **Remembers Last Pair:** Saves your last selected currency pair in `localStorage` so it persists across page reloads and Chrome extension popup opens.

---

## 📁 Project Structure

```text
Currency-Converter/
├── index.html        # Page markup and external script tags
├── style.css         # Clean card layout, form, and error styles
├── api.js            # Frankfurter v2 API calls (getCurrencies, getRate, getHistory)
├── chartView.js      # Chart.js rendering and cleanup logic
├── app.js            # Event listeners, validation, localStorage, and UI wiring
├── lib/
│   └── chart.umd.js  # Local Chart.js v4 UMD bundle (no CDN)
├── manifest.json     # Chrome Extension Manifest V3 configuration
└── README.md         # Documentation and setup instructions
```

---

## 🛠️ How Everything Works

### 1. Markup & Styling (`index.html`, `style.css`)
- `index.html` contains only semantic HTML—no inline `<script>` tags and no inline event handlers (`onclick`, `onchange`), because Chrome Extension Manifest V3 Content Security Policy (CSP) forbids them.
- Scripts are loaded in order at the bottom of `index.html`:
  1. `lib/chart.umd.js` (defines the global `Chart` object)
  2. `api.js` (defines API helper functions)
  3. `chartView.js` (defines chart rendering helpers)
  4. `app.js` (wires everything together on load)
- `style.css` uses a compact card layout (`max-width: 420px`, `min-width: 380px`) so it looks clean both centered on a webpage and inside a Chrome extension popup.

### 2. API Layer (`api.js`)
Uses the free, no-key [Frankfurter v2 API](https://frankfurter.dev/docs/) with `async/await` and `try/catch`:
- `getCurrencies()` — `GET https://api.frankfurter.dev/v2/currencies`
  Fetches all supported currencies, filters to standard fiat currencies (`type === "currency"`), and sorts them alphabetically by `iso_code`.
- `getRate(base, quote)` — `GET https://api.frankfurter.dev/v2/rate/{base}/{quote}`
  Fetches the latest exchange rate object (`{ date, base, quote, rate }`). Since there is no conversion endpoint, `app.js` multiplies `amount * rate`.
- `getHistory(base, quote, fromDate, toDate)` — `GET https://api.frankfurter.dev/v2/rates?from=YYYY-MM-DD&to=YYYY-MM-DD&base=...&quotes=...`
  Fetches daily historical rates over the last 30 days for the chart.

### 3. Chart Rendering (`chartView.js` & `lib/chart.umd.js`)
- Chrome extensions block external CDN scripts, so Chart.js is stored locally in `lib/chart.umd.js`.
- `clearHistoryChart()` destroys any existing `Chart` instance before drawing a new one (or on error) so charts never overlap on the `<canvas>`.
- `renderHistoryChart(canvas, historyRows, base, quote)` extracts the `date` labels and `rate` values from the API array and renders a responsive line chart.

### 4. App Logic, Validation & Storage (`app.js`)
- **Validation:** `validateAmount()` ensures the input is a valid number `> 0`; `validatePair()` ensures `From !== To`. Errors are shown inline and cleared automatically when fixed.
- **Events:** `attachEvents()` uses `addEventListener` for `input` (re-calculates immediately without extra API calls), `change` on dropdowns (fetches new rate + 30-day history), and `click` on the swap button.
- **Loading & Errors:** `setLoading()` disables dropdowns and the swap button while requests are running, and `setStatus()` shows loading or friendly error messages.
- **Persistence:** `saveLastPair()` and `loadLastPair()` store `{ from, to }` in `localStorage`, which works in both regular browsers and Chrome extension popups.

### 5. Chrome Extension (`manifest.json`)
A Chrome extension popup is just a static website plus `manifest.json`:
- `"manifest_version": 3`
- `"action": { "default_popup": "index.html" }` sets `index.html` as the popup UI.
- `"host_permissions": ["https://api.frankfurter.dev/*"]` allows the extension to fetch exchange rates from Frankfurter.

---

## 🚀 How to Run

### Option 1: Run as a Website 🌐
Start a simple local static server in this folder:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000) in your browser.

### Option 2: Load as a Chrome Extension 🧩
1. Open Google Chrome and navigate to `chrome://extensions`.
2. Enable **Developer mode** (toggle in the top-right corner).
3. Click **Load unpacked**.
4. Select this `Currency-Converter` folder.
5. Click the extension icon in Chrome's toolbar (pin it if needed) to open the converter popup.

---

## 💡 Practice Ideas
Want to keep learning? Try adding one of these next:
1. 📅 **7 / 30 / 90-Day Toggle:** Add buttons above the chart to switch the date range.
2. ⭐ **Favorite Pairs:** Save pinned pairs in `localStorage` as quick-select chips.
3. 🌙 **Dark Mode:** Add a theme toggle button that switches CSS variables and remembers the choice.

---

## 🔗 Data Attribution
Rates: [Frankfurter (frankfurter.dev)](https://frankfurter.dev), daily reference rates.
