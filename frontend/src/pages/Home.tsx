import Logo from "../components/Logo.tsx";
import Info from "../components/Info.tsx";
import WordBox from "../components/WordBox.tsx";
import "../style.css";
import { GameContextProvider } from "../context/GameContext.tsx";
import { RoomProvider, useRoom } from "../context/RoomContext.tsx";
import { NewGameButton } from "../components/NewGameButton.tsx";
import Leaderboard from "../components/Leaderboard.tsx";
import SocialMedia from "../components/SocialMedia.tsx";
import RoomManager from "../components/RoomManager.tsx";
import LogoutButton from "../components/LogoutButton.tsx";

function HomeContent() {
  const { currentRoom } = useRoom();
  
  return (
    <GameContextProvider roomCode={currentRoom?.roomCode || null}>
      <div className="main-container">
        <LogoutButton />
        <RoomManager />
        <div className="game-container">
          <div className="game">
            <Logo />
            <div className="flex-container">
              <Info />
              <NewGameButton />
            </div>
            <WordBox />
          </div>
          <Leaderboard />
        </div>
        <SocialMedia />
      </div>
    </GameContextProvider>
  );
}

function Home() {
  return (
    <RoomProvider>
      <HomeContent />
    </RoomProvider>
  );
}

export default Home;
