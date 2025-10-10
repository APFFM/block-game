import { ActivePiece, PieceMatrix, PieceType, RotationIndex, getPieceMatrix } from "./pieces";

export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 20;

export interface BoardCell {
  type: PieceType;
  lockedAt: number;
  clearing?: boolean;
}

export type Board = (BoardCell | null)[][];

export interface CollisionCheck {
  piece: ActivePiece;
  offset?: { x: number; y: number };
  board: Board;
}

export const createBoard = (
  width = BOARD_WIDTH,
  height = BOARD_HEIGHT
): Board => Array.from({ length: height }, () => Array.from({ length: width }, () => null));

export const cloneBoard = (board: Board): Board =>
  board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));

export const forEachPieceCell = (
  matrix: PieceMatrix,
  callback: (coords: { x: number; y: number }) => void
) => {
  matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value) {
        callback({ x, y });
      }
    });
  });
};

export const collides = ({ piece, board, offset }: CollisionCheck): boolean => {
  const matrix = getPieceMatrix(piece.type, piece.rotation);
  const { position } = piece;
  return matrix.some((row, y) =>
    row.some((value, x) => {
      if (!value) {
        return false;
      }
      const nextX = position.x + x + (offset?.x ?? 0);
      const nextY = position.y + y + (offset?.y ?? 0);
      if (nextX < 0 || nextX >= BOARD_WIDTH || nextY >= BOARD_HEIGHT) {
        return true;
      }
      if (nextY >= 0 && board[nextY][nextX]) {
        return true;
      }
      return false;
    })
  );
};

export const wouldCollideAt = (
  board: Board,
  piece: ActivePiece,
  position: { x: number; y: number },
  rotation: RotationIndex
): boolean => {
  const matrix = getPieceMatrix(piece.type, rotation);
  return matrix.some((row, y) =>
    row.some((value, x) => {
      if (!value) {
        return false;
      }
      const nextX = position.x + x;
      const nextY = position.y + y;
      if (nextX < 0 || nextX >= BOARD_WIDTH || nextY >= BOARD_HEIGHT) {
        return true;
      }
      if (nextY >= 0 && board[nextY][nextX]) {
        return true;
      }
      return false;
    })
  );
};

export const lockPieceIntoBoard = (
  board: Board,
  piece: ActivePiece,
  frame: number
): Board => {
  const next = cloneBoard(board);
  const matrix = getPieceMatrix(piece.type, piece.rotation);

  forEachPieceCell(matrix, ({ x, y }) => {
    const boardX = piece.position.x + x;
    const boardY = piece.position.y + y;
    if (boardY < 0 || boardY >= BOARD_HEIGHT || boardX < 0 || boardX >= BOARD_WIDTH) {
      return;
    }
    next[boardY][boardX] = {
      type: piece.type,
      lockedAt: frame
    };
  });

  return next;
};

export interface ClearResult {
  board: Board;
  clearedLines: number[];
}

export const clearCompletedLines = (board: Board): ClearResult => {
  const remainingRows: Board = [];
  const clearedLines: number[] = [];

  board.forEach((row, y) => {
    if (row.every((cell) => cell)) {
      clearedLines.push(y);
    } else {
      remainingRows.push(row);
    }
  });

  const linesToAdd = board.length - remainingRows.length;
  const emptyRow = Array.from({ length: BOARD_WIDTH }, () => null);
  const newRows = Array.from({ length: linesToAdd }, () => [...emptyRow]);

  return {
    board: [...newRows, ...remainingRows],
    clearedLines
  };
};

export const getBottomOffset = (board: Board, piece: ActivePiece): number => {
  let offset = 0;
  while (!wouldCollideAt(board, piece, { x: piece.position.x, y: piece.position.y + offset + 1 }, piece.rotation)) {
    offset += 1;
  }
  return offset;
};

export const pieceTouchesGround = (board: Board, piece: ActivePiece): boolean => {
  return wouldCollideAt(
    board,
    piece,
    { x: piece.position.x, y: piece.position.y + 1 },
    piece.rotation
  );
};

export interface TSpinCheckInput {
  board: Board;
  piece: ActivePiece;
  lastMoveWasRotation: boolean;
}

const cornerOffsets = [
  { x: 0, y: 0 },
  { x: 2, y: 0 },
  { x: 0, y: 2 },
  { x: 2, y: 2 }
];

export const detectTSpin = ({ board, piece, lastMoveWasRotation }: TSpinCheckInput): boolean => {
  if (piece.type !== "T" || !lastMoveWasRotation) {
    return false;
  }

  const matrix = getPieceMatrix(piece.type, piece.rotation);
  const centerOffset = { x: 1, y: 1 };
  const originX = piece.position.x + centerOffset.x;
  const originY = piece.position.y + centerOffset.y;

  const occupiedCorners = cornerOffsets.reduce((count, corner) => {
    const checkX = originX + corner.x - centerOffset.x;
    const checkY = originY + corner.y - centerOffset.y;
    if (checkY < 0) {
      // Corners above the board count as occupied.
      return count + 1;
    }

    if (checkX < 0 || checkX >= BOARD_WIDTH || checkY >= BOARD_HEIGHT) {
      return count + 1;
    }

    return board[checkY][checkX] ? count + 1 : count;
  }, 0);

  if (occupiedCorners < 3) {
    return false;
  }

  const matrixCells: { x: number; y: number }[] = [];
  forEachPieceCell(matrix, ({ x, y }) => {
    matrixCells.push({ x: piece.position.x + x, y: piece.position.y + y });
  });

  const cornerCount = matrixCells.filter((cell) => {
    const localX = cell.x - piece.position.x;
    const localY = cell.y - piece.position.y;
    return (
      (localX === 0 && localY === 0) ||
      (localX === 2 && localY === 0) ||
      (localX === 0 && localY === 2) ||
      (localX === 2 && localY === 2)
    );
  }).length;

  return cornerCount >= 2;
};
