import { useCallback, useMemo, useRef } from "react";
import type { TouchEvent } from "react";
import { InputAction } from "../hooks/useInput";

export interface ControlsProps {
  onAction: (action: InputAction) => void;
  onActionRepeat: (action: InputAction) => void;
  visible: boolean;
  onClearRepeats: () => void;
}

type PointerState = {
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  active: boolean;
};

const SWIPE_THRESHOLD = 30;

const touchStartedOnButton = (target: EventTarget | null): boolean => {
  return target instanceof HTMLElement && Boolean(target.closest("button"));
};

const Controls = ({ onAction, onActionRepeat, visible, onClearRepeats }: ControlsProps) => {
  const pointerRef = useRef<PointerState | null>(null);

  const actionHandler = useMemo(
    () => ({ onAction, onActionRepeat }),
    [onAction, onActionRepeat]
  );

  const handleTap = useCallback(
    (action: InputAction) => () => {
      actionHandler.onAction(action);
    },
    [actionHandler]
  );

  const handleRepeatPress = useCallback(
    (action: InputAction) => () => {
      actionHandler.onActionRepeat(action);
    },
    [actionHandler]
  );

  const onTouchStart = useCallback((event: TouchEvent<HTMLDivElement>) => {
    const touch = event.changedTouches[0];
    if (touchStartedOnButton(event.target)) {
      pointerRef.current = null;
      return;
    }
    pointerRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      lastX: touch.clientX,
      lastY: touch.clientY,
      active: true
    };
  }, []);

  const onTouchMove = useCallback(
    (event: TouchEvent<HTMLDivElement>) => {
      const touch = event.changedTouches[0];
      if (touchStartedOnButton(event.target)) {
        return;
      }
      const pointer = pointerRef.current;
      if (!pointer?.active) {
        return;
      }

      const deltaX = touch.clientX - pointer.lastX;
      const deltaY = touch.clientY - pointer.lastY;

      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        if (deltaX > SWIPE_THRESHOLD) {
          actionHandler.onActionRepeat("right");
          pointerRef.current = {
            ...pointer,
            lastX: touch.clientX,
            lastY: touch.clientY
          };
        } else if (deltaX < -SWIPE_THRESHOLD) {
          actionHandler.onActionRepeat("left");
          pointerRef.current = {
            ...pointer,
            lastX: touch.clientX,
            lastY: touch.clientY
          };
        }
      } else if (deltaY > SWIPE_THRESHOLD) {
        actionHandler.onActionRepeat("soft-drop");
        pointerRef.current = {
          ...pointer,
          lastX: touch.clientX,
          lastY: touch.clientY
        };
      }
    },
    [actionHandler]
  );

  const onTouchEnd = useCallback(
    (event: TouchEvent<HTMLDivElement>) => {
      const touch = event.changedTouches[0];
      if (touchStartedOnButton(event.target)) {
        pointerRef.current = null;
        return;
      }
      const pointer = pointerRef.current;
      if (!pointer?.active) {
        return;
      }

      const deltaX = touch.clientX - pointer.startX;
      const deltaY = touch.clientY - pointer.startY;

      if (Math.abs(deltaX) < SWIPE_THRESHOLD && Math.abs(deltaY) < SWIPE_THRESHOLD) {
        actionHandler.onAction("rotate-cw");
      }
      pointerRef.current = null;
    },
    [actionHandler]
  );

  if (!visible) {
    return null;
  }

  return (
    <div
      className="mt-6 flex w-full flex-col gap-4 sm:hidden"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={(event: TouchEvent<HTMLDivElement>) => {
        onTouchEnd(event);
        onClearRepeats();
      }}
      onTouchCancel={onClearRepeats}
    >
      <div className="grid grid-cols-3 gap-3">
        <button
          type="button"
          className="rounded-xl border border-slate-800/80 bg-slate-900/70 py-4 text-lg font-semibold text-slate-100 shadow-neon active:scale-95"
          onPointerDown={handleRepeatPress("left")}
          onPointerUp={onClearRepeats}
          onPointerLeave={onClearRepeats}
          aria-label="Move left"
        >
          ←
        </button>
        <button
          type="button"
          className="rounded-xl border border-slate-800/80 bg-slate-900/70 py-4 text-lg font-semibold text-slate-100 shadow-neon active:scale-95"
          onPointerDown={handleRepeatPress("soft-drop")}
          onPointerUp={onClearRepeats}
          onPointerLeave={onClearRepeats}
          aria-label="Soft drop"
        >
          ↓
        </button>
        <button
          type="button"
          className="rounded-xl border border-slate-800/80 bg-slate-900/70 py-4 text-lg font-semibold text-slate-100 shadow-neon active:scale-95"
          onPointerDown={handleRepeatPress("right")}
          onPointerUp={onClearRepeats}
          onPointerLeave={onClearRepeats}
          aria-label="Move right"
        >
          →
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          className="rounded-xl border border-cyan-500/50 bg-cyan-500/20 py-4 text-lg font-semibold text-cyan-100 shadow-neon active:scale-95"
          onPointerDown={handleTap("rotate-ccw")}
          aria-label="Rotate"
        >
          ↺
        </button>
        <button
          type="button"
          className="rounded-xl border border-emerald-500/50 bg-emerald-500/20 py-4 text-lg font-semibold text-emerald-100 shadow-neon active:scale-95"
          onPointerDown={handleTap("hard-drop")}
          aria-label="Hard drop"
        >
          ⤓
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          className="rounded-xl border border-violet-500/50 bg-violet-500/20 py-3 text-sm font-semibold uppercase tracking-wide text-violet-100 shadow-neon active:scale-95"
          onPointerDown={handleTap("hold")}
          aria-label="Hold piece"
        >
          Hold
        </button>
        <button
          type="button"
          className="rounded-xl border border-slate-700/80 bg-slate-800/60 py-3 text-sm font-semibold uppercase tracking-wide text-slate-200 shadow-neon active:scale-95"
          onPointerDown={handleTap("pause")}
          aria-label="Pause game"
        >
          Pause
        </button>
      </div>
    </div>
  );
};

export default Controls;
