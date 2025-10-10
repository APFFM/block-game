import { ActivePiece, PieceType, RotationIndex } from "./pieces";
import { Board, wouldCollideAt } from "./board";

export type RotationDirection = "cw" | "ccw";

const wrapRotation = (value: number): RotationIndex => ((value % 4) + 4) % 4 as RotationIndex;

const JLSTZ_WALL_KICKS: Record<string, Array<{ x: number; y: number }>> = {
  "0->1": [
    { x: 0, y: 0 },
    { x: -1, y: 0 },
    { x: -1, y: 1 },
    { x: 0, y: -2 },
    { x: -1, y: -2 }
  ],
  "1->0": [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: -1 },
    { x: 0, y: 2 },
    { x: 1, y: 2 }
  ],
  "1->2": [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: -1 },
    { x: 0, y: 2 },
    { x: 1, y: 2 }
  ],
  "2->1": [
    { x: 0, y: 0 },
    { x: -1, y: 0 },
    { x: -1, y: 1 },
    { x: 0, y: -2 },
    { x: -1, y: -2 }
  ],
  "2->3": [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: -2 },
    { x: 1, y: -2 }
  ],
  "3->2": [
    { x: 0, y: 0 },
    { x: -1, y: 0 },
    { x: -1, y: -1 },
    { x: 0, y: 2 },
    { x: -1, y: 2 }
  ],
  "3->0": [
    { x: 0, y: 0 },
    { x: -1, y: 0 },
    { x: -1, y: -1 },
    { x: 0, y: 2 },
    { x: -1, y: 2 }
  ],
  "0->3": [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: -2 },
    { x: 1, y: -2 }
  ]
};

const I_WALL_KICKS: Record<string, Array<{ x: number; y: number }>> = {
  "0->1": [
    { x: 0, y: 0 },
    { x: -2, y: 0 },
    { x: 1, y: 0 },
    { x: -2, y: -1 },
    { x: 1, y: 2 }
  ],
  "1->0": [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: -1, y: 0 },
    { x: 2, y: 1 },
    { x: -1, y: -2 }
  ],
  "1->2": [
    { x: 0, y: 0 },
    { x: -1, y: 0 },
    { x: 2, y: 0 },
    { x: -1, y: 2 },
    { x: 2, y: -1 }
  ],
  "2->1": [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: -2, y: 0 },
    { x: 1, y: -2 },
    { x: -2, y: 1 }
  ],
  "2->3": [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: -1, y: 0 },
    { x: 2, y: 1 },
    { x: -1, y: -2 }
  ],
  "3->2": [
    { x: 0, y: 0 },
    { x: -2, y: 0 },
    { x: 1, y: 0 },
    { x: -2, y: -1 },
    { x: 1, y: 2 }
  ],
  "3->0": [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: -2, y: 0 },
    { x: 1, y: -2 },
    { x: -2, y: 1 }
  ],
  "0->3": [
    { x: 0, y: 0 },
    { x: -1, y: 0 },
    { x: 2, y: 0 },
    { x: -1, y: 2 },
    { x: 2, y: -1 }
  ]
};

const getKickTable = (type: PieceType) => (type === "I" ? I_WALL_KICKS : JLSTZ_WALL_KICKS);

export interface RotationResult {
  succeeded: boolean;
  piece: ActivePiece;
  offset?: { x: number; y: number };
}

export const rotatePiece = (
  board: Board,
  piece: ActivePiece,
  direction: RotationDirection
): RotationResult => {
  const delta = direction === "cw" ? 1 : -1;
  const from = piece.rotation;
  const to = wrapRotation(piece.rotation + delta);
  const key = `${from}->${to}`;
  const kicks = getKickTable(piece.type)[key];

  if (!kicks) {
    return { succeeded: false, piece };
  }

  for (const kick of kicks) {
    const targetPosition = {
      x: piece.position.x + kick.x,
      y: piece.position.y + kick.y
    };
    if (!wouldCollideAt(board, piece, targetPosition, to)) {
      return {
        succeeded: true,
        piece: {
          ...piece,
          rotation: to,
          position: targetPosition
        },
        offset: kick
      };
    }
  }

  return { succeeded: false, piece };
};
