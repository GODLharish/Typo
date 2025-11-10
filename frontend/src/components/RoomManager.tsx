import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext.tsx";
import { useRoom } from "../context/RoomContext.tsx";
import {
  createRoom,
  joinRoom,
  leaveRoom,
  getAllRooms,
  updateReadyStatus,
  startGame,
  Room
} from "../services/roomService.ts";
import {
  connectSocket,
  disconnectSocket,
  joinRoom as socketJoinRoom,
  leaveRoom as socketLeaveRoom,
  onRoomUpdate,
  offRoomUpdate,
  onGameStarted,
  offGameStarted,
  onGameFinished,
  offGameFinished
} from "../services/socketService.ts";
import RoomLeaderboard from "./RoomLeaderboard.tsx";
import "./RoomManager.css";

function RoomManager() {
  const { user } = useAuth();
  const { currentRoom, setCurrentRoom } = useRoom();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomCode, setRoomCode] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [maxPlayers, setMaxPlayers] = useState(4);

  useEffect(() => {
    if (!currentRoom) {
      fetchRooms();
      const interval = setInterval(fetchRooms, 5000); // Refresh every 5 seconds
      return () => clearInterval(interval);
    } else {
      // Connect socket and join room
      try {
        connectSocket();
        socketJoinRoom(currentRoom.roomCode);
      } catch (error) {
        console.error("Failed to connect socket:", error);
      }

      // Set up WebSocket listeners
      const handleRoomUpdate = (updatedRoom: Room) => {
        setCurrentRoom(updatedRoom);
      };

      const handleGameStarted = (room: Room) => {
        setCurrentRoom(room);
      };

      const handleGameFinished = (data: { leaderboard: any[]; top3: any[]; room: Room }) => {
        setCurrentRoom(data.room);
      };

      onRoomUpdate(handleRoomUpdate);
      onGameStarted(handleGameStarted);
      onGameFinished(handleGameFinished);

      return () => {
        offRoomUpdate(handleRoomUpdate);
        offGameStarted(handleGameStarted);
        offGameFinished(handleGameFinished);
        socketLeaveRoom(currentRoom.roomCode);
        disconnectSocket();
      };
    }
  }, [currentRoom?.roomCode]);

  const fetchRooms = async () => {
    try {
      const allRooms = await getAllRooms();
      setRooms(allRooms);
    } catch (err) {
      console.error("Failed to fetch rooms:", err);
    }
  };

  const handleCreateRoom = async () => {
    setIsLoading(true);
    setError("");
    try {
      const room = await createRoom({ maxPlayers });
      setCurrentRoom(room);
      setShowCreateRoom(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create room");
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinRoom = async (code: string) => {
    setIsLoading(true);
    setError("");
    try {
      const room = await joinRoom(code);
      setCurrentRoom(room);
      setRoomCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join room");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLeaveRoom = async () => {
    if (!currentRoom) return;
    setIsLoading(true);
    try {
      await leaveRoom(currentRoom.roomCode);
      setCurrentRoom(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to leave room");
      // Still clear the room on client side
      setCurrentRoom(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleReady = async () => {
    if (!currentRoom || !user) return;
    const player = currentRoom.players.find((p) => {
      const userId = typeof p.user === 'string' ? p.user : p.user._id || p.user;
      return userId === user._id || p.username === user.username;
    });
    if (!player) return;

    setIsLoading(true);
    try {
      const room = await updateReadyStatus(currentRoom.roomCode, !player.isReady);
      setCurrentRoom(room);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update ready status");
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartGame = async () => {
    if (!currentRoom) return;
    setIsLoading(true);
    try {
      const room = await startGame(currentRoom.roomCode);
      setCurrentRoom(room);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start game");
    } finally {
      setIsLoading(false);
    }
  };

  if (currentRoom) {
    const hostId = typeof currentRoom.host === 'string' ? currentRoom.host : (currentRoom.host as any)?._id || currentRoom.host;
    const player = currentRoom.players.find((p) => {
      const userId = typeof p.user === 'string' ? p.user : (p.user as any)?._id || p.user;
      return userId === user?._id || p.username === user?.username;
    });
    const isHost = hostId === user?._id;
    const allReady = currentRoom.players.every((p) => p.isReady);
    const canStart = isHost && allReady && currentRoom.players.length >= 2;
    const isGameActive = currentRoom.status === "playing" || currentRoom.status === "finished";

    return (
      <div className="room-container">
        <div className="room-card">
          <h2>Room: {currentRoom.roomCode}</h2>
          {error && <div className="error-message">{error}</div>}
          <div className="room-info">
            <p>Status: <span className={`status-${currentRoom.status}`}>{currentRoom.status}</span></p>
            <p>Players: {currentRoom.players.length}/{currentRoom.maxPlayers}</p>
          </div>
          
          {/* Real-time Leaderboard */}
          {isGameActive && (
            <RoomLeaderboard 
              roomCode={currentRoom.roomCode} 
              isGameActive={isGameActive}
            />
          )}

          <div className="players-list">
            <h3>Players</h3>
            {currentRoom.players.map((p, index) => {
              const playerId = typeof p.user === 'string' ? p.user : (p.user as any)?._id || p.user;
              const isPlayerHost = hostId === playerId;
              return (
                <div key={index} className="player-item">
                  <span>{p.displayName} ({p.username})</span>
                  {isPlayerHost && <span className="host-badge">Host</span>}
                  {currentRoom.status === "waiting" && (
                    <span className={p.isReady ? "ready-badge" : "not-ready-badge"}>
                      {p.isReady ? "Ready" : "Not Ready"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          <div className="room-actions">
            {player && currentRoom.status === "waiting" && (
              <button
                onClick={handleToggleReady}
                disabled={isLoading}
                className="ready-button"
              >
                {player.isReady ? "Not Ready" : "Ready"}
              </button>
            )}
            {canStart && (
              <button
                onClick={handleStartGame}
                disabled={isLoading}
                className="start-button"
              >
                Start Game
              </button>
            )}
            {currentRoom.status === "finished" && isHost && (
              <button
                onClick={() => {
                  // Reset room for new game
                  setCurrentRoom(null);
                }}
                className="start-button"
              >
                New Game
              </button>
            )}
            <button
              onClick={handleLeaveRoom}
              disabled={isLoading || currentRoom.status === "playing"}
              className="leave-button"
            >
              Leave Room
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="room-manager">
      <h2>Room Manager</h2>
      {error && <div className="error-message">{error}</div>}
      
      {showCreateRoom ? (
        <div className="create-room-form">
          <h3>Create Room</h3>
          <div className="form-group">
            <label>Max Players:</label>
            <input
              type="number"
              min="2"
              max="10"
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(parseInt(e.target.value))}
            />
          </div>
          <div className="form-actions">
            <button onClick={handleCreateRoom} disabled={isLoading}>
              Create Room
            </button>
            <button onClick={() => setShowCreateRoom(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <>
          <div className="join-room-form">
            <h3>Join Room by Code</h3>
            <input
              type="text"
              placeholder="Enter room code"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              maxLength={6}
            />
            <button
              onClick={() => handleJoinRoom(roomCode)}
              disabled={isLoading || !roomCode}
            >
              Join Room
            </button>
          </div>
          <button
            onClick={() => setShowCreateRoom(true)}
            className="create-room-button"
          >
            Create New Room
          </button>
          <div className="available-rooms">
            <h3>Available Rooms</h3>
            {rooms.length === 0 ? (
              <p>No available rooms</p>
            ) : (
              <div className="rooms-list">
                {rooms.map((room) => (
                  <div key={room._id} className="room-item">
                    <div>
                      <strong>{room.roomCode}</strong>
                      <span className="room-meta">
                        {room.players.length}/{room.maxPlayers} players
                      </span>
                    </div>
                    <button
                      onClick={() => handleJoinRoom(room.roomCode)}
                      disabled={isLoading || room.players.length >= room.maxPlayers}
                    >
                      Join
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default RoomManager;

