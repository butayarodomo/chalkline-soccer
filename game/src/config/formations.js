/**
 * 7v7 tactical formation anchors normalized to [-1..+1] half-pitch space.
 * xFrac is signed relative to attacking direction (+1 = toward opponent goal).
 */
export const FORMATIONS = {
  '2-2-2': {
    id: '2-2-2',
    label: '2-2-2 Diamond',
    anchors: [
      { role: 'GK', xFrac: -0.94, yFrac: 0.0 },
      { role: 'DEF', xFrac: -0.54, yFrac: -0.38 },
      { role: 'DEF', xFrac: -0.54, yFrac: 0.38 },
      { role: 'MID', xFrac: -0.06, yFrac: -0.50 },
      { role: 'MID', xFrac: 0.04, yFrac: 0.44 },
      { role: 'FWD', xFrac: 0.48, yFrac: -0.28 },
      { role: 'FWD', xFrac: 0.56, yFrac: 0.26 },
    ],
  },
  '3-2-1': {
    id: '3-2-1',
    label: '3-2-1 Press Trap',
    anchors: [
      { role: 'GK', xFrac: -0.94, yFrac: 0.0 },
      { role: 'DEF', xFrac: -0.56, yFrac: -0.46 },
      { role: 'DEF', xFrac: -0.60, yFrac: 0.0 },
      { role: 'MID', xFrac: -0.50, yFrac: 0.46 },
      { role: 'MID', xFrac: 0.06, yFrac: -0.34 },
      { role: 'FWD', xFrac: 0.14, yFrac: 0.34 },
      { role: 'FWD', xFrac: 0.60, yFrac: 0.0 },
    ],
  },
  '2-3-1': {
    id: '2-3-1',
    label: '2-3-1 Triangles',
    anchors: [
      { role: 'GK', xFrac: -0.94, yFrac: 0.0 },
      { role: 'DEF', xFrac: -0.56, yFrac: -0.34 },
      { role: 'DEF', xFrac: -0.56, yFrac: 0.34 },
      { role: 'MID', xFrac: 0.02, yFrac: -0.62 },
      { role: 'MID', xFrac: -0.02, yFrac: 0.0 },
      { role: 'FWD', xFrac: 0.08, yFrac: 0.62 },
      { role: 'FWD', xFrac: 0.62, yFrac: 0.0 },
    ],
  },
};

export const FORMATION_ORDER = ['2-2-2', '3-2-1', '2-3-1'];
