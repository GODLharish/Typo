import axios from "axios";
import { API_BASE_URL } from "../config.ts";

export interface User {
  _id: string;
  displayName: string;
  email: string;
  username: string;
  token: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface SignupCredentials {
  displayName: string;
  email: string;
  username: string;
  password: string;
}

export async function login(credentials: LoginCredentials): Promise<User> {
  try {
    const response = await axios.post(`${API_BASE_URL}/auth/login`, credentials);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.message || "Login failed");
    }
    throw error;
  }
}

export async function signup(credentials: SignupCredentials): Promise<User> {
  try {
    const response = await axios.post(`${API_BASE_URL}/auth/signup`, credentials);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(error.response?.data?.message || "Signup failed");
    }
    throw error;
  }
}

export function getAuthToken(): string | null {
  return localStorage.getItem("authToken");
}

export function setAuthToken(token: string): void {
  localStorage.setItem("authToken", token);
}

export function removeAuthToken(): void {
  localStorage.removeItem("authToken");
}

export function getUserFromStorage(): User | null {
  const userStr = localStorage.getItem("user");
  if (userStr) {
    return JSON.parse(userStr);
  }
  return null;
}

export function setUserInStorage(user: User): void {
  localStorage.setItem("user", JSON.stringify(user));
  if (user.token) {
    setAuthToken(user.token);
  }
}

export function removeUserFromStorage(): void {
  localStorage.removeItem("user");
  removeAuthToken();
}

