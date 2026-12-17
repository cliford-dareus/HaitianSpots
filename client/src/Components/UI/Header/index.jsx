import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, Search } from "lucide-react";

const NAV_LINKS = [
  { label: "Explore", to: "/" },
  { label: "Places", to: "/places" },
  { label: "Favorites", to: "/favorites" },
  { label: "Profile", to: "/profile" },
];

const Header = ({ onOpenAddModal, selectedCity, onCitySearch }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState("");

  const isActive = (to) => {
    if (to === "/") return pathname === "/";
    if (to === "/places") return pathname === "/places" || pathname.startsWith("/place/");
    return pathname === to;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const q = cityQuery.trim();
    if (!q) return;
    if (pathname === "/" && onCitySearch) {
      onCitySearch(q);
    } else {
      navigate(`/places?q=${encodeURIComponent(q)}`);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-neutral-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-neutral-950 whitespace-nowrap shrink-0"
        >
          HaitianSpots
        </Link>

        {/* Center Prompt / Search Bar (matches top bar in user wireframe) */}
        <form
          onSubmit={handleSubmit}
          className="hidden sm:flex items-center flex-1 max-w-md relative"
        >
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={cityQuery}
            onChange={(e) => setCityQuery(e.target.value)}
            placeholder={
              selectedCity && pathname === "/"
                ? `Exploring ${selectedCity} — switch city or search...`
                : "Enter a city (Miami, Brooklyn, Boston, Montreal)..."
            }
            aria-label="Enter city or search spots"
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-neutral-100 border border-neutral-200 rounded-lg text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#1D4ED8]"
          />
        </form>

        {/* Zone 2: Nav Links + Primary Action */}
        <div className="flex items-center gap-6 shrink-0">
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-5"
          >
            {NAV_LINKS.map((link) => {
              const active = isActive(link.to);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`text-xs font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? "text-neutral-950 border-neutral-950"
                      : "text-neutral-500 border-transparent hover:text-neutral-950"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onOpenAddModal}
            className="hidden md:inline-flex items-center justify-center px-3.5 py-1.5 text-xs font-medium text-white bg-neutral-950 rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Add Spot
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-neutral-700 hover:bg-neutral-100"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-neutral-200 bg-white px-4 py-3 space-y-2">
          <form onSubmit={handleSubmit} className="relative">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder="Enter city..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-neutral-100 border border-neutral-200 rounded-lg"
            />
          </form>
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className={`px-3 py-2 rounded-lg text-sm font-medium ${
                  isActive(link.to)
                    ? "bg-neutral-100 text-neutral-950"
                    : "text-neutral-600"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenAddModal();
            }}
            className="w-full py-2 px-4 text-sm font-medium text-white bg-neutral-950 rounded-lg"
          >
            Add Spot
          </button>
        </div>
      )}
    </header>
  );
};

export default Header;
