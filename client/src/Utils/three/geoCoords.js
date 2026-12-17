// Real-world geographic coordinates, distance math, tangent-plane map projection,
// and accurate (lat, lng) coastline polygons for the 3D Globe and 3D Map.

export const HAITI_ORIGIN = {
  name: "Port-au-Prince",
  country: "Haiti",
  lat: 18.5944,
  lng: -72.3074,
};

export const FEATURED_CITY_COORDS = [
  {
    key: "miami",
    name: "Miami",
    label: "Miami · Little Haiti",
    lat: 25.8305,
    lng: -80.1918,
  },
  {
    key: "brooklyn",
    name: "Brooklyn",
    label: "Brooklyn · Flatbush",
    lat: 40.6602,
    lng: -73.9504,
  },
  {
    key: "boston",
    name: "Boston",
    label: "Boston · Mattapan",
    lat: 42.2768,
    lng: -71.0932,
  },
  {
    key: "montreal",
    name: "Montreal",
    label: "Montreal · Villeray",
    lat: 45.5416,
    lng: -73.6193,
  },
];

export const KNOWN_CITIES = [
  ...FEATURED_CITY_COORDS,
  { name: "Port-au-Prince", label: "Port-au-Prince · Haiti", lat: 18.5944, lng: -72.3074 },
  { name: "Cap-Haïtien", label: "Cap-Haïtien · Haiti", lat: 19.7594, lng: -72.1981 },
  { name: "Jacmel", label: "Jacmel · Haiti", lat: 18.2343, lng: -72.5354 },
  { name: "Les Cayes", label: "Les Cayes · Haiti", lat: 18.1933, lng: -73.746 },
  { name: "New York", label: "New York · NY", lat: 40.7128, lng: -74.006 },
  { name: "Orlando", label: "Orlando · FL", lat: 28.5383, lng: -81.3792 },
  { name: "Fort Lauderdale", label: "Fort Lauderdale · FL", lat: 26.1224, lng: -80.1373 },
  { name: "West Palm Beach", label: "West Palm Beach · FL", lat: 26.7153, lng: -80.0534 },
  { name: "Tampa", label: "Tampa · FL", lat: 27.9506, lng: -82.4572 },
  { name: "Jacksonville", label: "Jacksonville · FL", lat: 30.3322, lng: -81.6557 },
  { name: "Atlanta", label: "Atlanta · GA", lat: 33.749, lng: -84.388 },
  { name: "Washington", label: "Washington · DC", lat: 38.9072, lng: -77.0369 },
  { name: "Philadelphia", label: "Philadelphia · PA", lat: 39.9526, lng: -75.1652 },
  { name: "Newark", label: "Newark · NJ", lat: 40.7357, lng: -74.1724 },
  { name: "Chicago", label: "Chicago · IL", lat: 41.8781, lng: -87.6298 },
  { name: "Houston", label: "Houston · TX", lat: 29.7604, lng: -95.3698 },
  { name: "Los Angeles", label: "Los Angeles · CA", lat: 34.0522, lng: -118.2437 },
  { name: "Toronto", label: "Toronto · ON", lat: 43.6532, lng: -79.3832 },
  { name: "Ottawa", label: "Ottawa · ON", lat: 45.4215, lng: -75.6972 },
  { name: "Santo Domingo", label: "Santo Domingo · DR", lat: 18.4861, lng: -69.9312 },
  { name: "Nassau", label: "Nassau · Bahamas", lat: 25.048, lng: -77.3554 },
  { name: "Paris", label: "Paris · France", lat: 48.8566, lng: 2.3522 },
  { name: "London", label: "London · UK", lat: 51.5072, lng: -0.1276 },
  { name: "Cayenne", label: "Cayenne · French Guiana", lat: 4.9224, lng: -52.3135 },
];

const CITY_ALIASES = [
  { match: "little haiti", target: "Miami" },
  { match: "flatbush", target: "Brooklyn" },
  { match: "mattapan", target: "Boston" },
  { match: "villeray", target: "Montreal" },
  { match: "haiti", target: "Port-au-Prince" },
  { match: "cap-haitien", target: "Cap-Haïtien" },
  { match: "nyc", target: "New York" },
  { match: "dc", target: "Washington" },
];

export const resolveCityCoords = (cityName = "") => {
  const cleaned = (cityName || "").trim();
  const lower = cleaned.toLowerCase();
  if (!lower || lower === "all" || lower.includes("all cities")) {
    return {
      name: "All Cities",
      lat: 35.8,
      lng: -75.8,
      known: true,
      isAll: true,
    };
  }

  const direct = KNOWN_CITIES.find(
    (c) =>
      c.name.toLowerCase() === lower ||
      lower.includes(c.name.toLowerCase()) ||
      c.label.toLowerCase().includes(lower)
  );
  if (direct) {
    return { ...direct, known: true, isAll: false };
  }

  const alias = CITY_ALIASES.find((a) => lower.includes(a.match));
  if (alias) {
    const found = KNOWN_CITIES.find((c) => c.name === alias.target);
    if (found) return { ...found, known: true, isAll: false };
  }

  // Fallback to Miami if unrecognized text
  return {
    name: cleaned,
    lat: 25.8305,
    lng: -80.1918,
    known: false,
    isAll: false,
  };
};

export const formatLat = (lat) => {
  const val = Number(lat);
  if (!Number.isFinite(val)) return "—";
  return `${Math.abs(val).toFixed(4)}° ${val >= 0 ? "N" : "S"}`;
};

export const formatLng = (lng) => {
  const val = Number(lng);
  if (!Number.isFinite(val)) return "—";
  return `${Math.abs(val).toFixed(4)}° ${val >= 0 ? "E" : "W"}`;
};

export const formatLatLng = (lat, lng, decimals = 4) => {
  const la = Number(lat);
  const lo = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(lo)) return "—";
  return `${Math.abs(la).toFixed(decimals)}° ${la >= 0 ? "N" : "S"}, ${Math.abs(lo).toFixed(
    decimals
  )}° ${lo >= 0 ? "E" : "W"}`;
};

export const haversineKm = (lat1, lng1, lat2, lng2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Tangent-plane meters relative to an origin (lat0, lng0).
// +X = East, -Z = North (+Z = South), matching Three.js right-handed +Y up coords.
export const latLngToMapXZ = (lat, lng, originLat, originLng, metersPerUnit) => {
  const cosLat = Math.max(0.2, Math.cos((originLat * Math.PI) / 180));
  const eastMeters = (lng - originLng) * 111320 * cosLat;
  const northMeters = (lat - originLat) * 110540;
  return {
    x: eastMeters / metersPerUnit,
    z: -northMeters / metersPerUnit,
  };
};

export const mapXZToLatLng = (x, z, originLat, originLng, metersPerUnit) => {
  const cosLat = Math.max(0.2, Math.cos((originLat * Math.PI) / 180));
  const eastMeters = x * metersPerUnit;
  const northMeters = -z * metersPerUnit;
  return {
    lat: originLat + northMeters / 110540,
    lng: originLng + eastMeters / (111320 * cosLat),
  };
};

// Real [lng, lat] polygon outlines for accurate equirectangular projection on the 3D Globe
// and regional East Coast / Caribbean map.
export const WORLD_LANDMASSES = [
  // North America (including Alaska, Hudson Bay, Quebec/Montreal, Maine, Boston/Cape Cod,
  // NYC/Long Island, Chesapeake, Florida peninsula, Gulf Coast, Mexico, Central America)
  {
    name: "North America",
    fill: "#225444",
    stroke: "#4ade80",
    coords: [
      [-168, 65.5], [-162, 70.5], [-140, 70], [-125, 71], [-105, 73],
      [-83, 70], [-65, 63], [-55, 52], [-60, 46.5], [-66, 45],
      [-67, 44.5], [-70.2, 43.6], [-70.6, 42.3], [-69.9, 41.7], [-71.4, 41.3],
      [-73.9, 40.6], [-74.1, 39.5], [-75.5, 38.0], [-76.0, 36.9], [-75.5, 35.2],
      [-78.0, 33.9], [-80.8, 32.1], [-81.4, 30.5], [-80.5, 28.4], [-80.05, 26.8],
      [-80.15, 25.8], [-80.4, 25.1], [-81.8, 24.6], [-81.9, 26.3], [-82.8, 27.9],
      [-84.0, 29.9], [-87.2, 30.3], [-89.4, 29.2], [-93.8, 29.7], [-97.2, 27.8],
      [-97.5, 25.8], [-96.1, 19.2], [-90.5, 21.2], [-87.0, 21.4], [-88.2, 16.0],
      [-83.5, 15.0], [-83.0, 10.0], [-79.5, 9.0], [-77.5, 8.2],
      [-81.0, 7.5], [-85.5, 10.8], [-92.2, 14.5], [-105.5, 20.5], [-110.0, 23.0],
      [-114.5, 31.3], [-117.1, 32.5], [-122.5, 37.8], [-124.5, 42.5], [-124.7, 48.4],
      [-130.5, 54.5], [-140.0, 59.5], [-152.0, 59.0], [-161.5, 55.5], [-166.0, 60.0],
    ],
  },
  // Cuba
  {
    name: "Cuba",
    fill: "#2c6a53",
    stroke: "#6ee7b7",
    coords: [
      [-84.9, 21.9], [-82.4, 23.1], [-79.5, 22.8], [-76.0, 21.2], [-74.1, 20.2],
      [-75.5, 19.9], [-77.7, 19.8], [-80.5, 21.7], [-83.5, 21.5],
    ],
  },
  // Hispaniola (Haiti + Dominican Republic) highlighted!
  {
    name: "Hispaniola",
    fill: "#348362",
    stroke: "#fde047",
    coords: [
      [-74.45, 18.45], [-73.3, 18.55], [-72.8, 19.65], [-71.7, 19.9],
      [-69.8, 19.3], [-68.35, 18.6], [-69.1, 18.3], [-71.4, 17.6],
      [-72.4, 18.2], [-73.8, 18.15],
    ],
  },
  // Jamaica
  {
    name: "Jamaica",
    fill: "#2c6a53",
    stroke: "#6ee7b7",
    coords: [
      [-78.4, 18.3], [-77.3, 18.5], [-76.2, 18.0], [-77.2, 17.75], [-78.2, 18.1],
    ],
  },
  // Puerto Rico
  {
    name: "Puerto Rico",
    fill: "#2c6a53",
    stroke: "#6ee7b7",
    coords: [
      [-67.25, 18.45], [-65.65, 18.4], [-65.8, 18.0], [-67.15, 17.95],
    ],
  },
  // Greenland
  {
    name: "Greenland",
    fill: "#2b5b52",
    stroke: "#86efac",
    coords: [
      [-52, 60], [-43, 60], [-32, 68], [-18, 76], [-25, 82], [-58, 82], [-72, 77], [-56, 68],
    ],
  },
  // South America
  {
    name: "South America",
    fill: "#225444",
    stroke: "#4ade80",
    coords: [
      [-77.5, 8.2], [-75.5, 10.5], [-71.5, 12.0], [-62.0, 10.6], [-52.3, 4.9],
      [-48.0, 0.0], [-35.0, -5.8], [-38.5, -13.0], [-41.0, -22.0], [-48.5, -28.0],
      [-53.5, -34.0], [-62.0, -40.5], [-67.0, -50.0], [-68.0, -55.0], [-73.5, -53.0],
      [-74.0, -42.0], [-71.5, -33.0], [-70.5, -18.5], [-77.2, -12.0], [-81.2, -4.5],
      [-79.8, 2.0],
    ],
  },
  // Europe
  {
    name: "Europe",
    fill: "#27584b",
    stroke: "#4ade80",
    coords: [
      [-9.3, 38.7], [-9.0, 43.0], [-1.8, 43.4], [-4.5, 48.4], [2.3, 51.0],
      [8.5, 54.0], [8.0, 57.0], [5.0, 61.0], [16.0, 69.0], [28.0, 71.0],
      [42.0, 66.0], [60.0, 68.0], [58.0, 52.0], [42.0, 43.0], [29.0, 41.0],
      [23.7, 38.0], [16.0, 38.0], [12.5, 41.9], [9.0, 44.4], [3.0, 42.5],
      [-5.4, 36.1],
    ],
  },
  // UK & Ireland
  {
    name: "Great Britain",
    fill: "#27584b",
    stroke: "#4ade80",
    coords: [
      [-5.5, 50.1], [-3.0, 51.4], [-5.0, 55.0], [-5.8, 58.5], [-2.0, 57.6],
      [1.7, 52.5], [1.4, 51.1],
    ],
  },
  // Africa
  {
    name: "Africa",
    fill: "#255744",
    stroke: "#4ade80",
    coords: [
      [-5.8, 35.8], [10.5, 37.2], [25.0, 31.5], [32.5, 31.2], [43.3, 12.6],
      [51.3, 11.9], [45.0, 2.0], [40.5, -10.5], [35.0, -24.0], [28.0, -33.0],
      [18.4, -34.4], [14.5, -22.0], [12.0, -6.0], [9.2, 4.0], [2.5, 6.3],
      [-7.5, 4.5], [-17.5, 14.7], [-16.0, 23.0], [-10.0, 30.0],
    ],
  },
  // Madagascar
  {
    name: "Madagascar",
    fill: "#255744",
    stroke: "#4ade80",
    coords: [
      [49.3, -12.0], [50.4, -15.5], [47.5, -25.0], [44.0, -25.0], [44.5, -17.0],
    ],
  },
  // Asia
  {
    name: "Asia",
    fill: "#235344",
    stroke: "#4ade80",
    coords: [
      [27.0, 40.5], [36.0, 36.5], [35.0, 31.0], [43.5, 13.0], [59.8, 22.5],
      [56.0, 26.5], [67.0, 25.0], [72.8, 19.0], [77.5, 8.1], [80.2, 13.0],
      [89.0, 22.0], [98.0, 16.0], [103.8, 1.3], [109.0, 12.0], [108.0, 21.0],
      [121.5, 31.2], [126.5, 37.5], [135.0, 44.0], [142.0, 54.0], [162.0, 60.0],
      [178.0, 66.0], [150.0, 71.0], [110.0, 76.0], [72.0, 72.0], [60.0, 68.0],
      [58.0, 52.0], [42.0, 43.0], [29.0, 41.0],
    ],
  },
  // Japan
  {
    name: "Japan",
    fill: "#235344",
    stroke: "#4ade80",
    coords: [
      [130.5, 31.5], [136.0, 34.5], [140.8, 36.0], [145.5, 43.5], [141.5, 45.2],
      [139.5, 38.0], [132.0, 34.5],
    ],
  },
  // Australia
  {
    name: "Australia",
    fill: "#295e49",
    stroke: "#4ade80",
    coords: [
      [114.0, -22.0], [122.0, -17.0], [131.0, -12.0], [136.5, -12.5], [142.5, -10.8],
      [150.5, -22.5], [153.6, -28.2], [149.8, -37.5], [144.8, -38.4], [138.5, -35.0],
      [129.0, -31.8], [115.8, -34.0], [114.0, -27.5],
    ],
  },
  // Antarctica subtle rim
  {
    name: "Antarctica",
    fill: "#1e3a4c",
    stroke: "#60a5fa",
    coords: [
      [-180, -72], [-120, -74], [-60, -64], [0, -70], [60, -68], [120, -67],
      [180, -72], [180, -90], [-180, -90],
    ],
  },
];
