import express from "express";
import { Room } from "../models/roomModel.js";
import jwt from "jsonwebtoken";
import { User } from "../models/userModel.js";
import { JWT_SECRET } from "../config.js";

const router = express.Router();

// Middleware to verify JWT token
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1]; // Bearer <token>

  if (!token) {
    return res.status(401).send({ message: "No token provided." });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    req.username = decoded.username;
    next();
  } catch (error) {
    return res.status(401).send({ message: "Invalid token." });
  }
};

// Generate random room code
const generateRoomCode = () => {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
};

// CREATE A ROOM
router.post("/", verifyToken, async (request, response) => {
  try {
    const { maxPlayers, gameDuration } = request.body;
    const userId = request.userId;

    // Get user details
    const user = await User.findById(userId);
    if (!user) {
      return response.status(404).send({ message: "User not found." });
    }

    // Generate unique room code
    let roomCode;
    let roomExists = true;
    while (roomExists) {
      roomCode = generateRoomCode();
      const existingRoom = await Room.findOne({ roomCode });
      if (!existingRoom) {
        roomExists = false;
      }
    }

    // Create room
    const newRoom = await Room.create({
      roomCode,
      host: userId,
      players: [
        {
          user: userId,
          username: user.username,
          displayName: user.displayName,
          score: 0,
          isReady: false
        }
      ],
      maxPlayers: maxPlayers || 10,
      gameDuration: gameDuration || 15
    });

    const room = await Room.findOne({ roomCode })
      .populate("host", "username displayName")
      .populate("players.user", "username displayName")
      .select("-players.user.password");

    return response.status(201).send(room);
  } catch (error) {
    console.log(error.message);
    response.status(500).send({ message: error.message });
  }
});

// GET ALL ROOMS
router.get("/", verifyToken, async (request, response) => {
  try {
    const rooms = await Room.find({ status: "waiting" })
      .populate("host", "username displayName")
      .populate("players.user", "username displayName")
      .select("-players.user.password");
    
    return response.status(200).json({
      count: rooms.length,
      data: rooms
    });
  } catch (error) {
    console.log(error.message);
    response.status(500).send({ message: error.message });
  }
});

// GET A ROOM BY CODE
router.get("/:roomCode", verifyToken, async (request, response) => {
  try {
    const { roomCode } = request.params;
    const room = await Room.findOne({ roomCode })
      .populate("host", "username displayName")
      .populate("players.user", "username displayName")
      .select("-players.user.password");

    if (!room) {
      return response.status(404).send({ message: "Room not found." });
    }

    return response.status(200).json(room);
  } catch (error) {
    console.log(error.message);
    response.status(500).send({ message: error.message });
  }
});

// JOIN A ROOM
router.post("/:roomCode/join", verifyToken, async (request, response) => {
  try {
    const { roomCode } = request.params;
    const userId = request.userId;
    const io = request.app.get("io");

    const room = await Room.findOne({ roomCode });
    if (!room) {
      return response.status(404).send({ message: "Room not found." });
    }

    if (room.status !== "waiting") {
      return response.status(400).send({ message: "Room is not accepting new players." });
    }

    // Check if user is already in the room
    const playerExists = room.players.some(
      (player) => player.user.toString() === userId.toString()
    );

    if (playerExists) {
      return response.status(400).send({ message: "You are already in this room." });
    }

    // Check if room is full
    if (room.players.length >= room.maxPlayers) {
      return response.status(400).send({ message: "Room is full." });
    }

    // Get user details
    const user = await User.findById(userId);
    if (!user) {
      return response.status(404).send({ message: "User not found." });
    }

    // Add player to room
    room.players.push({
      user: userId,
      username: user.username,
      displayName: user.displayName,
      score: 0,
      isReady: false
    });

    await room.save();

    const updatedRoom = await Room.findOne({ roomCode })
      .populate("host", "username displayName")
      .populate("players.user", "username displayName")
      .select("-players.user.password");

    // Emit room update
    if (io) {
      io.to(roomCode).emit("room-update", updatedRoom);
    }

    return response.status(200).send(updatedRoom);
  } catch (error) {
    console.log(error.message);
    response.status(500).send({ message: error.message });
  }
});

// LEAVE A ROOM
router.post("/:roomCode/leave", verifyToken, async (request, response) => {
  try {
    const { roomCode } = request.params;
    const userId = request.userId;

    const room = await Room.findOne({ roomCode });
    if (!room) {
      return response.status(404).send({ message: "Room not found." });
    }

    // Remove player from room
    room.players = room.players.filter(
      (player) => player.user.toString() !== userId.toString()
    );

    // If no players left, delete the room
    if (room.players.length === 0) {
      await Room.deleteOne({ roomCode });
      return response.status(200).send({ message: "Room deleted as no players remain." });
    }

    // If host left, assign new host
    const hostId = room.host.toString ? room.host.toString() : room.host._id?.toString() || room.host;
    if (hostId === userId.toString()) {
      room.host = room.players[0].user;
    }

    await room.save();

    const updatedRoom = await Room.findOne({ roomCode })
      .populate("host", "username displayName")
      .populate("players.user", "username displayName")
      .select("-players.user.password");

    // Emit room update
    const io = request.app.get("io");
    if (io) {
      io.to(roomCode).emit("room-update", updatedRoom);
    }

    return response.status(200).send(updatedRoom);
  } catch (error) {
    console.log(error.message);
    response.status(500).send({ message: error.message });
  }
});

// UPDATE PLAYER READY STATUS
router.put("/:roomCode/ready", verifyToken, async (request, response) => {
  try {
    const { roomCode } = request.params;
    const userId = request.userId;
    const { isReady } = request.body;
    const io = request.app.get("io");

    const room = await Room.findOne({ roomCode });
    if (!room) {
      return response.status(404).send({ message: "Room not found." });
    }

    const player = room.players.find(
      (p) => p.user.toString() === userId.toString()
    );

    if (!player) {
      return response.status(404).send({ message: "Player not found in room." });
    }

    player.isReady = isReady !== undefined ? isReady : !player.isReady;
    await room.save();

    const updatedRoom = await Room.findOne({ roomCode })
      .populate("host", "username displayName")
      .populate("players.user", "username displayName")
      .select("-players.user.password");

    // Emit room update
    if (io) {
      io.to(roomCode).emit("room-update", updatedRoom);
    }

    return response.status(200).send(updatedRoom);
  } catch (error) {
    console.log(error.message);
    response.status(500).send({ message: error.message });
  }
});

// Helper function to get leaderboard sorted by score
function getLeaderboard(room) {
  return room.players
    .map((p) => ({
      userId: p.user.toString ? p.user.toString() : (p.user._id?.toString() || p.user),
      username: p.username,
      displayName: p.displayName,
      score: p.score
    }))
    .sort((a, b) => b.score - a.score);
}

// UPDATE PLAYER SCORE
router.put("/:roomCode/score", verifyToken, async (request, response) => {
  try {
    const { roomCode } = request.params;
    const userId = request.userId;
    const { score } = request.body;
    const io = request.app.get("io");

    if (score === undefined) {
      return response.status(400).send({ message: "Score is required." });
    }

    const room = await Room.findOne({ roomCode });
    if (!room) {
      return response.status(404).send({ message: "Room not found." });
    }

    const player = room.players.find(
      (p) => p.user.toString() === userId.toString()
    );

    if (!player) {
      return response.status(404).send({ message: "Player not found in room." });
    }

    player.score = score;
    await room.save();

    const updatedRoom = await Room.findOne({ roomCode })
      .populate("host", "username displayName")
      .populate("players.user", "username displayName")
      .select("-players.user.password");

    // Emit real-time score update
    if (io) {
      const leaderboard = getLeaderboard(updatedRoom);
      io.to(roomCode).emit("score-update", leaderboard);
    }

    return response.status(200).send(updatedRoom);
  } catch (error) {
    console.log(error.message);
    response.status(500).send({ message: error.message });
  }
});

// START GAME
router.post("/:roomCode/start", verifyToken, async (request, response) => {
  try {
    const { roomCode } = request.params;
    const userId = request.userId;
    const io = request.app.get("io");

    const room = await Room.findOne({ roomCode });
    if (!room) {
      return response.status(404).send({ message: "Room not found." });
    }

    // Check if user is the host
    const hostId = room.host.toString ? room.host.toString() : room.host._id?.toString() || room.host;
    if (hostId !== userId.toString()) {
      return response.status(403).send({ message: "Only the host can start the game." });
    }

    // Check if room has at least 2 players
    if (room.players.length < 2) {
      return response.status(400).send({ message: "Need at least 2 players to start." });
    }

    // Check if all players are ready
    const allReady = room.players.every((player) => player.isReady);
    if (!allReady) {
      return response.status(400).send({ message: "All players must be ready." });
    }

    room.status = "playing";
    room.gameStarted = true;
    await room.save();

    const updatedRoom = await Room.findOne({ roomCode })
      .populate("host", "username displayName")
      .populate("players.user", "username displayName")
      .select("-players.user.password");

    // Emit game start event
    if (io) {
      io.to(roomCode).emit("game-started", updatedRoom);
    }

    return response.status(200).send(updatedRoom);
  } catch (error) {
    console.log(error.message);
    response.status(500).send({ message: error.message });
  }
});

// FINISH GAME - End game and show top 3
router.post("/:roomCode/finish", verifyToken, async (request, response) => {
  try {
    const { roomCode } = request.params;
    const io = request.app.get("io");

    const room = await Room.findOne({ roomCode });
    if (!room) {
      return response.status(404).send({ message: "Room not found." });
    }

    room.status = "finished";
    room.gameStarted = false;
    await room.save();

    const updatedRoom = await Room.findOne({ roomCode })
      .populate("host", "username displayName")
      .populate("players.user", "username displayName")
      .select("-players.user.password");

    // Get top 3 players
    const leaderboard = getLeaderboard(updatedRoom);
    const top3 = leaderboard.slice(0, 3);

    // Emit game finish event with top 3
    if (io) {
      io.to(roomCode).emit("game-finished", {
        leaderboard,
        top3,
        room: updatedRoom
      });
    }

    return response.status(200).send({
      leaderboard,
      top3,
      room: updatedRoom
    });
  } catch (error) {
    console.log(error.message);
    response.status(500).send({ message: error.message });
  }
});

export default router;

