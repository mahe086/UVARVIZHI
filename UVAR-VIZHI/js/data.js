/**
 * Shared demonstration data structure for UVARவிழி.
 * All values are synthetic and software-simulated.
 */
window.UVAR_DATA = (function () {
  const demoFarms = {
    FARM_001: {
      farmId: "FARM_001",
      farmName: "Coastal Demo Farm",
      district: "Nagapattinam",
      crop: "Paddy",
      sensor: { ec: 1.2, groundwaterLevel: 4.5, temperature: 28.0, status: "online" },
      environment: { rainfallMm: 65, extractionM3: 180, salineWedgePosition: 22 }
    },
    FARM_002: {
      farmId: "FARM_002",
      farmName: "Vedaranyam Coconut Grove",
      district: "Nagapattinam",
      crop: "Coconut",
      sensor: { ec: 2.6, groundwaterLevel: 3.4, temperature: 29.2, status: "online" },
      environment: { rainfallMm: 35, extractionM3: 320, salineWedgePosition: 52 }
    },
    FARM_003: {
      farmId: "FARM_003",
      farmName: "Cuddalore Delta Plot",
      district: "Cuddalore",
      crop: "Sugarcane",
      sensor: { ec: 0.9, groundwaterLevel: 5.1, temperature: 27.5, status: "online" },
      environment: { rainfallMm: 95, extractionM3: 120, salineWedgePosition: 15 }
    },
    FARM_004: {
      farmId: "FARM_004",
      farmName: "Ramanathapuram Coastal Well",
      district: "Ramanathapuram",
      crop: "Groundnut",
      sensor: { ec: 3.2, groundwaterLevel: 2.9, temperature: 30.1, status: "online" },
      environment: { rainfallMm: 20, extractionM3: 390, salineWedgePosition: 68 }
    }
  };

  function cloneFarm(farmId) {
    const base = demoFarms[farmId] || demoFarms.FARM_001;
    const copy = JSON.parse(JSON.stringify(base));
    copy.simulated = true;
    copy.lang = "en";
    copy.sensor.timestamp = new Date().toISOString();
    copy.nodes = [
      { id: "NODE-1", label: "Coastal", ec: copy.sensor.ec + 0.35, gw: copy.sensor.groundwaterLevel - 0.3 },
      { id: "NODE-2", label: "Mid-Farm", ec: copy.sensor.ec, gw: copy.sensor.groundwaterLevel },
      { id: "NODE-3", label: "Inland", ec: Math.max(0.4, copy.sensor.ec - 0.35), gw: copy.sensor.groundwaterLevel + 0.3 }
    ];
    copy.risk = {
      category: copy.sensor.ec >= 3.0 ? "high" : copy.sensor.ec >= 1.5 ? "moderate" : "low",
      explanation: "Illustrative simulated trend"
    };
    copy.history = [];
    return copy;
  }

  return {
    demoFarms,
    cloneDefault: () => cloneFarm("FARM_001"),
    cloneFarm
  };
})();
