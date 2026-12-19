let historyChart = null;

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
          borderColor: "#2563eb",
          backgroundColor: "rgba(37, 99, 235, 0.1)",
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
      },
      scales: {
        x: {
          ticks: {
            maxTicksLimit: 6,
          },
        },
        y: {
          ticks: {
            precision: 4,
          },
        },
      },
    },
  });
}
