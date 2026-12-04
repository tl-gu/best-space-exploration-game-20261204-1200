// A small seeded random source, so a seed always builds the same system and the same
// staged screenshots. mulberry32 is tiny, fast and deterministic across browsers.

/**
 * Build a random source from a 32-bit seed. Every method draws from one stream, so call
 * order decides the values: generate the system in a fixed order and it is reproducible.
 */
export function createRandom(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;

  /** The next raw value in [0, 1). */
  function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    /** A float in [min, max). */
    range(min, max) {
      return min + next() * (max - min);
    },
    /** An integer in [min, max] inclusive. */
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** One element of `array`, uniformly. */
    pick(array) {
      return array[Math.floor(next() * array.length)];
    },
    /** True with probability `p`. */
    chance(p) {
      return next() < p;
    },
    /** A new array with `array` shuffled in place order (Fisher-Yates). */
    shuffle(array) {
      const out = array.slice();
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        const tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
      }
      return out;
    },
    /** A roughly normal value around `mean` with spread `spread` (Box-Muller). */
    gaussian(mean, spread) {
      const u = Math.max(next(), 1e-9);
      const v = next();
      return mean + spread * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },
  };
}

/** Turn an arbitrary string into a stable 32-bit seed (FNV-1a). */
export function seedFromString(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
