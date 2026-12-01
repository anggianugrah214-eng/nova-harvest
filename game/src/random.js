// A tiny seeded RNG (mulberry32): the same seed always deals the same game, which is what
// makes the staged screenshots reproducible and the autopilot honest.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A seed from the page's ?seed=, or from the clock when none is given. */
export function seedFromQuery(search) {
  const raw = new URLSearchParams(search).get('seed');
  const n = raw === null ? NaN : Number(raw);
  if (Number.isFinite(n)) return n >>> 0;
  return (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;
}
