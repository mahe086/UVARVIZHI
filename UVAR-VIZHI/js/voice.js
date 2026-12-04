/**
 * Uzhavan Voice Assistant (Tamil & English) for UVARவிழி.
 * Circular language buttons (த / A), Play/Pause toggle, and speaking animation.
 */
window.UVAR_VOICE = (function () {
  let containerEl = null;
  let currentLang = "ta-IN";
  let isPaused = false;

  function buildMessage(state, lang) {
    const ec = Number(state.sensor.ec).toFixed(2);
    const gw = Number(state.sensor.groundwaterLevel).toFixed(2);
    const risk = (state.risk.category || "moderate").toLowerCase();
    const crop = state.crop || "Paddy";

    if (lang === "ta-IN") {
      const riskTa = risk === "high" ? "அதிக ஆபத்து" : risk === "moderate" ? "மிதமான ஆபத்து" : "குறைந்த ஆபத்து";
      return `உவர்விழி அறிவிப்பு. ${state.farmName} பண்ணையில் கணிக்கப்பட்ட நீரின் மின் கடத்துத்திறன் ${ec}. நிலத்தடி நீர் மட்டம் ${gw} மீட்டர். உப்புநீர் ஊடுருவல் நிலை: ${riskTa}. ${crop} பயிருக்கு நீர்ப்பாசனத்தை கவனமாக திட்டமிடவும்.`;
    }
    return `UVAR Vizhi alert for ${state.farmName}. Simulated electrical conductivity is ${ec} millisiemens per centimeter, groundwater level is ${gw} meters, and intrusion risk is ${risk}. Check CropShield guidance for ${crop}.`;
  }

  function setSpeaking(active) {
    const wave = document.getElementById("voice-wave");
    if (wave) wave.classList.toggle("speaking", active);
  }

  function updatePausePlayLabel() {
    const btn = document.getElementById("voice-pause-play");
    if (!btn) return;
    if (window.speechSynthesis && window.speechSynthesis.speaking) {
      btn.textContent = isPaused ? "▶ Resume" : "⏸ Pause";
    } else {
      btn.textContent = "▶ Play";
    }
  }

  function speak(lang) {
    currentLang = lang;
    if (!window.UVAR_APP) return;
    const state = window.UVAR_APP.getState();
    const text = buildMessage(state, lang);
    const fallbackEl = document.getElementById("voice-fallback-text");
    if (fallbackEl) fallbackEl.textContent = text;

    if (!("speechSynthesis" in window)) {
      if (fallbackEl) fallbackEl.textContent += " (Speech synthesis unavailable; showing text fallback.)";
      return;
    }

    window.speechSynthesis.cancel();
    isPaused = false;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.95;

    const voices = window.speechSynthesis.getVoices();
    const prefix = lang.slice(0, 2).toLowerCase();
    const match = voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) || voices[0];
    if (match) utterance.voice = match;

    utterance.onstart = () => {
      setSpeaking(true);
      updatePausePlayLabel();
    };
    utterance.onend = () => {
      isPaused = false;
      setSpeaking(false);
      updatePausePlayLabel();
    };
    utterance.onerror = () => {
      isPaused = false;
      setSpeaking(false);
      updatePausePlayLabel();
    };

    window.speechSynthesis.speak(utterance);
  }

  function togglePausePlay() {
    if (!("speechSynthesis" in window)) return;
    if (window.speechSynthesis.speaking) {
      if (isPaused) {
        window.speechSynthesis.resume();
        isPaused = false;
        setSpeaking(true);
      } else {
        window.speechSynthesis.pause();
        isPaused = true;
        setSpeaking(false);
      }
      updatePausePlayLabel();
    } else {
      speak(currentLang);
    }
  }

  function stop() {
    isPaused = false;
    setSpeaking(false);
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    updatePausePlayLabel();
  }

  function render(state) {
    if (!containerEl) return;
    const preview = buildMessage(state, currentLang);
    const risk = (state.risk.category || "moderate").toLowerCase();
    const borderColor = risk === "high" ? "#B64A3B" : risk === "moderate" ? "#C78319" : "#5B7F3B";

    containerEl.innerHTML = `
      <style>
        .voice-circle-btn {
          width: 48px; height: 48px; border-radius: 50%;
          border: 2px solid var(--teal-clear); background: var(--teal-deep);
          color: #F7F4E9; font-size: 1.15rem; font-weight: 800;
          cursor: pointer; display: inline-grid; place-items: center;
          transition: transform 0.15s ease, background 0.2s ease;
        }
        .voice-circle-btn:hover { transform: scale(1.06); background: var(--teal-clear); }
        .voice-circle-btn.ta { border-color: var(--paddy-green); background: var(--paddy-green); }
        .voice-wave { display: inline-flex; align-items: center; gap: 4px; height: 22px; margin-left: 0.5rem; opacity: 0.25; }
        .voice-wave span { width: 4px; height: 6px; background: var(--teal-clear); border-radius: 2px; transition: height 0.2s; }
        .voice-wave.speaking { opacity: 1; }
        .voice-wave.speaking span { animation: uvarWave 0.7s infinite ease-in-out; }
        .voice-wave.speaking span:nth-child(2) { animation-delay: 0.15s; }
        .voice-wave.speaking span:nth-child(3) { animation-delay: 0.3s; }
        .voice-wave.speaking span:nth-child(4) { animation-delay: 0.45s; }
        @keyframes uvarWave { 0%, 100% { height: 6px; } 50% { height: 20px; } }
      </style>
      <div class="status-item" style="border: 2px solid ${borderColor};">
        <span class="status-label" style="margin-bottom:0.4rem;">Uzhavan Voice</span>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.75rem;margin-bottom:0.85rem;">
          <button id="voice-play-ta" class="voice-circle-btn ta" title="Play Tamil Voice (தமிழ்)">த</button>
          <button id="voice-play-en" class="voice-circle-btn" title="Play English Voice">A</button>
          <button id="voice-pause-play" class="dt-btn dt-btn-primary">▶ Play</button>
          <button id="voice-stop" class="dt-btn">⏹ Stop</button>
          <div id="voice-wave" class="voice-wave" aria-hidden="true">
            <span></span><span></span><span></span><span></span>
          </div>
        </div>
        <div style="padding:0.75rem;border-radius:8px;border:2px solid ${borderColor};background:rgba(7,27,46,0.75);">
          <span class="status-label">Voice Transcript / Text Fallback</span>
          <p id="voice-fallback-text" style="font-size:0.9rem;color:var(--white);margin-top:0.3rem;">${preview}</p>
        </div>
      </div>
    `;

    document.getElementById("voice-play-ta")?.addEventListener("click", () => speak("ta-IN"));
    document.getElementById("voice-play-en")?.addEventListener("click", () => speak("en-IN"));
    document.getElementById("voice-pause-play")?.addEventListener("click", togglePausePlay);
    document.getElementById("voice-stop")?.addEventListener("click", stop);
  }

  function mount(targetId) {
    containerEl = document.getElementById(targetId);
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
    if (containerEl && window.UVAR_APP) {
      render(window.UVAR_APP.getState());
    }
  }

  return {
    mount,
    update: render
  };
})();
