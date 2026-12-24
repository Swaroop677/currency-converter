let historyChart = null;

// Reads theme colors from CSS variables so the canvas chart matches light/dark mode.
function getChartColors() {
  const styles = getComputedStyle(document.documentElement);
  return {
    text: styles.getPropertyValue("--text-muted").trim() || "#6b7280",
    accent: styles.getPropertyValue("--accent").trim() || "#2563eb",
    fill: styles.getPropertyValue("--accent-soft").trim() || "rgba(37, 99, 235, 0.12)",
    grid: styles.getPropertyValue("--grid").trim() || "rgba(17, 24, 39, 0.1)",
  };
}

// Removes the existing chart instance before drawing a new one or on error.
function clearHistoryChart() {
  if (historyChart !== null) {
    historyChart.destroy();
    historyChart = null;
  }
}

// Draws a 30-day line chart of exchange rates on the given <canvas> element.
function renderHistoryChart(canvas, historyRows, base, quote) {
  clearHistoryChart();

  const colors = getChartColors();
  const labels = historyRows.map((row) => row.date.slice(5));
  const rates = historyRows.map((row) => row.rate);

  historyChart = new Chart(canvas, {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          label: `${base} to ${quote}`,
          data: rates,
          borderColor: colors.accent,
          backgroundColor: colors.fill,
          borderWidth: 2,
          pointRadius: 2,
          fill: true,
          tension: 0.2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${new Intl.NumberFormat(navigator.language || "en-US", { maximumFractionDigits: 4 }).format(ctx.parsed.y)}`,
          },
        },
      },
      scales: {
        x: {
          ticks: {
            color: colors.text,
            maxTicksLimit: 6,
          },
          grid: {
            color: colors.grid,
          },
        },
        y: {
          ticks: {
            color: colors.text,
            precision: 4,
          },
          grid: {
            color: colors.grid,
          },
        },
      },
    },
  });
}
