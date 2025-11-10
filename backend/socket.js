import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "./config.js";

export function initializeSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://localhost:60760",
        "http://10.0.0.141:60760"
      ],
      methods: ["GET", "POST"]
    }
  });

  // Middleware to authenticate socket connections
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error("Authentication error: No token provided"));
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      socket.userId = decoded.userId;
      socket.username = decoded.username;
      next();
    } catch (error) {
      next(new Error("Authentication error: Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.username} (${socket.userId})`);

    // Join room
    socket.on("join-room", (roomCode) => {
      socket.join(roomCode);
      console.log(`User ${socket.username} joined room: ${roomCode}`);
      socket.emit("joined-room", { roomCode });
    });

    // Leave room
    socket.on("leave-room", (roomCode) => {
      socket.leave(roomCode);
      console.log(`User ${socket.username} left room: ${roomCode}`);
    });

    // Player ready status update
    socket.on("player-ready", (data) => {
      socket.to(data.roomCode).emit("player-ready-update", data);
    });

    socket.on("disconnect", () => {
      console.log(`User disconnected: ${socket.username}`);
    });
  });

  return io;
}

// Helper function to emit room updates
export function emitRoomUpdate(io, roomCode, roomData) {
  io.to(roomCode).emit("room-update", roomData);
}

// Helper function to emit score update
export function emitScoreUpdate(io, roomCode, leaderboard) {
  io.to(roomCode).emit("score-update", leaderboard);
}

// Helper function to emit game start
export function emitGameStart(io, roomCode, roomData) {
  io.to(roomCode).emit("game-started", roomData);
}

// Helper function to emit game finish with top 3
export function emitGameFinish(io, roomCode, leaderboard) {
  io.to(roomCode).emit("game-finished", leaderboard);
}

