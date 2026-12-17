import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Compass, Layers, Heart, User, Plus } from "lucide-react";
import { useSelector } from "react-redux";
import { useGetLocationsQuery } from "../../features/api/locationApi";

const FloatingDock = ({ onOpenAddModal, onExploreClick }) => {
  const { pathname } = useLocation();
  const { user, localFavorites } = useSelector((state) => state.User);
  const { data } = useGetLocationsQuery();

  const savedCount = React.useMemo(() => {
    const locations = data?.location || [];
    const serverIds = user?._id
      ? locations.filter((l) => l.favorite?.includes(user._id)).map((l) => l._id)
      : [];
    return new Set([...serverIds, ...localFavorites]).size;
  }, [data, user?._id, localFavorites]);

  const items = [
    { label: "Explore", to: "/", Icon: Compass, onClick: onExploreClick },
    { label: "Places", to: "/places", Icon: Layers },
    { label: "Favorites", to: "/favorites", Icon: Heart, badge: savedCount },
    { label: "Profile", to: "/profile", Icon: User },
  ];

  return (
    <div className="flex items-center justify-center gap-2.5 pointer-events-auto">
      <nav
        aria-label="Dock navigation"
        className="flex items-center gap-1 p-1.5 rounded-full bg-[#14171d]/88 border border-white/20 shadow-2xl"
      >
        {items.map(({ label, to, Icon, badge, onClick }) => {
          const active =
            to === "/"
              ? pathname === "/"
              : pathname === to || (to === "/places" && pathname.startsWith("/place/"));

          return (
            <Link
              key={to}
              to={to}
              onClick={onClick}
              className={`relative flex flex-col items-center justify-center px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap ${
                active
                  ? "bg-white text-neutral-950 shadow-sm"
                  : "text-slate-200 hover:text-white hover:bg-white/10"
              }`}
            >
              <div className="relative">
                <Icon className="w-4 h-4" strokeWidth={2} />
                {badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white font-mono tabular-nums text-[9px] font-bold flex items-center justify-center">
                    {badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium mt-0.5 leading-none">
                {label}
              </span>
            </Link>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={onOpenAddModal}
        aria-label="Add new spot"
        title="Add new spot"
        className="w-12 h-12 rounded-full bg-[#14171d]/88 text-white border border-white/20 shadow-2xl flex items-center justify-center hover:bg-white hover:text-neutral-950 transition-colors cursor-pointer shrink-0"
      >
        <Plus className="w-5 h-5" />
      </button>
    </div>
  );
};

export default FloatingDock;
