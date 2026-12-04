/**
 * Coastal Farm Digital Twin (Conceptual SVG + JS Simulation)
 * Features 3 UVAR-NODEs, Level + EC sensors, fluid saline wedge, crop-specific graphics, and audio alert.
 * Note: Conceptual visualization only, not a calibrated physical groundwater model.
 */
window.UVAR_DIGITAL_TWIN = (function () {
  let rafId = null;
  let isRunning = false;
  let lastTimestamp = null;
  let containerEl = null;
  let lastRiskCategory = null;
  let audioCtx = null;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function playAlertBeep(risk) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = risk === "high" ? 880 : risk === "moderate" ? 620 : 440;
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.19);
    } catch (_) {
      // Ignore audio autoplay restrictions
    }
  }

  function renderCropGraphic(crop, x) {
    if (crop === "Coconut") {
      return `
        <g transform="translate(${x},142)">
          <path d="M0,0 Q-4,-28 2,-52" stroke="#92400e" stroke-width="4" fill="none"/>
          <path d="M2,-52 Q-18,-62 -26,-48 M2,-52 Q20,-62 28,-48 M2,-52 Q-10,-70 -20,-66 M2,-52 Q12,-70 22,-66" stroke="#22c55e" stroke-width="2.5" fill="none"/>
          <path d="M0,10 Q-8,26 -14,36 M0,10 Q8,26 14,36" stroke="#a3e635" stroke-width="1.3" fill="none"/>
        </g>`;
    }
    if (crop === "Sugarcane" || crop === "Maize") {
      return `
        <g transform="translate(${x},142)">
          <line x1="-4" y1="0" x2="-4" y2="-38" stroke="#4ade80" stroke-width="2.5"/>
          <line x1="4" y1="0" x2="4" y2="-34" stroke="#22c55e" stroke-width="2.5"/>
          <path d="M-4,-26 L-16,-34 M4,-22 L16,-30" stroke="#86efac" stroke-width="1.6"/>
          <path d="M0,10 Q-6,24 -10,34 M0,10 Q6,24 10,34" stroke="#a3e635" stroke-width="1.2" fill="none"/>
        </g>`;
    }
    if (crop === "Banana") {
      return `
        <g transform="translate(${x},142)">
          <line x1="0" y1="0" x2="0" y2="-28" stroke="#65a30d" stroke-width="3.5"/>
          <ellipse cx="-12" cy="-30" rx="13" ry="5" transform="rotate(-20 -12 -30)" fill="#22c55e"/>
          <ellipse cx="12" cy="-30" rx="13" ry="5" transform="rotate(20 12 -30)" fill="#4ade80"/>
          <path d="M0,10 Q-7,24 -11,34 M0,10 Q7,24 11,34" stroke="#a3e635" stroke-width="1.2" fill="none"/>
        </g>`;
    }
    // Default Paddy / Wheat / Groundnut / Cotton
    return `
      <g transform="translate(${x},142)">
        <path d="M0,0 L-5,-24 M0,0 L0,-28 M0,0 L5,-24" stroke="#4ade80" stroke-width="1.8" fill="none"/>
        <circle cx="-5" cy="-25" r="2" fill="#facc15"/>
        <circle cx="0" cy="-29" r="2" fill="#facc15"/>
        <circle cx="5" cy="-25" r="2" fill="#facc15"/>
        <path d="M0,10 Q-6,22 -9,32 M0,10 Q6,22 9,32" stroke="#a3e635" stroke-width="1.2" fill="none"/>
      </g>`;
  }

  function renderNode(x, id, label) {
    return `
      <g class="uvar-node">
        <rect x="${x - 5}" y="142" width="10" height="225" fill="#334155" stroke="#94a3b8" stroke-width="1"/>
        <!-- Groundwater Level Sensor -->
        <rect id="dt-lvl-sensor-${id}" x="${x - 6}" y="268" width="12" height="8" rx="2" fill="#10b981" stroke="#ffffff" stroke-width="1"/>
        <!-- EC Sensor -->
        <circle id="dt-ec-sensor-${id}" cx="${x}" cy="355" r="6" fill="#22d3ee" stroke="#ffffff" stroke-width="1.8"/>
        <!-- Above-ground Enclosure + Antenna -->
        <line x1="${x + 14}" y1="96" x2="${x + 14}" y2="80" stroke="#94a3b8" stroke-width="2"/>
        <circle cx="${x + 14}" cy="79" r="2.5" fill="#22d3ee"/>
        <rect x="${x - 24}" y="96" width="48" height="44" rx="6" fill="#0b2239" stroke="#22d3ee" stroke-width="1.8"/>
        <text x="${x}" y="110" text-anchor="middle" fill="#e2e8f0" font-size="8" font-weight="700">${id}</text>
        <text x="${x}" y="120" text-anchor="middle" fill="#94a3b8" font-size="7">${label}</text>
        <circle id="dt-node-led-${id}" cx="${x}" cy="131" r="4.5" fill="#f59e0b"/>
        <text id="dt-node-ec-${id}" x="${x}" y="380" text-anchor="middle" fill="#22d3ee" font-size="9" font-weight="700">-- mS</text>
      </g>`;
  }

  function renderMarkup(state) {
    const { rainfallMm, extractionM3 } = state.environment;
    const crop = state.crop || "Paddy";
    const cropsHtml = [305, 465, 765].map((x) => renderCropGraphic(crop, x)).join("");

    return `
      <div class="dt-wrapper">
        <div class="dt-scene-card">
          <span class="dt-sim-tag">SIMULATED CONCEPTUAL MODEL (3-NODE NETWORK)</span>
          <svg id="dt-svg" class="dt-svg" viewBox="0 0 900 420" role="img" aria-label="Conceptual coastal aquifer cross-section">
            <defs>
              <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#071b2e" />
                <stop offset="100%" stop-color="#133b5c" />
              </linearGradient>
              <linearGradient id="seaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#0284c7" />
                <stop offset="100%" stop-color="#075985" />
              </linearGradient>
              <linearGradient id="salineGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stop-color="#0ea5e9" stop-opacity="0.9" />
                <stop offset="100%" stop-color="#22d3ee" stop-opacity="0.35" />
              </linearGradient>
            </defs>

            <rect x="0" y="0" width="900" height="150" fill="url(#skyGrad)" />
            <path d="M 0 135 Q 65 125 130 136 T 255 148 L 255 390 L 0 390 Z" fill="url(#seaGrad)" />
            <text x="20" y="175" fill="#bae6fd" font-size="13" font-weight="700">COASTAL SEA</text>

            <path d="M 240 150 L 900 150 L 900 200 L 240 200 Z" fill="#5c4033" />
            <rect x="240" y="142" width="660" height="10" fill="#15803d" />
            <text x="720" y="132" fill="#bbf7d0" font-size="12" font-weight="600">CROP: ${crop.toUpperCase()}</text>

            <g id="dt-crops">${cropsHtml}</g>

            <rect x="240" y="200" width="660" height="55" fill="#78563c" />
            <text x="255" y="232" fill="#fde68a" font-size="11">Soil &amp; Vadose Zone</text>

            <rect x="240" y="255" width="660" height="135" fill="#0f3d5e" />
            <line id="dt-water-table" x1="240" y1="270" x2="900" y2="270" stroke="#38bdf8" stroke-width="2" stroke-dasharray="6,4" />
            <text x="710" y="286" fill="#7dd3fc" font-size="12" font-weight="600">FRESHWATER AQUIFER</text>

            <!-- Fluid-like Saline Wedge -->
            <path id="dt-saline-wedge" d="M 240 300 Q 310 345 360 390 L 240 390 Z" fill="url(#salineGrad)" />
            <text x="250" y="376" fill="#e0f2fe" font-size="11" font-weight="700">SALINE WEDGE</text>

            ${renderNode(380, "NODE-1", "Coastal")}
            ${renderNode(550, "NODE-2", "Mid-Farm")}
            ${renderNode(700, "NODE-3", "Inland")}

            <text x="572" y="274" fill="#a7f3d0" font-size="9">Level Sensor</text>
            <text x="572" y="359" fill="#e0f2fe" font-size="9">EC Sensor</text>
          </svg>
        </div>

        <div class="dt-controls">
          <div class="dt-btn-group">
            <button id="dt-start-btn" class="dt-btn dt-btn-primary">Start Simulation</button>
            <button id="dt-pause-btn" class="dt-btn">Pause</button>
            <button id="dt-reset-btn" class="dt-btn">Reset</button>
          </div>

          <div class="dt-slider-group">
            <label for="dt-rainfall">
              <span>Rainfall / Recharge</span>
              <strong id="dt-rainfall-val">${rainfallMm} mm/day</strong>
            </label>
            <input id="dt-rainfall" type="range" min="0" max="150" value="${rainfallMm}" />
          </div>

          <div class="dt-slider-group">
            <label for="dt-extraction">
              <span>Groundwater Extraction</span>
              <strong id="dt-extraction-val">${extractionM3} m³/day</strong>
            </label>
            <input id="dt-extraction" type="range" min="0" max="500" value="${extractionM3}" />
          </div>
        </div>
      </div>
    `;
  }

  function updateVisuals(state) {
    const wedge = document.getElementById("dt-saline-wedge");
    const pos = clamp(state.environment.salineWedgePosition, 5, 100);
    if (wedge) {
      const toeX = 280 + (pos / 100) * 520;
      const topY = 305 - (pos / 100) * 45;
      const ctrlX = (240 + toeX) * 0.52;
      const ctrlY = topY + 35;
      wedge.setAttribute("d", `M 240 ${topY.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${toeX.toFixed(1)} 390 L 240 390 Z`);
    }

    const wt = document.getElementById("dt-water-table");
    if (wt) {
      const wtY = clamp(258 + (state.environment.extractionM3 / 500) * 35 - (state.environment.rainfallMm / 150) * 12, 255, 305);
      wt.setAttribute("y1", wtY.toFixed(1));
      wt.setAttribute("y2", wtY.toFixed(1));
    }

    const cat = (state.risk.category || "moderate").toLowerCase();
    if (lastRiskCategory && lastRiskCategory !== cat && isRunning) {
      playAlertBeep(cat);
    }
    lastRiskCategory = cat;

    const color = cat === "high" ? "#ef4444" : cat === "moderate" ? "#f59e0b" : "#10b981";
    ["NODE-1", "NODE-2", "NODE-3"].forEach((id, idx) => {
      const led = document.getElementById(`dt-node-led-${id}`);
      if (led) led.setAttribute("fill", color);
      const ecText = document.getElementById(`dt-node-ec-${id}`);
      const nodeData = Array.isArray(state.nodes) ? state.nodes[idx] : null;
      if (ecText && nodeData) {
        ecText.textContent = `${Number(nodeData.ec).toFixed(2)} mS`;
      }
    });
  }

  function stepSimulation(timestamp) {
    if (!isRunning) return;
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;

    if (window.UVAR_APP) {
      window.UVAR_APP.updateState((state) => {
        const { rainfallMm, extractionM3, salineWedgePosition } = state.environment;
        const netRate = (extractionM3 / 5 - rainfallMm * 0.65) * 0.08;
        const nextPos = clamp(salineWedgePosition + netRate * dt, 5, 100);
        state.environment.salineWedgePosition = nextPos;

        const baseGw = Number((5.4 - (extractionM3 / 500) * 2.4 + (rainfallMm / 150) * 0.9).toFixed(2));
        const nodePositions = [380, 550, 700];
        const toeX = 280 + (nextPos / 100) * 520;

        state.nodes = nodePositions.map((nx, idx) => {
          const prox = clamp((toeX - (nx - 120)) / 180, 0, 1);
          const ec = Number((0.65 + prox * 4.2).toFixed(2));
          const gw = Number((baseGw + (idx - 1) * 0.25).toFixed(2));
          return { id: `NODE-${idx + 1}`, label: ["Coastal", "Mid-Farm", "Inland"][idx], ec, gw };
        });

        const avgEc = state.nodes.reduce((sum, n) => sum + n.ec, 0) / state.nodes.length;
        state.sensor.ec = Number(avgEc.toFixed(2));
        state.sensor.groundwaterLevel = baseGw;
        state.sensor.timestamp = new Date().toISOString();

        updateVisuals(state);
      });
    }

    rafId = requestAnimationFrame(stepSimulation);
  }

  function start() {
    if (isRunning) return;
    isRunning = true;
    lastTimestamp = null;
    rafId = requestAnimationFrame(stepSimulation);
  }

  function pause() {
    isRunning = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function reset() {
    pause();
    if (window.UVAR_APP) {
      window.UVAR_APP.updateState((state) => {
        const fresh = window.UVAR_DATA.cloneFarm(state.farmId || "FARM_001");
        state.environment = fresh.environment;
        state.sensor = fresh.sensor;
        state.nodes = fresh.nodes;
        state.risk = fresh.risk;
        mount("digital-twin-mount");
      });
    }
  }

  function mount(targetId) {
    containerEl = document.getElementById(targetId);
    if (!containerEl || !window.UVAR_APP) return;

    const state = window.UVAR_APP.getState();
    containerEl.innerHTML = renderMarkup(state);
    updateVisuals(state);

    document.getElementById("dt-start-btn")?.addEventListener("click", start);
    document.getElementById("dt-pause-btn")?.addEventListener("click", pause);
    document.getElementById("dt-reset-btn")?.addEventListener("click", reset);

    document.getElementById("dt-rainfall")?.addEventListener("input", (e) => {
      const val = Number(e.target.value);
      document.getElementById("dt-rainfall-val").textContent = `${val} mm/day`;
      window.UVAR_APP.updateState((s) => {
        s.environment.rainfallMm = val;
      });
    });

    document.getElementById("dt-extraction")?.addEventListener("input", (e) => {
      const val = Number(e.target.value);
      document.getElementById("dt-extraction-val").textContent = `${val} m³/day`;
      window.UVAR_APP.updateState((s) => {
        s.environment.extractionM3 = val;
      });
    });
  }

  return {
    mount,
    start,
    pause,
    reset,
    updateVisuals
  };
})();
