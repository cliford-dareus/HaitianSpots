const mongoose = require('mongoose');

mongoose.set('bufferCommands', false);

const connectDB = async (url) => {
  if (!url) {
    console.warn('MongoDB URI not configured — running without database connection');
    return null;
  }
  try {
    return await mongoose.connect(url, {
      serverSelectionTimeoutMS: 3000,
    });
  } catch (err) {
    console.warn('MongoDB not connected — some features may not work:', err.message);
    return null;
  }
};

module.exports = connectDB;