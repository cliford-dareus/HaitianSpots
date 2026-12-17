import React, { useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  Globe2,
  Layers,
  Heart,
  MapPin,
  Navigation,
  Phone,
  Send,
  ArrowUpRight,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  useFavoriteLocationMutation,
  useGetLocationsQuery,
} from "../../features/api/locationApi";
import {
  useGetCommentsQuery,
  usePostCommentMutation,
} from "../../features/api/commentApi";
import { toggleLocalFavorite } from "../../features/slices/userSlice";
import InteractiveGlobe, { GLOBE_CITIES } from "../../Components/Globe/InteractiveGlobe";
import Map from "../../Components/Map";
import FloatingDock from "../../Components/UI/FloatingDock";
import SpotImage from "../../Components/UI/SpotImage";
import { formatLatLng, resolveCityCoords } from "../../Utils/three/geoCoords";

const MAP_CATEGORIES = ["All", "Dinner", "Lunch", "Breakfast", "Bakery & Café"];

const Landing = () => {
  const outletCtx = useOutletContext();
  const dispatch = useDispatch();
  const { user, isLoggedIn, localFavorites } = useSelector((state) => state.User);
  const { data } = useGetLocationsQuery();
  const [updateFavorite] = useFavoriteLocationMutation();
  const [postComment, { isLoading: isPosting }] = usePostCommentMutation();

  // 3-Stage Flow from user wireframe: "loading" -> "prompt" (Globe + Enter City) -> "map" (3D City Map + Right Panel)
  const [stage, setStage] = useState("loading");
  const [selectedCity, setSelectedCity] = useState("Miami");
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [commentText, setCommentText] = useState("");

  const allLocations = data?.location || [];

  // Auto-advance Frame 1 ("Loading" Globe) -> Frame 2 ("1 prompt to enter your city")
  useEffect(() => {
    if (stage !== "loading") return;
    const timer = window.setTimeout(() => setStage("prompt"), 950);
    return () => window.clearTimeout(timer);
  }, [stage]);

  // Listen for city search submitted from Top Header Bar
  useEffect(() => {
    const cmd = outletCtx?.headerCityCommand;
    if (!cmd?.city) return;
    handleSelectCity(cmd.city);
  }, [outletCtx?.headerCityCommand]);

  // Filter spots by chosen city
  const cityLocations = useMemo(() => {
    if (!selectedCity || selectedCity === "All Cities") return allLocations;
    const q = selectedCity.toLowerCase();
    const matches = allLocations.filter(
      (loc) =>
        loc.city?.toLowerCase().includes(q) ||
        loc.address?.toLowerCase().includes(q) ||
        loc.name?.toLowerCase().includes(q)
    );
    return matches.length > 0 ? matches : allLocations;
  }, [allLocations, selectedCity]);

  // Category filter counts for top map filter pills
  const categoryCounts = useMemo(() => {
    return MAP_CATEGORIES.map((label) => {
      if (label === "All") return { label, count: cityLocations.length };
      const count = cityLocations.filter((loc) =>
        loc.speciality?.some((s) => s.toLowerCase().includes(label.toLowerCase()))
      ).length;
      return { label, count };
    });
  }, [cityLocations]);

  // Spots visible on the 3D Map after category filter
  const mapLocations = useMemo(() => {
    if (activeCategory === "All") return cityLocations;
    return cityLocations.filter((loc) =>
      loc.speciality?.some((s) =>
        s.toLowerCase().includes(activeCategory.toLowerCase())
      )
    );
  }, [cityLocations, activeCategory]);

  // Ensure selectedPlace stays valid
  useEffect(() => {
    if (!mapLocations.length) return;
    const stillVisible = mapLocations.some((l) => l._id === selectedPlace?._id);
    if (!stillVisible) {
      setSelectedPlace(mapLocations[0]);
    }
  }, [mapLocations, selectedPlace?._id]);

  const handleSelectCity = (cityName) => {
    const matched = GLOBE_CITIES.find(
      (c) => c.name.toLowerCase() === cityName.toLowerCase()
    );
    const resolved = matched
      ? matched.name
      : resolveCityCoords(cityName).name || "All Cities";
    setSelectedCity(resolved);
    setActiveCategory("All");
    outletCtx?.onSelectedCityChange?.(resolved);
    setStage("map");
  };

  // Comments for selectedPlace in the Right Panel
  const { data: comments = [] } = useGetCommentsQuery(selectedPlace?._id, {
    skip: !selectedPlace?._id,
  });

  const isFavorited =
    selectedPlace &&
    ((user?._id && selectedPlace?.favorite?.includes(user._id)) ||
      localFavorites.includes(selectedPlace._id));

  const handleFavorite = async () => {
    if (!selectedPlace) return;
    dispatch(toggleLocalFavorite(selectedPlace._id));
    if (isLoggedIn) {
      try {
        await updateFavorite(selectedPlace._id).unwrap();
      } catch {
        // local favorite remains synced
      }
    } else {
      toast.success(isFavorited ? "Removed from favorites" : "Saved to favorites");
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPlace?._id) return;
    if (!isLoggedIn) {
      toast.info("Sign in to post a note");
      return;
    }
    if (!commentText.trim()) return;
    try {
      await postComment({
        locationId: selectedPlace._id,
        comment: commentText.trim(),
      }).unwrap();
      setCommentText("");
      toast.success("Note posted");
    } catch {
      toast.error("Could not post note");
    }
  };

  // FRAME 1: Full-Viewport Loading Globe
  if (stage === "loading") {
    return (
      <div className="flex-1 w-full max-w-[1440px] mx-auto p-4 sm:p-6 flex flex-col">
        <div className="flex-1 min-h-[540px]">
          <InteractiveGlobe
            mode="loading"
            onSelectCity={handleSelectCity}
            onSkipLoading={() => setStage("prompt")}
          />
        </div>
      </div>
    );
  }

  // FRAMES 2 & 3: Left Utility Squares | Center 3D Globe / 3D City Map | Right Detail Panel
  return (
    <div className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-5 py-3 sm:py-4 flex flex-col lg:flex-row gap-4 lg:h-[calc(100vh-3.5rem)] lg:overflow-hidden">
      {/* Left 2+ Square Action Rail (matches Frame 2 & 3 wireframe) */}
      <aside
        aria-label="Map tools"
        className="flex lg:flex-col items-center gap-2.5 shrink-0"
      >
        <button
          type="button"
          onClick={() => setStage(stage === "prompt" ? "map" : "prompt")}
          title={stage === "prompt" ? "Switch to 3D City Map" : "Switch City on 3D Globe"}
          aria-label={stage === "prompt" ? "Switch to 3D City Map" : "Switch City on 3D Globe"}
          className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
            stage === "prompt"
              ? "bg-neutral-950 text-white border-neutral-950 shadow-sm"
              : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-950 hover:text-neutral-950"
          }`}
        >
          <Globe2 className="w-5 h-5" />
        </button>

        <Link
          to="/places"
          title="Browse All Places Directory"
          aria-label="Browse All Places Directory"
          className="w-11 h-11 rounded-xl border border-neutral-200 bg-white text-neutral-700 flex items-center justify-center hover:border-neutral-950 hover:text-neutral-950 transition-colors"
        >
          <Layers className="w-5 h-5" />
        </Link>

        <Link
          to="/favorites"
          title="Saved Favorites"
          aria-label="Saved Favorites"
          className="w-11 h-11 rounded-xl border border-neutral-200 bg-white text-neutral-700 flex items-center justify-center hover:border-neutral-950 hover:text-rose-600 transition-colors"
        >
          <Heart className="w-5 h-5" />
        </Link>
      </aside>

      {/* Center 3D Viewport (Globe Prompt OR 3D City Map + Floating Bottom Dock) */}
      <section className="relative flex-1 min-h-[500px] lg:min-h-0 flex flex-col">
        {stage === "prompt" ? (
          <InteractiveGlobe
            mode="prompt"
            selectedCity={selectedCity}
            locations={allLocations}
            onSelectCity={handleSelectCity}
          />
        ) : (
          <div className="relative flex-1 min-h-[500px] lg:min-h-0">
            <Map
              data={{ location: mapLocations }}
              selectedPlace={selectedPlace}
              setSelectedPlace={setSelectedPlace}
              activeCategory={activeCategory}
              setActiveCategory={setActiveCategory}
              categoryCounts={categoryCounts}
              cityName={selectedCity}
              onSelectCity={handleSelectCity}
              onOpenGlobe={() => setStage("prompt")}
            />

            {/* Floating Bottom Navigation Dock (Image 1 signature bar) */}
            <div className="absolute bottom-4 inset-x-0 z-30 flex justify-center px-4 pointer-events-none">
              <FloatingDock
                onOpenAddModal={() => outletCtx?.openAddModal?.()}
                onExploreClick={() => setStage("map")}
              />
            </div>
          </div>
        )}
      </section>

      {/* Right Place Details & Spot Feed Panel (matches right rounded container in wireframe) */}
      <aside className="w-full lg:w-[370px] xl:w-[400px] bg-white border border-neutral-200 rounded-2xl flex flex-col overflow-hidden shrink-0 lg:h-full">
        {/* City Spots Quick Switcher Strip */}
        <div className="px-4 py-3 border-b border-neutral-200 flex items-center justify-between gap-2 bg-neutral-50/70">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-neutral-500">
              {stage === "prompt" ? "Featured Across Cities" : `Exploring ${selectedCity}`}
            </p>
            <p className="font-display text-sm font-semibold text-neutral-950 truncate">
              {mapLocations.length} Haitian{" "}
              {mapLocations.length === 1 ? "spot" : "spots"} nearby
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStage("prompt")}
            className="px-2.5 py-1 text-xs font-medium text-neutral-700 bg-white border border-neutral-200 rounded-lg hover:border-neutral-950 transition-colors whitespace-nowrap cursor-pointer"
          >
            Change City
          </button>
        </div>

        {/* Scrollable Selected Spot Details + Spot Selector */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* Quick Spot List in City */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {mapLocations.map((loc) => {
              const active = selectedPlace?._id === loc._id;
              return (
                <button
                  key={loc._id}
                  type="button"
                  onClick={() => {
                    setSelectedPlace(loc);
                    if (stage === "prompt") setStage("map");
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? "bg-neutral-950 text-white border-neutral-950"
                      : "bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-neutral-400"
                  }`}
                >
                  {loc.name}
                </button>
              );
            })}
          </div>

          {selectedPlace ? (
            <div className="space-y-4">
              <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden border border-neutral-200 bg-neutral-100">
                <SpotImage
                  src={selectedPlace.image}
                  alt={selectedPlace.name}
                  fallbackTitle={selectedPlace.name}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={handleFavorite}
                  aria-label={isFavorited ? "Remove from favorites" : "Save spot"}
                  className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-white/95 border border-neutral-200 flex items-center justify-center text-neutral-700 hover:text-rose-600 cursor-pointer shadow-sm"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      isFavorited ? "fill-rose-600 text-rose-600" : ""
                    }`}
                  />
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
                  <span>
                    {Array.isArray(selectedPlace.speciality)
                      ? selectedPlace.speciality.join(" · ")
                      : selectedPlace.speciality}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-neutral-950">
                    {Number(selectedPlace.rating || 4.8).toFixed(1)} ★
                  </span>
                </div>

                <h2 className="font-display text-xl font-bold text-neutral-950 tracking-tight">
                  {selectedPlace.name}
                </h2>

                <p className="text-sm text-neutral-600 leading-relaxed">
                  {selectedPlace.description || selectedPlace.review}
                </p>
              </div>

              <div className="space-y-2 pt-3 border-t border-neutral-100 text-xs text-neutral-600">
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-neutral-400 mt-0.5 shrink-0" />
                  <div>
                    <p>{selectedPlace.address}</p>
                    <p className="font-mono tabular-nums text-[11px] text-[#1D4ED8] mt-0.5">
                      {formatLatLng(selectedPlace.latitude, selectedPlace.longitude)}
                    </p>
                  </div>
                </div>
                {selectedPlace.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                    <span className="font-mono tabular-nums">
                      {selectedPlace.phone}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <Link
                  to={`/place/${selectedPlace._id}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-white bg-neutral-950 rounded-lg hover:bg-[#1D4ED8] transition-colors"
                >
                  <span>Full Guide</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    selectedPlace.address || selectedPlace.name
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-neutral-800 bg-neutral-100 rounded-lg hover:bg-neutral-200 transition-colors"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Directions</span>
                </a>
              </div>

              {/* Quick Community Notes inside Right Panel */}
              <div className="pt-4 border-t border-neutral-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-neutral-950">
                    Community Notes
                  </h3>
                  <span className="font-mono tabular-nums text-xs text-neutral-500">
                    {comments.length}
                  </span>
                </div>

                <form onSubmit={handleCommentSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder={
                      isLoggedIn ? "Add a quick note..." : "Sign in to post a note"
                    }
                    className="flex-1 px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                  <button
                    type="submit"
                    disabled={isPosting}
                    aria-label="Post note"
                    className="px-3 py-2 bg-neutral-950 text-white rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>

                <div className="space-y-2.5">
                  {comments.slice(0, 3).map((cmt) => (
                    <div
                      key={cmt._id}
                      className="p-3 rounded-lg bg-neutral-50 border border-neutral-100 space-y-1"
                    >
                      <p className="text-xs font-semibold text-neutral-900">
                        {cmt.user?.userName || "Member"}
                      </p>
                      <p className="text-xs text-neutral-600 leading-relaxed">
                        {cmt.content}
                      </p>
                    </div>
                  ))}
                  {!comments.length && (
                    <p className="text-xs text-neutral-400">
                      No notes yet for this spot.
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-medium text-neutral-700">
                No spots in this category
              </p>
              <button
                type="button"
                onClick={() => setActiveCategory("All")}
                className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Show all spots in {selectedCity}
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};

export default Landing;
