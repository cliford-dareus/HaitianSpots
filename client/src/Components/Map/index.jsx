import React, { useEffect, useRef, useState } from "react";
import Map, { Marker, Popup } from "react-map-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { MapPin } from "lucide-react";
import CityMap3D from "./CityMap3D";
import { resolveCityProfile } from "../../Utils/three/cityProfiles";

const MapWrapper = ({
  data,
  selectedPlace,
  setSelectedPlace,
  activeCategory,
  setActiveCategory,
  categoryCounts,
  cityName,
  onSelectCity,
  onOpenGlobe,
}) => {
  const locations = data?.location || [];
  const mapboxToken = import.meta.env.VITE_APP_MAPBOX_TOKEN;
  const [showPopupId, setShowPopupId] = useState(null);
  const mapRef = useRef(null);
  const cityProfile = resolveCityProfile(cityName);

  useEffect(() => {
    if (!mapboxToken || !mapRef.current) return;
    mapRef.current.flyTo({
      center: [
        selectedPlace?.longitude || cityProfile.lng,
        selectedPlace?.latitude || cityProfile.lat,
      ],
      zoom: cityName === "All Cities" ? 4.2 : 13,
      pitch: 58,
      bearing: -24,
      duration: 900,
    });
  }, [cityName, cityProfile.lat, cityProfile.lng, selectedPlace?._id, mapboxToken]);

  if (mapboxToken) {
    return (
      <div className="relative w-full h-full min-h-[500px] rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-900">
        <Map
          ref={mapRef}
          reuseMaps
          initialViewState={{
            longitude: selectedPlace?.longitude || cityProfile.lng,
            latitude: selectedPlace?.latitude || cityProfile.lat,
            zoom: cityName === "All Cities" ? 4.2 : 13,
            pitch: 58,
            bearing: -24,
          }}
          style={{ width: "100%", height: "100%" }}
          mapStyle="mapbox://styles/mapbox/streets-v12"
          mapboxAccessToken={mapboxToken}
        >
          {locations.map((location) => (
            <React.Fragment key={location._id}>
              <Marker
                latitude={location.latitude}
                longitude={location.longitude}
                anchor="bottom"
                onClick={(e) => {
                  e.originalEvent.stopPropagation();
                  setSelectedPlace(location);
                  setShowPopupId(location._id);
                }}
              >
                <button
                  type="button"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#111318]/90 text-white text-xs font-medium border border-white/20 shadow-lg cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>{location.name}</span>
                </button>
              </Marker>
              {showPopupId === location._id && (
                <Popup
                  longitude={location.longitude}
                  latitude={location.latitude}
                  closeButton
                  closeOnClick={false}
                  anchor="top"
                  onClose={() => setShowPopupId(null)}
                >
                  <div className="p-2 text-xs text-neutral-900">
                    <p className="font-semibold">{location.name}</p>
                    <p className="text-neutral-500">{location.address}</p>
                  </div>
                </Popup>
              )}
            </React.Fragment>
          ))}
        </Map>
      </div>
    );
  }

  return (
    <CityMap3D
      locations={locations}
      selectedPlace={selectedPlace}
      setSelectedPlace={setSelectedPlace}
      activeCategory={activeCategory}
      setActiveCategory={setActiveCategory}
      categoryCounts={categoryCounts}
      cityName={cityName}
      onSelectCity={onSelectCity}
      onOpenGlobe={onOpenGlobe}
    />
  );
};

export default MapWrapper;
