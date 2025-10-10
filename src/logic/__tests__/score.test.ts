import { describe, expect, it } from "vitest";
import { calculateDropScore, calculateLineClearScore, levelForLines } from "../score";

describe("score system", () => {
  it("awards drop points", () => {
    expect(calculateDropScore(5, "soft")).toBe(5);
    expect(calculateDropScore(5, "hard")).toBe(10);
  });

  it("calculates line clears with levels", () => {
    const { score } = calculateLineClearScore(4, {
      level: 3,
      combo: 0,
      backToBack: false,
      tSpin: false,
      miniTSpin: false
    });
    expect(score).toBe(2400);
  });

  it("applies back-to-back bonus", () => {
    const { score } = calculateLineClearScore(4, {
      level: 2,
      combo: 2,
      backToBack: true,
      tSpin: false,
      miniTSpin: false
    });
    expect(score).toBeGreaterThan(1600);
  });

  it("increments level every 10 lines", () => {
    expect(levelForLines(0)).toBe(1);
    expect(levelForLines(9)).toBe(1);
    expect(levelForLines(10)).toBe(2);
  });
});
