import { memo, useEffect, useMemo, useRef } from "react";
import type { TouchEventHandler } from "react";
import { ActivePiece, PieceType, getPieceMatrix } from "../logic/pieces";
import { Board, BOARD_HEIGHT, BOARD_WIDTH, forEachPieceCell } from "../logic/board";
import { ThemeDefinition } from "../logic/themes";
import type { InputAction } from "../hooks/useInput";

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
  onAction: (action: InputAction) => void;
  onActionRepeat: (action: InputAction) => void;
  onClearRepeats: () => void;
  touchEnabled: boolean;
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
    trailEnabled,
    onAction,
    onActionRepeat,
    onClearRepeats,
    touchEnabled
  }: GameCanvasProps) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const shadowTrailRef = useRef<{ x: number; y: number; type: PieceType }[]>([]);
    const touchStateRef = useRef<{
      startX: number;
      startY: number;
      lastX: number;
      lastY: number;
      moved: boolean;
      repeatDirection: "left" | "right" | null;
      touchId: number | null;
      lastMoveTs: number;
    }>({
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      moved: false,
      repeatDirection: null,
      touchId: null,
      lastMoveTs: 0
    });
    const tapRef = useRef<{ time: number; x: number; y: number } | null>(null);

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

    const touchHandlers = useMemo(() => {
      if (!touchEnabled) {
        return undefined;
      }

      const SWIPE_THRESHOLD = cellSize * 0.6;
      const REPEAT_INTERVAL = 90;
      const DOUBLE_TAP_DISTANCE = cellSize * 0.5;
      const DOUBLE_TAP_TIME = 280;

      const handleTouchStart: TouchEventHandler<HTMLCanvasElement> = (event) => {
        const touch = event.changedTouches[0];
        if (!touch) {
          return;
        }
        event.preventDefault();
        const state = touchStateRef.current;
        state.startX = touch.clientX;
        state.startY = touch.clientY;
        state.lastX = touch.clientX;
        state.lastY = touch.clientY;
        state.moved = false;
        state.repeatDirection = null;
        state.touchId = touch.identifier;
        state.lastMoveTs = performance.now();
      };

      const handleTouchMove: TouchEventHandler<HTMLCanvasElement> = (event) => {
        const state = touchStateRef.current;
        if (state.touchId === null) {
          return;
        }
        const touch = Array.from(event.changedTouches).find((item) => item.identifier === state.touchId);
        if (!touch) {
          return;
        }
        const deltaX = touch.clientX - state.lastX;
        const deltaY = touch.clientY - state.lastY;
        const totalDeltaX = touch.clientX - state.startX;
        const totalDeltaY = touch.clientY - state.startY;

        const now = performance.now();
        if (Math.abs(deltaX) >= Math.abs(deltaY)) {
          if (Math.abs(deltaX) > SWIPE_THRESHOLD) {
            const direction: "left" | "right" = deltaX > 0 ? "right" : "left";
            onAction(direction);
            state.moved = true;
            state.lastX = touch.clientX;
            state.lastY = touch.clientY;
            state.repeatDirection = direction;
            state.lastMoveTs = now;
            event.preventDefault();
          } else if (state.repeatDirection && now - state.lastMoveTs > REPEAT_INTERVAL) {
            onActionRepeat(state.repeatDirection);
            state.lastMoveTs = now;
            event.preventDefault();
          }
        } else if (deltaY > SWIPE_THRESHOLD) {
          onActionRepeat("soft-drop");
          state.moved = true;
          state.lastX = touch.clientX;
          state.lastY = touch.clientY;
          state.repeatDirection = null;
          state.lastMoveTs = now;
          event.preventDefault();
        }

        if (Math.abs(totalDeltaX) > SWIPE_THRESHOLD || Math.abs(totalDeltaY) > SWIPE_THRESHOLD) {
          state.moved = true;
        }
      };

      const handleTouchEnd: TouchEventHandler<HTMLCanvasElement> = (event) => {
        const state = touchStateRef.current;
        if (state.touchId === null) {
          return;
        }
        const touch = Array.from(event.changedTouches).find((item) => item.identifier === state.touchId);
        if (!touch) {
          return;
        }

        const totalDeltaX = touch.clientX - state.startX;
        const totalDeltaY = touch.clientY - state.startY;
        const swipeDistance = Math.hypot(totalDeltaX, totalDeltaY);
        const now = performance.now();

        if (!state.moved && swipeDistance < SWIPE_THRESHOLD) {
          const lastTap = tapRef.current;
          if (lastTap && now - lastTap.time < DOUBLE_TAP_TIME) {
            const dist = Math.hypot(touch.clientX - lastTap.x, touch.clientY - lastTap.y);
            if (dist < DOUBLE_TAP_DISTANCE) {
              onAction("rotate-cw");
              tapRef.current = null;
              event.preventDefault();
            } else {
              tapRef.current = { time: now, x: touch.clientX, y: touch.clientY };
            }
          } else {
            tapRef.current = { time: now, x: touch.clientX, y: touch.clientY };
          }
        } else if (state.moved && totalDeltaY > SWIPE_THRESHOLD * 1.5) {
          onAction("hard-drop");
          event.preventDefault();
        }

        state.touchId = null;
        state.repeatDirection = null;
        state.moved = false;
        state.lastMoveTs = 0;
        onClearRepeats();
      };

      const handleTouchCancel: TouchEventHandler<HTMLCanvasElement> = () => {
        const state = touchStateRef.current;
        state.touchId = null;
        state.repeatDirection = null;
        state.moved = false;
        state.lastMoveTs = 0;
        onClearRepeats();
      };

      return {
        onTouchStart: handleTouchStart,
        onTouchMove: handleTouchMove,
        onTouchEnd: handleTouchEnd,
        onTouchCancel: handleTouchCancel
      };
    }, [cellSize, onAction, onActionRepeat, onClearRepeats, touchEnabled]);

    if (touchHandlers) {
      return (
        <canvas
          ref={canvasRef}
          className={className}
          aria-hidden
          {...touchHandlers}
        />
      );
    }

    return <canvas ref={canvasRef} className={className} aria-hidden />;
  }
);

GameCanvas.displayName = "GameCanvas";

export default GameCanvas;
