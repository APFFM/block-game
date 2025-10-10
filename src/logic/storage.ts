export interface HighScoreEntry {
  score: number;
  lines: number;
  level: number;
  achievedAt: string;
  mode: "classic" | "daily" | "zen";
}

export interface SettingsState {
  sound: number;
  ghostPiece: boolean;
  theme: string;
  zenMode: boolean;
  reducedMotion: boolean;
  showShadowTrail: boolean;
}

export interface PersistedAnalytics {
  gamesPlayed: number;
  bestLines: number;
  totalTetrises: number;
  dailySeeds: string[];
}

export interface PersistedData {
  highScores: HighScoreEntry[];
  settings: SettingsState;
  achievements: string[];
  analytics: PersistedAnalytics;
  lastSeed?: string;
  tutorialSeen: boolean;
  unlockedThemes: string[];
}

const STORAGE_KEY = "block-game-state";

const defaultSettings: SettingsState = {
  sound: 0.7,
  ghostPiece: true,
  theme: "neo",
  zenMode: false,
  reducedMotion: false,
  showShadowTrail: false
};

const defaultAnalytics: PersistedAnalytics = {
  gamesPlayed: 0,
  bestLines: 0,
  totalTetrises: 0,
  dailySeeds: []
};

const defaultState: PersistedData = {
  highScores: [],
  settings: defaultSettings,
  achievements: [],
  analytics: defaultAnalytics,
  lastSeed: undefined,
  tutorialSeen: false,
  unlockedThemes: ["neo"]
};

export const loadPersistedState = (): PersistedData => {
  try {
    if (typeof window === "undefined") {
      return defaultState;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return defaultState;
    }
    const parsed = JSON.parse(raw) as Partial<PersistedData>;
    return {
      ...defaultState,
      ...parsed,
      settings: { ...defaultSettings, ...(parsed.settings ?? {}) },
      analytics: { ...defaultAnalytics, ...(parsed.analytics ?? {}) },
      highScores: parsed.highScores ?? [],
      unlockedThemes: parsed.unlockedThemes ?? ["neo"]
    };
  } catch (error) {
    console.warn("Failed to parse persisted state", error);
    return defaultState;
  }
};

export const savePersistedState = (state: PersistedData) => {
  try {
    if (typeof window === "undefined") {
      return;
    }
    const serializable = {
      ...state,
      highScores: state.highScores.slice(0, 15),
      unlockedThemes: Array.from(new Set(state.unlockedThemes))
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
  } catch (error) {
    console.warn("Failed to persist state", error);
  }
};

export const upsertHighScore = (
  scores: HighScoreEntry[],
  entry: HighScoreEntry
): HighScoreEntry[] => {
  return [...scores, entry]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
};

export const markAchievement = (list: string[], id: string): string[] => {
  return list.includes(id) ? list : [...list, id];
};

export const unlockTheme = (themes: string[], id: string): string[] => {
  return themes.includes(id) ? themes : [...themes, id];
};
