import { describe, expect, it } from "vitest";
import { createActivePiece } from "../pieces";
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  clearCompletedLines,
  createBoard,
  getBottomOffset,
  lockPieceIntoBoard
} from "../board";

describe("board helpers", () => {
  it("creates an empty board", () => {
    const board = createBoard();
    expect(board).toHaveLength(BOARD_HEIGHT);
    board.forEach((row) => {
      expect(row).toHaveLength(BOARD_WIDTH);
      expect(row.every((cell) => cell === null)).toBe(true);
    });
  });

  it("locks a piece into the board", () => {
    const board = createBoard();
    const piece = createActivePiece("O");
    piece.position = { x: 4, y: 0 };
    const locked = lockPieceIntoBoard(board, piece, 0);
    const cells = locked
      .flat()
      .filter((cell) => cell !== null && cell.type === "O");
    expect(cells).toHaveLength(4);
  });

  it("clears completed lines", () => {
    const board = createBoard();
    const filledRow = Array.from({ length: BOARD_WIDTH }, () => ({ type: "I" as const, lockedAt: 0 }));
    board[BOARD_HEIGHT - 1] = filledRow;
    const { board: afterClear, clearedLines } = clearCompletedLines(board);
    expect(clearedLines).toEqual([BOARD_HEIGHT - 1]);
    expect(afterClear[BOARD_HEIGHT - 1].every((cell) => cell === null)).toBe(true);
  });

  it("computes bottom offset for hard drop", () => {
    const board = createBoard();
    const piece = createActivePiece("I");
    piece.position = { x: 3, y: 0 };
    const offset = getBottomOffset(board, piece);
    expect(offset).toBeGreaterThan(0);
  });
});
