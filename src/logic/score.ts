export type LineClearKind = 0 | 1 | 2 | 3 | 4;

export interface ScoreContext {
  level: number;
  combo: number;
  backToBack: boolean;
  tSpin: boolean;
  miniTSpin: boolean;
}

const BASE_LINE_SCORES: Record<Exclude<LineClearKind, 0>, number> = {
  1: 100,
  2: 300,
  3: 500,
  4: 800
};

const T_SPIN_LINE_SCORES: Record<Exclude<LineClearKind, 0>, number> = {
  1: 400,
  2: 700,
  3: 900,
  4: 1200
};

export interface LineScoreResult {
  score: number;
  backToBack: boolean;
  combo: number;
}

export const calculateLineClearScore = (
  lines: LineClearKind,
  context: ScoreContext
): LineScoreResult => {
  if (lines === 0) {
    return {
      score: context.combo > 0 ? context.combo * 25 : 0,
      backToBack: false,
      combo: context.combo > 0 ? context.combo + 1 : 0
    };
  }

  const baseScore = context.tSpin
    ? T_SPIN_LINE_SCORES[lines as Exclude<LineClearKind, 0>]
    : BASE_LINE_SCORES[lines as Exclude<LineClearKind, 0>];

  let score = baseScore * context.level;
  const isBackToBackCandidate = context.tSpin || lines === 4;
  let backToBack = context.backToBack;

  if (isBackToBackCandidate) {
    if (context.backToBack) {
      score = Math.floor(score * 1.5);
    }
    backToBack = true;
  } else {
    backToBack = false;
  }

  if (context.combo > 0) {
    score += context.combo * 50;
  }

  return {
    score,
    backToBack,
    combo: context.combo + 1
  };
};

export const calculateDropScore = (
  cells: number,
  type: "soft" | "hard"
): number => {
  const base = type === "soft" ? 1 : 2;
  return cells * base;
};

export const levelForLines = (linesCleared: number): number => {
  return Math.max(1, Math.floor(linesCleared / 10) + 1);
};

export interface AchievementEvent {
  name: string;
  description: string;
}

export const detectComboAchievement = (combo: number): AchievementEvent | null => {
  if (combo === 5) {
    return {
      name: "Combo Artist",
      description: "Hit a 5 combo chain"
    };
  }
  return null;
};

export const detectTetrisAchievement = (
  lines: LineClearKind,
  totalTetrises: number
): AchievementEvent | null => {
  if (lines === 4 && totalTetrises === 1) {
    return {
      name: "First Tetris",
      description: "Clear your first Tetris"
    };
  }
  return null;
};

export const detectNoHoldAchievement = (
  holdUsed: number,
  lines: LineClearKind,
  totalLines: number
): AchievementEvent | null => {
  if (totalLines >= 40 && holdUsed === 0 && lines > 0) {
    return {
      name: "No Hold Hero",
      description: "Clear 40 lines without using Hold"
    };
  }
  return null;
};
