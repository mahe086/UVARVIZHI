/**
 * Rule-based Salinity & Seawater Intrusion Risk Engine for UVARவிழி.
 * Note: EC is an indicator of dissolved ionic content and does not independently prove seawater intrusion.
 */
window.UVAR_RISK_ENGINE = (function () {
  function computeTrend(history, key) {
    if (!Array.isArray(history) || history.length < 3) return "stable";
    const recent = history.slice(-3);
    const delta = recent[recent.length - 1][key] - recent[0][key];
    if (delta > 0.15) return "rising";
    if (delta < -0.15) return "falling";
    return "stable";
  }

  function evaluate(farmData) {
    if (!farmData || !farmData.sensor) {
      return {
        salinityClass: "unknown",
        intrusionRisk: "moderate",
        ecTrend: "stable",
        levelTrend: "stable",
        explanation: "Insufficient simulated sensor data.",
        nextAction: "Start the simulation to collect readings."
      };
    }

    const ec = Number(farmData.sensor.ec) || 0;
    const wedge = Number(farmData.environment?.salineWedgePosition) || 0;
    const ecTrend = computeTrend(farmData.history, "ec");
    const levelTrend = computeTrend(farmData.history, "groundwaterLevel");

    // 1. Water-quality / salinity classification (simulated indicator)
    let salinityClass = "low";
    if (ec >= 3.0) salinityClass = "high";
    else if (ec >= 1.5) salinityClass = "elevated";

    // 2. Potential intrusion risk (combines EC, trend, and simulated wedge)
    let intrusionRisk = "low";
    let explanation = "Simulated EC and groundwater level are within baseline demonstration range.";
    let nextAction = "Continue routine monitoring and balanced irrigation.";

    if (ec >= 3.0 || (ec >= 2.2 && ecTrend === "rising" && wedge >= 55)) {
      intrusionRisk = "high";
      explanation = "Simulated EC is high with inland saline wedge movement; potential seawater intrusion risk (EC alone is not definitive proof).";
      nextAction = "Reduce groundwater pumping, check CropShield advice, and consider lab ion-ratio testing.";
    } else if (ec >= 1.5 || ecTrend === "rising" || wedge >= 40) {
      intrusionRisk = "moderate";
      explanation = "Simulated conductivity or wedge position shows an upward shift; monitor extraction vs. recharge.";
      nextAction = "Schedule shorter pumping intervals and monitor neighbouring farm trends.";
    }

    return {
      salinityClass,
      intrusionRisk,
      ecTrend,
      levelTrend,
      explanation,
      nextAction
    };
  }

  return {
    evaluate
  };
})();
