const mongoose = require('mongoose');
const { StatusCodes } = require('http-status-codes');

const errorHandlerMiddleware = (err, req, res, next) => {
  if (
    err.name === 'MongooseError' ||
    err.name === 'MongoNetworkError' ||
    err.message?.includes('buffering timed out') ||
    err.message?.includes('Client must be connected') ||
    mongoose.connection.readyState !== 1
  ) {
    console.warn('[AI Studio] Database offline — returning mock empty response');
    if (req.method === 'GET') {
      if (req.originalUrl === '/api/v1/location' || req.originalUrl === '/api/v1/location/') {
        return res.json({ location: [] });
      }
      if (
        req.path.endsWith('s') ||
        req.path.endsWith('s/') ||
        req.originalUrl.includes('/filter') ||
        req.originalUrl.startsWith('/api/v1/comment')
      ) {
        return res.json([]);
      }
      return res.json({});
    }
    return res.status(503).json({ error: 'Service temporarily unavailable (database offline)' });
  }

  const customError = {
    statusCode: err.statusCode || StatusCodes.INTERNAL_SERVER_ERROR,
    msg: err.message || 'Something went wrong try again later',
  };

  return res.status(customError.statusCode).json({ msg: customError.msg });
};

module.exports = errorHandlerMiddleware;