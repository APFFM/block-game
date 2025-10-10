import { PieceType } from "./pieces";

export interface ThemeDefinition {
  id: string;
  name: string;
  description: string;
  unlockRequirement?: {
    type: "lines" | "tetrises" | "daily";
    value: number;
  };
  palette: Record<PieceType | "ghost" | "grid" | "background", string>;
}

export const THEMES: ThemeDefinition[] = [
  {
    id: "neo",
    name: "Neo Neon",
    description: "Default glow with vibrant cyan and magenta",
    palette: {
      I: "#22d3ee",
      O: "#facc15",
      T: "#a855f7",
      S: "#4ade80",
      Z: "#f87171",
      J: "#38bdf8",
      L: "#fb923c",
      ghost: "rgba(255, 255, 255, 0.25)",
      grid: "rgba(148, 163, 184, 0.15)",
      background: "#020617"
    }
  },
  {
    id: "aurora",
    name: "Aurora",
    description: "Unlock by clearing 50 lines to bathe in polar lights",
    unlockRequirement: { type: "lines", value: 50 },
    palette: {
      I: "#14b8a6",
      O: "#fde68a",
      T: "#c084fc",
      S: "#86efac",
      Z: "#f97316",
      J: "#60a5fa",
      L: "#f8fafc",
      ghost: "rgba(241, 245, 249, 0.35)",
      grid: "rgba(148, 163, 184, 0.12)",
      background: "#111827"
    }
  },
  {
    id: "zen",
    name: "Zen Garden",
    description: "Complete a Daily Challenge to unlock this calm vibe",
    unlockRequirement: { type: "daily", value: 1 },
    palette: {
      I: "#67e8f9",
      O: "#fef3c7",
      T: "#c4b5fd",
      S: "#bbf7d0",
      Z: "#fca5a5",
      J: "#bfdbfe",
      L: "#fdba74",
      ghost: "rgba(226, 232, 240, 0.3)",
      grid: "rgba(226, 232, 240, 0.12)",
      background: "#1f2937"
    }
  }
];

export const themeById = (id: string) => THEMES.find((theme) => theme.id === id) ?? THEMES[0];

export const availableThemes = (unlocked: string[]) =>
  THEMES.filter((theme) => unlocked.includes(theme.id));

export const isThemeUnlocked = (
  theme: ThemeDefinition,
  stats: { lines: number; tetrises: number; dailyClears: number },
  unlocked: string[]
): boolean => {
  if (unlocked.includes(theme.id)) {
    return true;
  }
  if (!theme.unlockRequirement) {
    return true;
  }
  switch (theme.unlockRequirement.type) {
    case "lines":
      return stats.lines >= theme.unlockRequirement.value;
    case "tetrises":
      return stats.tetrises >= theme.unlockRequirement.value;
    case "daily":
      return stats.dailyClears >= theme.unlockRequirement.value;
    default:
      return false;
  }
};
