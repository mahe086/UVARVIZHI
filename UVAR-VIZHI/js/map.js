/**
 * Coastal Community Map for UVARவிழி (Leaflet + OpenStreetMap).
 * Includes proximity-based neighbour salinity alerts. All locations/readings are synthetic.
 */
window.UVAR_MAP = (function () {
  let map = null;
  let markersLayer = null;
  let containerEl = null;

  const syntheticFarms = [
    { id: "FARM_001", name: "Coastal Demo Farm", district: "Nagapattinam", crop: "Paddy", lat: 10.7672, lng: 79.8449, ec: 1.2, gw: 4.5, risk: "moderate", trend: "stable" },
    { id: "FARM_001B", name: "Velankanni Paddy Cluster", district: "Nagapattinam", crop: "Paddy", lat: 10.6819, lng: 79.8435, ec: 1.4, gw: 4.2, risk: "moderate", trend: "stable" },
    { id: "FARM_001C", name: "Karaikal Border Farm", district: "Nagapattinam", crop: "Paddy", lat: 10.9254, lng: 79.838, ec: 1.1, gw: 4.6, risk: "low", trend: "stable" },
    { id: "FARM_002", name: "Vedaranyam Coconut Grove", district: "Nagapattinam", crop: "Coconut", lat: 10.3755, lng: 79.8505, ec: 2.8, gw: 3.4, risk: "high", trend: "rising" },
    { id: "FARM_003", name: "Cuddalore Delta Plot", district: "Cuddalore", crop: "Sugarcane", lat: 11.748, lng: 79.7714, ec: 0.9, gw: 5.1, risk: "low", trend: "stable" },
    { id: "FARM_004", name: "Ramanathapuram Coastal Well", district: "Ramanathapuram", crop: "Groundnut", lat: 9.3639, lng: 78.8395, ec: 3.4, gw: 2.9, risk: "high", trend: "rising" },
    { id: "FARM_005", name: "Thoothukudi Banana Belt", district: "Thoothukudi", crop: "Banana", lat: 8.7642, lng: 78.1348, ec: 1.7, gw: 4.0, risk: "moderate", trend: "stable" }
  ];

  function haversineKm(a, b) {
    const R = 6371;
    const dLat = ((b.lat - a.lat) * Math.PI) / 180;
    const dLng = ((b.lng - a.lng) * Math.PI) / 180;
    const s =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(s));
  }

  function riskColor(risk) {
    if (risk === "high") return "#ef4444";
    if (risk === "moderate") return "#f59e0b";
    return "#10b981";
  }

  function renderMarkers() {
    if (!map || !markersLayer) return;
    markersLayer.clearLayers();

    const distFilter = document.getElementById("map-filter-district")?.value || "all";
    const cropFilter = document.getElementById("map-filter-crop")?.value || "all";
    const riskFilter = document.getElementById("map-filter-risk")?.value || "all";

    const highRiskFarms = syntheticFarms.filter((f) => f.risk === "high" || f.ec >= 2.8);

    syntheticFarms.forEach((f) => {
      if (distFilter !== "all" && f.district !== distFilter) return;
      if (cropFilter !== "all" && f.crop !== cropFilter) return;
      if (riskFilter !== "all" && f.risk !== riskFilter) return;

      const nearbyAlert = highRiskFarms.some((hf) => hf.id !== f.id && haversineKm(f, hf) <= 35);

      const marker = window.L.circleMarker([f.lat, f.lng], {
        radius: nearbyAlert ? 11 : 9,
        color: nearbyAlert ? "#f59e0b" : "#ffffff",
        weight: nearbyAlert ? 3 : 2,
        fillColor: riskColor(f.risk),
        fillOpacity: 0.9
      });

      marker.bindPopup(`
        <div style="color:#071b2e;font-size:13px;line-height:1.45;">
          <strong>${f.name}</strong> <span style="font-size:11px;color:#0284c7;">(SYNTHETIC)</span><br/>
          District: ${f.district} | Crop: ${f.crop}<br/>
          Simulated EC: <strong>${f.ec.toFixed(2)} mS/cm</strong><br/>
          Groundwater Level: <strong>${f.gw.toFixed(2)} m</strong><br/>
          Risk: <strong style="text-transform:uppercase;">${f.risk}</strong> (Trend: ${f.trend})
          ${nearbyAlert ? `<div style="margin-top:4px;padding:4px 6px;background:#fef3c7;color:#92400e;border-radius:4px;font-weight:600;">⚠ Nearby farm salinity rising — preventive alert</div>` : ""}
        </div>
      `);

      marker.addTo(markersLayer);
    });
  }

  function update(state) {
    if (!state) return;
    const active = syntheticFarms.find((f) => f.id === state.farmId) || syntheticFarms[0];
    if (active) {
      active.ec = Number(state.sensor.ec);
      active.gw = Number(state.sensor.groundwaterLevel);
      active.risk = (state.risk.category || "moderate").toLowerCase();
      active.trend = state.risk.details?.ecTrend || "stable";
      active.crop = state.crop || active.crop;
    }
    renderMarkers();
  }

  function invalidate() {
    if (map) setTimeout(() => map.invalidateSize(), 120);
  }

  function mount(targetId) {
    containerEl = document.getElementById(targetId);
    if (!containerEl) return;

    containerEl.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;gap:0.75rem;margin-bottom:0.85rem;">
        <select id="map-filter-district" class="farm-selector" aria-label="Filter by district">
          <option value="all">All Districts</option>
          <option value="Nagapattinam">Nagapattinam</option>
          <option value="Cuddalore">Cuddalore</option>
          <option value="Ramanathapuram">Ramanathapuram</option>
          <option value="Thoothukudi">Thoothukudi</option>
        </select>
        <select id="map-filter-crop" class="farm-selector" aria-label="Filter by crop">
          <option value="all">All Crops</option>
          <option value="Paddy">Paddy</option>
          <option value="Coconut">Coconut</option>
          <option value="Sugarcane">Sugarcane</option>
          <option value="Groundnut">Groundnut</option>
          <option value="Banana">Banana</option>
        </select>
        <select id="map-filter-risk" class="farm-selector" aria-label="Filter by risk">
          <option value="all">All Risk Levels</option>
          <option value="low">Low</option>
          <option value="moderate">Moderate</option>
          <option value="high">High</option>
        </select>
      </div>
      <div id="uvar-leaflet-map" style="height:360px;border-radius:10px;border:1px solid var(--border);overflow:hidden;"></div>
      <p style="font-size:0.78rem;color:var(--muted);margin-top:0.6rem;">
        Amber-ringed markers indicate farms within 35 km of a high-salinity neighbour. All locations and readings are synthetic.
      </p>
    `;

    if (typeof window.L === "undefined") return;
    map = window.L.map("uvar-leaflet-map").setView([10.3, 79.2], 7);
    window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(map);

    markersLayer = window.L.layerGroup().addTo(map);
    renderMarkers();

    ["map-filter-district", "map-filter-crop", "map-filter-risk"].forEach((id) => {
      document.getElementById(id)?.addEventListener("change", renderMarkers);
    });
  }

  return {
    mount,
    update,
    invalidate
  };
})();
