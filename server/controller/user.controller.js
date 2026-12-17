const mongoose = require("mongoose");
const { StatusCodes } = require("http-status-codes");
const User = require("../models/user.model");
const mockStore = require("../db/mockStore");

const getAllUsers = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      const safeUsers = mockStore.users.map(({ passwordHash, ...rest }) => rest);
      return res.status(StatusCodes.OK).json(safeUsers);
    }
    const users = await User.find({}).select("-password");
    res.status(StatusCodes.OK).json(users);
  } catch (error) {
    next(error);
  }
};

const getOneUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState !== 1) {
      const found = mockStore.users.find((u) => u._id === id);
      if (!found) {
        return res.status(StatusCodes.NOT_FOUND).json({ message: "User not found" });
      }
      const { passwordHash, ...safeUser } = found;
      return res.status(StatusCodes.OK).json(safeUser);
    }
    const user = await User.findOne({ _id: id }).select("-password");
    res.status(StatusCodes.OK).json(user);
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllUsers, getOneUser };
