import { useCallback, useEffect, useRef } from "react";

const FRAME_TARGET = 1000 / 60;

export const useGameLoop = (
  tick: (delta: number) => void,
  running: boolean
) => {
  const frameRef = useRef<number>();
  const lastTimeRef = useRef<number | null>(null);

  const loop = useCallback(
    (time: number) => {
      if (!running) {
        return;
      }

      if (lastTimeRef.current === null) {
        lastTimeRef.current = time;
      }

      const delta = time - lastTimeRef.current;
      lastTimeRef.current = time;

      const steps = Math.max(1, Math.round(delta / FRAME_TARGET));
      const stepDelta = delta / steps;

      for (let i = 0; i < steps; i += 1) {
        tick(stepDelta);
      }

      frameRef.current = requestAnimationFrame(loop);
    },
    [running, tick]
  );

  useEffect(() => {
    if (!running) {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
      lastTimeRef.current = null;
      return;
    }

    frameRef.current = requestAnimationFrame(loop);

    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [loop, running]);
};
