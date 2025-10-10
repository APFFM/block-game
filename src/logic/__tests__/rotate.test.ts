import { describe, expect, it } from "vitest";
import { createActivePiece } from "../pieces";
import { createBoard } from "../board";
import { rotatePiece } from "../rotate";

describe("rotatePiece", () => {
  it("rotates piece clockwise without collision", () => {
    const board = createBoard();
    const piece = createActivePiece("T");
    piece.position = { x: 4, y: 0 };
    const result = rotatePiece(board, piece, "cw");
    expect(result.succeeded).toBe(true);
    expect(result.piece.rotation).toBe(1);
  });

  it("applies wall kicks when rotating near border", () => {
    const board = createBoard();
    const piece = createActivePiece("L");
    piece.position = { x: 0, y: 0 };
    const result = rotatePiece(board, piece, "cw");
    expect(result.succeeded).toBe(true);
    expect(result.offset).toBeDefined();
  });

  it("fails when rotation collides irreparably", () => {
    const board = createBoard();
    for (let y = 0; y < 4; y += 1) {
      for (let x = 3; x < 8; x += 1) {
        board[y][x] = { type: "I", lockedAt: 0 };
      }
    }
    const piece = createActivePiece("T");
    piece.position = { x: 4, y: 1 };
    const result = rotatePiece(board, piece, "cw");
    expect(result.succeeded).toBe(false);
  });
});
