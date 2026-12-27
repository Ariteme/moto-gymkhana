const IMAGES = 'https://files.mg-cup.ru/gymkhana-cup/figures'

// The five base figures. They are always on the site; records and pictures are
// refreshed from gymkhana-cup.ru, and these values are shown until that works.
export const FIGURES_CHECKED_AT = '2026-12-27'
export const BASE_FIGURES = [
  { name: '8 GP',         id: 1,  worldRecordStr: '00:24.71', worldRecord: 24.71, imageUrl: `${IMAGES}/60705e9d4f575.jpg` },
  { name: 'Pita GP',      id: 3,  worldRecordStr: '00:35.00', worldRecord: 35,    imageUrl: `${IMAGES}/5e9f36acacd8e.jpg` },
  { name: 'Rotations GP', id: 19, worldRecordStr: '00:18.33', worldRecord: 18.33, imageUrl: `${IMAGES}/60f594536e554.jpg` },
  { name: 'Shiso GP',     id: 2,  worldRecordStr: '00:36.84', worldRecord: 36.84, imageUrl: `${IMAGES}/5eafe7646d19b.jpg` },
  { name: 'Umigame GP',   id: 10, worldRecordStr: '00:37.75', worldRecord: 37.75, imageUrl: `${IMAGES}/5e11b6f65373f.jpg` },
]
export const isBaseFigure = name => BASE_FIGURES.some(f => f.name === name)

// Browser: { figure name: world record in seconds }; the values above if the request fails
export const loadWorldRecords = () => fetch('/api/gymkhana-maps')
  .then(r => r.json())
  .then(({ maps }) => maps)
  .catch(() => BASE_FIGURES)
  .then(figures => Object.fromEntries((figures ?? BASE_FIGURES).map(f => [f.name, f.worldRecord])))

const THRESHOLDS = [
  [105, 'A'],
  [110, 'C1'],
  [115, 'C2'],
  [120, 'C3'],
  [130, 'D1'],
  [140, 'D2'],
  [150, 'D3'],
  [160, 'D4'],
]

export function calcClass(lapTime, worldRecord) {
  if (!worldRecord || !lapTime) return null
  const pct = (lapTime / worldRecord) * 100
  for (const [threshold, label] of THRESHOLDS) {
    if (pct <= threshold) return label
  }
  return 'N'
}

export const CLASS_COLORS = {
  A:  { bg: 'rgba(255,60,60,0.15)',    text: '#ff5555', border: '#ff555540' },
  C1: { bg: 'rgba(0,255,153,0.15)',    text: '#00ff99', border: '#00ff9940' },
  C2: { bg: 'rgba(0,200,110,0.12)',    text: '#00cc77', border: '#00cc7740' },
  C3: { bg: 'rgba(0,150,80,0.12)',     text: '#009955', border: '#00995540' },
  D1: { bg: 'rgba(80,136,255,0.15)',   text: '#5588ff', border: '#5588ff40' },
  D2: { bg: 'rgba(60,100,200,0.12)',   text: '#4477dd', border: '#4477dd40' },
  D3: { bg: 'rgba(122,144,168,0.12)', text: '#7a90a8', border: '#7a90a840' },
  D4: { bg: 'rgba(86,96,112,0.10)',    text: '#566070', border: '#56607040' },
  N:  { bg: 'rgba(30,30,40,0.30)',     text: '#445566', border: '#33333340' },
}
