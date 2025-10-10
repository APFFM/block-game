import { memo, useEffect, useRef } from "react";
import { ActivePiece, PieceType, getPieceMatrix } from "../logic/pieces";
import { Board, BOARD_HEIGHT, BOARD_WIDTH, forEachPieceCell } from "../logic/board";
import { ThemeDefinition } from "../logic/themes";

export interface RenderPiece extends ActivePiece {
  shadowPositions?: { x: number; y: number }[];
}

export interface GameCanvasProps {
  board: Board;
  active: ActivePiece | null;
  ghost: ActivePiece | null;
  cellSize?: number;
  className?: string;
  theme: ThemeDefinition;
  clearingLines: number[];
  reducedMotion: boolean;
  trailEnabled: boolean;
}

const DEFAULT_CELL_SIZE = 32;

const drawCell = (
  ctx: CanvasRenderingContext2D,
  theme: ThemeDefinition,
  type: PieceType,
  x: number,
  y: number,
  size: number,
  opacity = 1
) => {
  const color = theme.palette[type];
  ctx.save();
  ctx.globalAlpha = opacity;
  const radius = size * 0.2;
  const cellX = x * size;
  const cellY = y * size;
  const gradient = ctx.createLinearGradient(cellX, cellY, cellX + size, cellY + size);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, `${color}DD`);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(cellX + radius, cellY);
  ctx.lineTo(cellX + size - radius, cellY);
  ctx.quadraticCurveTo(cellX + size, cellY, cellX + size, cellY + radius);
  ctx.lineTo(cellX + size, cellY + size - radius);
  ctx.quadraticCurveTo(cellX + size, cellY + size, cellX + size - radius, cellY + size);
  ctx.lineTo(cellX + radius, cellY + size);
  ctx.quadraticCurveTo(cellX, cellY + size, cellX, cellY + size - radius);
  ctx.lineTo(cellX, cellY + radius);
  ctx.quadraticCurveTo(cellX, cellY, cellX + radius, cellY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

const drawGrid = (
  ctx: CanvasRenderingContext2D,
  theme: ThemeDefinition,
  width: number,
  height: number,
  size: number
) => {
  ctx.save();
  ctx.strokeStyle = theme.palette.grid;
  ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += 1) {
    ctx.beginPath();
    ctx.moveTo(x * size, 0);
    ctx.lineTo(x * size, height * size);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += 1) {
    ctx.beginPath();
    ctx.moveTo(0, y * size);
    ctx.lineTo(width * size, y * size);
    ctx.stroke();
  }
  ctx.restore();
};

const GameCanvas = memo(
  ({
    board,
    active,
    ghost,
    cellSize = DEFAULT_CELL_SIZE,
    className,
    theme,
    clearingLines,
    reducedMotion,
    trailEnabled
  }: GameCanvasProps) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const shadowTrailRef = useRef<{ x: number; y: number; type: PieceType }[]>([]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) {
        return;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return;
      }

      const width = BOARD_WIDTH * cellSize;
      const height = BOARD_HEIGHT * cellSize;
      const scale = window.devicePixelRatio || 1;
      if (canvas.width !== width * scale || canvas.height !== height * scale) {
        canvas.width = width * scale;
        canvas.height = height * scale;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
      }

      const resetTransform = (ctx as CanvasRenderingContext2D & { resetTransform?: () => void })
        .resetTransform;
      if (typeof resetTransform === "function") {
        resetTransform.call(ctx);
      } else {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }

      ctx.scale(scale, scale);

      ctx.fillStyle = theme.palette.background;
      ctx.fillRect(0, 0, width, height);

      drawGrid(ctx, theme, BOARD_WIDTH, BOARD_HEIGHT, cellSize);

      board.forEach((row, y) => {
        row.forEach((cell, x) => {
          if (!cell) {
            return;
          }
          const isClearing = clearingLines.includes(y);
          const alpha = isClearing ? 0.4 : 1;
          drawCell(ctx, theme, cell.type, x, y, cellSize, alpha);
        });
      });

      if (ghost && !reducedMotion) {
        const matrix = getPieceMatrix(ghost.type, ghost.rotation);
        forEachPieceCell(matrix, ({ x, y }) => {
          const boardX = ghost.position.x + x;
          const boardY = ghost.position.y + y;
          if (boardY < 0) {
            return;
          }
          drawCell(ctx, theme, ghost.type, boardX, boardY, cellSize, 0.25);
        });
      }

      if (active) {
        const matrix = getPieceMatrix(active.type, active.rotation);
        const newTrail: { x: number; y: number; type: PieceType }[] = [];
        forEachPieceCell(matrix, ({ x, y }) => {
          const boardX = active.position.x + x;
          const boardY = active.position.y + y;
          if (boardY < 0) {
            return;
          }
          drawCell(ctx, theme, active.type, boardX, boardY, cellSize);
          newTrail.push({ x: boardX, y: boardY, type: active.type });
        });

        if (trailEnabled && !reducedMotion) {
          shadowTrailRef.current = [
            ...shadowTrailRef.current.slice(-8),
            ...newTrail
          ];
        } else {
          shadowTrailRef.current = [];
        }
      }

      if (trailEnabled && shadowTrailRef.current.length && !reducedMotion) {
        shadowTrailRef.current.forEach((trail: { x: number; y: number; type: PieceType }, index: number) => {
          const alpha = Math.max(0, 0.25 - index * 0.03);
          if (alpha <= 0) {
            return;
          }
          drawCell(ctx, theme, trail.type, trail.x, trail.y, cellSize, alpha);
        });
      }
    }, [board, active, ghost, cellSize, theme, clearingLines, reducedMotion, trailEnabled]);

    return <canvas ref={canvasRef} className={className} aria-hidden />;
  }
);

GameCanvas.displayName = "GameCanvas";

export default GameCanvas;
