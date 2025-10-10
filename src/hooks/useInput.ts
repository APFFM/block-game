import { useCallback, useEffect, useMemo, useRef } from "react";

export type InputAction =
  | "left"
  | "right"
  | "soft-drop"
  | "hard-drop"
  | "rotate-cw"
  | "rotate-ccw"
  | "hold"
  | "pause"
  | "restart"
  | "toggle-zen";

export type InputHandlerMap = Partial<Record<InputAction, () => void>>;

const KEYBOARD_MAP: Record<string, InputAction> = {
  ArrowLeft: "left",
  a: "left",
  A: "left",
  ArrowRight: "right",
  d: "right",
  D: "right",
  ArrowDown: "soft-drop",
  s: "soft-drop",
  S: "soft-drop",
  " ": "hard-drop",
  ArrowUp: "rotate-cw",
  x: "rotate-cw",
  X: "rotate-cw",
  z: "rotate-ccw",
  Z: "rotate-ccw",
  c: "hold",
  C: "hold",
  p: "pause",
  P: "pause",
  r: "restart",
  R: "restart"
};

const REPEATABLE_ACTIONS: InputAction[] = ["left", "right", "soft-drop"];

interface RepeatState {
  timeout?: number;
  interval?: number;
}

const DAS_DELAY = 120;
const ARR_INTERVAL = 40;

export const useInput = (handlers: InputHandlerMap, enabled: boolean) => {
  const repeatRefs = useRef<Partial<Record<InputAction, RepeatState>>>({});
  const handlerRef = useRef(handlers);

  const clearRepeat = useCallback((action: InputAction) => {
    const repeat = repeatRefs.current[action];
    if (!repeat) {
      return;
    }
    if (repeat.timeout) {
      window.clearTimeout(repeat.timeout);
    }
    if (repeat.interval) {
      window.clearInterval(repeat.interval);
    }
    delete repeatRefs.current[action];
  }, []);

  const clearAllRepeats = useCallback(() => {
    REPEATABLE_ACTIONS.forEach(clearRepeat);
  }, [clearRepeat]);

  const triggerAction = useCallback((action: InputAction, allowRepeat = false) => {
    const handler = handlerRef.current[action];
    if (handler) {
      handler();
    }
    if (allowRepeat && REPEATABLE_ACTIONS.includes(action)) {
      if (repeatRefs.current[action]) {
        return;
      }
      const timeout = window.setTimeout(() => {
        handlerRef.current[action]?.();
        const interval = window.setInterval(() => {
          handlerRef.current[action]?.();
        }, ARR_INTERVAL);
        repeatRefs.current[action] = { interval };
      }, DAS_DELAY);
      repeatRefs.current[action] = { timeout };
    }
  }, []);

  useEffect(() => {
    handlerRef.current = handlers;
  }, [handlers]);

  useEffect(() => {
    if (!enabled) {
      clearAllRepeats();
    }
  }, [enabled, clearAllRepeats]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      const action = KEYBOARD_MAP[event.key];
      if (!action) {
        return;
      }
      if ((event.target as HTMLElement)?.tagName === "INPUT") {
        return;
      }
      event.preventDefault();
      triggerAction(action, true);
    };

    const onKeyUp = (event: KeyboardEvent) => {
      const action = KEYBOARD_MAP[event.key];
      if (!action) {
        return;
      }
      clearRepeat(action);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      clearAllRepeats();
    };
  }, [clearAllRepeats, clearRepeat, enabled, triggerAction]);

  const controls = useMemo(
    () => ({
      onAction: (action: InputAction) => triggerAction(action, false),
      onActionRepeat: (action: InputAction) => triggerAction(action, true),
      clearRepeats: clearAllRepeats
    }),
    [clearAllRepeats, triggerAction]
  );

  return controls;
};
