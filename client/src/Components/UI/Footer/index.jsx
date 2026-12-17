import React from "react";
import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="border-t border-neutral-200 bg-white mt-16">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-1">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-neutral-950"
          >
            HaitianSpots
          </Link>
          <p className="text-sm text-neutral-500">
            A community guide to Haitian kitchens, bakeries, and cultural gathering places.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6 text-sm text-neutral-600">
          <Link to="/" className="hover:text-neutral-950 transition-colors whitespace-nowrap">
            Discover
          </Link>
          <Link to="/places" className="hover:text-neutral-950 transition-colors whitespace-nowrap">
            Places
          </Link>
          <Link to="/favorites" className="hover:text-neutral-950 transition-colors whitespace-nowrap">
            Favorites
          </Link>
          <Link to="/profile" className="hover:text-neutral-950 transition-colors whitespace-nowrap">
            Account
          </Link>
        </nav>

        <p className="text-xs text-neutral-400 whitespace-nowrap">
          © {new Date().getFullYear()} HaitianSpots
        </p>
      </div>
    </footer>
  );
};

export default Footer;
