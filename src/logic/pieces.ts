export type PieceType = "I" | "O" | "T" | "S" | "Z" | "J" | "L";
export type RotationIndex = 0 | 1 | 2 | 3;

export type PieceMatrix = (0 | 1)[][];

export interface PieceDefinition {
  type: PieceType;
  rotations: PieceMatrix[];
  spawnOffset: { x: number; y: number };
  themeKey: string;
}

export interface ActivePiece {
  type: PieceType;
  rotation: RotationIndex;
  position: { x: number; y: number };
}

const createMatrix = (rows: string[]): PieceMatrix =>
  rows.map((row) => row.split("").map((char) => (char === "#" ? 1 : 0)) as (0 | 1)[]);

export const PIECE_DEFINITIONS: Record<PieceType, PieceDefinition> = {
  I: {
    type: "I",
    rotations: [
      createMatrix(["....", "####", "....", "...."]),
      createMatrix(["..#.", "..#.", "..#.", "..#."]),
      createMatrix(["....", "....", "####", "...."]),
      createMatrix([".#..", ".#..", ".#..", ".#.."]) // duplicate of 1 but shifted for clarity
    ],
    spawnOffset: { x: 3, y: -1 },
    themeKey: "cyan"
  },
  O: {
    type: "O",
    rotations: [
      createMatrix([".##.", ".##.", "....", "...."]),
      createMatrix([".##.", ".##.", "....", "...."]),
      createMatrix([".##.", ".##.", "....", "...."]),
      createMatrix([".##.", ".##.", "....", "...."])
    ],
    spawnOffset: { x: 4, y: -1 },
    themeKey: "yellow"
  },
  T: {
    type: "T",
    rotations: [
      createMatrix(["....", ".#..", "###.", "...."]),
      createMatrix(["....", ".#..", ".##.", ".#.."]),
      createMatrix(["....", "....", "###.", ".#.."]),
      createMatrix(["....", ".#..", "##..", ".#.."])
    ],
    spawnOffset: { x: 3, y: -1 },
    themeKey: "purple"
  },
  S: {
    type: "S",
    rotations: [
      createMatrix(["....", ".##.", "##..", "...."]),
      createMatrix(["....", ".#..", ".##.", "..#."]),
      createMatrix(["....", ".##.", "##..", "...."]),
      createMatrix(["....", "#...", "##..", ".#.."])
    ],
    spawnOffset: { x: 3, y: -1 },
    themeKey: "green"
  },
  Z: {
    type: "Z",
    rotations: [
      createMatrix(["....", "##..", ".##.", "...."]),
      createMatrix(["..#.", ".##.", ".#..", "...."]),
      createMatrix(["....", ".##.", "##..", "...."]),
      createMatrix([".#..", ".##.", "..#.", "...."])
    ],
    spawnOffset: { x: 3, y: -1 },
    themeKey: "red"
  },
  J: {
    type: "J",
    rotations: [
      createMatrix(["....", "#...", "###.", "...."]),
      createMatrix(["....", ".##.", ".#..", ".#.."]),
      createMatrix(["....", "....", "###.", "..#."]),
      createMatrix(["....", ".#..", ".#..", "##.."])
    ],
    spawnOffset: { x: 3, y: -1 },
    themeKey: "blue"
  },
  L: {
    type: "L",
    rotations: [
      createMatrix(["....", "..#.", "###.", "...."]),
      createMatrix(["....", ".#..", ".#..", ".##."]),
      createMatrix(["....", "....", "###.", "#..."]),
      createMatrix(["....", "##..", ".#..", ".#.."])
    ],
    spawnOffset: { x: 3, y: -1 },
    themeKey: "orange"
  }
};

export const PIECE_TYPES: PieceType[] = Object.keys(PIECE_DEFINITIONS) as PieceType[];

export const getPieceMatrix = (type: PieceType, rotation: RotationIndex): PieceMatrix => {
  const def = PIECE_DEFINITIONS[type];
  return def.rotations[rotation];
};

export const createActivePiece = (type: PieceType): ActivePiece => {
  const def = PIECE_DEFINITIONS[type];
  return {
    type,
    rotation: 0,
    position: { ...def.spawnOffset }
  };
};
