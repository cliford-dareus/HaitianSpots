const mongoose = require("mongoose");
const { StatusCodes } = require("http-status-codes");
const Location = require("../models/location.model");
const Comment = require("../models/comment.model");
const mockStore = require("../db/mockStore");

const postComment = async (req, res, next) => {
  try {
    const { comment, locationId } = req.body;
    const user = req.user?.user || req.user;

    if (!comment || !locationId) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ message: "Comment and locationId are required" });
    }

    if (mongoose.connection.readyState !== 1) {
      const created = {
        _id: `cmt-${Date.now()}`,
        location: locationId,
        user: {
          _id: user?._id || "user-chef-nadia",
          userName: user?.userName || "Guest",
        },
        content: comment.trim(),
        createdAt: new Date().toISOString(),
      };
      mockStore.comments.unshift(created);
      const loc = mockStore.locations.find((l) => l._id === locationId);
      if (loc) {
        loc.comments.unshift(created._id);
      }
      return res.status(StatusCodes.OK).json(created);
    }

    const commentCreated = await Comment.create({
      location: locationId,
      user: user._id,
      content: comment,
    });

    const doc = await Location.findById(locationId);
    if (doc) {
      doc.comments.push(commentCreated._id);
      await doc.save();
    }

    res.status(StatusCodes.OK).json(commentCreated);
  } catch (error) {
    next(error);
  }
};

const getComment = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (mongoose.connection.readyState !== 1) {
      const comments = mockStore.comments.filter((c) => c.location === id);
      return res.status(StatusCodes.OK).json(comments);
    }

    const comment = await Comment.find({ location: id })
      .sort({ createdAt: -1 })
      .populate({
        path: "user",
        select: "userName",
      });

    res.status(StatusCodes.OK).json(comment || []);
  } catch (error) {
    next(error);
  }
};

const LikeComment = async (req, res) => {
  res.status(StatusCodes.OK).json({ ok: true });
};

const deleteComment = async (req, res) => {
  res.status(StatusCodes.OK).json({ ok: true });
};

module.exports = { postComment, deleteComment, getComment, LikeComment };
