import { KNOWN_CITIES, resolveCityCoords } from "../three/geoCoords";

const URL = "https://api.mapbox.com/geocoding/v5/mapbox.places/";

export const getGeocoding = async (address) => {
  const token = import.meta.env.VITE_APP_MAPBOX_TOKEN;
  if (token) {
    try {
      const response = await fetch(
        `${URL}${encodeURIComponent(address)}.json?access_token=${token}`
      );
      if (response.ok) {
        const data = await response.json();
        if (data?.features?.length) {
          return data;
        }
      }
    } catch {
      // Fallback below
    }
  }

  const lower = (address || "").toLowerCase();
  const direct = KNOWN_CITIES.find((c) => lower.includes(c.name.toLowerCase()));
  const resolved = direct || resolveCityCoords(address);

  const jitterLat = (Math.random() - 0.5) * 0.012;
  const jitterLng = (Math.random() - 0.5) * 0.012;

  return {
    features: [
      {
        place_name: address,
        center: [resolved.lng + jitterLng, resolved.lat + jitterLat],
      },
    ],
  };
};
