// scenes.js — the three hand-built scenes and their difference tables.
// Every difference names the element the renderer changes in the TWIN panel,
// where it sits in panel coordinates (600 x 560), and how generous its
// click radius is. Fair, not obvious: recolors, one missing prop, one
// shifted flag — never a whole building vanishing.

export const PANEL_W = 600;
export const PANEL_H = 560;

export const LEVELS = [
  {
    id: 'market',
    title: 'Lantern Market',
    subtitle: 'Level 1 · Night bazaar',
    timeLimit: 150,
    hints: 3,
    differences: [
      { id: 'big-lantern', x: 300, y: 118, r: 40, label: 'The big centre lantern changed colour' },
      { id: 'moon', x: 512, y: 66, r: 34, label: 'The moon lost its crescent shadow' },
      { id: 'window', x: 111, y: 202, r: 30, label: 'One upstairs window went dark' },
      { id: 'cat', x: 452, y: 470, r: 34, label: 'The cat on the crates is gone' },
      { id: 'awning', x: 168, y: 348, r: 42, label: 'The left stall awning changed stripes' },
      { id: 'sign', x: 428, y: 268, r: 32, label: 'The hanging sign shows a different mark' },
      { id: 'apples', x: 262, y: 486, r: 34, label: 'The apples turned green' },
    ],
  },
  {
    id: 'harbor',
    title: 'Harbor Dawn',
    subtitle: 'Level 2 · First light',
    timeLimit: 180,
    hints: 3,
    differences: [
      { id: 'lighthouse-band', x: 92, y: 196, r: 36, label: 'A lighthouse stripe changed colour' },
      { id: 'sail', x: 330, y: 250, r: 44, label: 'The tall sail lost its stripe' },
      { id: 'flag', x: 492, y: 148, r: 32, label: 'The harbour flag changed colour' },
      { id: 'gull', x: 214, y: 92, r: 30, label: 'One gull flew away' },
      { id: 'buoy', x: 372, y: 486, r: 32, label: 'The buoy changed colour' },
      { id: 'boat-hull', x: 176, y: 420, r: 40, label: 'The small boat was repainted' },
      { id: 'sun', x: 300, y: 128, r: 38, label: 'The sun grew a ring' },
      { id: 'crate', x: 427, y: 447, r: 34, label: 'A dock crate vanished' },
      { id: 'lamp', x: 548, y: 300, r: 30, label: 'The pier lamp went out' },
    ],
  },
  {
    id: 'garden',
    title: 'Garden Conservatory',
    subtitle: 'Level 3 · Glasshouse morning',
    timeLimit: 210,
    hints: 4,
    differences: [
      { id: 'butterfly', x: 418, y: 150, r: 30, label: 'The butterfly changed colour' },
      { id: 'fountain', x: 300, y: 350, r: 46, label: 'The fountain jet changed shape' },
      { id: 'rose', x: 118, y: 420, r: 32, label: 'The roses changed colour' },
      { id: 'pot', x: 492, y: 492, r: 34, label: 'A terracotta pot is missing' },
      { id: 'bird', x: 196, y: 176, r: 30, label: 'The little bird moved' },
      { id: 'can', x: 150, y: 512, r: 32, label: 'The watering can changed colour' },
      { id: 'vine-flower', x: 528, y: 210, r: 30, label: 'A vine flower opened' },
      { id: 'stone', x: 356, y: 512, r: 32, label: 'A stepping stone shifted' },
      { id: 'leaf', x: 84, y: 250, r: 34, label: 'The big leaf turned autumn gold' },
      { id: 'lantern-g', x: 300, y: 92, r: 32, label: 'The glasshouse lantern went dark' },
      { id: 'mushroom', x: 452, y: 524, r: 30, label: 'A mushroom sprouted' },
    ],
  },
];

/** Look up one difference definition by level index and id. */
export function differenceById(levelIndex, id) {
  return LEVELS[levelIndex].differences.find((d) => d.id === id) ?? null;
}

/** Deterministic RNG so both panels (and every screenshot) match exactly. */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
