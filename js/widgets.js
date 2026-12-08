// Ferramentas reutilizáveis: drills, ouvido, ritmo, base, gravador.
import * as A from './audio.js';
import * as T from './theory.js';
import { S, save, addRun, addEar, today, weekStart, recAdd } from './store.js';
import * as P from './plan.js';

export const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const leave = [];
export function cleanup() { while (leave.length) try { leave.pop()(); } catch {} }
export function toast(msg) {
  const t = h(`<div class="toast">${msg}</div>`); document.body.append(t); setTimeout(() => t.remove(), 2600);
}
const q = (el, s) => el.querySelector(s);
const keyOpts = sel => T.KEYS.map(k => `<option value="${k.pc}" ${k.pc === sel ? 'selected' : ''}>${k.name} / ${k.minor}</option>`).join('');

// ---------- Drills cronometrados (módulo A) ----------
const ALL_NOTES = () => (S.sharps ? [...Array(12).keys()] : T.NATURALS);
const SHAPES = ['C', 'A', 'G', 'E', 'D'];
function drillItem(id) {
  const n = P.rnd(ALL_NOTES()), k = P.rnd(T.KEYS).pc;
  if (id === 'notas') return { big: T.noteName(n), sub: `corda ${P.rnd([1, 2, 3, 4, 5, 6])}` };
  if (id === 'caged') {
    const d = P.rnd(P.cagedDegrees()), sh = P.rnd(SHAPES), dn = { '1': 'Tônica', '3': 'Terça', '5': 'Quinta', '7': 'Sétima (7M)' }[d];
    return { big: `${dn} de ${T.noteName(n)}`, sub: `no shape de ${sh}`, ans: T.noteName(n + T.DEG[d]) };
  }
  if (id === 'intervalos') {
    const d = P.rnd(['b3', '4', '6', 'b7', '9']);
    return { big: `${d} de ${T.noteName(k, k)}`, sub: `${T.DEG_NAME[d]} · em 2 lugares`, ans: T.noteName(k + T.DEG[d], k) };
  }
  const d = P.rnd(['1', '2', '3', '4', '5', '6', '7']);
  return { big: `Grau ${d}`, sub: `${T.noteName(k, k)} maior, shape de ${P.rnd(SHAPES)}`, ans: T.noteName(k + T.DEG[d], k) };
}

export function pickDrill(mode = 'new') {
  const ws = weekStart(today()), week = S.runs.filter(r => r.date >= ws);
  const ids = Object.keys(P.DRILLS);
  if (mode === 'worst' && week.length) {
    const best = id => Math.max(0, ...week.filter(r => r.drill === id).map(r => r.hits));
    const done = ids.filter(id => week.some(r => r.drill === id));
    return done.sort((a, b) => best(a) - best(b))[0];
  }
  const fresh = ids.filter(id => !week.some(r => r.drill === id));
  return P.rnd(fresh.length ? fresh : ids);
}

export function drillWidget(el, id) {
  const D = P.DRILLS[id];
  const w = h(`<div class="card drill">
    <h3>${D.name}</h3><p class="muted">${D.desc}</p>
    <div class="item"><div class="big"></div><div class="sub"></div><button class="link reveal">mostrar resposta</button><div class="ans"></div></div>
    <div class="row"><span class="clock">60</span><span class="score">✓ 0 · ✗ 0</span></div>
    <div class="row"><button class="ok big-btn">✓ Acertei</button><button class="err big-btn">✗ Errei</button></div>
    <div class="row"><button class="go primary">▶ Iniciar 60 s</button>${id === 'notas' ? `<label class="chk"><input type="checkbox" class="met"> metrônomo <b class="bpm">${S.drillBpm.notas}</b> bpm</label>` : ''}</div>
    <div class="result muted"></div></div>`);
  el.append(w);
  let item, last = '', hits = 0, errs = 0, running = false, t = 0, iv;
  const met = new A.Clock((s, time) => A.click(time, s % 4 === 0, 0.3));
  const next = () => { do { item = drillItem(id); } while (item.big + item.sub === last); last = item.big + item.sub;
    q(w, '.big').textContent = item.big; q(w, '.sub').textContent = item.sub; q(w, '.ans').textContent = '';
    q(w, '.reveal').style.display = item.ans ? '' : 'none'; };
  const score = () => q(w, '.score').textContent = `✓ ${hits} · ✗ ${errs}`;
  const stop = () => { clearInterval(iv); running = false; met.stop(); q(w, '.go').disabled = false; };
  const finish = () => {
    stop(); A.beep(); addRun(id, hits, errs);
    const prev = S.runs.filter(r => r.drill === id && r.date < weekStart(today()));
    const best = prev.length ? Math.max(...prev.map(r => r.hits)) : null;
    let msg = `Resultado: ${hits} acertos, ${errs} erros.` + (best != null ? ` Seu recorde antes desta semana: ${best}.` : '');
    if (id === 'notas' && q(w, '.met').checked) {
      S.clean.notas = errs === 0 ? (S.clean.notas || 0) + 1 : 0;
      if (S.clean.notas >= 2) { S.drillBpm.notas += 4; S.clean.notas = 0; msg += ` Limpo 2 vezes seguidas: metrônomo sobe para ${S.drillBpm.notas} bpm.`; q(w, '.bpm').textContent = S.drillBpm.notas; }
      save();
    }
    q(w, '.result').textContent = msg;
  };
  q(w, '.reveal').onclick = () => q(w, '.ans').textContent = item.ans;
  q(w, '.ok').onclick = () => { if (running) { hits++; score(); } next(); };
  q(w, '.err').onclick = () => { if (running) { errs++; score(); } next(); };
  q(w, '.go').onclick = () => {
    hits = errs = 0; score(); t = 60; running = true; q(w, '.go').disabled = true; q(w, '.result').textContent = ''; next();
    if (id === 'notas' && q(w, '.met').checked) met.start(S.drillBpm.notas);
    iv = setInterval(() => { t--; q(w, '.clock').textContent = t; if (t <= 0) finish(); }, 1000);
  };
  next(); leave.push(stop); return stop;
}

// ---------- Ouvido: cantar graus sobre drone ----------
export function singWidget(el, keyPc = P.keyPc()) {
  const w = h(`<div class="card"><h3>Drone e canto</h3>
    <p class="muted">Com o drone tocando, cante o grau sorteado direto, sem passar pelos vizinhos. Depois confira ouvindo a resposta e ache na guitarra.</p>
    <div class="row"><select class="key">${keyOpts(keyPc)}</select><button class="drone">▶ Drone</button></div>
    <div class="item"><div class="big">—</div><div class="sub"></div></div>
    <div class="row"><button class="primary nx">Sortear grau</button><button class="ans">Ouvir resposta</button></div>
    <div class="row"><button class="cal">Calibrar: 1-3-5 e 1-2-3-4-5 em ordem (1ª semana)</button></div></div>`);
  el.append(w);
  let on = false, deg = null;
  const kp = () => +q(w, '.key').value;
  const midi = d => 60 + ((kp() + T.DEG[d]) % 12 + 12) % 12 - (kp() > 6 ? 12 : 0);
  q(w, '.drone').onclick = () => { on = !on; on ? A.droneStart(kp()) : A.droneStop(); q(w, '.drone').textContent = on ? '■ Parar drone' : '▶ Drone'; };
  q(w, '.key').onchange = () => on && A.droneStart(kp());
  q(w, '.nx').onclick = () => { let d; do d = P.rnd(P.earDegrees()); while (d === deg && P.earDegrees().length > 1); deg = d;
    q(w, '.big').textContent = d; q(w, '.sub').textContent = `cante a ${T.DEG_NAME[d]}`; };
  q(w, '.ans').onclick = () => deg && A.pluck(midi(deg), A.now(), 0.7);
  q(w, '.cal').onclick = () => { const t = A.now(); ['1', '3', '5', '1', '2', '3', '4', '5'].forEach((d, i) => A.pluck(midi(d), t + i * 0.7 + (i > 2 ? 0.7 : 0), 0.6)); };
  leave.push(A.droneStop);
}

// ---------- Ouvido: achar a nota depois da cadência ----------
function playCadence(kp, t) {
  [0, 3, 4, 0].forEach((d, i) => { const c = T.chord(kp, d); const v = A.voicing(c.root, c.intervals);
    A.pluck(v.bass, t + i * 0.8, 0.5, 0.8); A.strum(v.upper, t + i * 0.8, 0.3, 0.8); });
  return t + 3.4;
}
export function findNoteWidget(el, keyPc = P.keyPc()) {
  const degs = P.earDegrees();
  const w = h(`<div class="card"><h3>Achar a nota</h3>
    <p class="muted">Ouça a cadência que define o tom, depois uma nota. Cante, diga o grau e ache no braço em até 3 tentativas. Depois marque o grau.</p>
    <div class="row"><select class="key">${keyOpts(keyPc)}</select><button class="primary nx">▶ Nova rodada</button><button class="rep">Repetir nota</button><button class="cad">Repetir cadência</button></div>
    <div class="opts">${degs.map(d => `<button data-d="${d}">${d}</button>`).join('')}</div>
    <div class="fb big-fb"></div><div class="muted st"></div></div>`);
  el.append(w);
  let midi = null, deg = null, answered = true, ok = 0, tot = 0;
  const kp = () => +q(w, '.key').value;
  q(w, '.nx').onclick = () => { deg = P.rnd(degs); const pc = T.mod12(kp() + T.DEG[deg]); midi = 57 + T.mod12(pc - 9) + (Math.random() < 0.4 ? 12 : 0);
    answered = false; q(w, '.fb').textContent = ''; A.pluck(midi, playCadence(kp(), A.now() + 0.05), 0.7); };
  q(w, '.rep').onclick = () => midi && A.pluck(midi, A.now(), 0.7);
  q(w, '.cad').onclick = () => playCadence(kp(), A.now() + 0.05);
  w.querySelectorAll('.opts button').forEach(b => b.onclick = () => {
    if (answered || !deg) return; answered = true; const good = b.dataset.d === deg; tot++; if (good) ok++;
    addEar('nota', good);
    q(w, '.fb').innerHTML = (good ? '✓ Certo! ' : `✗ Era o grau <b>${deg}</b>. `) + `Nota: ${T.noteName(midi % 12, kp())}`;
    q(w, '.st').textContent = `Hoje nesta tela: ${ok}/${tot}`;
  });
}

// ---------- Ouvido: qualidade dos acordes / inversões ----------
const QL = { maj: 'Maior', min: 'Menor', maj7: '7M', m7: 'm7', '7': '7 (dominante)', inv0: 'Fundamental', inv1: '1ª inversão', inv2: '2ª inversão' };
export function chordQualWidget(el) {
  const w = h(`<div class="card"><h3>Qualidade dos acordes</h3>
    <p class="muted">Ouça o acorde (arpejado e depois junto) e diga o que é. Raiz sorteada a cada rodada.</p>
    ${P.inversionsOn() ? '<div class="row"><select class="mode"><option value="q">Qualidade</option><option value="i">Inversões (acorde maior)</option></select></div>' : ''}
    <div class="row"><button class="primary nx">▶ Novo acorde</button><button class="rep">Repetir</button></div>
    <div class="opts"></div><div class="fb big-fb"></div><div class="muted st"></div></div>`);
  el.append(w);
  let cur = null, notes = [], answered = true, ok = 0, tot = 0;
  const opts = () => (q(w, '.mode') && q(w, '.mode').value === 'i') ? ['inv0', 'inv1', 'inv2'] : P.chordQuals();
  const drawOpts = () => { q(w, '.opts').innerHTML = opts().map(o => `<button data-o="${o}">${QL[o]}</button>`).join('');
    w.querySelectorAll('.opts button').forEach(b => b.onclick = () => answer(b.dataset.o)); };
  const play = () => { const t = A.now() + 0.05; notes.forEach((m, i) => A.pluck(m, t + i * 0.35, 0.45, 1)); A.strum(notes, t + notes.length * 0.35 + 0.3, 0.35, 2); };
  const answer = o => { if (answered) return; answered = true; const good = o === cur; tot++; if (good) ok++; addEar('acorde', good);
    q(w, '.fb').textContent = good ? '✓ Certo!' : `✗ Era: ${QL[cur]}`; q(w, '.st').textContent = `Hoje nesta tela: ${ok}/${tot}`; };
  q(w, '.nx').onclick = () => {
    cur = P.rnd(opts()); const root = 48 + Math.floor(Math.random() * 12);
    if (cur.startsWith('inv')) { const k = +cur[3]; notes = [0, 4, 7].map(i => root + i).map((m, i) => i < k ? m + 12 : m).sort((a, b) => a - b); }
    else notes = T.QUAL[cur].map(i => root + i);
    answered = false; q(w, '.fb').textContent = ''; play();
  };
  q(w, '.rep').onclick = () => notes.length && play();
  if (q(w, '.mode')) q(w, '.mode').onchange = drawOpts;
  drawOpts();
}

// ---------- Ritmo ----------
export function rhythmWidget(el, level = P.rhythmLevel()) {
  const sub = level === 1 ? 2 : 4, labels = level === 1 ? ['1', 'e'] : ['1', 'e', '&', 'a'];
  const w = h(`<div class="card"><h3>Ritmo</h3>
    <p class="muted">${level === 1 ? 'Colcheias e pausas.' : 'Semicolcheias e síncopes.'} Ouça, bata palma ou toque numa nota só junto, depois diga onde cada nota cai. Use também padrões tirados de músicas.</p>
    <div class="row"><button class="primary nx">Novo padrão</button><button class="play">▶ Tocar</button><label class="chk"><input type="checkbox" class="hide"> ditado (esconder)</label></div>
    <div class="row"><label>bpm <input type="number" class="bpm" value="70" min="40" max="160" style="width:70px"></label></div>
    <div class="grid"></div></div>`);
  el.append(w);
  let pat = [];
  const gen = () => {
    const n = sub * 4, p = level === 1 ? 0.55 : 0.45;
    do { pat = Array.from({ length: n }, (_, i) => Math.random() < (i % sub === 0 ? p + 0.1 : p)); }
    while (pat.filter(Boolean).length < 3 || (level === 2 && pat.filter((x, i) => x && i % 2).length < 2));
    draw();
  };
  const draw = (hl = -1) => {
    const hide = q(w, '.hide').checked;
    q(w, '.grid').innerHTML = pat.map((x, i) => `<div class="cell ${!hide && x ? 'on' : ''} ${i % sub === 0 ? 'beat' : ''} ${i === hl ? 'hl' : ''}"><span>${i % sub === 0 ? i / sub + 1 : labels[i % sub]}</span></div>`).join('');
  };
  const clock = new A.Clock((s, t) => {
    const n = pat.length, countIn = sub * 4;
    if (s % sub === 0) A.click(t, s % (sub * 4) === 0, s < countIn ? 0.45 : 0.18);
    if (s >= countIn) { const i = (s - countIn) % n; if (pat[i]) A.wood(t);
      setTimeout(() => draw(i), Math.max(0, (t - A.now()) * 1000)); }
    if (s >= countIn + n * 2) { clock.stop(); setTimeout(() => draw(), 300); }
  });
  q(w, '.nx').onclick = gen; q(w, '.hide').onchange = () => draw();
  q(w, '.play').onclick = () => clock.start(+q(w, '.bpm').value || 70, sub);
  gen(); leave.push(() => clock.stop());
}

// ---------- Base de acompanhamento ----------
export function backingWidget(el, o = {}) {
  const kp0 = o.keyPc ?? P.keyPc(), prog0 = o.prog || P.progOfWeek();
  const w = h(`<div class="card"><h3>${o.title || 'Base para tocar'}</h3>
    <div class="row"><select class="key">${keyOpts(kp0)}</select>
    <select class="prog">${Object.keys(T.PROGS).map(p => `<option ${p === prog0 ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
    <div class="row"><label>bpm <input type="number" class="bpm" value="${o.bpm || 80}" min="40" max="200" style="width:70px"></label>
    <label class="chk"><input type="checkbox" class="shuf" ${o.shuffle ? 'checked' : ''}> ordem aleatória</label>
    <label class="chk"><input type="checkbox" class="tgt" ${o.targets === false ? '' : 'checked'}> nota alvo</label>
    <label class="chk"><input type="checkbox" class="sev" ${P.sevenths() ? 'checked' : ''}> com sétima</label></div>
    <div class="row"><button class="primary play">▶ Tocar base</button></div>
    <div class="now"><div class="chordnow">—</div><div class="target"></div><div class="muted nextc"></div></div></div>`);
  el.append(w);
  let order = [], chords = [], targets = [];
  const build = () => {
    chords = T.progChords(+q(w, '.key').value, q(w, '.prog').value, q(w, '.sev').checked);
    let idx = chords.map((_, i) => i);
    if (q(w, '.shuf').checked) { let s; do s = P.shuffle(idx); while (order.length && s[0] === order[order.length - 1] && s.length > 1); idx = s; }
    order = idx; targets = order.map(() => P.rnd(P.targetDegrees()));
  };
  const show = (i, t) => setTimeout(() => {
    const c = chords[order[i]], d = targets[i], kp = +q(w, '.key').value;
    q(w, '.chordnow').textContent = `${c.name}  (${c.roman})`;
    q(w, '.target').textContent = q(w, '.tgt').checked ? `alvo: ${T.DEG_NAME[d]} = ${T.noteName(c.tone(d), kp)}` : '';
    const nx = chords[order[(i + 1) % order.length]]; q(w, '.nextc').textContent = `próximo: ${nx.name}`;
  }, Math.max(0, (t - A.now()) * 1000));
  const clock = new A.Clock((s, t) => {
    const beat = s % 4, bar = Math.floor(s / 4), i = bar % order.length;
    if (beat === 0 && i === 0 && bar > 0) build();
    const c = chords[order[i]], v = A.voicing(c.root, c.intervals);
    A.click(t, beat === 0, 0.12);
    if (beat === 0) { A.pluck(v.bass, t, 0.55, 1.6); A.strum(v.upper, t, 0.3, 1.4); show(i, t); }
    if (beat === 2) A.strum(v.upper, t, 0.2, 1.2);
  });
  const toggle = () => { if (clock.running) { clock.stop(); q(w, '.play').textContent = '▶ Tocar base'; }
    else { order = []; build(); clock.start(+q(w, '.bpm').value || 80); q(w, '.play').textContent = '■ Parar'; } };
  q(w, '.play').onclick = toggle;
  ['.key', '.prog', '.sev', '.shuf'].forEach(s => q(w, s).onchange = () => { if (clock.running) { clock.stop(); toggle(); } });
  q(w, '.bpm').onchange = () => { if (clock.running) clock.bpm = +q(w, '.bpm').value || 80; };
  leave.push(() => clock.stop());
}

// ---------- Gravador ----------
export function recorderWidget(el, kind, label, maxSec = 60, onSaved) {
  const w = h(`<div class="card rec"><h3>🎙 ${label}</h3>
    <div class="row"><button class="primary go">● Gravar</button><span class="clock">0 s</span><span class="muted">máx. ${maxSec} s</span></div>
    <div class="out"></div></div>`);
  el.append(w);
  let mr, stream, iv, sec = 0, chunks = [];
  const stop = () => { clearInterval(iv); if (mr && mr.state === 'recording') mr.stop(); };
  q(w, '.go').onclick = async () => {
    if (mr && mr.state === 'recording') return stop();
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
    catch { toast('Sem acesso ao microfone. Permita o microfone no navegador.'); return; }
    chunks = []; mr = new MediaRecorder(stream);
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    mr.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
      await recAdd({ date: today(), kind, label, blob, phase: S.phase, cycle: S.cycle });
      q(w, '.out').innerHTML = ''; const a = document.createElement('audio'); a.controls = true; a.src = URL.createObjectURL(blob); q(w, '.out').append(a);
      q(w, '.go').textContent = '● Gravar de novo'; toast('Gravação salva em Testes'); onSaved && onSaved();
    };
    mr.start(); sec = 0; q(w, '.go').textContent = '■ Parar';
    iv = setInterval(() => { sec++; q(w, '.clock').textContent = sec + ' s'; if (sec >= maxSec) stop(); }, 1000);
  };
  leave.push(stop);
}
