const API_BASE = "https://api.frankfurter.dev/v2";

// Fetches the list of supported currencies so we can populate the dropdowns.
async function getCurrencies() {
  try {
    const response = await fetch(`${API_BASE}/currencies`);
    if (!response.ok) {
      throw new Error(`Failed to load currencies (${response.status})`);
    }
    const data = await response.json();
    // Keep standard fiat currencies and sort them alphabetically by code.
    return data
      .filter((item) => item.type === "currency")
      .sort((a, b) => a.iso_code.localeCompare(b.iso_code));
  } catch (error) {
    throw new Error(`Could not fetch currency list: ${error.message}`);
  }
}

// Fetches the latest exchange rate for a single base-to-quote currency pair.
async function getRate(base, quote) {
  try {
    const url = `${API_BASE}/rate/${base.toLowerCase()}/${quote.toLowerCase()}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load rate (${response.status})`);
    }
    const data = await response.json();
    return { rate: data.rate, date: data.date };
  } catch (error) {
    throw new Error(`Could not fetch exchange rate: ${error.message}`);
  }
}

// Fetches daily exchange rates between two dates for the 30-day history chart.
async function getHistory(base, quote, fromDate, toDate) {
  try {
    const params = new URLSearchParams({
      from: fromDate,
      to: toDate,
      base: base.toLowerCase(),
      quotes: quote.toLowerCase(),
    });
    const response = await fetch(`${API_BASE}/rates?${params.toString()}`);
    if (!response.ok) {
      throw new Error(`Failed to load history (${response.status})`);
    }
    return await response.json();
  } catch (error) {
    throw new Error(`Could not fetch rate history: ${error.message}`);
  }
}
