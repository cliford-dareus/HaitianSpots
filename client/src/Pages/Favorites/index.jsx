import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Heart } from "lucide-react";
import { useSelector } from "react-redux";
import { useGetLocationsQuery } from "../../features/api/locationApi";
import Card from "../../Components/UI/Card";

const Favorites = () => {
  const { user, localFavorites } = useSelector((state) => state.User);
  const { data, isLoading } = useGetLocationsQuery();
  const [query, setQuery] = useState("");

  const favoriteSpots = useMemo(() => {
    const all = data?.location || [];
    return all.filter((spot) => {
      const savedOnServer = user?._id && spot?.favorite?.includes(user._id);
      const savedLocally = localFavorites.includes(spot._id);
      const isFav = savedOnServer || savedLocally;
      if (!isFav) return false;

      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        spot.name?.toLowerCase().includes(q) ||
        spot.address?.toLowerCase().includes(q) ||
        spot.city?.toLowerCase().includes(q)
      );
    });
  }, [data, user?._id, localFavorites, query]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-neutral-200">
        <div>
          <p className="text-xs font-medium text-neutral-500 mb-1">
            Saved Collection
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-neutral-950">
            Your Favorites
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search saved spots..."
              aria-label="Search saved spots"
              className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>
          <span className="font-mono tabular-nums text-sm text-neutral-500 whitespace-nowrap">
            {favoriteSpots.length} saved
          </span>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 pt-8">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-80 rounded-xl border border-neutral-200 bg-white animate-pulse"
            />
          ))}
        </div>
      ) : favoriteSpots.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 pt-8">
          {favoriteSpots.map((spot) => (
            <Card key={spot._id} list={spot} />
          ))}
        </div>
      ) : (
        <div className="mt-10 p-12 rounded-2xl border border-neutral-200 bg-white text-center space-y-4">
          <div className="w-11 h-11 rounded-full bg-neutral-100 text-neutral-500 flex items-center justify-center mx-auto">
            <Heart className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-neutral-950">
              No saved spots yet
            </h2>
            <p className="text-sm text-neutral-500 max-w-md mx-auto">
              Tap the heart icon on any restaurant, bakery, or café to build your personal dining list.
            </p>
          </div>
          <Link
            to="/places"
            className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-white bg-neutral-950 rounded-lg hover:bg-[#1D4ED8] transition-colors"
          >
            Browse Places
          </Link>
        </div>
      )}
    </div>
  );
};

export default Favorites;
