const express = require("express");
const router = express.Router();
const Message = require("../schemas/message");
const mongoose = require("mongoose");

const currentUserId = new mongoose.Types.ObjectId("69cb6affca4433b74426f353");


// GET /messages/:userID
router.get("/:userID", async (req, res) => {
  try {
    const { userID } = req.params;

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
    const { userID } = req.params;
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

// GET /messages
router.get("/", async (req, res) => {
  try {
    const messages = await Message.aggregate([
      {
        $match: {
          $or: [
            { from: currentUserId },
            { to: currentUserId }
          ]
        }
      },
      {
        $addFields: {
          otherUser: {
            $cond: [
              { $eq: ["$from", currentUserId] },
              "$to",
              "$from"
            ]
          }
        }
      },
      {
        $sort: { createdAt: -1 }
      },
      {
        $group: {
          _id: "$otherUser",
          lastMessage: { $first: "$$ROOT" }
        }
      }
    ]);

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
