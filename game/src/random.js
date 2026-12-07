// A tiny seeded random generator, so a screenshot seed always paints the same
// waves, gulls and dust motes. Mulberry32: small, fast, deterministic.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fixed set of points in [0,1) space, used for stars and dust motes. */
export function scatter(random, count) {
  const points = [];
  for (let i = 0; i < count; i += 1) {
    points.push({ x: random(), y: random(), r: 0.5 + random() * 1.6, p: random() * Math.PI * 2 });
  }
  return points;
}
