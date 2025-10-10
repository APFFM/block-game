import { useCallback, useEffect, useRef, useState } from "react";
import { ActivePiece, PieceType, createActivePiece } from "../logic/pieces";
import {
  Board,
  createBoard,
  lockPieceIntoBoard,
  clearCompletedLines,
  collides,
  getBottomOffset,
  pieceTouchesGround,
  detectTSpin
} from "../logic/board";
import { PieceBag, seedFromISODate } from "../logic/bag";
import {
  calculateDropScore,
  calculateLineClearScore,
  detectComboAchievement,
  detectNoHoldAchievement,
  detectTetrisAchievement,
  levelForLines
} from "../logic/score";
import {
  HighScoreEntry,
  PersistedData,
  loadPersistedState,
  savePersistedState,
  markAchievement,
  unlockTheme,
  upsertHighScore
} from "../logic/storage";
import { soundscape } from "../logic/audio";
import { THEMES, availableThemes, isThemeUnlocked } from "../logic/themes";
import { rotatePiece } from "../logic/rotate";
import { InputAction } from "./useInput";

const LOCK_DELAY = 500;
const SOFT_DROP_INTERVAL = 60;

export type GamePhase = "title" | "playing" | "paused" | "gameover";
export type GameMode = "classic" | "daily" | "zen";

export interface GameSnapshot {
  board: Board;
  active: ActivePiece | null;
  ghost: ActivePiece | null;
  hold: PieceType | null;
  queue: PieceType[];
  score: number;
  level: number;
  lines: number;
  combo: number;
  backToBack: boolean;
  clearingLines: number[];
  achievements: string[];
  newAchievement?: { name: string; description: string } | null;
  settings: PersistedData["settings"];
  highScore: number;
  stats: PersistedData["analytics"];
  unlockedThemes: string[];
  activeTheme: string;
  dailySeed: string | null;
  tutorialSeen: boolean;
  mode: GameMode;
  achievementsUnlocked: string[];
  softDropActive: boolean;
}

export interface GameOverSummary {
  score: number;
  lines: number;
  level: number;
  timeSeconds: number;
  achievements: string[];
  mode: GameMode;
}

const initialSnapshot: GameSnapshot = {
  board: createBoard(),
  active: null,
  ghost: null,
  hold: null,
  queue: [],
  score: 0,
  level: 1,
  lines: 0,
  combo: 0,
  backToBack: false,
  clearingLines: [],
  achievements: [],
  settings: loadPersistedState().settings,
  highScore: 0,
  stats: loadPersistedState().analytics,
  unlockedThemes: ["neo"],
  activeTheme: "neo",
  dailySeed: null,
  tutorialSeen: loadPersistedState().tutorialSeen,
  mode: "classic",
  achievementsUnlocked: [],
  softDropActive: false
};

const dropIntervalForLevel = (level: number, mode: GameMode) => {
  const base = Math.max(60, 1000 - (level - 1) * 75);
  if (mode === "zen") {
    return base * 2;
  }
  return base;
};

const clonePiece = (piece: ActivePiece | null): ActivePiece | null =>
  piece ? { type: piece.type, rotation: piece.rotation, position: { ...piece.position } } : null;

interface UseGameEngineResult {
  phase: GamePhase;
  snapshot: GameSnapshot;
  tick: (delta: number) => void;
  running: boolean;
  startGame: (mode: GameMode) => void;
  pauseGame: () => void;
  resumeGame: () => void;
  restartGame: () => void;
  handleInput: (action: InputAction) => void;
  dismissTutorial: () => void;
  toggleSetting: (key: "ghostPiece" | "showShadowTrail" | "zenMode") => void;
  updateVolume: (value: number) => void;
  cycleTheme: () => void;
  markFocus: (focused: boolean) => void;
  summary: GameOverSummary | null;
  focusLost: boolean;
  goToTitle: () => void;
}

export const useGameEngine = (): UseGameEngineResult => {
  const persisted = useRef<PersistedData>(loadPersistedState());
  const [snapshot, setSnapshot] = useState<GameSnapshot>(() => {
    const state = loadPersistedState();
    soundscape.setVolume(state.settings.sound);
    return {
      ...initialSnapshot,
      settings: state.settings,
      highScore: state.highScores[0]?.score ?? 0,
      stats: state.analytics,
      unlockedThemes: state.unlockedThemes,
      achievements: state.achievements,
      tutorialSeen: state.tutorialSeen,
      activeTheme: state.settings.theme
    };
  });
  const [phase, setPhase] = useState<GamePhase>("title");
  const [summary, setSummary] = useState<GameOverSummary | null>(null);
  const [focusLost, setFocusLost] = useState(false);

  const boardRef = useRef<Board>(createBoard());
  const activeRef = useRef<ActivePiece | null>(null);
  const ghostRef = useRef<ActivePiece | null>(null);
  const holdRef = useRef<PieceType | null>(null);
  const canHoldRef = useRef(true);
  const queueRef = useRef<PieceType[]>([]);
  const bagRef = useRef(new PieceBag());
  const scoreRef = useRef(0);
  const levelRef = useRef(1);
  const linesRef = useRef(0);
  const comboRef = useRef(0);
  const backToBackRef = useRef(false);
  const clearingRef = useRef<number[]>([]);
  const clearFlashRef = useRef(0);
  const lockTimerRef = useRef(0);
  const gravityRef = useRef(0);
  const softDropTimerRef = useRef(0);
  const lastRotationRef = useRef(false);
  const elapsedRef = useRef(0);
  const modeRef = useRef<GameMode>("classic");
  const tetrisesRef = useRef(0);
  const holdUsageRef = useRef(0);
  const totalDailyClearsRef = useRef(0);
  const achievementsThisRunRef = useRef<string[]>([]);

  const [running, setRunning] = useState(false);

  const syncSnapshot = useCallback(() => {
    setSnapshot((prev: GameSnapshot) => ({
      ...prev,
      board: boardRef.current,
      active: clonePiece(activeRef.current),
      ghost: clonePiece(ghostRef.current),
      hold: holdRef.current,
      queue: queueRef.current.slice(0, 5),
      score: scoreRef.current,
      level: levelRef.current,
      lines: linesRef.current,
      combo: comboRef.current,
      backToBack: backToBackRef.current,
      clearingLines: clearingRef.current,
      achievements: persisted.current.achievements,
      highScore: persisted.current.highScores[0]?.score ?? prev.highScore,
      stats: persisted.current.analytics,
      unlockedThemes: persisted.current.unlockedThemes,
      settings: persisted.current.settings,
      activeTheme: persisted.current.settings.theme,
      dailySeed: persisted.current.lastSeed ?? null,
      tutorialSeen: persisted.current.tutorialSeen,
      mode: modeRef.current,
      achievementsUnlocked: achievementsThisRunRef.current.slice(),
      softDropActive: softDropTimerRef.current > 0
    }));
  }, []);

  const updateGhostPiece = useCallback(() => {
    const active = activeRef.current;
    if (!active || !persisted.current.settings.ghostPiece) {
      ghostRef.current = null;
      return;
    }
    const drop = getBottomOffset(boardRef.current, active);
    ghostRef.current = {
      ...active,
      position: { x: active.position.x, y: active.position.y + drop }
    };
  }, []);

  const enqueuePiece = useCallback(() => {
    queueRef.current.push(bagRef.current.draw());
  }, []);

  const ensureQueue = useCallback(() => {
    while (queueRef.current.length < 5) {
      enqueuePiece();
    }
  }, [enqueuePiece]);

  const spawnNextPiece = useCallback(() => {
    ensureQueue();
    const nextType = queueRef.current.shift();
    if (!nextType) {
      return false;
    }
    const piece = createActivePiece(nextType);
    activeRef.current = piece;
    canHoldRef.current = true;
    lastRotationRef.current = false;
    updateGhostPiece();
    if (collides({ board: boardRef.current, piece, offset: { x: 0, y: 0 } })) {
      if (modeRef.current === "zen") {
        boardRef.current = createBoard();
        scoreRef.current = 0;
        linesRef.current = 0;
        levelRef.current = 1;
        comboRef.current = 0;
        backToBackRef.current = false;
        return true;
      }
      return false;
    }
    return true;
  }, [ensureQueue, updateGhostPiece]);

  const startRound = useCallback(
    (mode: GameMode) => {
      modeRef.current = mode;
      boardRef.current = createBoard();
      holdRef.current = null;
      queueRef.current = [];
      bagRef.current = new PieceBag();
      persisted.current.settings.zenMode = mode === "zen";

      if (mode === "daily") {
        const iso = new Date().toISOString().slice(0, 10);
        const seed = seedFromISODate(iso);
        bagRef.current = new PieceBag({ seed });
        persisted.current.lastSeed = iso;
      }
      ensureQueue();
      scoreRef.current = 0;
      levelRef.current = 1;
      linesRef.current = 0;
      comboRef.current = 0;
      backToBackRef.current = false;
      clearingRef.current = [];
      lockTimerRef.current = 0;
      gravityRef.current = 0;
      elapsedRef.current = 0;
      tetrisesRef.current = 0;
      holdUsageRef.current = 0;
      achievementsThisRunRef.current = [];
      spawnNextPiece();
      syncSnapshot();
    },
    [ensureQueue, spawnNextPiece, syncSnapshot]
  );

  const lockActivePiece = useCallback(() => {
    if (!activeRef.current) {
      return;
    }
    const lockedBoard = lockPieceIntoBoard(
      boardRef.current,
      activeRef.current,
      performance.now()
    );

    const tSpin = detectTSpin({
      board: lockedBoard,
      piece: activeRef.current,
      lastMoveWasRotation: lastRotationRef.current
    });

  const { board, clearedLines } = clearCompletedLines(lockedBoard);
    boardRef.current = board;
    clearingRef.current = clearedLines;
  clearFlashRef.current = clearedLines.length ? 180 : 0;

  const linesCleared = clearedLines.length as 0 | 1 | 2 | 3 | 4;
  const { score, backToBack, combo } = calculateLineClearScore(linesCleared, {
      level: levelRef.current,
      combo: comboRef.current,
      backToBack: backToBackRef.current,
      tSpin,
      miniTSpin: false
    });

  if (linesCleared > 0) {
      soundscape.play(linesCleared === 4 ? "tetris" : "line");
      scoreRef.current += score;
      comboRef.current = combo;
      backToBackRef.current = backToBack;
      linesRef.current += linesCleared;
      levelRef.current = levelForLines(linesRef.current);
      if (linesCleared === 4) {
        tetrisesRef.current += 1;
      }
      const comboAchievement = detectComboAchievement(combo - 1);
      const tetrisAchievement = detectTetrisAchievement(linesCleared, tetrisesRef.current);
      const noHoldAchievement = detectNoHoldAchievement(
        holdUsageRef.current,
        linesCleared,
        linesRef.current
      );

      [comboAchievement, tetrisAchievement, noHoldAchievement]
        .filter(Boolean)
        .forEach((achievement) => {
          if (!achievement) return;
          const id = achievement.name;
          persisted.current.achievements = markAchievement(
            persisted.current.achievements,
            id
          );
          achievementsThisRunRef.current = markAchievement(
            achievementsThisRunRef.current,
            id
          );
          soundscape.play("achievement");
        });

      if (
        linesRef.current >= 50 &&
        isThemeUnlocked(
          THEMES[1],
          {
            lines: linesRef.current,
            tetrises: tetrisesRef.current,
            dailyClears: totalDailyClearsRef.current
          },
          persisted.current.unlockedThemes
        )
      ) {
        persisted.current.unlockedThemes = unlockTheme(
          persisted.current.unlockedThemes,
          "aurora"
        );
      }

      if (
        modeRef.current === "daily" &&
        isThemeUnlocked(
          THEMES[2],
          {
            lines: linesRef.current,
            tetrises: tetrisesRef.current,
            dailyClears: totalDailyClearsRef.current
          },
          persisted.current.unlockedThemes
        )
      ) {
        persisted.current.unlockedThemes = unlockTheme(
          persisted.current.unlockedThemes,
          "zen"
        );
      }
    } else {
      comboRef.current = 0;
      backToBackRef.current = false;
    }

    activeRef.current = null;
    lockTimerRef.current = 0;
    lastRotationRef.current = false;
    updateGhostPiece();
  }, [updateGhostPiece]);

  const endGame = useCallback(() => {
    setRunning(false);
    setPhase("gameover");
    const summaryPayload: GameOverSummary = {
      score: scoreRef.current,
      lines: linesRef.current,
      level: levelRef.current,
      timeSeconds: Math.floor(elapsedRef.current / 1000),
      achievements: achievementsThisRunRef.current.slice(),
      mode: modeRef.current
    };
    setSummary(summaryPayload);

    if (modeRef.current === "daily") {
      totalDailyClearsRef.current += 1;
    }

    const entry: HighScoreEntry = {
      score: scoreRef.current,
      lines: linesRef.current,
      level: levelRef.current,
      achievedAt: new Date().toISOString(),
      mode: modeRef.current
    };

    persisted.current.highScores = upsertHighScore(
      persisted.current.highScores,
      entry
    );

    persisted.current.analytics = {
      ...persisted.current.analytics,
      gamesPlayed: persisted.current.analytics.gamesPlayed + 1,
      bestLines: Math.max(persisted.current.analytics.bestLines, linesRef.current),
      totalTetrises: persisted.current.analytics.totalTetrises + tetrisesRef.current,
      dailySeeds: Array.from(
        new Set(
          persisted.current.analytics.dailySeeds.concat(
            persisted.current.lastSeed && modeRef.current === "daily"
              ? [persisted.current.lastSeed]
              : []
          )
        )
      )
    };

    savePersistedState(persisted.current);
    syncSnapshot();
  }, [syncSnapshot]);

  const attemptMove = useCallback(
    (deltaX: number, deltaY: number): boolean => {
      if (!activeRef.current) {
        return false;
      }
      const nextPiece: ActivePiece = {
        ...activeRef.current,
        position: {
          x: activeRef.current.position.x + deltaX,
          y: activeRef.current.position.y + deltaY
        }
      };
      if (collides({ board: boardRef.current, piece: nextPiece, offset: { x: 0, y: 0 } })) {
        return false;
      }
      activeRef.current = nextPiece;
      updateGhostPiece();
      gravityRef.current = 0;
      if (deltaY !== 0) {
        softDropTimerRef.current = 0;
      }
      return true;
    },
    [updateGhostPiece]
  );

  const handleInput = useCallback(
    (action: InputAction) => {
      if (phase !== "playing") {
        if (action === "restart") {
          startRound(modeRef.current);
          setPhase("playing");
          setRunning(true);
        }
        return;
      }

      switch (action) {
        case "left":
          if (attemptMove(-1, 0)) {
            soundscape.play("move");
          }
          break;
        case "right":
          if (attemptMove(1, 0)) {
            soundscape.play("move");
          }
          break;
        case "soft-drop": {
          if (attemptMove(0, 1)) {
            scoreRef.current += calculateDropScore(1, "soft");
            soundscape.play("move");
            softDropTimerRef.current = SOFT_DROP_INTERVAL;
          }
          break;
        }
        case "hard-drop": {
          if (!activeRef.current) {
            break;
          }
          const drop = getBottomOffset(boardRef.current, activeRef.current);
          if (drop > 0) {
            activeRef.current = {
              ...activeRef.current,
              position: {
                x: activeRef.current.position.x,
                y: activeRef.current.position.y + drop
              }
            };
            scoreRef.current += calculateDropScore(drop, "hard");
            soundscape.play("drop");
          }
          lockActivePiece();
          if (!spawnNextPiece()) {
            endGame();
          }
          break;
        }
        case "rotate-cw":
        case "rotate-ccw": {
          if (!activeRef.current) {
            break;
          }
          const { succeeded, piece } = rotatePiece(
            boardRef.current,
            activeRef.current,
            action === "rotate-cw" ? "cw" : "ccw"
          );
          if (succeeded) {
            activeRef.current = piece;
            lastRotationRef.current = true;
            updateGhostPiece();
            soundscape.play("rotate");
          }
          break;
        }
        case "hold": {
          if (!canHoldRef.current || !activeRef.current) {
            break;
          }
          const currentType = activeRef.current.type;
          if (holdRef.current) {
            activeRef.current = createActivePiece(holdRef.current);
            holdRef.current = currentType;
            holdUsageRef.current += 1;
          } else {
            holdRef.current = currentType;
            if (!spawnNextPiece()) {
              endGame();
              return;
            }
          }
          canHoldRef.current = false;
          updateGhostPiece();
          break;
        }
        case "pause":
          setPhase("paused");
          setRunning(false);
          soundscape.play("pause");
          break;
        case "restart":
          startRound(modeRef.current);
          break;
        default:
          break;
      }
      syncSnapshot();
    },
    [attemptMove, endGame, lockActivePiece, phase, spawnNextPiece, startRound, syncSnapshot, updateGhostPiece]
  );

  const tick = useCallback(
    (delta: number) => {
      if (!running || phase !== "playing") {
        return;
      }
      elapsedRef.current += delta;
      gravityRef.current += delta;
      if (softDropTimerRef.current > 0) {
        softDropTimerRef.current -= delta;
      }
      const active = activeRef.current;
      if (!active) {
        if (!spawnNextPiece()) {
          endGame();
        }
        syncSnapshot();
        return;
      }

      const interval = dropIntervalForLevel(levelRef.current, modeRef.current);
      if (gravityRef.current >= interval) {
        if (!attemptMove(0, 1)) {
          lockTimerRef.current += gravityRef.current;
          if (lockTimerRef.current >= LOCK_DELAY) {
            lockActivePiece();
            if (!spawnNextPiece()) {
              endGame();
            }
          }
        } else {
          gravityRef.current = 0;
          lockTimerRef.current = 0;
        }
      }

      if (pieceTouchesGround(boardRef.current, activeRef.current!)) {
        lockTimerRef.current += delta;
        if (lockTimerRef.current >= LOCK_DELAY) {
          lockActivePiece();
          if (!spawnNextPiece()) {
            endGame();
          }
        }
      } else {
        lockTimerRef.current = 0;
      }

      if (activeRef.current && activeRef.current.position.y <= -2) {
        // Prevent pieces from floating above visible area after long rotations.
        activeRef.current = {
          ...activeRef.current,
          position: {
            x: activeRef.current.position.x,
            y: Math.min(activeRef.current.position.y, 0)
          }
        };
      }

      updateGhostPiece();
      if (clearFlashRef.current > 0) {
        clearFlashRef.current -= delta;
        if (clearFlashRef.current <= 0) {
          clearingRef.current = [];
        }
      }
      syncSnapshot();
    },
    [attemptMove, endGame, lockActivePiece, phase, running, spawnNextPiece, syncSnapshot, updateGhostPiece]
  );

  const startGame = useCallback(
    (mode: GameMode) => {
      startRound(mode);
      setPhase("playing");
      setRunning(true);
      setSummary(null);
      if (mode === "zen") {
        soundscape.play("theme");
      }
      persisted.current.analytics = {
        ...persisted.current.analytics,
        gamesPlayed: persisted.current.analytics.gamesPlayed
      };
      syncSnapshot();
    },
    [startRound, syncSnapshot]
  );

  const pauseGame = useCallback(() => {
    setPhase("paused");
    setRunning(false);
    soundscape.play("pause");
  }, []);

  const resumeGame = useCallback(() => {
    setPhase("playing");
    setRunning(true);
  }, []);

  const restartGame = useCallback(() => {
    startRound(modeRef.current);
    setPhase("playing");
    setRunning(true);
    setSummary(null);
  }, [startRound]);

  const goToTitle = useCallback(() => {
    setPhase("title");
    setRunning(false);
    setSummary(null);
    syncSnapshot();
  }, [syncSnapshot]);

  const toggleSetting = useCallback((key: "ghostPiece" | "showShadowTrail" | "zenMode") => {
    persisted.current.settings = {
      ...persisted.current.settings,
      [key]: !persisted.current.settings[key]
    };
    if (key === "ghostPiece") {
      updateGhostPiece();
    }
    savePersistedState(persisted.current);
    syncSnapshot();
  }, [syncSnapshot, updateGhostPiece]);

  const updateVolume = useCallback((value: number) => {
    const volume = Math.min(1, Math.max(0, value));
    persisted.current.settings = {
      ...persisted.current.settings,
      sound: volume
    };
    soundscape.setVolume(volume);
    savePersistedState(persisted.current);
    syncSnapshot();
  }, [syncSnapshot]);

  const cycleTheme = useCallback(() => {
    const unlocked = availableThemes(persisted.current.unlockedThemes);
    const currentIndex = unlocked.findIndex(
      (theme) => theme.id === persisted.current.settings.theme
    );
    const next = unlocked[(currentIndex + 1) % unlocked.length];
    persisted.current.settings = {
      ...persisted.current.settings,
      theme: next.id
    };
    soundscape.play("theme");
    savePersistedState(persisted.current);
    syncSnapshot();
  }, [syncSnapshot]);

  const dismissTutorial = useCallback(() => {
    persisted.current.tutorialSeen = true;
    savePersistedState(persisted.current);
    syncSnapshot();
  }, [syncSnapshot]);

  const markFocus = useCallback((focused: boolean) => {
    setFocusLost(!focused);
    if (!focused && phase === "playing") {
      pauseGame();
    }
  }, [pauseGame, phase]);

  useEffect(() => {
    const onBlur = () => markFocus(false);
    const onFocus = () => markFocus(true);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return () => {
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, [markFocus]);

  useEffect(() => {
    persisted.current.settings.reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    syncSnapshot();
  }, [syncSnapshot]);

  useEffect(() => {
    const state = persisted.current;
    soundscape.setVolume(state.settings.sound);
  }, []);

  return {
    phase,
    snapshot,
    tick,
    running,
    startGame,
    pauseGame,
    resumeGame,
    restartGame,
    handleInput,
    dismissTutorial,
    toggleSetting,
    updateVolume,
    cycleTheme,
    markFocus,
    summary,
    focusLost,
    goToTitle
  };
};
