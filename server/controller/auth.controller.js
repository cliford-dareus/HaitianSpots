const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/user.model");
const mockStore = require("../db/mockStore");
const { StatusCodes } = require("http-status-codes");
const { attachCookiesToResponse, createJWT } = require("../Utils/JWT");

const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        status: "failure",
        message: "Name, email, and password are required",
      });
    }

    if (mongoose.connection.readyState === 1) {
      const isAlreadyExist = await User.findOne({ email });
      if (isAlreadyExist) {
        return res.status(StatusCodes.BAD_REQUEST).json({
          status: "failure",
          message: "Email already exists",
        });
      }

      const user = await User.create({
        userName: name,
        email,
        password,
      });
      const { password: _, ...safeUser } = user._doc;
      return res.status(StatusCodes.CREATED).json({
        status: "success",
        data: safeUser,
      });
    }

    const existing = mockStore.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() || u.userName.toLowerCase() === name.toLowerCase()
    );
    if (existing) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        status: "failure",
        message: "An account with this email or username already exists",
      });
    }

    const newUser = {
      _id: `user-${Date.now()}`,
      userName: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash: await bcrypt.hash(password, 10),
      createdAt: new Date().toISOString(),
    };
    mockStore.users.push(newUser);

    const { passwordHash: _, ...safeUser } = newUser;
    return res.status(StatusCodes.CREATED).json({
      status: "success",
      data: safeUser,
    });
  } catch (e) {
    res.status(500).send({
      status: "failure",
      message: e.message,
    });
  }
};

const login = async (req, res) => {
  try {
    const { name, password } = req.body;
    if (!name || !password) {
      return res.status(400).send({
        status: "failure",
        message: "Username/email and password are required",
      });
    }

    if (mongoose.connection.readyState === 1) {
      const user = await User.findOne({
        $or: [{ userName: name }, { email: name }],
      });

      if (!user) {
        return res.status(401).send({
          status: "failure",
          message: "Invalid credentials",
        });
      }

      const match = await user.comparePassword(password);
      if (!match) {
        return res.status(401).send({
          status: "failure",
          message: "Invalid credentials",
        });
      }

      const refreshTokenJWT = createJWT({ payload: { user } });
      await User.findByIdAndUpdate(user._id, { jwtToken: refreshTokenJWT });

      const { jwtToken, password: newpass, ...other } = user._doc;
      attachCookiesToResponse({ res, user: other, refreshToken: refreshTokenJWT });

      return res.status(200).send({
        status: "success",
        message: "logged in successfully",
        data: other,
        refreshTokenJWT,
      });
    }

    const mockUser = mockStore.users.find(
      (u) =>
        u.userName.toLowerCase() === name.trim().toLowerCase() ||
        u.email.toLowerCase() === name.trim().toLowerCase()
    );
    if (!mockUser) {
      return res.status(401).send({
        status: "failure",
        message: "Account not found",
      });
    }

    const match = await bcrypt.compare(password, mockUser.passwordHash);
    if (!match) {
      return res.status(401).send({
        status: "failure",
        message: "Invalid credentials",
      });
    }

    const { passwordHash: _, ...other } = mockUser;
    const refreshTokenJWT = createJWT({ payload: { user: other } });
    attachCookiesToResponse({ res, user: other, refreshToken: refreshTokenJWT });

    return res.status(200).send({
      status: "success",
      message: "logged in successfully",
      data: other,
      refreshTokenJWT,
    });
  } catch (e) {
    res.status(500).send({
      status: "failure",
      message: e.message,
    });
  }
};

const logout = async (req, res) => {
  try {
    const { refreshToken } = req.body || {};

    if (mongoose.connection.readyState === 1 && refreshToken) {
      await User.updateOne({ jwtToken: refreshToken }, [
        { $unset: ["jwtToken"] },
      ]);
    }

    res.cookie("accessToken", "logout", {
      httpOnly: true,
      expires: new Date(Date.now()),
    });
    res.cookie("refreshToken", "logout", {
      httpOnly: true,
      expires: new Date(Date.now()),
    });

    return res.status(200).send({
      status: "success",
      message: "You've been logged out",
    });
  } catch (e) {
    res.status(500).send({
      status: "failure",
      message: e.message,
    });
  }
};

module.exports = {
  registerUser,
  login,
  logout,
};
