const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "dev-jwt-secret";

const createJWT = ({ payload }) => {
  const token = jwt.sign(payload, JWT_SECRET);
  return token;
};

const isTokenValid = (token) => jwt.verify(token, JWT_SECRET);

const attachCookiesToResponse = ({ res, user, refreshToken }) => {
  const accessTokenJWT = createJWT({ payload: { user } });
  const refreshTokenJWT = createJWT({ payload: { user, refreshToken } });

  console.log(accessTokenJWT);
  const oneDay = 1000 * 60 * 60 * 24;
  const longerExp = 1000 * 60 * 60 * 24 * 30;

  res.cookie("accessToken", accessTokenJWT, {
    httpOnly: true,
    secure: false,
    signed: true,
    expires: new Date(Date.now() + oneDay),
  });

  res.cookie("refreshToken", refreshTokenJWT, {
    httpOnly: true,
    secure: false,
    signed: true,
    expires: new Date(Date.now() + longerExp),
  });

  return refreshTokenJWT;
};

module.exports = {
  createJWT,
  isTokenValid,
  attachCookiesToResponse,
};
