// Dados salvos no navegador (localStorage) e gravações (IndexedDB).
const KEY = 'treino-guitarra-v1';
export const today = () => new Date().toLocaleDateString('sv-SE');
export const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
export const addDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('sv-SE'); };
export const weekStart = d => { const x = new Date(d + 'T12:00'); const wd = (x.getDay() + 6) % 7; x.setDate(x.getDate() - wd); return x.toLocaleDateString('sv-SE'); };

const defaults = () => ({
  startDate: today(), phase: 1, cycle: 1, phaseStart: today(),
  phase2Keys: [0, 7], sharps: true,
  drillBpm: { notas: 40 }, clean: {},
  runs: [], sessions: [], melodies: [], ear: {}, crit: {}, monthly: [], lastWeekly: null,
});

export let S = load();
function load() {
  try { return { ...defaults(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
  catch { return defaults(); }
}
export function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
export function replace(data) { S = { ...defaults(), ...data }; save(); }
export function reset() { S = defaults(); save(); }

export const phaseWeek = () => Math.floor(daysBetween(S.phaseStart, today()) / 7) + 1;
export const critKey = () => `c${S.cycle}p${S.phase}`;
export function crit() { return (S.crit[critKey()] ||= { regions: [false, false, false, false, false] }); }

export function addRun(drill, hits, errors) {
  S.runs.push({ date: today(), drill, hits, errors, phase: S.phase, cycle: S.cycle }); save();
}
export function addEar(type, ok) {
  const list = (S.ear[type] ||= []);
  let e = list.find(x => x.date === today());
  if (!e) { e = { date: today(), ok: 0, total: 0 }; list.push(e); }
  e.total++; if (ok) e.ok++; save();
}

// IndexedDB para áudio
let dbp;
function db() {
  return dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open('treino-guitarra-audio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('recs', { keyPath: 'id', autoIncrement: true });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction('recs', mode), st = t.objectStore('recs'), r = fn(st);
    t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error);
  });
}
export const recAdd = rec => tx('readwrite', s => s.add(rec));
export const recAll = () => tx('readonly', s => s.getAll());
export const recDel = id => tx('readwrite', s => s.delete(id));
