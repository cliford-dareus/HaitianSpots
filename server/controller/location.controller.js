const mongoose = require("mongoose");
const { StatusCodes } = require("http-status-codes");
const Location = require("../models/location.model");
const mockStore = require("../db/mockStore");

const getAllLocations = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({ location: mockStore.locations });
    }
    const location = await Location.find({}).sort({ createdAt: -1 });
    res.status(200).json({ location });
  } catch (error) {
    next(error);
  }
};

const createLocation = async (req, res, next) => {
  try {
    const body = req.body;
    const user = req.user?.user || req.user;

    if (mongoose.connection.readyState !== 1) {
      const newLocation = {
        _id: `spot-${Date.now()}`,
        name: body.name,
        description: body.description || "Authentic Haitian culinary spot added by the community.",
        speciality: Array.isArray(body.speciality)
          ? body.speciality
          : [body.speciality || "Dinner"],
        image: body.image || "/images/spot_griot_platter_1797009244499.jpg",
        phone: body.phone || "",
        address: body.address,
        city: body.city || body.address?.split(",")?.[1]?.trim() || "Miami",
        review: body.review || "Recently added community spot.",
        rating: Number(body.rating) || 4.8,
        latitude: Number(body.latitude) || 25.8305,
        longitude: Number(body.longitude) || -80.1918,
        favorite: [],
        creator: {
          _id: user?._id || "user-chef-nadia",
          userName: user?.userName || "CommunityMember",
          email: user?.email || "",
        },
        comments: [],
        createdAt: new Date().toISOString(),
      };
      mockStore.locations.unshift(newLocation);
      return res.status(StatusCodes.CREATED).json({ location: newLocation });
    }

    const location = await Location.create({
      ...body,
      creator: user._id,
    });
    res.status(StatusCodes.CREATED).json({ location });
  } catch (error) {
    next(error);
  }
};

const updateFavoriteLocation = async (req, res, next) => {
  const { id } = req.params;
  const user = req.user?.user || req.user;
  const userId = user?._id;

  try {
    if (mongoose.connection.readyState !== 1) {
      const location = mockStore.locations.find((loc) => loc._id === id);
      if (!location) {
        return res
          .status(StatusCodes.NOT_FOUND)
          .json({ message: "No place with this id" });
      }
      const alreadyLiked = location.favorite.includes(userId);
      if (alreadyLiked) {
        location.favorite = location.favorite.filter((f) => f !== userId);
        return res.status(StatusCodes.OK).json({
          status: StatusCodes.OK,
          message: "Place unliked",
          favorite: location.favorite,
        });
      }
      location.favorite.push(userId);
      return res.status(StatusCodes.OK).json({
        status: StatusCodes.OK,
        message: "Place liked",
        favorite: location.favorite,
      });
    }

    const location = await Location.findById(id);
    if (!location) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ message: "No place with this id" });
    }

    if (location.favorite.includes(userId)) {
      await location.updateOne({ $pull: { favorite: userId } });
      res.status(StatusCodes.OK).json({
        status: StatusCodes.OK,
        message: "Place unliked",
      });
    } else {
      await location.updateOne({ $push: { favorite: userId } });
      res.status(StatusCodes.OK).json({
        status: StatusCodes.OK,
        message: "Place liked",
      });
    }
  } catch (error) {
    next(error);
  }
};

const getLocationById = async (req, res, next) => {
  const { id } = req.params;

  try {
    if (mongoose.connection.readyState !== 1) {
      const location = mockStore.locations.find((loc) => loc._id === id);
      if (!location) {
        return res.status(StatusCodes.NOT_FOUND).json({
          status: "failure",
          message: "location does not exist!",
        });
      }
      const populatedComments = mockStore.comments.filter(
        (c) => c.location === id
      );
      return res.status(200).json({
        ...location,
        comments: populatedComments,
      });
    }

    const location = await Location.findById(id)
      .populate({
        path: "comments",
        populate: { path: "user", select: "userName" },
      })
      .populate({ path: "creator", select: ["userName", "email"] });
    res.status(200).json(location);
  } catch (error) {
    res.status(404).send({
      status: "failure",
      message: "location does not exist!",
    });
  }
};

const getLocation = async (req, res, next) => {
  try {
    const { name, category, sort } = req.query;

    if (mongoose.connection.readyState !== 1) {
      let filtered = [...mockStore.locations];
      if (name && name !== "null") {
        const q = name.toLowerCase();
        filtered = filtered.filter(
          (loc) =>
            loc.name.toLowerCase().includes(q) ||
            loc.address.toLowerCase().includes(q) ||
            loc.description?.toLowerCase().includes(q)
        );
      }
      if (category && category !== "All") {
        const cat = category.toLowerCase();
        filtered = filtered.filter((loc) =>
          loc.speciality?.some((s) => s.toLowerCase().includes(cat))
        );
      }
      if (sort === "rating") {
        filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      } else if (sort === "name") {
        filtered.sort((a, b) => a.name.localeCompare(b.name));
      }
      return res.status(StatusCodes.OK).json(filtered);
    }

    let newObject = {};
    if (name && name !== "null") {
      newObject.name = { $regex: name, $options: "i" };
    }
    if (category && category !== "All") {
      newObject.speciality = { $regex: category, $options: "i" };
    }

    let result = Location.find(newObject);
    if (sort === "rating") {
      result = result.sort("-rating");
    } else if (sort === "name") {
      result = result.sort("name");
    } else {
      result = result.sort("-createdAt");
    }

    const location = await result;
    res.status(StatusCodes.OK).json(location);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllLocations,
  createLocation,
  getLocation,
  getLocationById,
  updateFavoriteLocation,
};
