import { S, save, today, daysBetween, weekStart, addDays, phaseWeek, crit, recAll, recDel, replace, reset } from './store.js';
import * as P from './plan.js';
import * as T from './theory.js';
import * as A from './audio.js';
import { h, leave, cleanup, toast, drillWidget, pickDrill, singWidget, findNoteWidget, chordQualWidget, rhythmWidget, backingWidget, recorderWidget } from './widgets.js';

const main = document.getElementById('main');
const q = (el, s) => el.querySelector(s);
const keyName = pc => T.KEYS.find(k => k.pc === pc)?.name || T.noteName(pc);
const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];

// ---------- Blocos de conteúdo do plano ----------
function cBlock(el) {
  el.append(h(`<div class="card"><h3>Tirar de ouvido (C)</h3>
    <p>Material desta fase: <b>${P.melodyLevel()}</b>.</p>
    <ol><li>Escolha uma música que você conhece bem e separe o trecho. A voz do cantor é ótima para começar.</li>
    <li>Ouça algumas vezes sem guitarra e cante exatamente o que ouviu.</li>
    <li>Ache as notas <b>numa corda só</b> primeiro.</li>
    <li>Confira com a gravação e anote cada nota como <b>grau do acorde do momento</b> (ex.: “terça do G, no tempo 1”).</li>
    <li>Leve para a região sorteada abaixo e toque trechos fora de ordem (só o fim, só o meio).</li></ol>
    ${S.phase >= 2 ? '<p class="muted">Frases de solo: toque junto a 75% da velocidade e use no improviso do fim de semana.</p>' : ''}
    <div class="row"><input class="mel" placeholder="Nome da música / trecho"><button class="primary sv">✓ Tirei esta</button></div></div>`));
  const c = el.lastElementChild;
  q(c, '.sv').onclick = () => { const n = q(c, '.mel').value.trim(); if (!n) return toast('Escreva o nome do trecho');
    S.melodies.push({ date: today(), name: n, phase: S.phase, cycle: S.cycle }); save(); q(c, '.mel').value = ''; toast('Melodia registrada'); };
}

function regionPick(el, label = 'Região sorteada') {
  const kp = P.keyPc(), regs = T.regions(kp);
  const c = h(`<div class="card"><h3>${label}</h3><div class="item"><div class="big"></div><div class="sub">${T.keyLabel(kp)}</div></div><button class="nx">Sortear outra</button></div>`);
  const draw = () => q(c, '.big').textContent = T.regionLabel(P.rnd(regs));
  q(c, '.nx').onclick = draw; draw(); el.append(c);
}

function dBlock(el) {
  const ti = P.techIndex(), [name, desc] = P.TECHS[ti];
  const prev = P.TECHS.slice(0, ti).map(t => t[0]).join(', ');
  const c = h(`<div class="card"><h3>Fraseado (D): técnica da semana</h3>
    <p><b>D${ti + 1}. ${name}.</b> ${desc}</p>${prev ? `<p class="muted">Acumule as anteriores: ${prev}.</p>` : ''}
    <p class="muted">Solo sem graça tem três causas: ritmo uniforme, notas sem destino e nenhuma repetição. Bends, slides, vibrato, hammer-ons e pull-offs entram um de cada vez, nas notas alvo.</p>
    <div class="item"><div class="big">—</div><div class="sub">grau alvo da rodada</div></div><button class="nx">Sortear alvo</button></div>`);
  q(c, '.nx').onclick = () => { const d = P.rnd(P.targetDegrees()); q(c, '.big').textContent = T.DEG_NAME[d]; };
  el.append(c);
  backingWidget(el, { prog: S.phase === 1 ? 'ii–V (2 acordes)' : (S.phase === 2 ? 'ii–V (2 acordes)' : 'I–V–vi–IV'), bpm: 70, shuffle: S.phase === 3, title: 'Base lenta (4 tempos por acorde)' });
}

function eBlock(el) {
  const kp = P.keyPc(), prog = P.progOfWeek(), chords = T.progChords(kp, prog, P.sevenths());
  const regs = T.regions(kp), ri = P.regionIndex();
  const uniq = [...new Map(chords.map(c => [c.name, c])).values()];
  const c = h(`<div class="card"><h3>Progressões na mesma região (E)</h3>
    <p>Progressão da semana: <b>${prog}</b> em ${keyName(kp)}: ${chords.map(c => c.name).join(' – ')}</p>
    <ol><li>Toque a base abaixo e ache o baixo de cada acorde de ouvido antes de olhar.</li>
    <li><b>Região nova da semana:</b> ${T.regionLabel(regs[ri])}. Toque 5 min nela.</li>
    <li>Revisão em ordem sorteada: <span class="rev"></span> <button class="link rr">sortear</button></li>
    <li>Acorde sorteado (toque direto, sem passar pelos outros): <b class="ch">—</b> <button class="link cb">sortear</button></li>
    <li>Sequência sorteada com os mesmos acordes: <b class="sq">—</b> <button class="link sb">sortear</button></li>
    <li>Tríades: grupo de cordas <b class="tg"></b>, inversão de partida <b class="ti"></b> <button class="link tb">sortear</button>. Para cada acorde seguinte, use a inversão mais próxima.${P.sevenths() ? ' Nesta fase, troque por acordes com sétima.' : ''}</li>
    <li>Com a progressão fluindo, grave e sole na mesma região mirando a terça de cada acorde.</li></ol>
    <p class="muted">Mire tríades e acordes de 3 ou 4 cordas, não pestanas de 6 cordas encaixadas à força.</p></div>`);
  const rev = () => { const prevR = regs.slice(0, ri); q(c, '.rev').textContent = prevR.length ? P.shuffle(prevR).map(r => r.shape).join(' → ') : '(primeira semana: só a região nova)'; };
  q(c, '.rr').onclick = rev; rev();
  q(c, '.cb').onclick = () => { const x = P.rnd(uniq); q(c, '.ch').textContent = `${x.roman} (${x.name})`; };
  q(c, '.sb').onclick = () => q(c, '.sq').textContent = P.shuffle(uniq).map(x => x.roman).join(' – ');
  const tri = () => { q(c, '.tg').textContent = P.rnd(P.triadGroups()); q(c, '.ti').textContent = P.rnd(['fundamental', '1ª', '2ª']); };
  q(c, '.tb').onclick = tri; tri();
  el.append(c);
  backingWidget(el, { prog, keyPc: kp, targets: false, title: 'Base da progressão' });
}

// ---------- Sessões ----------
const warm = (min, mode = 'new') => ({ t: mode === 'worst' ? 'Drill com pior marca' : 'Aquecimento: drill sorteado', min, mod: 'A', r: el => {
  let id = pickDrill(mode), stop = null; const box = h('<div></div>'); el.append(box);
  const draw = () => { stop && stop(); box.innerHTML = ''; stop = drillWidget(box, id); };
  const b = h('<button class="link">sortear outro drill</button>'); b.onclick = () => { id = pickDrill('new'); draw(); }; el.append(b); draw();
} });

const SESS = {
  seg: { name: 'Segunda: ouvido e melodia', mods: ['A', 'B', 'C'], steps: () => [warm(4),
    { t: 'Foco: ouvido + tirar melodia', min: 8, r: el => { singWidget(el); cBlock(el); } },
    { t: 'Tocar de verdade', min: 2, r: el => { el.append(h('<p>Toque a mesma melodia numa região sorteada, sem parar.</p>')); regionPick(el); } }] },
  qua: { name: 'Quarta: ritmo e fraseado', mods: ['A', 'B', 'D'], steps: () => [warm(4),
    { t: 'Ritmo (2 min) + fraseado', min: 8, r: el => { rhythmWidget(el); dBlock(el); } },
    { t: 'Tocar de verdade', min: 2, r: el => { el.append(h('<p>Improvise sobre 2 acordes mirando o alvo sorteado em cada acorde.</p>')); backingWidget(el, { prog: 'ii–V (2 acordes)', bpm: 75 }); } }] },
  sex: { name: 'Sexta: progressões', mods: ['A', 'E'], steps: () => [warm(4),
    { t: 'Progressões na mesma região', min: 8, r: eBlock },
    { t: 'Tocar de verdade', min: 2, r: el => { el.append(h('<p>Toque a progressão com ritmo, sem parar.</p>')); backingWidget(el, { prog: P.progOfWeek(), targets: false }); } }] },
  opc: { name: 'Opcional: módulo mais fraco', mods: ['A'], steps: () => [warm(4),
    { t: 'Repetir o módulo mais fraco', min: 8, r: weakBlock },
    { t: 'Tocar livre', min: 2, r: el => backingWidget(el, {}) }] },
  fds: { name: 'Fim de semana (45 min)', mods: ['A', 'C', 'E', 'D'], steps: () => [warm(5, 'worst'),
    { t: 'Tirar uma música de ouvido', min: 15, r: el => { cBlock(el); findNoteWidget(el); } },
    { t: 'Progressão da música na mesma região', min: 15, r: eBlock },
    { t: 'Improviso + teste semanal', min: 10, r: el => { el.append(h('<p>Improvise 10 min. No fim, grave 1 minuto e ouça. Essa gravação é o teste semanal.</p>'));
      backingWidget(el, { prog: P.progOfWeek(), bpm: 80 }); recorderWidget(el, 'semanal', 'Teste semanal: 1 min de improviso', 60, () => { S.lastWeekly = today(); save(); }); } }] },
  min: { name: 'Sessão mínima (5 min)', mods: ['A', 'C'], steps: () => [warm(2),
    { t: 'Tirar 3 notas de ouvido', min: 3, r: el => { el.append(h('<p>Tire de ouvido 3 notas de uma melodia que você conhece. Se não tiver uma à mão, use o treino abaixo.</p>')); findNoteWidget(el); } }] },
};

function weakBlock(el) {
  const ws = weekStart(today()), done = new Set(S.sessions.filter(s => s.date >= ws).flatMap(s => s.mods));
  const missing = ['B', 'C', 'D', 'E'].filter(m => !done.has(m));
  const c = h(`<div class="card"><p>${missing.length ? `Ainda não treinados esta semana: <b>${missing.map(m => P.MODULES[m]).join(', ')}</b>.` : 'Você já passou por todos os módulos. Escolha o que achou mais difícil.'}</p>
    <div class="row">${['B', 'C', 'D', 'E'].map(m => `<button data-m="${m}" class="${missing[0] === m ? 'primary' : ''}">${m}. ${P.MODULES[m]}</button>`).join('')}</div><div class="slot"></div></div>`);
  el.append(c);
  c.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
    const slot = q(c, '.slot'); slot.innerHTML = ''; cur.extraMod = b.dataset.m;
    ({ B: el => { singWidget(el); findNoteWidget(el); chordQualWidget(el); }, C: cBlock, D: dBlock, E: eBlock })[b.dataset.m](slot);
  });
}

let cur = {};
function runSession(type) {
  const def = SESS[type], steps = def.steps();
  steps.push({ t: 'Registrar', min: 1, r: logBlock });
  cur = { type, i: 0 };
  let tleft = 0, iv = null;
  const draw = () => {
    cleanup(); clearInterval(iv);
    const s = steps[cur.i]; tleft = s.min * 60;
    main.innerHTML = '';
    const top = h(`<div class="steptop"><div class="muted">${def.name} · passo ${cur.i + 1} de ${steps.length}</div>
      <h2>${s.t} <span class="muted">(${s.min} min)</span></h2>
      <div class="row"><span class="clock big-clock">${fmt(tleft)}</span><button class="tm">▶ Cronômetro</button>
      ${cur.i > 0 ? '<button class="pv">← Voltar</button>' : ''}${cur.i < steps.length - 1 ? '<button class="primary nx">Próximo →</button>' : ''}</div></div>`);
    main.append(top);
    const body = h('<div></div>'); main.append(body); s.r(body);
    q(top, '.tm').onclick = () => {
      if (iv) { clearInterval(iv); iv = null; q(top, '.tm').textContent = '▶ Cronômetro'; return; }
      A.ac(); q(top, '.tm').textContent = '❚❚ Pausar';
      iv = setInterval(() => { tleft--; q(top, '.clock').textContent = fmt(Math.max(0, tleft)); if (tleft === 0) { A.beep(); toast('Tempo do passo acabou'); } }, 1000);
    };
    if (q(top, '.pv')) q(top, '.pv').onclick = () => { cur.i--; draw(); };
    if (q(top, '.nx')) q(top, '.nx').onclick = () => { cur.i++; draw(); };
    leave.push(() => clearInterval(iv));
    window.scrollTo(0, 0);
  };
  draw();
}
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function logBlock(el) {
  const c = h(`<div class="card"><h3>Registro da sessão</h3>
    <label>O que fiz em 1 frase<input class="note" placeholder="ex.: terça no tempo 1 sobre Dm–G, 70 bpm"></label>
    <p>Dificuldade</p><div class="row diff">${[1, 2, 3, 4, 5].map(n => `<button data-d="${n}">${n}</button>`).join('')}</div>
    <p class="muted">1 = fácil demais · 3 = desafiador na medida · 5 = não consegui</p>
    <button class="primary sv">Salvar sessão</button></div>`);
  let diff = null;
  c.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { diff = +b.dataset.d; c.querySelectorAll('[data-d]').forEach(x => x.classList.toggle('sel', x === b)); });
  q(c, '.sv').onclick = () => {
    if (!diff) return toast('Marque a dificuldade');
    const mods = [...SESS[cur.type].mods, ...(cur.extraMod ? [cur.extraMod] : [])];
    S.sessions.push({ date: today(), type: cur.type, mods, note: q(c, '.note').value.trim(), diff }); save();
    toast('Sessão salva. Bom treino!'); location.hash = '#/';
  };
  el.append(c);
}

// ---------- Critérios de fase e alertas ----------
function criteria() {
  const C = crit(), inPhase = x => x.phase === S.phase && x.cycle === S.cycle;
  if (S.phase === 1) {
    const runs = S.runs.filter(r => r.drill === 'caged' && inPhase(r));
    let base = 0, now = 0, ok = false, info = 'faça o drill CAGED com graus para medir';
    if (runs.length) {
      const first = runs[0].date;
      base = Math.max(...runs.filter(r => daysBetween(first, r.date) < 7).map(r => r.hits));
      now = Math.max(0, ...runs.filter(r => daysBetween(r.date, today()) < 7 && daysBetween(first, r.date) >= 7).map(r => r.hits));
      ok = base > 0 && now >= 2 * base; info = `semana 1: ${base} · últimos 7 dias: ${now || '—'} · meta: ${base * 2}`;
    }
    const mel = S.melodies.filter(inPhase).length, reg = C.regions.filter(Boolean).length;
    return [
      { id: 'terc', label: 'Dobrar seus acertos em 60 s no drill CAGED com graus em relação à semana 1', ok, info, auto: true },
      { id: 'mel', label: 'Tirar 3 melodias curtas de ouvido', ok: mel >= 3, info: `${mel}/3 registradas`, auto: true },
      { id: 'reg', label: 'Progressão fluindo em 3 das 5 regiões', ok: reg >= 3, info: `${reg}/5 marcadas`, regions: true },
    ];
  }
  const list = S.phase === 2
    ? [['frase', 'Transcrever uma frase de 4 compassos em até 2 sessões'], ['acordes', 'Tirar de ouvido os acordes de 1 música simples']]
    : [['musica', 'Tirar uma música inteira (acordes + melodia)'], ['solo', 'Gravar 1 minuto de solo que mira as terças']];
  return list.map(([id, label]) => ({ id, label, ok: !!C[id] }));
}

function alerts() {
  const out = [], ws = weekStart(today());
  const lastM = S.monthly.length ? S.monthly[S.monthly.length - 1].date : S.startDate;
  if (daysBetween(lastM, today()) >= 28) out.push(['warn', 'Teste mensal pendente: faça em <a href="#/testes">Testes</a>.']);
  const wd = new Date().getDay();
  if ((wd === 0 || wd === 6) && !(S.lastWeekly && S.lastWeekly >= ws)) out.push(['info', 'Fim de semana: grave o teste semanal (1 min de improviso) na sessão de fim de semana.']);
  for (const id of Object.keys(P.DRILLS)) {
    const by = {}; S.runs.filter(r => r.drill === id).forEach(r => { const k = weekStart(r.date); by[k] = Math.max(by[k] || 0, r.hits); });
    const weeks = Object.keys(by).sort();
    if (weeks.length >= 4) { const last3 = weeks.slice(-3).map(k => by[k]), before = Math.max(...weeks.slice(0, -3).map(k => by[k]));
      if (Math.max(...last3) <= before) out.push(['warn', `${P.DRILLS[id].name}: 3 semanas sem bater o recorde (${before}). Troque a variação: mude de corda/shape, ligue o metrônomo ou cante antes de tocar.`]); }
  }
  const last = S.sessions.slice(-4);
  if (last.length === 4 && last.every(s => s.diff <= 2)) out.push(['go', 'As últimas 4 sessões foram fáceis (1–2). Suba o nível: mais bpm, mais graus, frases maiores; e confira os critérios para avançar de fase.']);
  if (last.length === 4 && last.every(s => s.diff === 5)) out.push(['warn', 'As últimas 4 sessões foram no limite (5). Volte um passo: menos itens, bpm menor, frases menores.']);
  const pws = addDays(ws, -7), prev = S.sessions.filter(s => s.date >= pws && s.date < ws);
  if (prev.length) { const done = new Set(prev.flatMap(s => s.mods)), miss = ['A', 'B', 'C', 'D', 'E'].filter(m => !done.has(m));
    if (miss.length) out.push(['info', `Semana passada você pulou: ${miss.map(m => P.MODULES[m]).join(', ')}. Comece esta semana por isso (sessão opcional).`]); }
  const cr = criteria();
  if (cr.every(c => c.ok)) out.push(['go', `Critérios da fase ${S.phase} batidos! Avance em <a href="#/progresso">Progresso</a>.`]);
  else if (phaseWeek() > 6) out.push(['warn', `Fase ${S.phase} já passou de 6 semanas. Foque no que falta: ${cr.filter(c => !c.ok).map(c => c.label).join('; ')}. Se continuar travado, é hora de chamar o Claude (veja Ajuda).`]);
  if (S.phase === 3 && cr.every(c => c.ok)) out.push(['go', 'Fim do ciclo de 12 semanas: chame o Claude para montar o próximo ciclo com seus resultados (veja Ajuda).']);
  return out;
}
const alertHtml = () => alerts().map(([k, m]) => `<div class="alert ${k}">${m}</div>`).join('');

// ---------- Telas ----------
function home() {
  const wd = new Date().getDay(), type = { 1: 'seg', 3: 'qua', 5: 'sex', 2: 'opc', 4: 'opc', 0: 'fds', 6: 'fds' }[wd];
  const kp = P.keyPc(), done = S.sessions.some(s => s.date === today());
  main.innerHTML = `<div class="card hero"><div class="muted">Ciclo ${S.cycle} · Fase ${S.phase} (${['', 'Base', 'Ampliar', 'Integrar'][S.phase]}) · semana ${phaseWeek()} da fase</div>
    <h2>Hoje (${WD[wd]}): ${SESS[type].name}</h2>
    <p class="muted">Tonalidade: ${T.keyLabel(kp)} · Progressão: ${P.progOfWeek()} · Região nova: ${T.regionLabel(T.regions(kp)[P.regionIndex()])}</p>
    ${done ? '<p class="ok-txt">✓ Sessão de hoje registrada.</p>' : ''}
    <button class="primary big-btn" data-s="${type}">▶ Começar sessão</button>
    <button class="big-btn" data-s="min">Dia corrido? Sessão mínima (5 min)</button></div>
    ${alertHtml()}
    <div class="card"><h3>Outras sessões</h3><div class="row">${Object.entries(SESS).filter(([k]) => k !== type && k !== 'min').map(([k, v]) => `<button data-s="${k}">${v.name}</button>`).join('')}</div></div>
    <div class="card"><h3>Esta semana</h3>${weekSummary()}</div>`;
  main.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { A.ac(); location.hash = '#/sessao/' + b.dataset.s; });
}
function weekSummary() {
  const ws = weekStart(today()), ss = S.sessions.filter(s => s.date >= ws), done = new Set(ss.flatMap(s => s.mods));
  return `<p>${ss.length} sessão(ões). Módulos: ${['A', 'B', 'C', 'D', 'E'].map(m => `<span class="pill ${done.has(m) ? 'on' : ''}">${m}. ${P.MODULES[m]}</span>`).join(' ')}</p>`;
}

const TOOLS = {
  notas: ['Drill: Notas e oitavas', el => drillWidget(el, 'notas')], caged: ['Drill: CAGED com graus', el => drillWidget(el, 'caged')],
  intervalos: ['Drill: Intervalos da tônica', el => drillWidget(el, 'intervalos')], escala: ['Drill: Escala dentro do shape', el => drillWidget(el, 'escala')],
  canto: ['Ouvido: drone e canto', el => singWidget(el)], nota: ['Ouvido: achar a nota', el => findNoteWidget(el)],
  acorde: ['Ouvido: qualidade dos acordes', chordQualWidget], ritmo: ['Ritmo', el => rhythmWidget(el)],
  base: ['Base para improvisar', el => backingWidget(el, {})], frase: ['Fraseado (D)', dBlock], prog: ['Progressões (E)', eBlock],
  regiao: ['Sortear região', el => regionPick(el)], gravar: ['Gravador livre', el => recorderWidget(el, 'livre', 'Gravação livre', 300)],
};
function tools(id) {
  if (id && TOOLS[id]) { main.innerHTML = `<p><a href="#/ferramentas">← Ferramentas</a></p><h2>${TOOLS[id][0]}</h2>`; TOOLS[id][1](main); return; }
  main.innerHTML = `<h2>Ferramentas avulsas</h2><p class="muted">Para treinar fora da sessão guiada.</p><div class="tools">${Object.entries(TOOLS).map(([k, v]) => `<a class="tool" href="#/ferramentas/${k}">${v[0]}</a>`).join('')}</div>`;
}

function chart(points) {
  if (points.length < 2) return '<p class="muted">Poucos dados para o gráfico.</p>';
  const W = 320, H = 110, max = Math.max(...points.map(p => p[1]), 1);
  const xy = points.map((p, i) => [10 + i * (W - 20) / (points.length - 1), H - 15 - p[1] / max * (H - 30)]);
  return `<svg viewBox="0 0 ${W} ${H}" class="chart"><polyline points="${xy.map(p => p.join(',')).join(' ')}" />
    ${xy.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="3"><title>${points[i][0]}: ${points[i][1]}</title></circle>`).join('')}
    <text x="10" y="12">máx ${max}</text><text x="${W - 10}" y="${H - 2}" text-anchor="end">${points[points.length - 1][0]}</text></svg>`;
}

function progress() {
  const cr = criteria(), C = crit(), regs = T.regions(P.keyPc());
  const ear = t => { const l = S.ear[t] || []; const last = l.slice(-7), ok = last.reduce((a, b) => a + b.ok, 0), tot = last.reduce((a, b) => a + b.total, 0); return tot ? `${Math.round(ok / tot * 100)}% de ${tot} (últimos 7 dias de uso)` : 'sem dados'; };
  main.innerHTML = `<h2>Progresso</h2>${alertHtml()}
    <div class="card"><h3>Fase ${S.phase} · ciclo ${S.cycle} · semana ${phaseWeek()}</h3>
    <p class="muted">Você só passa de fase quando bater os critérios, não quando o calendário virar.</p>
    <ul class="crit">${cr.map(c => `<li class="${c.ok ? 'ok' : ''}">${c.ok ? '✓' : '○'} ${c.label}
      ${c.info ? `<div class="muted">${c.info}</div>` : ''}
      ${c.regions ? `<div class="row">${regs.map((r, i) => `<label class="chk"><input type="checkbox" data-r="${i}" ${C.regions[i] ? 'checked' : ''}> ${r.shape} (${r.start}–${r.end})</label>`).join('')}</div>` : ''}
      ${!c.auto && !c.regions ? `<label class="chk"><input type="checkbox" data-c="${c.id}" ${c.ok ? 'checked' : ''}> feito (marque depois do teste)</label>` : ''}</li>`).join('')}</ul>
    <button class="primary adv" ${cr.every(c => c.ok) ? '' : 'disabled'}>Avançar para ${S.phase === 3 ? 'o próximo ciclo' : 'a fase ' + (S.phase + 1)}</button></div>
    <div class="card"><h3>Drills (melhor marca por dia)</h3>${Object.entries(P.DRILLS).map(([id, d]) => {
      const by = {}; S.runs.filter(r => r.drill === id).forEach(r => by[r.date] = Math.max(by[r.date] || 0, r.hits));
      return `<h4>${d.name}</h4>${chart(Object.entries(by).sort())}`; }).join('')}</div>
    <div class="card"><h3>Ouvido</h3><p>Achar a nota: ${ear('nota')}</p><p>Qualidade dos acordes: ${ear('acorde')}</p></div>
    <div class="card"><h3>Melodias tiradas</h3>${S.melodies.length ? `<ul>${S.melodies.slice(-15).reverse().map(m => `<li>${m.date} · ${m.name} <span class="muted">(fase ${m.phase})</span></li>`).join('')}</ul>` : '<p class="muted">Nenhuma ainda.</p>'}</div>
    <div class="card"><h3>Últimas sessões</h3>${S.sessions.length ? `<ul>${S.sessions.slice(-15).reverse().map(s => `<li>${s.date} · ${SESS[s.type]?.name || s.type} · dif. ${s.diff}${s.note ? ' · ' + s.note : ''}</li>`).join('')}</ul>` : '<p class="muted">Nenhuma ainda.</p>'}
    <p class="muted">Toda semana responda: qual número subiu, e qual módulo eu pulei?</p></div>`;
  main.querySelectorAll('[data-r]').forEach(b => b.onchange = () => { C.regions[+b.dataset.r] = b.checked; save(); progress(); });
  main.querySelectorAll('[data-c]').forEach(b => b.onchange = () => { C[b.dataset.c] = b.checked; save(); progress(); });
  q(main, '.adv').onclick = () => {
    if (S.phase === 3) { S.cycle++; S.phase = 1; toast('Novo ciclo! Material mais difícil. Bom momento para chamar o Claude.'); } else S.phase++;
    S.phaseStart = today(); save(); progress();
  };
}

async function tests() {
  const M = { audicao: 'Audição: tirar de ouvido uma melodia que você não conhece', harmonia: 'Harmonia: achar os baixos e os acordes de uma progressão', improviso: 'Improviso: 30 s sobre uma progressão' };
  main.innerHTML = `<h2>Testes</h2>
    <div class="card"><h3>Teste semanal (5 min, fim de semana)</h3><p>Refaça 1 ou 2 drills cronometrados em <a href="#/ferramentas">Ferramentas</a> e grave 1 minuto de improviso.</p><div class="ws"></div></div>
    <div class="card"><h3>Teste mensal (a cada 4 semanas, 15 min)</h3><p class="muted">Grave os três e compare com o mês anterior. Além da velocidade, avalie o que saiu sem parar para pensar.</p><div class="ms"></div>
    <h4>Autoavaliação do improviso</h4>${['Tem frases (começo e fim)', 'Tem pausas', 'Repete e varia motivos', 'As trocas de acorde aparecem no solo'].map((t, i) => `<label class="chk block"><input type="checkbox" data-e="${i}"> ${t}</label>`).join('')}
    <label>Notas<input class="mnote" placeholder="o que melhorou, o que travou"></label><button class="primary mdone">Concluir teste mensal</button>
    ${S.monthly.length ? `<ul>${S.monthly.slice().reverse().map(m => `<li>${m.date} · improviso ${m.score}/4${m.note ? ' · ' + m.note : ''}</li>`).join('')}</ul>` : ''}</div>
    <div class="card"><h3>Gravações</h3><div class="recs muted">carregando…</div></div>`;
  recorderWidget(q(main, '.ws'), 'semanal', 'Teste semanal: 1 min de improviso', 60, () => { S.lastWeekly = today(); save(); drawRecs(); });
  Object.entries(M).forEach(([k, l]) => recorderWidget(q(main, '.ms'), 'mensal-' + k, l, k === 'improviso' ? 45 : 300, drawRecs));
  q(main, '.mdone').onclick = () => { const score = main.querySelectorAll('[data-e]:checked').length;
    S.monthly.push({ date: today(), score, note: q(main, '.mnote').value.trim(), phase: S.phase, cycle: S.cycle }); save(); toast('Teste mensal salvo'); tests(); };
  drawRecs();
}
async function drawRecs() {
  const box = q(main, '.recs'); if (!box) return;
  let recs = []; try { recs = await recAll(); } catch { box.textContent = 'Gravações indisponíveis neste navegador.'; return; }
  if (!recs.length) { box.textContent = 'Nenhuma gravação ainda.'; return; }
  box.innerHTML = ''; box.classList.remove('muted');
  recs.sort((a, b) => b.id - a.id).forEach(r => {
    const row = h(`<div class="recrow"><div><b>${r.date}</b> · ${r.label} <span class="muted">(fase ${r.phase})</span></div><audio controls src="${URL.createObjectURL(r.blob)}"></audio><button class="link del">apagar</button></div>`);
    q(row, '.del').onclick = async () => { if (confirm('Apagar esta gravação?')) { await recDel(r.id); drawRecs(); } };
    box.append(row);
  });
}

function settings() {
  const ko = sel => T.KEYS.map(k => `<option value="${k.pc}" ${k.pc === sel ? 'selected' : ''}>${k.name}</option>`).join('');
  main.innerHTML = `<h2>Ajustes</h2><div class="card">
    <label>Fase atual <select class="ph">${[1, 2, 3].map(n => `<option ${n === S.phase ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label>Ciclo <input type="number" class="cy" min="1" value="${S.cycle}" style="width:70px"></label>
    <label>Início da fase <input type="date" class="ps" value="${S.phaseStart}"></label>
    <label>Tonalidades da fase 2 (alternadas por semana) <select class="k1">${ko(S.phase2Keys[0])}</select> <select class="k2">${ko(S.phase2Keys[1])}</select></label>
    <label class="chk block"><input type="checkbox" class="sh" ${S.sharps ? 'checked' : ''}> Drill de notas inclui sustenidos</label>
    <button class="primary sv">Salvar</button></div>
    <div class="card"><h3>Backup</h3><p class="muted">Os dados ficam só neste navegador. Exporte de vez em quando (as gravações não entram no arquivo).</p>
    <div class="row"><button class="ex">Exportar dados</button><label class="btn">Importar<input type="file" class="im" accept=".json" hidden></label><button class="rs danger">Apagar tudo</button></div></div>`;
  q(main, '.sv').onclick = () => { S.phase = +q(main, '.ph').value; S.cycle = Math.max(1, +q(main, '.cy').value || 1); S.phaseStart = q(main, '.ps').value || today();
    S.phase2Keys = [+q(main, '.k1').value, +q(main, '.k2').value]; S.sharps = q(main, '.sh').checked; save(); toast('Salvo'); };
  q(main, '.ex').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' })); a.download = `treino-guitarra-${today()}.json`; a.click(); };
  q(main, '.im').onchange = async e => { try { replace(JSON.parse(await e.target.files[0].text())); toast('Dados importados'); settings(); } catch { toast('Arquivo inválido'); } };
  q(main, '.rs').onclick = () => { if (confirm('Apagar todo o histórico? Exporte antes se quiser guardar.')) { reset(); toast('Dados apagados'); settings(); } };
}

function help() {
  main.innerHTML = `<h2>Como usar</h2><div class="card">
    <ol><li>Abra o site e toque em <b>Começar sessão</b>. Ele monta a sessão do dia pelo plano (seg ouvido/melodia, qua ritmo/fraseado, sex progressões, fim de semana 45 min).</li>
    <li>Cada passo tem cronômetro e as ferramentas prontas: sorteios, drone, cadências, base, metrônomo e gravador. Tudo sorteado, nunca em ordem.</li>
    <li>No fim, registre em 1 frase e marque a dificuldade. É isso que alimenta os avisos.</li>
    <li>No fim de semana, grave o teste semanal. A cada 4 semanas, faça o teste mensal em <b>Testes</b>.</li>
    <li>Em <b>Progresso</b>, marque os critérios. O botão de avançar de fase só libera quando todos estiverem batidos.</li></ol>
    <h3>Como saber quando mudar</h3><ul>
    <li><b>Avançar de fase:</b> quando os critérios da fase ficarem verdes.</li>
    <li><b>Trocar a variação de um drill:</b> quando o site avisar 3 semanas sem recorde.</li>
    <li><b>Subir o nível:</b> 4 sessões seguidas com dificuldade 1–2. <b>Recuar:</b> 4 seguidas com 5.</li>
    <li><b>Mudar o foco da semana:</b> o módulo que você pulou vira o primeiro da semana seguinte.</li></ul></div>
    <div class="card"><h3>Quando chamar o Claude</h3><ul>
    <li>Ao terminar a fase 3 (fim do ciclo de 12 semanas): para montar o próximo ciclo com músicas e estilos seus.</li>
    <li>Se uma fase passar de 6 semanas sem bater os critérios.</li>
    <li>Se um drill continuar estagnado mesmo depois de trocar a variação.</li>
    <li>Se o treino ficar fácil ou chato por 2 semanas, ou se quiser estudar algo novo (arpejos, modos, outro estilo, leitura).</li>
    <li>Leve junto: o arquivo de <b>Ajustes → Exportar dados</b>, sua nota do teste mensal e, se quiser, uma gravação.</li></ul></div>
    <p class="muted">Os dados ficam salvos só neste navegador e aparelho. Para usar no celular, abra sempre pelo mesmo navegador.</p>`;
}

// ---------- Rotas ----------
function route() {
  cleanup(); A.droneStop();
  const [, page, arg] = location.hash.replace(/^#\/?/, '#/').split('/');
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#/' + (page || '')));
  if (page === 'sessao' && SESS[arg]) return runSession(arg);
  const view = { ferramentas: () => tools(arg), progresso: progress, testes: tests, ajustes: settings, ajuda: help }[page] || home;
  view();
}
window.addEventListener('hashchange', route);
route();
