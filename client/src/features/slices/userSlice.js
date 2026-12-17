import { createSlice } from "@reduxjs/toolkit";

const loadSavedAuth = () => {
  try {
    const raw = localStorage.getItem("HaitianSpotsUser");
    if (!raw) return { user: null, isLoggedIn: false };
    const parsed = JSON.parse(raw);
    if (parsed?.user?._id) {
      return { user: parsed.user, isLoggedIn: true };
    }
  } catch {
    // ignore corrupted localStorage
  }
  return { user: null, isLoggedIn: false };
};

const loadLocalFavorites = () => {
  try {
    const raw = localStorage.getItem("HaitianSpotsFavorites");
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const savedAuth = loadSavedAuth();

const initialState = {
  user: savedAuth.user,
  isLoggedIn: savedAuth.isLoggedIn,
  localFavorites: loadLocalFavorites(),
};

export const UserSlice = createSlice({
  name: "User",
  initialState,
  reducers: {
    storeUserInfo(state, action) {
      const payload = action.payload;
      const userData = payload?.data || payload?.user || payload;
      const normalized = {
        _id: userData?._id,
        userName: userData?.userName || userData?.name || "Member",
        email: userData?.email || "",
        refreshTokenJWT: payload?.refreshTokenJWT || userData?.refreshTokenJWT || "",
      };
      state.user = normalized;
      state.isLoggedIn = Boolean(normalized._id);
      localStorage.setItem(
        "HaitianSpotsUser",
        JSON.stringify({ user: normalized, isLoggedIn: state.isLoggedIn })
      );
    },
    removeUserInfo(state) {
      state.user = null;
      state.isLoggedIn = false;
      localStorage.removeItem("HaitianSpotsUser");
    },
    toggleLocalFavorite(state, action) {
      const spotId = action.payload;
      if (state.localFavorites.includes(spotId)) {
        state.localFavorites = state.localFavorites.filter((id) => id !== spotId);
      } else {
        state.localFavorites.push(spotId);
      }
      localStorage.setItem(
        "HaitianSpotsFavorites",
        JSON.stringify(state.localFavorites)
      );
    },
  },
});

export const { storeUserInfo, removeUserInfo, toggleLocalFavorite } =
  UserSlice.actions;
export default UserSlice.reducer;
