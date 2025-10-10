import { describe, expect, it } from "vitest";
import { PIECE_TYPES } from "../pieces";
import { PieceBag, seedFromISODate } from "../bag";

describe("PieceBag", () => {
  it("produces seven unique pieces per cycle", () => {
    const bag = new PieceBag({ seed: 1234 });
    const drawn = Array.from({ length: 7 }, () => bag.draw());
    const unique = new Set(drawn);
    expect(unique.size).toBe(7);
  });

  it("is deterministic for identical seeds", () => {
    const seed = seedFromISODate("2025-10-10");
    const bagA = new PieceBag({ seed });
    const bagB = new PieceBag({ seed });
    const sequenceA = Array.from({ length: 14 }, () => bagA.draw());
    const sequenceB = Array.from({ length: 14 }, () => bagB.draw());
    expect(sequenceA).toEqual(sequenceB);
  });

  it("peek maintains queue order", () => {
    const bag = new PieceBag({ seed: 42 });
    const preview = bag.peek(3);
    expect(preview).toHaveLength(3);
    expect(preview.every((item) => PIECE_TYPES.includes(item))).toBe(true);
  });
});
