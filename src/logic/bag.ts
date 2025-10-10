import { PIECE_TYPES, PieceType } from "./pieces";

export interface BagOptions {
  seed?: number;
}

const mulberry32 = (seed: number) => {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const systemRandom = () => Math.random();

export class PieceBag {
  private queue: PieceType[] = [];
  private rng: () => number;

  constructor({ seed }: BagOptions = {}) {
    this.rng = typeof seed === "number" ? mulberry32(seed) : systemRandom;
    this.refill();
  }

  draw(): PieceType {
    if (this.queue.length === 0) {
      this.refill();
    }

    const next = this.queue.shift();

    if (!next) {
      // Should never happen, but keep guard in case RNG misbehaves.
      this.refill();
      return this.draw();
    }

    return next;
  }

  peek(count = 5): PieceType[] {
    if (this.queue.length < count) {
      this.refill();
    }
    return this.queue.slice(0, count);
  }

  reset(seed?: number) {
    this.rng = typeof seed === "number" ? mulberry32(seed) : this.rng;
    this.queue = [];
    this.refill();
  }

  private refill() {
    const bag = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.rng() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    this.queue.push(...bag);
  }
}

export const seedFromISODate = (date: string): number => {
  let hash = 2166136261;
  for (let i = 0; i < date.length; i += 1) {
    hash ^= date.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};
