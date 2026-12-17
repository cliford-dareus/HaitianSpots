import React, { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, RotateCcw } from "lucide-react";
import { useGetLocationsQuery } from "../../features/api/locationApi";
import Card from "../../Components/UI/Card";
import { mealCategories } from "../../Utils/commons/constants";
import useUserLocation from "../../Utils/hooks/useUserLocation";
import { getDistance } from "../../Utils/functions/getDistance";

const DISTANCE_FILTERS = [
  { label: "Any distance", value: "all" },
  { label: "5 mi", value: 5 },
  { label: "10 mi", value: 10 },
  { label: "25 mi", value: 25 },
];

const Places = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const { data, isLoading } = useGetLocationsQuery();
  const { coords } = useUserLocation();

  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState("All");
  const [distance, setDistance] = useState("all");
  const [sortBy, setSortBy] = useState("rating");

  const locations = data?.location || [];

  const filteredLocations = useMemo(() => {
    let list = [...locations];

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (loc) =>
          loc.name?.toLowerCase().includes(q) ||
          loc.address?.toLowerCase().includes(q) ||
          loc.city?.toLowerCase().includes(q) ||
          loc.description?.toLowerCase().includes(q)
      );
    }

    if (category !== "All") {
      const cat = category.toLowerCase();
      list = list.filter((loc) =>
        loc.speciality?.some((s) => s.toLowerCase().includes(cat))
      );
    }

    if (distance !== "all" && coords?.latitude && coords?.longitude) {
      list = getDistance(coords, { location: list }, distance);
    }

    if (sortBy === "rating") {
      list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else if (sortBy === "name") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "newest") {
      list.sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      );
    }

    return list;
  }, [locations, query, category, distance, sortBy, coords]);

  const resetFilters = () => {
    setQuery("");
    setCategory("All");
    setDistance("all");
    setSortBy("rating");
    setSearchParams({});
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 sm:py-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-neutral-200">
        <div>
          <p className="text-xs font-medium text-neutral-500 mb-1">
            Directory
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950">
            Browse All Places
          </h1>
        </div>
        <p className="font-mono tabular-nums text-sm text-neutral-500">
          {filteredLocations.length}{" "}
          {filteredLocations.length === 1 ? "spot" : "spots"} shown
        </p>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="py-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative w-full lg:max-w-sm">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by name, dish, or city..."
              aria-label="Filter spots"
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
            />
          </div>

          {/* Sort & Distance Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex items-center p-1 bg-neutral-100 rounded-lg border border-neutral-200/70"
              role="group"
              aria-label="Distance filter"
            >
              {DISTANCE_FILTERS.map((df) => {
                const active = distance === df.value;
                return (
                  <button
                    key={df.label}
                    type="button"
                    onClick={() => setDistance(df.value)}
                    disabled={df.value !== "all" && !coords?.latitude}
                    title={
                      df.value !== "all" && !coords?.latitude
                        ? "Enable browser location to filter by distance"
                        : undefined
                    }
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      active
                        ? "bg-white text-neutral-950 shadow-xs"
                        : "text-neutral-600 hover:text-neutral-950"
                    }`}
                  >
                    {df.label}
                  </button>
                );
              })}
            </div>

            <select
              aria-label="Sort places"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-white border border-neutral-300 rounded-lg text-neutral-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            >
              <option value="rating">Sort: Top Rated</option>
              <option value="newest">Sort: Recently Added</option>
              <option value="name">Sort: Name A–Z</option>
            </select>
          </div>
        </div>

        {/* Category Segmented Tabs */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Meal categories"
        >
          {mealCategories.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? "bg-neutral-950 text-white"
                    : "bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-950 hover:border-neutral-300"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 pt-2">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-80 rounded-xl border border-neutral-200 bg-white animate-pulse"
            />
          ))}
        </div>
      ) : filteredLocations.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 pt-2">
          {filteredLocations.map((loc) => (
            <Card key={loc._id} list={loc} />
          ))}
        </div>
      ) : (
        <div className="mt-6 p-12 rounded-xl border border-neutral-200 bg-white text-center space-y-3">
          <p className="font-display text-lg font-semibold text-neutral-950">
            No spots match your current filters
          </p>
          <p className="text-sm text-neutral-500 max-w-md mx-auto">
            Try clearing your search query or switching back to all meal categories.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-neutral-950 rounded-lg hover:bg-[#1D4ED8] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
};

export default Places;
