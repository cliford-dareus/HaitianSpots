import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, MapPin } from "lucide-react";
import Map from "../Map";
import SpotImage from "../UI/SpotImage";

const NearYou = ({ data }) => {
  const locations = data?.location || [];
  const [selectedPlace, setSelectedPlace] = useState(locations[0] || null);

  useEffect(() => {
    if (!selectedPlace && locations.length > 0) {
      setSelectedPlace(locations[0]);
    }
  }, [locations, selectedPlace]);

  if (!locations.length) return null;

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-14 border-t border-neutral-200">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-neutral-500 mb-1">
            Neighborhood Explorer
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-950">
            Explore Haitian spots across cities
          </h2>
        </div>
        <Link
          to="/places"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-950 hover:text-[#1D4ED8] transition-colors whitespace-nowrap"
        >
          Open full directory
          <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left List */}
        <div className="lg:col-span-4 flex flex-col justify-between gap-4">
          <div className="divide-y divide-neutral-200 border border-neutral-200 rounded-xl bg-white overflow-hidden">
            {locations.slice(0, 5).map((loc) => {
              const active = selectedPlace?._id === loc._id;
              return (
                <button
                  key={loc._id}
                  type="button"
                  onClick={() => setSelectedPlace(loc)}
                  className={`w-full text-left p-4 flex items-center gap-3.5 transition-colors cursor-pointer ${
                    active ? "bg-neutral-50" : "hover:bg-neutral-50/70"
                  }`}
                >
                  <div className="w-14 h-12 rounded-lg overflow-hidden bg-neutral-100 shrink-0">
                    <SpotImage
                      src={loc.image}
                      alt={loc.name}
                      fallbackTitle={loc.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display text-sm font-semibold text-neutral-950 truncate">
                        {loc.name}
                      </p>
                      <span className="font-mono tabular-nums text-xs text-neutral-600 shrink-0">
                        {Number(loc.rating || 4.8).toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-500 truncate mt-0.5">
                      {loc.city || loc.address}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedPlace && (
            <div className="p-5 rounded-xl border border-neutral-200 bg-white space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-neutral-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>{selectedPlace.city || "Featured Spot"}</span>
                  </p>
                  <h3 className="font-display text-lg font-semibold text-neutral-950 mt-0.5">
                    {selectedPlace.name}
                  </h3>
                </div>
                <Link
                  to={`/place/${selectedPlace._id}`}
                  className="px-3.5 py-2 text-xs font-medium text-white bg-neutral-950 rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
                >
                  View Guide
                </Link>
              </div>
              <p className="text-sm text-neutral-600 line-clamp-2">
                {selectedPlace.description || selectedPlace.address}
              </p>
            </div>
          )}
        </div>

        {/* Right Interactive Map */}
        <div className="lg:col-span-8">
          <Map
            data={data}
            selectedPlace={selectedPlace}
            setSelectedPlace={setSelectedPlace}
          />
        </div>
      </div>
    </section>
  );
};

export default NearYou;
