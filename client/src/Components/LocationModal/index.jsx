import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useAddLocationMutation } from "../../features/api/locationApi";
import { getGeocoding } from "../../Utils/functions/getGeocoding";
import { specialities, spotImagePresets } from "../../Utils/commons/constants";

const LocationModal = ({ setOpenModal }) => {
  const navigate = useNavigate();
  const { isLoggedIn } = useSelector((state) => state.User);
  const [createLocation, { isLoading }] = useAddLocationMutation();

  const [locationInfo, setLocationInfo] = useState({
    name: "",
    speciality: specialities[0],
    address: "",
    description: "",
    phone: "",
    image: spotImagePresets[0].url,
  });

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpenModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setOpenModal]);

  const handleInputs = (e) => {
    setLocationInfo((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!isLoggedIn) {
      toast.info("Please sign in first to add a new spot");
      setOpenModal(false);
      navigate("/login");
      return;
    }

    if (!locationInfo.name.trim() || !locationInfo.address.trim()) {
      toast.error("Please enter both a spot name and address");
      return;
    }

    try {
      const { features } = await getGeocoding(locationInfo.address);
      const geo = features?.[0];
      const payload = {
        name: locationInfo.name.trim(),
        description:
          locationInfo.description.trim() ||
          "Authentic Haitian culinary destination shared by the community.",
        speciality: [locationInfo.speciality],
        address: geo?.place_name || locationInfo.address.trim(),
        phone: locationInfo.phone.trim(),
        image: locationInfo.image.trim() || spotImagePresets[0].url,
        longitude: geo?.center?.[0] ?? -80.1918,
        latitude: geo?.center?.[1] ?? 25.8305,
      };

      const created = await createLocation(payload).unwrap();
      toast.success("Spot added to the guide");
      setOpenModal(false);
      if (created?.location?._id) {
        navigate(`/place/${created.location._id}`);
      }
    } catch (error) {
      toast.error(error?.data?.message || "Could not add spot right now");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-spot-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpenModal(false);
      }}
    >
      <div className="w-full max-w-lg bg-white border border-neutral-200 rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <div>
            <h2
              id="add-spot-title"
              className="font-display text-lg font-semibold text-neutral-950"
            >
              Add a Haitian Spot
            </h2>
            <p className="text-xs text-neutral-500">
              Share a restaurant, bakery, or café with the community.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpenModal(false)}
            aria-label="Close modal"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-4">
          {!isLoggedIn && (
            <div className="p-3 rounded-lg bg-neutral-50 border border-neutral-200 text-xs text-neutral-600 flex items-center justify-between gap-3">
              <span>Sign in required to publish spots to the directory.</span>
              <button
                type="button"
                onClick={() => {
                  setOpenModal(false);
                  navigate("/login");
                }}
                className="font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap cursor-pointer"
              >
                Sign In
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="spot-name"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Spot Name
              </label>
              <input
                id="spot-name"
                name="name"
                type="text"
                required
                placeholder="e.g., Lakay Bistro"
                value={locationInfo.name}
                onChange={handleInputs}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
              />
            </div>

            <div>
              <label
                htmlFor="spot-speciality"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Category
              </label>
              <select
                id="spot-speciality"
                name="speciality"
                value={locationInfo.speciality}
                onChange={handleInputs}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
              >
                {specialities.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="spot-address"
              className="block text-xs font-medium text-neutral-700 mb-1.5"
            >
              Street Address & City
            </label>
            <input
              id="spot-address"
              name="address"
              type="text"
              required
              placeholder="e.g., 5920 NE 2nd Ave, Little Haiti, Miami, FL"
              value={locationInfo.address}
              onChange={handleInputs}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
            />
          </div>

          <div>
            <label
              htmlFor="spot-description"
              className="block text-xs font-medium text-neutral-700 mb-1.5"
            >
              Signature Dishes & Vibe
            </label>
            <textarea
              id="spot-description"
              name="description"
              rows={2}
              placeholder="Describe what makes this spot special..."
              value={locationInfo.description}
              onChange={handleInputs}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="spot-preset"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Photo Preset
              </label>
              <select
                id="spot-preset"
                name="image"
                value={locationInfo.image}
                onChange={handleInputs}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
              >
                {spotImagePresets.map((preset) => (
                  <option key={preset.url} value={preset.url}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="spot-phone"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Phone (Optional)
              </label>
              <input
                id="spot-phone"
                name="phone"
                type="tel"
                placeholder="305-555-0142"
                value={locationInfo.phone}
                onChange={handleInputs}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setOpenModal(false)}
              className="px-4 py-2.5 text-sm font-medium text-neutral-700 bg-neutral-100 rounded-lg hover:bg-neutral-200 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2.5 text-sm font-medium text-white bg-neutral-950 rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isLoading ? "Saving..." : "Publish Spot"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LocationModal;
