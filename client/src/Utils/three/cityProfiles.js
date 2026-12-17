import * as THREE from "three";
import {
  WORLD_LANDMASSES,
  latLngToMapXZ,
  mapXZToLatLng,
  resolveCityCoords,
} from "./geoCoords";

export const CITY_PROFILES = {
  miami: {
    key: "miami",
    name: "Miami",
    subtitle: "Little Haiti · Biscayne Bay",
    lat: 25.834,
    lng: -80.189,
    defaultMetersPerUnit: 185,
    skyColor: "#dbeafe",
    waterMode: "east-bay",
    waterColor: 0x0e86b4,
    groundColor: 0x334155,
    sidewalkColor: 0xd6d3cb,
    parkColor: 0x4d8b55,
    treeColor: 0x3a8446,
    buildingPalettes: [
      { wall: "#efe5d5", win: "#2c4257", lit: "#fef08a" },
      { wall: "#ead4c3", win: "#334155", lit: "#fed7aa" },
      { wall: "#e0ece9", win: "#1e3a5f", lit: "#fef9c3" },
    ],
    avenues: ["NE 2ND AVE", "BISCAYNE BLVD", "NE 79TH ST", "NE 62ND ST"],
    districtLabel: "LITTLE HAITI · MIAMI",
    hasDiagonalAve: false,
    hasHill: false,
  },
  brooklyn: {
    key: "brooklyn",
    name: "Brooklyn",
    subtitle: "Flatbush · Prospect Park",
    lat: 40.6555,
    lng: -73.9555,
    defaultMetersPerUnit: 135,
    skyColor: "#e2e8f0",
    waterMode: "west-harbor",
    waterColor: 0x1d4e7a,
    groundColor: 0x2b3440,
    sidewalkColor: 0xcbd5e1,
    parkColor: 0x3f6e45,
    treeColor: 0x35693c,
    buildingPalettes: [
      { wall: "#8f543b", win: "#1e293b", lit: "#fde68a" },
      { wall: "#9c4738", win: "#1f2937", lit: "#fef08a" },
      { wall: "#c9c3b8", win: "#334155", lit: "#fed7aa" },
    ],
    avenues: ["FLATBUSH AVE", "NOSTRAND AVE", "CHURCH AVE", "OCEAN AVE"],
    districtLabel: "FLATBUSH · BROOKLYN",
    hasDiagonalAve: true,
    hasHill: false,
  },
  boston: {
    key: "boston",
    name: "Boston",
    subtitle: "Mattapan · Neponset River",
    lat: 42.2746,
    lng: -71.0945,
    defaultMetersPerUnit: 115,
    skyColor: "#dfe7f0",
    waterMode: "river",
    waterColor: 0x235982,
    groundColor: 0x343d48,
    sidewalkColor: 0xd1d5db,
    parkColor: 0x45744a,
    treeColor: 0x3a6b41,
    buildingPalettes: [
      { wall: "#8e4034", win: "#1e293b", lit: "#fef08a" },
      { wall: "#7c4c3e", win: "#27272a", lit: "#fde68a" },
      { wall: "#d1cbc1", win: "#334155", lit: "#fed7aa" },
    ],
    avenues: ["BLUE HILL AVE", "MORTON ST", "RIVER ST", "CUMMINS HWY"],
    districtLabel: "MATTAPAN · BOSTON",
    hasDiagonalAve: true,
    hasHill: false,
  },
  montreal: {
    key: "montreal",
    name: "Montreal",
    subtitle: "Villeray · Mont-Royal",
    lat: 45.5403,
    lng: -73.6168,
    defaultMetersPerUnit: 115,
    skyColor: "#dce6f2",
    waterMode: "southeast-river",
    waterColor: 0x1d527c,
    groundColor: 0x323b46,
    sidewalkColor: 0xd4d4d8,
    parkColor: 0x427049,
    treeColor: 0x2e613c,
    buildingPalettes: [
      { wall: "#cfc7ba", win: "#1e293b", lit: "#fef08a" },
      { wall: "#8d4b3e", win: "#27272a", lit: "#fed7aa" },
      { wall: "#b8b0a4", win: "#334155", lit: "#fde68a" },
    ],
    avenues: ["RUE JEAN-TALON", "RUE SAINT-DENIS", "BOUL. ST-LAURENT", "PARC JARRY"],
    districtLabel: "VILLERAY · MONTREAL",
    hasDiagonalAve: false,
    hasHill: true,
  },
  all: {
    key: "all",
    name: "All Cities",
    subtitle: "Americas & Caribbean Network",
    lat: 33.5,
    lng: -75.2,
    defaultMetersPerUnit: 98000, // 1 unit = 98 km -> 54 units covers ~5,290 km (Haiti -> Montreal)
    skyColor: "#dbeafe",
    waterMode: "regional",
    waterColor: 0x0f3b68,
    groundColor: 0x1e293b,
    sidewalkColor: 0xcbd5e1,
    parkColor: 0x2a664f,
    treeColor: 0x3b7844,
    buildingPalettes: [
      { wall: "#e6dfd3", win: "#334155", lit: "#fef08a" },
      { wall: "#b37054", win: "#1e293b", lit: "#fde68a" },
      { wall: "#d4cec4", win: "#334155", lit: "#fed7aa" },
    ],
    avenues: ["DIASPORA CORRIDOR", "ATLANTIC COAST", "CARIBBEAN SEA", "ST. LAWRENCE"],
    districtLabel: "REAL-COORD DIASPORA MAP",
    hasDiagonalAve: false,
    hasHill: false,
  },
};

export const resolveCityProfile = (cityName = "") => {
  const lower = cityName.trim().toLowerCase();
  if (!lower || lower.includes("all")) return CITY_PROFILES.all;
  if (lower.includes("miami") || lower.includes("little haiti")) return CITY_PROFILES.miami;
  if (lower.includes("brooklyn") || lower.includes("flatbush")) return CITY_PROFILES.brooklyn;
  if (lower.includes("boston") || lower.includes("mattapan")) return CITY_PROFILES.boston;
  if (lower.includes("montreal") || lower.includes("villeray")) return CITY_PROFILES.montreal;

  // Resolve real-world coordinates for any other city entered (Orlando, Atlanta, Paris, Port-au-Prince, etc.)
  const coords = resolveCityCoords(cityName);
  return {
    ...CITY_PROFILES.miami,
    key: `city-${coords.name.toLowerCase().replace(/\s+/g, "-")}`,
    name: coords.name,
    subtitle: `${coords.name} · Real-Coord Map`,
    lat: coords.lat,
    lng: coords.lng,
    defaultMetersPerUnit: 165,
    waterMode: "none",
    avenues: [
      `${coords.name.toUpperCase()} BLVD`,
      "CENTRAL AVE",
      "MARKET ST",
      "HARBOR WAY",
    ],
    districtLabel: coords.name.toUpperCase(),
  };
};

// Compute real tangent-plane map transform (originLat, originLng, metersPerUnit)
export const computeMapGeoTransform = (profile, locations = [], worldSize = 54) => {
  if (profile.key === "all") {
    return {
      originLat: profile.lat,
      originLng: profile.lng,
      metersPerUnit: profile.defaultMetersPerUnit,
      worldSize,
      isRegional: true,
    };
  }

  // Filter spots reasonably close to this city (within ~80km) to compute clean local framing
  const localSpots = locations.filter((loc) => {
    const la = Number(loc.latitude);
    const lo = Number(loc.longitude);
    if (!Number.isFinite(la) || !Number.isFinite(lo)) return false;
    return Math.abs(la - profile.lat) < 1.0 && Math.abs(lo - profile.lng) < 1.0;
  });

  const targetSpots = localSpots.length > 0 ? localSpots : locations;
  let originLat = profile.lat;
  let originLng = profile.lng;
  let metersPerUnit = profile.defaultMetersPerUnit || 160;

  if (localSpots.length > 0) {
    const lats = localSpots.map((l) => Number(l.latitude));
    const lngs = localSpots.map((l) => Number(l.longitude));
    originLat = (Math.min(...lats) + Math.max(...lats)) / 2;
    originLng = (Math.min(...lngs) + Math.max(...lngs)) / 2;

    const spanLatM = (Math.max(...lats) - Math.min(...lats)) * 110540;
    const spanLngM =
      (Math.max(...lngs) - Math.min(...lngs)) *
      111320 *
      Math.max(0.2, Math.cos((originLat * Math.PI) / 180));
    const maxSpanM = Math.max(spanLatM, spanLngM);

    // Ensure all local spots stay comfortably inside [-11, +11] world units
    if (maxSpanM > 150) {
      metersPerUnit = Math.max(profile.defaultMetersPerUnit, Math.min(480, maxSpanM / 16));
    }
  } else if (targetSpots.length > 0 && localSpots.length === 0) {
    // User searched a city with no spots in that exact city -> center on the city's real coordinates
    originLat = profile.lat;
    originLng = profile.lng;
  }

  return {
    originLat,
    originLng,
    metersPerUnit,
    worldSize,
    isRegional: false,
  };
};

export const createCityStreetMapTexture = (profile, mapGeo) => {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  const { originLat, originLng, metersPerUnit, worldSize, isRegional } = mapGeo;
  const halfWorld = worldSize / 2;

  const worldToCanvas = (x, z) => ({
    cx: ((x + halfWorld) / worldSize) * size,
    cy: ((z + halfWorld) / worldSize) * size,
  });

  if (isRegional) {
    // Regional "All Cities" map: real ocean + East Coast & Caribbean landmass polygons!
    const oceanGrad = ctx.createLinearGradient(0, 0, size, size);
    oceanGrad.addColorStop(0, "#0b2545");
    oceanGrad.addColorStop(1, "#0f3d68");
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, size, size);

    // Draw real (lng, lat) landmasses projected onto the regional map plane
    WORLD_LANDMASSES.forEach((land) => {
      ctx.beginPath();
      land.coords.forEach(([lng, lat], i) => {
        const { x, z } = latLngToMapXZ(lat, lng, originLat, originLng, metersPerUnit);
        const { cx, cy } = worldToCanvas(x, z);
        if (i === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.closePath();
      ctx.fillStyle = land.name === "Hispaniola" ? "#337c5c" : "#245444";
      ctx.fill();
      ctx.strokeStyle = land.name === "Hispaniola" ? "#fde047" : "#4ade80";
      ctx.lineWidth = land.name === "Hispaniola" ? 3 : 2;
      ctx.globalAlpha = 0.8;
      ctx.stroke();
      ctx.globalAlpha = 1;
    });

    // Real 5-degree Lat/Lng Graticule Lines
    const topLeft = mapXZToLatLng(-halfWorld, -halfWorld, originLat, originLng, metersPerUnit);
    const botRight = mapXZToLatLng(halfWorld, halfWorld, originLat, originLng, metersPerUnit);
    const minLat = Math.floor(Math.min(topLeft.lat, botRight.lat) / 5) * 5;
    const maxLat = Math.ceil(Math.max(topLeft.lat, botRight.lat) / 5) * 5;
    const minLng = Math.floor(Math.min(topLeft.lng, botRight.lng) / 5) * 5;
    const maxLng = Math.ceil(Math.max(topLeft.lng, botRight.lng) / 5) * 5;

    ctx.font = "600 18px monospace";
    for (let lat = minLat; lat <= maxLat; lat += 5) {
      const { z } = latLngToMapXZ(lat, originLng, originLat, originLng, metersPerUnit);
      const { cy } = worldToCanvas(0, z);
      if (cy < 20 || cy > size - 20) continue;
      ctx.strokeStyle = "rgba(147, 197, 253, 0.24)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(size, cy);
      ctx.stroke();
      ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
      ctx.textAlign = "left";
      ctx.fillText(`${Math.abs(lat)}°${lat >= 0 ? "N" : "S"}`, 16, cy - 6);
    }

    for (let lng = minLng; lng <= maxLng; lng += 5) {
      const { x } = latLngToMapXZ(originLat, lng, originLat, originLng, metersPerUnit);
      const { cx } = worldToCanvas(x, 0);
      if (cx < 30 || cx > size - 30) continue;
      ctx.strokeStyle = "rgba(147, 197, 253, 0.24)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, size);
      ctx.stroke();
      ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
      ctx.textAlign = "center";
      ctx.fillText(`${Math.abs(lng)}°${lng >= 0 ? "E" : "W"}`, cx, size - 16);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // City Neighborhood Asphalt Canvas
  ctx.fillStyle = `#${profile.groundColor.toString(16).padStart(6, "0")}`;
  ctx.fillRect(0, 0, size, size);

  // Subtle street grid
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 4;
  for (let i = 128; i < size; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Major city avenues
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(0, 384);
  ctx.lineTo(size, 384);
  ctx.moveTo(512, 0);
  ctx.lineTo(512, size);
  ctx.stroke();

  if (profile.hasDiagonalAve) {
    ctx.strokeStyle = "rgba(251, 191, 36, 0.32)";
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(110, 960);
    ctx.lineTo(880, 90);
    ctx.stroke();
  }

  // Real Geographic Lat/Lng Coordinate Graticule (0.01° step ~ 1.1 km)
  const nw = mapXZToLatLng(-halfWorld, -halfWorld, originLat, originLng, metersPerUnit);
  const se = mapXZToLatLng(halfWorld, halfWorld, originLat, originLng, metersPerUnit);
  const stepDeg = (nw.lat - se.lat) > 0.08 ? 0.02 : 0.01;

  ctx.font = "600 16px monospace";
  ctx.setLineDash([8, 8]);
  for (
    let lat = Math.floor(se.lat / stepDeg) * stepDeg;
    lat <= nw.lat;
    lat += stepDeg
  ) {
    const { z } = latLngToMapXZ(lat, originLng, originLat, originLng, metersPerUnit);
    const { cy } = worldToCanvas(0, z);
    if (cy < 24 || cy > size - 24) continue;
    ctx.strokeStyle = "rgba(96, 165, 250, 0.38)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(size, cy);
    ctx.stroke();
    ctx.fillStyle = "rgba(191, 219, 254, 0.85)";
    ctx.textAlign = "left";
    ctx.fillText(`${lat.toFixed(3)}°N`, 18, cy - 6);
  }

  for (
    let lng = Math.floor(nw.lng / stepDeg) * stepDeg;
    lng <= se.lng;
    lng += stepDeg
  ) {
    const { x } = latLngToMapXZ(originLat, lng, originLat, originLng, metersPerUnit);
    const { cx } = worldToCanvas(x, 0);
    if (cx < 40 || cx > size - 40) continue;
    ctx.strokeStyle = "rgba(96, 165, 250, 0.38)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, size);
    ctx.stroke();
    ctx.fillStyle = "rgba(191, 219, 254, 0.85)";
    ctx.textAlign = "center";
    ctx.fillText(`${Math.abs(lng).toFixed(3)}°${lng >= 0 ? "E" : "W"}`, cx, size - 18);
  }
  ctx.setLineDash([]);

  // Crisp street & district labels on ground plane
  ctx.font = "600 21px sans-serif";
  ctx.fillStyle = "rgba(248, 250, 252, 0.72)";
  ctx.textAlign = "center";
  ctx.fillText(profile.avenues[0] || "MAIN AVE", 512, 366);
  ctx.fillText(profile.avenues[2] || "CROSS ST", 768, 622);

  ctx.save();
  ctx.translate(492, 560);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(profile.avenues[1] || "AVENUE", 0, 0);
  ctx.restore();

  ctx.font = "700 25px sans-serif";
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.fillText(profile.districtLabel, 512, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};
