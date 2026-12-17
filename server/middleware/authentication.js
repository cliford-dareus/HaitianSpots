const mongoose = require("mongoose");
const User = require("../models/user.model");
const mockStore = require("../db/mockStore");
const { isTokenValid, attachCookiesToResponse } = require("../Utils/JWT");

const authentication = async (req, res, next) => {
  const { refreshToken, accessToken } = req.signedCookies || {};
  const bearerHeader = req.headers.authorization;
  const bearerToken = bearerHeader?.startsWith("Bearer ")
    ? bearerHeader.split(" ")[1]
    : null;

  try {
    const tokenToVerify = accessToken || bearerToken;
    if (tokenToVerify) {
      const payload = isTokenValid(tokenToVerify);
      req.user = payload.user || payload;
      return next();
    }

    if (!refreshToken) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const payload = isTokenValid(refreshToken);
    const userPayload = payload.user || payload;

    if (mongoose.connection.readyState === 1) {
      const existingUser = await User.findById(userPayload._id);
      if (!existingUser) {
        return res.status(401).json({ message: "Authentication invalid" });
      }
      attachCookiesToResponse({
        res,
        user: existingUser,
        refreshToken,
      });
      req.user = existingUser;
    } else {
      const mockUser = mockStore.users.find((u) => u._id === userPayload._id);
      if (!mockUser) {
        return res.status(401).json({ message: "Authentication invalid" });
      }
      req.user = mockUser;
    }

    next();
  } catch (error) {
    res.status(401).json({ message: "Authentication invalid" });
  }
};

module.exports = authentication;
