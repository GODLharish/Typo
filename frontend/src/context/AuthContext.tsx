import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { User, login, signup, getUserFromStorage, setUserInStorage, removeUserFromStorage } from "../services/authService.ts";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  loginUser: (username: string, password: string) => Promise<void>;
  signupUser: (displayName: string, email: string, username: string, password: string) => Promise<void>;
  logoutUser: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if user is stored in localStorage
    const storedUser = getUserFromStorage();
    if (storedUser) {
      setUser(storedUser);
    }
    setIsLoading(false);
  }, []);

  const loginUser = async (username: string, password: string) => {
    try {
      const userData = await login({ username, password });
      setUser(userData);
      setUserInStorage(userData);
    } catch (error) {
      throw error;
    }
  };

  const signupUser = async (displayName: string, email: string, username: string, password: string) => {
    try {
      const userData = await signup({ displayName, email, username, password });
      setUser(userData);
      setUserInStorage(userData);
    } catch (error) {
      throw error;
    }
  };

  const logoutUser = () => {
    setUser(null);
    removeUserFromStorage();
  };

  const value: AuthContextType = {
    user,
    isLoading,
    loginUser,
    signupUser,
    logoutUser,
    isAuthenticated: !!user
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

