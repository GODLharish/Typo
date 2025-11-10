import axios from "axios";
import { API_BASE_URL } from "../config.ts";
import { getAuthToken } from "./authService.ts";

export interface RoomPlayer {
  user: string | { _id: string; username: string; displayName: string };
  username: string;
  displayName: string;
  score: number;
  isReady: boolean;
}

export interface Room {
  _id: string;
  roomCode: string;
  host: string | { _id: string; username: string; displayName: string };
  players: RoomPlayer[];
  status: "waiting" | "playing" | "finished";
  maxPlayers: number;
  gameStarted: boolean;
  gameDuration: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRoomData {
  maxPlayers?: number;
  gameDuration?: number;
}

const getAuthHeaders = () => {
  const token = getAuthToken();
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };
};

export async function createRoom(data: CreateRoomData = {}): Promise<Room> {
  try {
    const response = await axios.post(
      `${API_BASE_URL}/room`,
      data,
      { headers: getAuthHeaders() }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.message || "Failed to create room");
    }
    throw error;
  }
}

export async function getAllRooms(): Promise<Room[]> {
  try {
    const response = await axios.get(`${API_BASE_URL}/room`, {
      headers: getAuthHeaders()
    });
    return response.data.data || [];
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.message || "Failed to get rooms");
    }
    throw error;
  }
}

export async function getRoomByCode(roomCode: string): Promise<Room> {
  try {
    const response = await axios.get(`${API_BASE_URL}/room/${roomCode}`, {
      headers: getAuthHeaders()
    });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.message || "Failed to get room");
    }
    throw error;
  }
}

export async function joinRoom(roomCode: string): Promise<Room> {
  try {
    const response = await axios.post(
      `${API_BASE_URL}/room/${roomCode}/join`,
      {},
      { headers: getAuthHeaders() }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.message || "Failed to join room");
    }
    throw error;
  }
}

export async function leaveRoom(roomCode: string): Promise<Room> {
  try {
    const response = await axios.post(
      `${API_BASE_URL}/room/${roomCode}/leave`,
      {},
      { headers: getAuthHeaders() }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.message || "Failed to leave room");
    }
    throw error;
  }
}

export async function updateReadyStatus(roomCode: string, isReady: boolean): Promise<Room> {
  try {
    const response = await axios.put(
      `${API_BASE_URL}/room/${roomCode}/ready`,
      { isReady },
      { headers: getAuthHeaders() }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.message || "Failed to update ready status");
    }
    throw error;
  }
}

export async function updatePlayerScore(roomCode: string, score: number): Promise<Room> {
  try {
    const response = await axios.put(
      `${API_BASE_URL}/room/${roomCode}/score`,
      { score },
      { headers: getAuthHeaders() }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.message || "Failed to update score");
    }
    throw error;
  }
}

export async function startGame(roomCode: string): Promise<Room> {
  try {
    const response = await axios.post(
      `${API_BASE_URL}/room/${roomCode}/start`,
      {},
      { headers: getAuthHeaders() }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.message || "Failed to start game");
    }
    throw error;
  }
}

export async function finishGame(roomCode: string): Promise<{ leaderboard: any[]; top3: any[]; room: Room }> {
  try {
    const response = await axios.post(
      `${API_BASE_URL}/room/${roomCode}/finish`,
      {},
      { headers: getAuthHeaders() }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.message || "Failed to finish game");
    }
    throw error;
  }
}

