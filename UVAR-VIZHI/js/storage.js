/**
 * LocalStorage persistence helpers for UVARவிழி.
 */
window.UVAR_STORAGE = (function () {
  const STORAGE_KEY = "uvar_vizhi_farm_state_v1";

  function saveState(farmData) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(farmData));
      return true;
    } catch (err) {
      console.warn("Unable to save state to LocalStorage:", err);
      return false;
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (err) {
      console.warn("Unable to load state from LocalStorage:", err);
      return null;
    }
  }

  function clearState() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.warn("Unable to clear LocalStorage:", err);
    }
  }

  return {
    saveState,
    loadState,
    clearState
  };
})();
