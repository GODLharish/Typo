import { useCallback, useEffect, useRef } from "react";
import { ReactNode, createContext, useContext, useState } from "react";
import { wordsGenerator } from "../utilities/wordsGenerator";
import { calculateWPM } from "../utilities/gameLogic";
import { saveScore } from "../services/scoreService";
import { updatePlayerScore } from "../services/roomService.ts";
import { useAuth } from "./AuthContext.tsx";

type GameContextProviderProps = {
  children: ReactNode;
  roomCode?: string | null;
};

// VALUES PROVIDED TO THE COMPONENTS
type GameContext = {
  currLetterIdx: number;
  currWordIdx: number;
  gameWords: string[];
  gameStarted: boolean;
  gameFinished: boolean;
  isLoading: boolean;
  startingTime: number;
  timer: number;
  wordsClassNames: string[];
  wordsDisplayTexts: string[];
  lettersClassNames: string[][];
  wpm: number;
  fetchWordsAndInitialize: () => void;
  startGame: () => void;
  stopGame: () => void;
};

export const GameContext = createContext({} as GameContext);

export function useGameContext() {
  return useContext(GameContext);
}

// PROVIDES CONTEXT TO COMPONENTS
export function GameContextProvider({ children, roomCode }: GameContextProviderProps) {
  const { user } = useAuth();
  const startingTime = 15; // seconds
  const numWords = 400;
  const difficulty = "easy";
  const scoreUpdateIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const [gameWords, setGameWords] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [timer, setTimer] = useState<number>(startingTime);
  const [gameStarted, setGameStarted] = useState<boolean>(false);
  const [gameFinished, setGameFinished] = useState<boolean>(false);
  const [currLetterIdx, setCurrLetterIdx] = useState<number>(0);
  const [currWordIdx, setCurrWordIdx] = useState<number>(0);
  const [lettersClassNames, setLettersClassNames] = useState<string[][]>([]);
  const [wordsDisplayTexts, setWordsDisplayTexts] = useState<string[]>([]);
  const [wordsClassNames, setWordsClassNames] = useState<string[]>([]);
  const [wpm, setWPM] = useState<number>(0);

  // Set/reset game to initial state values
  const fetchWordsAndInitialize = async () => {
    setIsLoading(true);
    try {
      const newWords = await wordsGenerator(numWords, difficulty);
      setGameWords(newWords);
      setWordsClassNames(new Array(newWords.length).fill("word"));
      setWordsDisplayTexts(newWords);
      setLettersClassNames(
        newWords.map((word) => new Array(word.length).fill("letter"))
      );

      setIsLoading(false);
      setTimer(startingTime);
      setGameStarted(false);
      setGameFinished(false);
      setCurrWordIdx(0);
      setCurrLetterIdx(0);
    } catch (error) {
      console.error("Error fetching words:", error);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWordsAndInitialize();
  }, []);

  const handleKeyPress = useCallback(
    (ev: KeyboardEvent) => {
      const key = ev.key;
      const ctrlPressed = ev.ctrlKey;
      const isLetter = key.length === 1 && key.match(/[a-z]/i);
      const isSpace = key === " ";
      const isBackspace = key === "Backspace";

      if (gameFinished) {
        return;
      } else if (!gameStarted && isLetter) {
        startGame();
      }

      if (isLetter) {
        handleLetterKey(key);
      } else if (isSpace) {
        handleSpacebarKey();
      } else if (isBackspace) {
        handleBackspaceKey(ctrlPressed);
      }
    },
    [gameFinished, gameStarted, currWordIdx, currLetterIdx, gameWords]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyPress);
    return () => {
      document.removeEventListener("keydown", handleKeyPress);
    };
  }, [handleKeyPress]);

  // Update score in room during game
  const updateRoomScore = useCallback(async (score: number) => {
    if (roomCode && user?._id && gameStarted) {
      try {
        await updatePlayerScore(roomCode, Math.max(0, Math.round(score)));
      } catch (error) {
        console.error("Failed to update room score:", error);
      }
    }
  }, [roomCode, user?._id, gameStarted]);

  const stopGame = useCallback(async () => {
    // Clear score update interval
    if (scoreUpdateIntervalRef.current) {
      clearInterval(scoreUpdateIntervalRef.current);
      scoreUpdateIntervalRef.current = null;
    }

    const score = calculateWPM(currWordIdx, wordsClassNames, startingTime);
    setWPM(score);
    setGameFinished(true);
    
    if (user?._id) {
      await saveScore(user._id, score);
    }

    // Update final score in room
    if (roomCode) {
      try {
        await updatePlayerScore(roomCode, Math.max(0, Math.round(score)));
      } catch (error) {
        console.error("Failed to update final score:", error);
      }
    }
  }, [currWordIdx, wordsClassNames, startingTime, user?._id, roomCode]);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (gameStarted && !gameFinished) {
      if (timer > 0) {
        interval = setInterval(() => {
          setTimer((prevTimer) => {
            if (prevTimer <= 1) {
              stopGame();
              return 0;
            }
            return prevTimer - 1;
          });
        }, 1000);

        // Update score every 1 second during game for real-time updates
        if (roomCode) {
          scoreUpdateIntervalRef.current = setInterval(() => {
            const elapsedTime = startingTime - timer;
            if (elapsedTime > 0 && timer > 0) {
              // Calculate approximate WPM based on current progress
              const elapsedMinutes = elapsedTime / 60;
              let correctWords = 0;
              for (let wordIdx = 0; wordIdx < currWordIdx; wordIdx++) {
                if (wordsClassNames[wordIdx] !== "word incorrect") {
                  correctWords++;
                }
              }
              const approximateWPM = elapsedMinutes > 0 ? correctWords / elapsedMinutes : 0;
              updateRoomScore(approximateWPM);
            }
          }, 1000);
        }
      }
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
      if (scoreUpdateIntervalRef.current) {
        clearInterval(scoreUpdateIntervalRef.current);
        scoreUpdateIntervalRef.current = null;
      }
    };
  }, [gameStarted, gameFinished, timer, roomCode, currWordIdx, wordsClassNames, startingTime, updateRoomScore, stopGame]);

  const checkAndUpdateWordClassNames = () => {
    let isWordCorrect = true;

    for (let i = 0; i < lettersClassNames[currWordIdx].length; i++) {
      if (lettersClassNames[currWordIdx][i] !== "letter correct") {
        isWordCorrect = false;
        break;
      }
    }

    const newWordsClassNames = [...wordsClassNames];
    newWordsClassNames[currWordIdx] = isWordCorrect ? "word" : "word incorrect";
    setWordsClassNames(newWordsClassNames);
  };

  const handleLetterKey = (key: string) => {
    const currWord = gameWords[currWordIdx];
    let newLettersClassNames = [...lettersClassNames];
    let newDisplayTexts = [...wordsDisplayTexts];

    if (key === currWord[currLetterIdx]) {
      newLettersClassNames[currWordIdx][currLetterIdx] = "letter correct";
    } else if (currLetterIdx >= currWord.length) {
      newDisplayTexts[currWordIdx] = newDisplayTexts[currWordIdx] + key;
      newLettersClassNames[currWordIdx].push("letter incorrect extra");
    } else {
      newLettersClassNames[currWordIdx][currLetterIdx] = "letter incorrect";
    }

    setWordsDisplayTexts(newDisplayTexts);
    setLettersClassNames(newLettersClassNames);
    setCurrLetterIdx((prevIdx) => prevIdx + 1);
  };

  const handleSpacebarKey = () => {
    if (currLetterIdx == 0) {
      return;
    }

    const currWord = gameWords[currWordIdx];
    let newLettersClassNames = [...lettersClassNames];

    if (currLetterIdx < currWord.length) {
      for (let i = currLetterIdx; i < currWord.length; i++) {
        newLettersClassNames[currWordIdx][i] = "letter incorrect";
      }
    }

    setLettersClassNames(newLettersClassNames);
    checkAndUpdateWordClassNames();
    setCurrWordIdx(currWordIdx + 1);
    setCurrLetterIdx(0);
  };

  const handleBackspaceKey = (ctrlPressed: boolean) => {
    if (currLetterIdx == 0) {
      return;
    }

    const currWord = gameWords[currWordIdx];
    const currDisplayTextLength = wordsDisplayTexts[currWordIdx].length;
    let newLettersClassNames = [...lettersClassNames];
    let newDisplayTexts = [...wordsDisplayTexts];
    let newLetterIdx = currLetterIdx;

    if (ctrlPressed) {
      // Reset current word and move to first letter index
      newDisplayTexts[currWordIdx] = currWord;
      newLettersClassNames[currWordIdx] = new Array(currWord.length).fill(
        "letter"
      );
      newLetterIdx = 0;
    } else if (currDisplayTextLength != currWord.length) {
      newDisplayTexts[currWordIdx] = newDisplayTexts[currWordIdx].substring(
        0,
        currDisplayTextLength - 1
      );
      newLettersClassNames[currWordIdx].pop();
      newLetterIdx -= 1;
    } else {
      newLettersClassNames[currWordIdx][currLetterIdx - 1] = "letter";
      newLetterIdx -= 1;
    }

    setWordsDisplayTexts(newDisplayTexts);
    setLettersClassNames(newLettersClassNames);
    setCurrLetterIdx(newLetterIdx);
  };

  const startGame = () => {
    setGameStarted(true);
    setGameFinished(false);
    setTimer(startingTime);
  };

  return (
    <GameContext.Provider
      value={{
        currLetterIdx,
        currWordIdx,
        gameWords,
        gameStarted,
        gameFinished,
        isLoading,
        startingTime,
        timer,
        wordsClassNames,
        lettersClassNames,
        wordsDisplayTexts,
        wpm,
        fetchWordsAndInitialize,
        startGame,
        stopGame
      }}>
      {children}
    </GameContext.Provider>
  );
}

export default GameContext;
