/**
 * Main application shell for UVARவிழி.
 * Coordinates navigation, shared state, and module integration.
 */
(function () {
  const state = window.UVAR_STORAGE.loadState() || window.UVAR_DATA.cloneDefault();
  let lastHistoryTime = 0;

  function recordHistoryIfNeeded(farmData) {
    const now = Date.now();
    if (now - lastHistoryTime < 1500) return;
    lastHistoryTime = now;
    if (!Array.isArray(farmData.history)) farmData.history = [];
    farmData.history.push({
      t: new Date().toLocaleTimeString(),
      ec: Number(farmData.sensor.ec),
      groundwaterLevel: Number(farmData.sensor.groundwaterLevel),
      risk: farmData.risk.category
    });
    if (farmData.history.length > 40) {
      farmData.history.shift();
    }
  }

  function updateSummaryBar(farmData) {
    const nameEl = document.getElementById("summary-farm-name");
    const ecEl = document.getElementById("summary-ec");
    const gwEl = document.getElementById("summary-gw-level");
    const riskEl = document.getElementById("summary-risk");

    if (nameEl) nameEl.textContent = farmData.farmName;
    if (ecEl) ecEl.textContent = `${Number(farmData.sensor.ec).toFixed(2)} mS/cm`;
    if (gwEl) gwEl.textContent = `${Number(farmData.sensor.groundwaterLevel).toFixed(2)} m`;
    if (riskEl) {
      const cat = (farmData.risk.category || "moderate").toLowerCase();
      riskEl.textContent = cat;
      riskEl.className = `risk-pill risk-${cat}`;
    }
  }

  const translations = {
    en: {
      tagline: "Detect Early. Protect Groundwater. Preserve Agriculture.",
      "digital-twin": "Simulator",
      "analytics": "Analytics",
      "community-map": "Community Map",
      "cropshield": "CropShield",
      lblFarm: "Farm",
      lblEc: "EC (Simulated)",
      lblGw: "Groundwater Level",
      lblRisk: "Intrusion Risk",
      hTwin: "Simulator",
      sTwin: "Conceptual cross-section of aquifer, saline wedge, and 3-node probe (Simulated)",
      hAnalytics: "Analytics & Sensor Telemetry",
      sAnalytics: "3-node ESP32 telemetry, historical simulated readings, and trend projections",
      hMap: "Coastal Community Map",
      sMap: "Synthetic demonstration farms across coastal Tamil Nadu",
      hCrop: "CropShield & Uzhavan Voice",
      sCrop: "Crop-specific irrigation guidance, crop suggestions, and voice alerts",
      footer: "UVARவிழி"
    },
    ta: {
      tagline: "முன்கூட்டியே கண்டறியுங்கள். நிலத்தடி நீரைப் பாதுகாப்போம். விவசாயத்தைக் காப்போம்.",
      "digital-twin": "சிமுலேட்டர்",
      "analytics": "பகுப்பாய்வு",
      "community-map": "சமூக வரைபடம்",
      "cropshield": "பயிர் பாதுகாப்பு",
      lblFarm: "பண்ணை",
      lblEc: "மின் கடத்துத்திறன் (EC)",
      lblGw: "நிலத்தடி நீர் மட்டம்",
      lblRisk: "உப்புநீர் ஆபத்து",
      hTwin: "சிமுலேட்டர்",
      sTwin: "நிலத்தடி நீர், உப்புநீர் ஊடுருவல் மற்றும் 3-முனை சென்சார் மாதிரி (கணிக்கப்பட்டது)",
      hAnalytics: "பகுப்பாய்வு & சென்சார் தரவு",
      sAnalytics: "3-முனை சென்சார் அளவுகள், வரலாற்று தரவு மற்றும் போக்கு கணிப்புகள்",
      hMap: "கடலோர சமூக வரைபடம்",
      sMap: "தமிழ்நாடு கடலோர மாதிரி பண்ணைகள்",
      hCrop: "பயிர் பாதுகாப்பு & உழவன் குரல்",
      sCrop: "தற்போதைய நீர் & மண் நிலைக்கு ஏற்ப பயிர் பரிந்துரைகள் மற்றும் குரல் எச்சரிக்கைகள்",
      footer: "UVARவிழி"
    }
  };

  function applyLanguage(lang) {
    const dict = translations[lang] || translations.en;
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      const key = btn.getAttribute("data-section");
      if (dict[key]) btn.textContent = dict[key];
    });
    const taglineEl = document.querySelector(".tagline");
    if (taglineEl) taglineEl.textContent = dict.tagline;

    const labels = document.querySelectorAll(".status-strip .status-label");
    if (labels.length >= 4) {
      labels[0].textContent = dict.lblFarm;
      labels[1].textContent = dict.lblEc;
      labels[2].textContent = dict.lblGw;
      labels[3].textContent = dict.lblRisk;
    }

    const panelMap = [
      ["#section-digital-twin", "hTwin", "sTwin"],
      ["#section-analytics", "hAnalytics", "sAnalytics"],
      ["#section-community-map", "hMap", "sMap"],
      ["#section-cropshield", "hCrop", "sCrop"]
    ];
    panelMap.forEach(([sel, hk, sk]) => {
      const h2 = document.querySelector(`${sel} .panel-header h2`);
      const sub = document.querySelector(`${sel} .panel-subtitle`);
      if (h2) h2.textContent = dict[hk];
      if (sub) sub.textContent = dict[sk];
    });

    const footerP = document.querySelector(".app-footer p");
    if (footerP) footerP.textContent = dict.footer;
  }

  function initNavigation() {
    const buttons = document.querySelectorAll(".nav-btn");
    const panels = document.querySelectorAll(".panel");

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-section");

        buttons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");

        panels.forEach((panel) => {
          panel.classList.toggle("active", panel.id === `section-${target}`);
        });
        if (target === "community-map" && window.UVAR_MAP) {
          window.UVAR_MAP.invalidate();
        }
      });
    });
  }

  function init() {
    initNavigation();
    applyLanguage(state.lang || "en");
    updateSummaryBar(state);
    window.UVAR_STORAGE.saveState(state);

    const langBtn = document.getElementById("lang-toggle-btn");
    langBtn?.addEventListener("click", () => {
      state.lang = state.lang === "ta" ? "en" : "ta";
      applyLanguage(state.lang);
      window.UVAR_STORAGE.saveState(state);
    });

    const hwModal = document.getElementById("hw-report-modal");
    document.getElementById("hw-report-btn")?.addEventListener("click", () => {
      if (hwModal) hwModal.style.display = "block";
    });
    document.getElementById("hw-report-close")?.addEventListener("click", () => {
      if (hwModal) hwModal.style.display = "none";
    });

    const farmSelector = document.getElementById("farm-selector");
    if (farmSelector) {
      farmSelector.value = state.farmId || "FARM_001";
      farmSelector.addEventListener("change", (e) => {
        const next = window.UVAR_DATA.cloneFarm(e.target.value);
        next.lang = state.lang || "en";
        Object.assign(state, next);
        if (window.UVAR_DIGITAL_TWIN) window.UVAR_DIGITAL_TWIN.mount("digital-twin-mount");
        window.UVAR_APP.updateState();
      });
    }

    // Expose shared state interface for upcoming modules
    window.UVAR_APP = {
      getState: () => state,
      updateState: (updater) => {
        if (typeof updater === "function") {
          updater(state);
        }
        if (window.UVAR_RISK_ENGINE) {
          const riskResult = window.UVAR_RISK_ENGINE.evaluate(state);
          state.risk.category = riskResult.intrusionRisk;
          state.risk.explanation = riskResult.explanation;
          state.risk.details = riskResult;
        }
        recordHistoryIfNeeded(state);
        updateSummaryBar(state);
        if (window.UVAR_SENSOR) {
          window.UVAR_SENSOR.update(state);
        }
        if (window.UVAR_ANALYTICS) {
          window.UVAR_ANALYTICS.update(state);
        }
        if (window.UVAR_MAP) {
          window.UVAR_MAP.update(state);
        }
        if (window.UVAR_CROPSHIELD) {
          window.UVAR_CROPSHIELD.update(state);
        }
        if (window.UVAR_VOICE) {
          window.UVAR_VOICE.update(state);
        }
        window.UVAR_STORAGE.saveState(state);
      }
    };

    if (window.UVAR_DIGITAL_TWIN) {
      window.UVAR_DIGITAL_TWIN.mount("digital-twin-mount");
    }
    if (window.UVAR_SENSOR) {
      window.UVAR_SENSOR.mount("sensor-station-mount");
    }
    if (window.UVAR_ANALYTICS) {
      window.UVAR_ANALYTICS.mount("analytics-mount");
    }
    if (window.UVAR_MAP) {
      window.UVAR_MAP.mount("community-map-mount");
    }
    if (window.UVAR_CROPSHIELD) {
      window.UVAR_CROPSHIELD.mount("cropshield-mount");
    }
    if (window.UVAR_VOICE) {
      window.UVAR_VOICE.mount("voice-mount");
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
