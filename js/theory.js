// Teoria musical: notas, tonalidades, acordes, regiões CAGED.
export const SHARP = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
export const FLAT = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
const FLAT_KEYS = new Set([5, 10, 3, 8, 1]);
export const NATURALS = [0, 2, 4, 5, 7, 9, 11];

export const KEYS = [
  { name: 'C', pc: 0, minor: 'Am' }, { name: 'G', pc: 7, minor: 'Em' },
  { name: 'D', pc: 2, minor: 'Bm' }, { name: 'A', pc: 9, minor: 'F#m' },
  { name: 'E', pc: 4, minor: 'C#m' }, { name: 'F', pc: 5, minor: 'Dm' },
  { name: 'Bb', pc: 10, minor: 'Gm' }, { name: 'Eb', pc: 3, minor: 'Cm' },
];

export const mod12 = n => ((n % 12) + 12) % 12;
export const noteName = (pc, keyPc) => (keyPc != null && FLAT_KEYS.has(keyPc) ? FLAT : SHARP)[mod12(pc)];
export const keyLabel = pc => { const k = KEYS.find(k => k.pc === pc); return k ? `${k.name} maior / ${k.minor}` : noteName(pc); };

export const MAJOR = [0, 2, 4, 5, 7, 9, 11];
export const DEG = { '1': 0, 'b2': 1, '2': 2, 'b3': 3, '3': 4, '4': 5, '#4': 6, 'b5': 6, '5': 7, 'b6': 8, '6': 9, 'b7': 10, '7': 11, '9': 2 };
export const DEG_NAME = { '1': 'tônica', '2': 'segunda', 'b3': 'terça menor', '3': 'terça', '4': 'quarta', '5': 'quinta', '6': 'sexta', 'b7': 'sétima menor', '7': 'sétima', '9': 'nona', '#4': 'quarta aumentada', 'b6': 'sexta menor', 'b2': 'segunda menor' };
export const ROMAN = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
const TRIAD = ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'];
const SEV = ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7b5'];
export const QUAL = { maj: [0, 4, 7], min: [0, 3, 7], dim: [0, 3, 6], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], '7': [0, 4, 7, 10], m7b5: [0, 3, 6, 10] };
const SUFFIX = { maj: '', min: 'm', dim: '°', maj7: '7M', m7: 'm7', '7': '7', m7b5: 'm7(b5)' };
const SEV_OF = { maj: 'maj7', min: 'm7', dim: 'm7b5' };

// Progressões: cada item é [grau da escala (0-6), qualidade opcional]
export const PROGS = {
  'I–V–vi–IV': [[0], [4], [5], [3]],
  'I–vi–IV–V': [[0], [5], [3], [4]],
  'ii–V (2 acordes)': [[1], [4]],
  'ii–V–I': [[1], [4], [0], [0]],
  'Blues 12 compassos': [[0, '7'], [0, '7'], [0, '7'], [0, '7'], [3, '7'], [3, '7'], [0, '7'], [0, '7'], [4, '7'], [3, '7'], [0, '7'], [4, '7']],
};

export function chord(keyPc, deg, q, sevenths = false) {
  let qual = q || (sevenths ? SEV : TRIAD)[deg];
  const root = mod12(keyPc + MAJOR[deg]);
  const toneQ = QUAL[qual].length === 4 ? qual : SEV_OF[qual];
  return {
    root, q: qual, roman: ROMAN[deg], intervals: QUAL[qual],
    name: noteName(root, keyPc) + SUFFIX[qual],
    tone: d => mod12(root + QUAL[toneQ][{ '1': 0, '3': 1, '5': 2, '7': 3 }[d]]),
  };
}

export function progChords(keyPc, progName, sevenths = false) {
  return PROGS[progName].map(([d, q]) => chord(keyPc, d, q, sevenths));
}

// Regiões CAGED do acorde I da tonalidade, ordenadas pelo braço.
export function regions(keyPc) {
  const f6 = mod12(keyPc - 4), f5 = mod12(keyPc - 9), f4 = mod12(keyPc - 2);
  const up = (f, min) => (f < min ? f + 12 : f);
  const list = [
    { shape: 'C', start: up(f5, 3) - 3 },
    { shape: 'A', start: f5 },
    { shape: 'G', start: up(f6, 3) - 3 },
    { shape: 'E', start: f6 },
    { shape: 'D', start: f4 },
  ];
  return list.map(r => ({ ...r, end: r.start + 3 })).sort((a, b) => a.start - b.start);
}
export const regionLabel = r => `shape de ${r.shape} (casas ${r.start}–${r.end})`;
