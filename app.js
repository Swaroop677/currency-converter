const STORAGE_KEY = "lastCurrencyPair";
const THEME_KEY = "preferredTheme";

const amountInput = document.getElementById("amount");
const fromSelect = document.getElementById("from-currency");
const toSelect = document.getElementById("to-currency");
const swapBtn = document.getElementById("swap-btn");
const themeToggleBtn = document.getElementById("theme-toggle");
const amountError = document.getElementById("amount-error");
const pairError = document.getElementById("pair-error");
const statusMessage = document.getElementById("status-message");
const resultValue = document.getElementById("result-value");
const copyBtn = document.getElementById("copy-btn");
const rateInfo = document.getElementById("rate-info");
const rateDate = document.getElementById("rate-date");
const chartTitle = document.getElementById("chart-title");
const historyCanvas = document.getElementById("history-chart");

let currentRate = null;
let currentRateDate = null;
let lastConvertedValue = null;
let copyResetTimer = null;
let lastHistoryRows = [];

// Returns the saved theme or falls back to the system color scheme preference.
function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") {
      return saved;
    }
  } catch (error) {
    // Ignore storage errors and fall back to system preference.
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

// Applies the chosen theme to <html>, updates the toggle button, and saves it.
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeToggleBtn.textContent = theme === "dark" ? "☀️" : "🌙";
  themeToggleBtn.title = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {
    // Ignore storage errors.
  }
}

// Toggles between light and dark mode and redraws the chart with matching colors.
function handleThemeToggle() {
  const currentTheme = document.documentElement.getAttribute("data-theme") || "light";
  const nextTheme = currentTheme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
  if (lastHistoryRows.length > 0) {
    renderHistoryChart(historyCanvas, lastHistoryRows, fromSelect.value, toSelect.value);
  }
}

// Shows or hides the loading/error status banner above the result.
function setStatus(message, isError = false) {
  if (!message) {
    statusMessage.textContent = "";
    statusMessage.hidden = true;
    statusMessage.className = "status-text";
    return;
  }
  statusMessage.textContent = message;
  statusMessage.className = isError ? "status-text error" : "status-text";
  statusMessage.hidden = false;
}

// Enables or disables the currency controls while a network request is running.
function setLoading(isLoading) {
  fromSelect.disabled = isLoading;
  toSelect.disabled = isLoading;
  swapBtn.disabled = isLoading;
}

// Saves the selected currency pair to localStorage so it persists across reloads.
function saveLastPair(from, to) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ from, to }));
  } catch (error) {
    // Ignore storage errors (e.g. private browsing restrictions).
  }
}

// Returns the default currency pair (USD -> INR if available, else first two currencies).
function getDefaultPair(currencies, validCodes) {
  if (validCodes.has("USD") && validCodes.has("INR")) {
    return { from: "USD", to: "INR" };
  }
  return {
    from: currencies[0].iso_code,
    to: currencies[1].iso_code,
  };
}

// Loads the last saved currency pair, or falls back to the default pair.
function loadLastPair(currencies) {
  const validCodes = new Set(currencies.map((c) => c.iso_code));
  const fallback = getDefaultPair(currencies, validCodes);

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return fallback;
    }
    const parsed = JSON.parse(saved);
    if (
      validCodes.has(parsed.from) &&
      validCodes.has(parsed.to) &&
      parsed.from !== parsed.to
    ) {
      return parsed;
    }
  } catch (error) {
    return fallback;
  }

  return fallback;
}

// Fills a <select> element with currency options like "USD - United States Dollar".
function populateSelect(selectElement, currencies) {
  selectElement.innerHTML = "";
  for (const currency of currencies) {
    const option = document.createElement("option");
    option.value = currency.iso_code;
    option.textContent = `${currency.iso_code} - ${currency.name}`;
    selectElement.appendChild(option);
  }
}

// Validates the amount input and shows or clears its inline error message.
function validateAmount() {
  const amount = Number(amountInput.value);
  if (amountInput.value.trim() === "" || Number.isNaN(amount) || amount <= 0) {
    amountError.textContent = "Please enter an amount greater than 0.";
    amountError.hidden = false;
    amountInput.classList.add("invalid");
    return false;
  }

  amountError.textContent = "";
  amountError.hidden = true;
  amountInput.classList.remove("invalid");
  return true;
}

// Validates that From and To currencies are different.
function validatePair() {
  if (fromSelect.value && fromSelect.value === toSelect.value) {
    pairError.textContent = "From and To currencies must be different.";
    pairError.hidden = false;
    fromSelect.classList.add("invalid");
    toSelect.classList.add("invalid");
    return false;
  }

  pairError.textContent = "";
  pairError.hidden = true;
  fromSelect.classList.remove("invalid");
  toSelect.classList.remove("invalid");
  return true;
}

// Formats a number using the user's locale and currency style, falling back safely if needed.
function formatNumber(value, currencyCode, maxDecimals = 2) {
  const locale = navigator.language || "en-US";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: maxDecimals,
    }).format(value);
  } catch (error) {
    const plain = new Intl.NumberFormat(locale, {
      maximumFractionDigits: maxDecimals,
    }).format(value);
    return `${plain} ${currencyCode}`;
  }
}

// Formats a YYYY-MM-DD rate date using the user's locale, or returns "" if missing.
function formatRateDate(dateString) {
  if (!dateString) {
    return "";
  }
  const parsed = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }
  const formatted = parsed.toLocaleDateString(navigator.language || "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return `Rate date: ${formatted}`;
}

// Updates the result text, rate date, and copy button using the latest rate.
function renderResult() {
  const amountOk = validateAmount();
  const pairOk = validatePair();

  if (!amountOk || !pairOk || currentRate === null) {
    lastConvertedValue = null;
    copyBtn.hidden = true;
    resultValue.textContent = "--";
    rateInfo.textContent = "Enter a valid amount and currency pair";
    rateDate.textContent = "";
    rateDate.hidden = true;
    return;
  }

  const amount = Number(amountInput.value);
  const converted = amount * currentRate;
  const from = fromSelect.value;
  const to = toSelect.value;

  lastConvertedValue = converted;
  copyBtn.hidden = false;
  resultValue.textContent = `${formatNumber(amount, from)} = ${formatNumber(converted, to)}`;
  rateInfo.textContent = `${formatNumber(1, from)} = ${formatNumber(currentRate, to, 4)}`;

  const dateText = formatRateDate(currentRateDate);
  rateDate.textContent = dateText;
  rateDate.hidden = dateText === "";
}

// Copies the raw converted number (e.g. "8350.20") to the clipboard.
async function copyResult() {
  if (lastConvertedValue === null) {
    return;
  }
  clearTimeout(copyResetTimer);
  try {
    await navigator.clipboard.writeText(lastConvertedValue.toFixed(2));
    copyBtn.textContent = "Copied!";
  } catch (error) {
    copyBtn.textContent = "Copy failed";
  }
  copyResetTimer = setTimeout(() => {
    copyBtn.textContent = "Copy";
  }, 1500);
}

// Formats a Date object as YYYY-MM-DD for the Frankfurter API query params.
function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

// Returns today's date and the date 30 days ago as YYYY-MM-DD strings.
function getLast30DaysRange() {
  const today = new Date();
  const past = new Date();
  past.setDate(today.getDate() - 30);
  return {
    fromDate: formatDate(past),
    toDate: formatDate(today),
  };
}

// Fetches the latest rate and 30-day history for the selected pair and updates the UI.
async function updatePairData() {
  if (!validatePair()) {
    currentRate = null;
    currentRateDate = null;
    clearHistoryChart();
    setStatus("");
    renderResult();
    return;
  }

  const from = fromSelect.value;
  const to = toSelect.value;
  const range = getLast30DaysRange();

  saveLastPair(from, to);
  setLoading(true);
  setStatus("Loading latest rate and 30-day history...");

  try {
    const rateData = await getRate(from, to);
    currentRate = rateData.rate;
    currentRateDate = rateData.date || null;
    renderResult();

    const historyRows = await getHistory(from, to, range.fromDate, range.toDate);
    lastHistoryRows = historyRows;
    chartTitle.textContent = `30-Day History (${from} → ${to})`;
    renderHistoryChart(historyCanvas, historyRows, from, to);
    setStatus("");
  } catch (error) {
    currentRate = null;
    currentRateDate = null;
    lastHistoryRows = [];
    clearHistoryChart();
    setStatus("Unable to load exchange rates right now. Please try again.", true);
    renderResult();
  } finally {
    setLoading(false);
  }
}

// Swaps the From and To currencies and re-fetches the conversion.
function handleSwap() {
  const temp = fromSelect.value;
  fromSelect.value = toSelect.value;
  toSelect.value = temp;
  updatePairData();
}

// Wires up form input listeners for live conversion, swap, theme, and validation.
function attachEvents() {
  amountInput.addEventListener("input", renderResult);
  fromSelect.addEventListener("change", updatePairData);
  toSelect.addEventListener("change", updatePairData);
  swapBtn.addEventListener("click", handleSwap);
  copyBtn.addEventListener("click", copyResult);
  themeToggleBtn.addEventListener("click", handleThemeToggle);
}

// Loads currencies from the API, restores the last pair, and runs the first conversion.
async function init() {
  applyTheme(getInitialTheme());
  attachEvents();
  setLoading(true);
  setStatus("Loading currencies...");

  try {
    const currencies = await getCurrencies();
    populateSelect(fromSelect, currencies);
    populateSelect(toSelect, currencies);

    const lastPair = loadLastPair(currencies);
    fromSelect.value = lastPair.from;
    toSelect.value = lastPair.to;

    await updatePairData();
  } catch (error) {
    setStatus("Could not load currency list. Check your internet connection.", true);
  } finally {
    setLoading(false);
  }
}

init();
