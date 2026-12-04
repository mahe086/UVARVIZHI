/**
 * Live Analytics & Trend Projections for UVARவிழி (Chart.js).
 * Distinguishes simulated historical readings from trend-based projections.
 */
window.UVAR_ANALYTICS = (function () {
  let ecChart = null;
  let gwChart = null;
  let containerEl = null;

  function computeProjections(history) {
    if (!Array.isArray(history) || history.length < 5) return [];
    const last = history.slice(-5);
    const slope = (last[last.length - 1].ec - last[0].ec) / (last.length - 1);
    const lastVal = last[last.length - 1].ec;
    return [
      Number(Math.max(0.2, lastVal + slope * 1).toFixed(2)),
      Number(Math.max(0.2, lastVal + slope * 2).toFixed(2)),
      Number(Math.max(0.2, lastVal + slope * 3).toFixed(2))
    ];
  }

  function renderMarkup() {
    return `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:0.85rem;">
        <div style="background:rgba(7,27,46,0.55);border:1px solid var(--border);border-radius:10px;padding:0.75rem;">
          <h3 style="font-size:0.88rem;margin-bottom:0.35rem;">EC Over Time &amp; Projection (Simulated)</h3>
          <canvas id="analytics-ec-chart" height="125"></canvas>
        </div>
        <div style="background:rgba(7,27,46,0.55);border:1px solid var(--border);border-radius:10px;padding:0.75rem;">
          <h3 style="font-size:0.88rem;margin-bottom:0.35rem;">Groundwater Level Over Time (Simulated)</h3>
          <canvas id="analytics-gw-chart" height="125"></canvas>
        </div>
      </div>
      <p id="analytics-projection-note" style="font-size:0.8rem;color:var(--muted);margin-top:0.75rem;">
        Projections appear once at least 5 simulated readings are recorded. Projections are trend estimates, not measurements.
      </p>
    `;
  }

  function update(state) {
    if (!containerEl || typeof window.Chart === "undefined") return;
    const history = Array.isArray(state.history) ? state.history : [];
    const labels = history.map((h) => h.t);
    const ecValues = history.map((h) => h.ec);
    const gwValues = history.map((h) => h.groundwaterLevel);

    const projections = computeProjections(history);
    const projLabels = projections.length ? [...labels, "+1", "+2", "+3"] : labels;
    const projSeries = projections.length
      ? [...new Array(Math.max(0, ecValues.length - 1)).fill(null), ecValues[ecValues.length - 1], ...projections]
      : [];

    const noteEl = document.getElementById("analytics-projection-note");
    if (noteEl) {
      noteEl.textContent = projections.length
        ? "Dashed line shows trend-based EC projection (not a measurement)."
        : `Recorded ${history.length}/5 simulated readings needed before showing EC projections.`;
    }

    const ecCtx = document.getElementById("analytics-ec-chart")?.getContext("2d");
    const gwCtx = document.getElementById("analytics-gw-chart")?.getContext("2d");

    if (ecCtx) {
      if (ecChart) ecChart.destroy();
      ecChart = new window.Chart(ecCtx, {
        type: "line",
        data: {
          labels: projLabels,
          datasets: [
            {
              label: "Simulated EC (mS/cm)",
              data: ecValues,
              borderColor: "#22d3ee",
              backgroundColor: "rgba(34,211,238,0.15)",
              tension: 0.25,
              fill: true
            },
            ...(projSeries.length
              ? [
                  {
                    label: "Projected EC (Trend)",
                    data: projSeries,
                    borderColor: "#f59e0b",
                    borderDash: [6, 4],
                    tension: 0.25,
                    fill: false
                  }
                ]
              : [])
          ]
        },
        options: {
          responsive: true,
          animation: false,
          plugins: { legend: { labels: { color: "#cbd5e1" } } },
          scales: {
            x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } },
            y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" }, beginAtZero: true }
          }
        }
      });
    }

    if (gwCtx) {
      if (gwChart) gwChart.destroy();
      gwChart = new window.Chart(gwCtx, {
        type: "line",
        data: {
          labels,
          datasets: [
            {
              label: "Simulated Groundwater Level (m)",
              data: gwValues,
              borderColor: "#10b981",
              backgroundColor: "rgba(16,185,129,0.15)",
              tension: 0.25,
              fill: true
            }
          ]
        },
        options: {
          responsive: true,
          animation: false,
          plugins: { legend: { labels: { color: "#cbd5e1" } } },
          scales: {
            x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } },
            y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } }
          }
        }
      });
    }
  }

  function mount(targetId) {
    containerEl = document.getElementById(targetId);
    if (!containerEl) return;
    containerEl.innerHTML = renderMarkup();
    if (window.UVAR_APP) {
      update(window.UVAR_APP.getState());
    }
  }

  return {
    mount,
    update
  };
})();
