import React from "react";
import { Link } from "react-router-dom";
import { Heart, ArrowUpRight } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useFavoriteLocationMutation } from "../../../features/api/locationApi";
import { toggleLocalFavorite } from "../../../features/slices/userSlice";
import SpotImage from "../SpotImage";

const Card = ({ list }) => {
  const dispatch = useDispatch();
  const { user, isLoggedIn, localFavorites } = useSelector((state) => state.User);
  const [updateFavorite] = useFavoriteLocationMutation();

  const isFavorited =
    (user?._id && list?.favorite?.includes(user._id)) ||
    localFavorites.includes(list?._id);

  const handleFavorite = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    dispatch(toggleLocalFavorite(list._id));
    if (isLoggedIn) {
      try {
        await updateFavorite(list._id).unwrap();
      } catch {
        // local state remains synced
      }
    } else {
      toast.success(isFavorited ? "Removed from saved spots" : "Saved to favorites");
    }
  };

  const cityLabel =
    list?.city ||
    list?.address?.split(",")?.[1]?.trim() ||
    list?.address?.split(",")?.[0]?.trim() ||
    "Neighborhood Spot";

  const primarySpecialty = Array.isArray(list?.speciality)
    ? list.speciality[0]
    : list?.speciality || "Dining";

  const ratingLabel = list?.rating ? Number(list.rating).toFixed(1) : "4.8";

  return (
    <article className="group flex flex-col bg-white border border-neutral-200 rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-neutral-300 hover:shadow-sm">
      <Link
        to={`/place/${list._id}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8]"
      >
        <SpotImage
          src={list.image}
          alt={list.name}
          fallbackTitle={list.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <button
          type="button"
          onClick={handleFavorite}
          aria-label={isFavorited ? `Remove ${list.name} from favorites` : `Save ${list.name} to favorites`}
          className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 backdrop-blur-sm border border-neutral-200/80 flex items-center justify-center text-neutral-700 hover:text-rose-600 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isFavorited ? "fill-rose-600 text-rose-600" : ""
            }`}
          />
        </button>
      </Link>

      <div className="flex-1 flex flex-col justify-between p-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs text-neutral-500 truncate">
            <span>{cityLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{primarySpecialty}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums font-medium text-neutral-800">
              {ratingLabel} ★
            </span>
          </div>

          <Link
            to={`/place/${list._id}`}
            className="block font-display text-lg font-semibold text-neutral-950 tracking-tight truncate hover:text-[#1D4ED8] transition-colors"
          >
            {list.name}
          </Link>

          <p className="text-sm text-neutral-600 leading-relaxed line-clamp-2">
            {list.description || list.review || list.address}
          </p>
        </div>

        <div className="pt-4 mt-4 border-t border-neutral-100 flex items-center justify-between gap-3">
          <span className="text-xs text-neutral-500 truncate">
            {list.address}
          </span>
          <Link
            to={`/place/${list._id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-950 hover:text-[#1D4ED8] whitespace-nowrap shrink-0 transition-colors"
          >
            View Spot
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
};

export default Card;
