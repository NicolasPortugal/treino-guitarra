// Áudio: corda sintética (Karplus-Strong), cliques, drone e relógio para metrônomo/bases.
let ctx, master;
export function ac() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export const midiFreq = m => 440 * Math.pow(2, (m - 69) / 12);
export const now = () => ac().currentTime;

const cache = new Map();
function ksBuffer(m) {
  if (cache.has(m)) return cache.get(m);
  const c = ac(), sr = c.sampleRate, dur = 2.2, len = Math.floor(sr * dur);
  const buf = c.createBuffer(1, len, sr), d = buf.getChannelData(0);
  const N = Math.max(2, Math.round(sr / midiFreq(m)));
  const ring = new Float32Array(N);
  for (let i = 0; i < N; i++) ring[i] = Math.random() * 2 - 1;
  let p = 0, prev = 0;
  for (let i = 0; i < len; i++) {
    const v = ring[p]; const nxt = ring[(p + 1) % N];
    ring[p] = 0.996 * 0.5 * (v + nxt);
    d[i] = v * 0.5 + prev * 0.5; prev = v;
    p = (p + 1) % N;
  }
  cache.set(m, buf); return buf;
}

export function pluck(m, when = now(), vol = 0.5, dur = 2) {
  const c = ac(), src = c.createBufferSource(), g = c.createGain();
  src.buffer = ksBuffer(m);
  g.gain.setValueAtTime(vol, when);
  g.gain.setTargetAtTime(0, when + dur, 0.08);
  src.connect(g); g.connect(master);
  src.start(when); src.stop(when + dur + 0.6);
}

export function strum(midis, when = now(), vol = 0.35, dur = 1.8, spread = 0.025) {
  midis.forEach((m, i) => pluck(m, when + i * spread, vol, dur));
}

export function click(when = now(), accent = false, vol = 0.4) {
  const c = ac(), o = c.createOscillator(), g = c.createGain();
  o.frequency.value = accent ? 1600 : 1000;
  g.gain.setValueAtTime(vol, when);
  g.gain.exponentialRampToValueAtTime(0.001, when + 0.05);
  o.connect(g); g.connect(master); o.start(when); o.stop(when + 0.06);
}

export function wood(when = now(), vol = 0.6) {
  const c = ac(), o = c.createOscillator(), g = c.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(700, when);
  o.frequency.exponentialRampToValueAtTime(350, when + 0.08);
  g.gain.setValueAtTime(vol, when);
  g.gain.exponentialRampToValueAtTime(0.001, when + 0.12);
  o.connect(g); g.connect(master); o.start(when); o.stop(when + 0.13);
}

export function beep() { const t = now(); [0, 0.18, 0.36].forEach(d => click(t + d, true, 0.5)); }

// Drone: tônica + quinta, timbre suave.
let drone = null;
export function droneStart(pc) {
  droneStop();
  const c = ac(), g = c.createGain(), f = c.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 700;
  g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(0.12, c.currentTime + 0.8);
  const base = 36 + pc;
  const oscs = [[base, 0], [base + 12, 4], [base + 19, -4]].map(([m, det]) => {
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = midiFreq(m); o.detune.value = det;
    o.connect(f); o.start(); return o;
  });
  f.connect(g); g.connect(master);
  drone = { g, oscs };
}
export function droneStop() {
  if (!drone) return;
  const { g, oscs } = drone, t = ac().currentTime;
  g.gain.setTargetAtTime(0, t, 0.15); oscs.forEach(o => o.stop(t + 0.8)); drone = null;
}

// Relógio com agendamento antecipado. cb(passo, tempoDeAudio)
export class Clock {
  constructor(cb) { this.cb = cb; this.bpm = 80; this.sub = 1; this.timer = null; }
  start(bpm, sub = 1) {
    this.stop(); this.bpm = bpm; this.sub = sub; this.step = 0;
    this.next = now() + 0.15;
    this.timer = setInterval(() => this.tick(), 25); this.tick();
  }
  tick() {
    while (this.next < now() + 0.12) {
      this.cb(this.step, this.next);
      this.step++; this.next += 60 / this.bpm / this.sub;
    }
  }
  stop() { clearInterval(this.timer); this.timer = null; }
  get running() { return !!this.timer; }
}

// Voicing simples: baixo na região grave, notas do acorde perto do dó central.
export function voicing(root, intervals, inversion = 0) {
  const bassPc = (root + intervals[inversion % intervals.length]) % 12;
  const bass = 40 + ((bassPc - 4 + 12) % 12);
  let upper = intervals.map(i => 55 + (((root + i) - 55) % 12 + 12) % 12).sort((a, b) => a - b);
  return { bass, upper };
}
