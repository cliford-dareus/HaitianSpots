import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Heart,
  MapPin,
  Navigation,
  Phone,
  Send,
  User,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  useFavoriteLocationMutation,
  useGetLocationByIdQuery,
} from "../../features/api/locationApi";
import { usePostCommentMutation } from "../../features/api/commentApi";
import { toggleLocalFavorite } from "../../features/slices/userSlice";
import CommentList from "../../Components/Comment";
import SpotImage from "../../Components/UI/SpotImage";

const Place = () => {
  const { id: rawId } = useParams();
  const id = rawId?.startsWith(":") ? rawId.slice(1) : rawId;

  const dispatch = useDispatch();
  const { user, isLoggedIn, localFavorites } = useSelector((state) => state.User);

  const { data, isLoading, isError } = useGetLocationByIdQuery(id, {
    skip: !id,
  });
  const [postComment, { isLoading: isPosting }] = usePostCommentMutation();
  const [updateFavorite] = useFavoriteLocationMutation();
  const [commentText, setCommentText] = useState("");

  const isFavorited =
    (user?._id && data?.favorite?.includes(user._id)) ||
    localFavorites.includes(id);

  const handleFavorite = async () => {
    dispatch(toggleLocalFavorite(id));
    if (isLoggedIn) {
      try {
        await updateFavorite(id).unwrap();
      } catch {
        // local state kept
      }
    } else {
      toast.success(isFavorited ? "Removed from favorites" : "Saved to favorites");
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!isLoggedIn) {
      toast.info("Please sign in to post a review");
      return;
    }
    if (!commentText.trim()) {
      toast.warning("Please enter a comment before posting");
      return;
    }
    try {
      await postComment({ locationId: id, comment: commentText.trim() }).unwrap();
      setCommentText("");
      toast.success("Note posted");
    } catch {
      toast.error("Could not post comment right now");
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="h-6 w-32 bg-neutral-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 aspect-[4/3] bg-neutral-200 rounded-2xl animate-pulse" />
          <div className="lg:col-span-5 h-72 bg-neutral-200 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (isError || !data?._id) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-neutral-950">
          Spot not found
        </h1>
        <p className="text-sm text-neutral-500">
          This listing may have been removed or moved.
        </p>
        <Link
          to="/places"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-neutral-950 rounded-lg hover:bg-[#1D4ED8] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Places
        </Link>
      </div>
    );
  }

  const specialties = Array.isArray(data.speciality)
    ? data.speciality.join(" · ")
    : data.speciality || "Haitian Dining";

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Back Breadcrumb */}
      <div className="mb-6">
        <Link
          to="/places"
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-600 hover:text-neutral-950 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to all places
        </Link>
      </div>

      {/* Main 2-Column Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Visual */}
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-100">
            <SpotImage
              src={data.image}
              alt={data.name}
              fallbackTitle={data.name}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Right Contiguous Spot Details Module */}
        <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-neutral-500">
              <span>{specialties}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums font-semibold text-neutral-900">
                {Number(data.rating || 4.8).toFixed(1)} ★
              </span>
            </div>

            <h1 className="font-display text-3xl font-bold tracking-tight text-neutral-950">
              {data.name}
            </h1>

            <p className="text-sm sm:text-base text-neutral-600 leading-relaxed pt-1">
              {data.description || data.review || "Authentic Haitian kitchen and community gathering place."}
            </p>
          </div>

          <div className="pt-4 border-t border-neutral-100 space-y-3 text-sm">
            <div className="flex items-start gap-3 text-neutral-700">
              <MapPin className="w-4 h-4 text-neutral-400 mt-0.5 shrink-0" />
              <span>{data.address}</span>
            </div>

            {data.phone && (
              <div className="flex items-center gap-3 text-neutral-700">
                <Phone className="w-4 h-4 text-neutral-400 shrink-0" />
                <span className="font-mono tabular-nums">{data.phone}</span>
              </div>
            )}

            <div className="flex items-center gap-3 text-neutral-500 text-xs">
              <User className="w-4 h-4 text-neutral-400 shrink-0" />
              <span>
                Shared by{" "}
                <strong className="font-medium text-neutral-800">
                  {data.creator?.userName || "Community Contributor"}
                </strong>
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-stretch gap-3">
            <button
              type="button"
              onClick={handleFavorite}
              className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                isFavorited
                  ? "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100"
                  : "bg-neutral-950 border-neutral-950 text-white hover:bg-[#1D4ED8] hover:border-[#1D4ED8]"
              }`}
            >
              <Heart
                className={`w-4 h-4 ${isFavorited ? "fill-rose-600 text-rose-600" : ""}`}
              />
              <span>{isFavorited ? "Saved to Favorites" : "Save Spot"}</span>
            </button>

            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                data.address || data.name
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-neutral-800 bg-neutral-100 rounded-lg hover:bg-neutral-200 transition-colors whitespace-nowrap"
            >
              <Navigation className="w-4 h-4" />
              Directions
            </a>
          </div>
        </div>
      </div>

      {/* Community Reviews & Comments */}
      <section className="mt-14 pt-10 border-t border-neutral-200 max-w-3xl">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-neutral-950 mb-2">
          Community Notes
        </h2>
        <p className="text-sm text-neutral-500 mb-6">
          Dish recommendations, tips, and local notes from visitors.
        </p>

        <form onSubmit={handleCommentSubmit} className="mb-8 space-y-3">
          {isLoggedIn ? (
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Share a favorite dish or tip..."
                aria-label="Add a community note"
                className="flex-1 px-4 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
              />
              <button
                type="submit"
                disabled={isPosting}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-neutral-950 rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {isPosting ? "Posting..." : "Post Note"}
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-white border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-neutral-600">
                Sign in to leave a dish recommendation or note.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center justify-center px-4 py-2 text-xs font-medium text-white bg-neutral-950 rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
              >
                Sign In to Comment
              </Link>
            </div>
          )}
        </form>

        <CommentList locationId={id} />
      </section>
    </div>
  );
};

export default Place;
