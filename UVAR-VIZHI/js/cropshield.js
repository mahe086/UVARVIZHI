/**
 * CropShield Advisory Module for UVARவிழி.
 * Bases recommendations on current simulated soil/water condition and crop type.
 */
window.UVAR_CROPSHIELD = (function () {
  let containerEl = null;

  const cropNotes = {
    Paddy: "Sensitive during early seedling and flowering stages; maintain shallow fresh irrigation when possible and avoid prolonged standing saline water.",
    Coconut: "Moderately tolerant to coastal conditions, but rising irrigation-water EC can still stress young palms and reduce nut size over time.",
    Groundnut: "Sensitive to elevated salinity in the root zone; avoid irrigating with high-EC water during pegging and pod filling.",
    Cotton: "Relatively tolerant compared to many field crops, though high-EC irrigation during germination can reduce stand establishment.",
    Maize: "Moderately sensitive; elevated irrigation-water EC can cause leaf tip burn and reduced cob filling.",
    Banana: "Sensitive to salinity; requires good drainage and low-EC irrigation to prevent root stress and yield loss.",
    Sugarcane: "Moderately sensitive; prolonged use of saline irrigation water can accumulate salts in the root zone and reduce sucrose quality."
  };

  function assessSoilAndWater(ec, rainfallMm) {
    const soilCondition =
      ec >= 3.0
        ? "High root-zone salt accumulation risk (leaching & drainage needed)"
        : ec >= 1.5
          ? rainfallMm < 40
            ? "Moderate salt buildup risk (low rainfall limits natural leaching)"
            : "Moderate water EC; rainfall helps partial root-zone leaching"
          : "Low soil-salinity pressure from simulated irrigation water";

    if (ec >= 3.0) {
      return {
        label: "High Salinity Concern (Simulated)",
        color: "var(--red)",
        soilCondition,
        recommendedCrops: ["Coconut (mature)", "Cotton", "Salt-tolerant forage / pause sensitive crops"],
        advice: "Avoid direct irrigation if alternatives exist; blend with fresher surface water, improve field drainage, and test water/soil in a lab."
      };
    }
    if (ec >= 1.5) {
      return {
        label: "Moderate Salinity Concern (Simulated)",
        color: "var(--amber)",
        soilCondition,
        recommendedCrops: ["Coconut", "Cotton", "Maize (with drainage)"],
        advice: "Use shorter, more frequent irrigation cycles to prevent salt buildup, and monitor soil salinity separately from water EC."
      };
    }
    return {
      label: "Low Salinity Concern (Simulated)",
      color: "var(--emerald)",
      soilCondition,
      recommendedCrops: ["Paddy", "Banana", "Groundnut", "Sugarcane", "Coconut"],
      advice: "Simulated irrigation-water EC is within a low-concern demonstration range. Continue routine monitoring."
    };
  }

  function render(state) {
    if (!containerEl) return;
    const crop = state.crop || "Paddy";
    const ec = Number(state.sensor.ec) || 0;
    const rainfallMm = Number(state.environment?.rainfallMm ?? 50);
    const assessment = assessSoilAndWater(ec, rainfallMm);
    const crops = Object.keys(cropNotes);

    containerEl.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;margin-bottom:1rem;">
        <div>
          <label for="cropshield-select" class="status-label" style="display:block;margin-bottom:0.25rem;">Selected Crop</label>
          <select id="cropshield-select" class="farm-selector">
            ${crops.map((c) => `<option value="${c}" ${c === crop ? "selected" : ""}>${c}</option>`).join("")}
          </select>
        </div>
        <div class="status-item" style="min-width:220px;">
          <span class="status-label">Irrigation-Water Assessment</span>
          <strong style="color:${assessment.color};">${assessment.label}</strong>
        </div>
      </div>

      <div class="status-item" style="margin-bottom:1rem;">
        <span class="status-label">Current Soil &amp; Root-Zone Condition (Estimated)</span>
        <p style="font-size:0.88rem;color:var(--cyan);margin-top:0.3rem;">${assessment.soilCondition}</p>
        <p style="font-size:0.85rem;color:var(--emerald);margin-top:0.4rem;">
          <strong>Suggested Crops for Current Conditions:</strong> ${assessment.recommendedCrops.join(", ")}
        </p>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:1rem;">
        <div class="status-item">
          <span class="status-label">Crop-Specific Note (${crop})</span>
          <p style="font-size:0.88rem;color:var(--white);margin-top:0.35rem;">${cropNotes[crop] || cropNotes.Paddy}</p>
        </div>
        <div class="status-item">
          <span class="status-label">Practical Next Steps</span>
          <p style="font-size:0.88rem;color:var(--white);margin-top:0.35rem;">${assessment.advice}</p>
        </div>
      </div>
    `;

    document.getElementById("cropshield-select")?.addEventListener("change", (e) => {
      const nextCrop = e.target.value;
      if (window.UVAR_APP) {
        window.UVAR_APP.updateState((s) => {
          s.crop = nextCrop;
        });
      }
    });
  }

  function mount(targetId) {
    containerEl = document.getElementById(targetId);
    if (!containerEl && !window.UVAR_APP) return;
    if (containerEl && window.UVAR_APP) {
      render(window.UVAR_APP.getState());
    }
  }

  return {
    mount,
    update: render
  };
})();
