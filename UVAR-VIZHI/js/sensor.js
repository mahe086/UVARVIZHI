/**
 * Virtual ESP32-style 3-Node Sensor Station for UVARவிழி.
 * All telemetry is software-simulated from the digital twin state.
 */
window.UVAR_SENSOR = (function () {
  let containerEl = null;

  function render(state) {
    if (!containerEl) return;
    const { ec, groundwaterLevel, temperature, status, timestamp } = state.sensor;
    const cat = (state.risk.category || "moderate").toLowerCase();
    const formattedTime = timestamp ? new Date(timestamp).toLocaleTimeString() : "--";
    const nodes = Array.isArray(state.nodes) ? state.nodes : [];

    containerEl.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:0.65rem;">
        <div class="status-item" style="padding:0.55rem 0.8rem;">
          <span class="status-label">Collective Network</span>
          <strong style="font-size:0.9rem;">3-NODE MESH</strong>
          <span style="font-size:0.72rem;color:var(--emerald);">● ${status.toUpperCase()}</span>
        </div>
        <div class="status-item" style="padding:0.55rem 0.8rem;">
          <span class="status-label">Collective Avg EC</span>
          <strong style="font-size:0.9rem;">${Number(ec).toFixed(2)} mS/cm</strong>
        </div>
        <div class="status-item" style="padding:0.55rem 0.8rem;">
          <span class="status-label">Mean GW Level</span>
          <strong style="font-size:0.9rem;">${Number(groundwaterLevel).toFixed(2)} m</strong>
        </div>
        <div class="status-item" style="padding:0.55rem 0.8rem;">
          <span class="status-label">Temp / Updated</span>
          <strong style="font-size:0.9rem;">${Number(temperature).toFixed(1)} °C · ${formattedTime}</strong>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.65rem;margin-top:0.65rem;">
        ${nodes
          .map(
            (n) => `
          <div class="status-item" style="background:rgba(7,27,46,0.65);padding:0.5rem 0.75rem;">
            <span class="status-label">${n.id} (${n.label})</span>
            <strong style="font-size:0.85rem;">EC: ${Number(n.ec).toFixed(2)} mS · GW: ${Number(n.gw).toFixed(2)} m</strong>
          </div>`
          )
          .join("")}
      </div>
    `;
  }

  function mount(targetId) {
    containerEl = document.getElementById(targetId);
    if (containerEl && window.UVAR_APP) {
      render(window.UVAR_APP.getState());
    }
  }

  return {
    mount,
    update: render
  };
})();
