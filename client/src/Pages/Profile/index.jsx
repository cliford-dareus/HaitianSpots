import React, { useMemo } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { LogOut, Plus } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useLogoutUserMutation } from "../../features/api/authApi";
import { useGetLocationsQuery } from "../../features/api/locationApi";
import { removeUserInfo } from "../../features/slices/userSlice";
import Card from "../../Components/UI/Card";

const Profile = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const outletCtx = useOutletContext();
  const { user, isLoggedIn, localFavorites } = useSelector((state) => state.User);
  const { data } = useGetLocationsQuery();
  const [logoutUser] = useLogoutUserMutation();

  const locations = data?.location || [];

  const mySubmissions = useMemo(() => {
    if (!user?._id) return [];
    return locations.filter(
      (loc) =>
        loc.creator?._id === user._id || loc.creator === user._id
    );
  }, [locations, user?._id]);

  const savedCount = useMemo(() => {
    const serverIds = user?._id
      ? locations.filter((l) => l.favorite?.includes(user._id)).map((l) => l._id)
      : [];
    return new Set([...serverIds, ...localFavorites]).size;
  }, [locations, user?._id, localFavorites]);

  const handleLogout = async () => {
    try {
      await logoutUser({ refreshToken: user?.refreshTokenJWT }).unwrap();
    } catch {
      // clear client session regardless
    }
    dispatch(removeUserInfo());
    toast.success("Signed out");
    navigate("/");
  };

  if (!isLoggedIn) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-lg mx-auto bg-white border border-neutral-200 rounded-2xl p-8 text-center space-y-5">
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950">
              Your HaitianSpots Account
            </h1>
            <p className="text-sm text-neutral-500">
              Sign in or create an account to publish new neighborhood spots, sync favorites across sessions, and share dining notes.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              to="/login"
              className="w-full sm:w-auto px-6 py-2.5 text-sm font-medium text-white bg-neutral-950 rounded-lg hover:bg-[#1D4ED8] transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="w-full sm:w-auto px-6 py-2.5 text-sm font-medium text-neutral-800 bg-neutral-100 rounded-lg hover:bg-neutral-200 transition-colors"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-10">
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-neutral-950 text-white font-display text-lg font-bold flex items-center justify-center shrink-0">
            {(user?.userName || "HS").slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950">
              {user?.userName}
            </h1>
            <p className="text-sm text-neutral-500">{user?.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => outletCtx?.openAddModal?.()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-neutral-950 rounded-lg hover:bg-[#1D4ED8] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Spot
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-neutral-700 bg-neutral-100 rounded-lg hover:bg-neutral-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pb-8 border-b border-neutral-200">
        <div>
          <p className="font-mono tabular-nums text-2xl font-semibold text-neutral-950">
            {mySubmissions.length}
          </p>
          <p className="text-sm text-neutral-500 mt-0.5">Spots shared</p>
        </div>
        <div>
          <p className="font-mono tabular-nums text-2xl font-semibold text-neutral-950">
            {savedCount}
          </p>
          <p className="text-sm text-neutral-500 mt-0.5">Saved favorites</p>
        </div>
        <div>
          <p className="font-mono tabular-nums text-2xl font-semibold text-neutral-950">
            {locations.length}
          </p>
          <p className="text-sm text-neutral-500 mt-0.5">Total directory spots</p>
        </div>
      </div>

      {/* User Submissions */}
      <section className="space-y-6">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-neutral-950">
          Spots Shared by You
        </h2>
        {mySubmissions.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {mySubmissions.map((spot) => (
              <Card key={spot._id} list={spot} />
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-xl border border-neutral-200 bg-white text-center space-y-3">
            <p className="text-sm text-neutral-600">
              You haven’t added any spots yet.
            </p>
            <button
              type="button"
              onClick={() => outletCtx?.openAddModal?.()}
              className="px-4 py-2 text-sm font-medium text-white bg-neutral-950 rounded-lg hover:bg-[#1D4ED8] transition-colors cursor-pointer"
            >
              Add Your First Spot
            </button>
          </div>
        )}
      </section>
    </div>
  );
};

export default Profile;
