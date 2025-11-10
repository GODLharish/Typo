import { io, Socket } from "socket.io-client";
import { API_BASE_URL } from "../config.ts";
import { getAuthToken } from "./authService.ts";

let socket: Socket | null = null;

export function connectSocket(): Socket {
  if (socket && socket.connected) {
    return socket;
  }

  const token = getAuthToken();
  if (!token) {
    throw new Error("No authentication token available");
  }

  socket = io(API_BASE_URL, {
    auth: {
      token: token
    },
    transports: ["websocket", "polling"]
  });

  socket.on("connect", () => {
    console.log("Socket connected:", socket?.id);
  });

  socket.on("disconnect", () => {
    console.log("Socket disconnected");
  });

  socket.on("connect_error", (error) => {
    console.error("Socket connection error:", error);
  });

  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function getSocket(): Socket | null {
  return socket;
}

export function joinRoom(roomCode: string): void {
  if (socket && socket.connected) {
    socket.emit("join-room", roomCode);
  }
}

export function leaveRoom(roomCode: string): void {
  if (socket && socket.connected) {
    socket.emit("leave-room", roomCode);
  }
}

// Event listeners
export function onRoomUpdate(callback: (room: any) => void): void {
  if (socket) {
    socket.on("room-update", callback);
  }
}

export function onScoreUpdate(callback: (leaderboard: any[]) => void): void {
  if (socket) {
    socket.on("score-update", callback);
  }
}

export function onGameStarted(callback: (room: any) => void): void {
  if (socket) {
    socket.on("game-started", callback);
  }
}

export function onGameFinished(callback: (data: { leaderboard: any[]; top3: any[]; room: any }) => void): void {
  if (socket) {
    socket.on("game-finished", callback);
  }
}

export function offRoomUpdate(callback: (room: any) => void): void {
  if (socket) {
    socket.off("room-update", callback);
  }
}

export function offScoreUpdate(callback: (leaderboard: any[]) => void): void {
  if (socket) {
    socket.off("score-update", callback);
  }
}

export function offGameStarted(callback: (room: any) => void): void {
  if (socket) {
    socket.off("game-started", callback);
  }
}

export function offGameFinished(callback: (data: { leaderboard: any[]; top3: any[]; room: any }) => void): void {
  if (socket) {
    socket.off("game-finished", callback);
  }
}

