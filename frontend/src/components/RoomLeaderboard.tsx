import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext.tsx";
import {
  joinRoom,
  onScoreUpdate,
  offScoreUpdate,
  onGameFinished,
  offGameFinished
} from "../services/socketService.ts";
import "./RoomLeaderboard.css";

interface LeaderboardEntry {
  userId: string;
  username: string;
  displayName: string;
  score: number;
}

interface RoomLeaderboardProps {
  roomCode: string;
  isGameActive: boolean;
}

function RoomLeaderboard({ roomCode, isGameActive }: RoomLeaderboardProps) {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [top3, setTop3] = useState<LeaderboardEntry[]>([]);
  const [gameFinished, setGameFinished] = useState(false);

  useEffect(() => {
    if (!roomCode || !isGameActive) return;

    // Socket is already connected by RoomManager, just join the room
    try {
      joinRoom(roomCode);
    } catch (error) {
      console.error("Failed to join room via socket:", error);
    }

    // Set up score update listener
    const handleScoreUpdate = (updatedLeaderboard: LeaderboardEntry[]) => {
      setLeaderboard(updatedLeaderboard);
      setTop3(updatedLeaderboard.slice(0, 3));
    };

    // Set up game finished listener
    const handleGameFinished = (data: {
      leaderboard: LeaderboardEntry[];
      top3: LeaderboardEntry[];
      room: any;
    }) => {
      setLeaderboard(data.leaderboard);
      setTop3(data.top3);
      setGameFinished(true);
    };

    onScoreUpdate(handleScoreUpdate);
    onGameFinished(handleGameFinished);

    return () => {
      offScoreUpdate(handleScoreUpdate);
      offGameFinished(handleGameFinished);
    };
  }, [roomCode, isGameActive]);

  if (!isGameActive && !gameFinished) {
    return null;
  }

  return (
    <div className="room-leaderboard-container">
      <h3 className="leaderboard-title">
        {gameFinished ? "🏆 Final Results - Top 3 🏆" : "📊 Live Leaderboard"}
      </h3>
      <div className="leaderboard-content">
        {top3.length > 0 ? (
          <div className="top3-leaderboard">
            {top3.map((player, index) => {
              const isCurrentUser = user?._id === player.userId;
              const medal = index === 0 ? "🥇" : index === 1 ? "🥈" : "🥉";
              
              return (
                <div
                  key={player.userId}
                  className={`leaderboard-item ${index === 0 ? "first" : index === 1 ? "second" : "third"} ${isCurrentUser ? "current-user" : ""}`}
                >
                  <div className="leaderboard-rank">
                    <span className="medal">{medal}</span>
                    <span className="rank-number">#{index + 1}</span>
                  </div>
                  <div className="leaderboard-player">
                    <span className="player-name">{player.displayName}</span>
                    <span className="player-username">@{player.username}</span>
                  </div>
                  <div className="leaderboard-score">
                    <span className="score-value">{player.score}</span>
                    <span className="score-label">WPM</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="no-scores">No scores yet</div>
        )}
        
        {leaderboard.length > 3 && (
          <div className="full-leaderboard">
            <h4>All Players</h4>
            {leaderboard.slice(3).map((player, index) => {
              const isCurrentUser = user?._id === player.userId;
              return (
                <div
                  key={player.userId}
                  className={`leaderboard-item ${isCurrentUser ? "current-user" : ""}`}
                >
                  <span className="rank-number">#{index + 4}</span>
                  <span className="player-name">{player.displayName}</span>
                  <span className="leaderboard-score">{player.score} WPM</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default RoomLeaderboard;

