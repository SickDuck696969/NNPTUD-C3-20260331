const express = require("express");
const router = express.Router();
const Message = require("../schemas/message");
const mongoose = require("mongoose");

// 🔥 user hiện tại
const currentUserId = new mongoose.Types.ObjectId("69cb6affca4433b74426f353");


// GET /messages/:userID
router.get("/:userID", async (req, res) => {
  try {
    const userID = new mongoose.Types.ObjectId(req.params.userID);

    const messages = await Message.find({
      $or: [
        { from: currentUserId, to: userID },
        { from: userID, to: currentUserId }
      ]
    }).sort({ createdAt: 1 });

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// POST /messages/:userID
router.post("/:userID", async (req, res) => {
  try {
    const userID = new mongoose.Types.ObjectId(req.params.userID);
    const { text, filePath } = req.body;

    let messageContent = {};

    if (filePath) {
      messageContent = {
        type: "file",
        text: filePath
      };
    } else {
      messageContent = {
        type: "text",
        text: text
      };
    }

    const newMessage = new Message({
      from: currentUserId,
      to: userID,
      messageContent
    });

    await newMessage.save();

    res.status(201).json(newMessage);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// GET /messages (lấy message cuối mỗi user)
router.get("/", async (req, res) => {
  try {
    // 1. lấy tất cả message liên quan
    const allMessages = await Message.find({
      $or: [
        { from: currentUserId },
        { to: currentUserId }
      ]
    }).sort({ createdAt: -1 });

    // 2. dùng Map để lưu last message mỗi user
    const map = new Map();

    for (let msg of allMessages) {
      const otherUser =
        msg.from.toString() === currentUserId.toString()
          ? msg.to.toString()
          : msg.from.toString();

      if (!map.has(otherUser)) {
        map.set(otherUser, msg);
      }
    }

    // 3. convert về array
    const result = Array.from(map.entries()).map(([userId, message]) => ({
      userId,
      lastMessage: message
    }));

    res.json(result);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


module.exports = router;
