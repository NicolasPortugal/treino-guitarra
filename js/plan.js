// Regras do plano de treino (v4): o que cada fase usa.
import { S, phaseWeek, today } from './store.js';
import { KEYS, PROGS } from './theory.js';

export function seeded(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
export const rnd = arr => arr[Math.floor(Math.random() * arr.length)];
export function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const adv = () => S.cycle > 1; // a partir do 2º ciclo o material fica mais difícil

export function keyPc() {
  if (adv() || S.phase === 3) return KEYS[Math.floor(seeded(today()) * KEYS.length)].pc;
  if (S.phase === 2) return S.phase2Keys[(phaseWeek() - 1) % 2];
  return 0;
}
export const earDegrees = () => S.phase === 1 && !adv() ? ['1', '3', '5'] : S.phase === 2 && !adv() ? ['1', '2', '3', '4', '5', '6', '7'] : ['1', '2', 'b3', '3', '4', '5', '6', 'b7', '7'];
export const chordQuals = () => S.phase === 1 && !adv() ? ['maj', 'min'] : ['maj', 'min', 'maj7', 'm7', '7'];
export const inversionsOn = () => S.phase === 3 || adv();
export const cagedDegrees = () => S.phase === 1 && !adv() ? ['1', '3', '5'] : ['1', '3', '5', '7'];
export const targetDegrees = () => S.phase === 1 && !adv() ? ['3', '5'] : ['3', '5', '7'];
export const sevenths = () => S.phase === 3 || adv();
export const rhythmLevel = () => S.phase === 1 && !adv() ? 1 : 2;
export const triadGroups = () => S.phase === 1 && !adv() ? ['1-2-3'] : S.phase === 2 && !adv() ? ['1-2-3', '2-3-4'] : ['1-2-3', '2-3-4', '3-4-5'];
export const regionIndex = () => (phaseWeek() - 1) % 5;

export function progOfWeek() {
  if (S.phase === 1 && !adv()) return 'I–V–vi–IV';
  if (S.phase === 2 && !adv()) return phaseWeek() % 2 ? 'ii–V–I' : 'Blues 12 compassos';
  const all = Object.keys(PROGS).filter(p => p !== 'ii–V (2 acordes)');
  return all[Math.floor(seeded('p' + today()) * all.length)];
}

export const melodyLevel = () => ({ 1: 'melodias curtas de 3 a 5 notas', 2: 'frases de 5 a 8 notas, riffs e linhas de baixo', 3: 'melodias inteiras e frases de solo' })[S.phase];

export const TECHS = [
  ['Chegar no tempo 1', 'Escolha a nota alvo do próximo acorde e caia nela exatamente no tempo 1 da troca. Comece com 1 nota por compasso; só depois encha o caminho.'],
  ['Aproximação', 'Chegue no alvo por cima pela escala, por baixo meio tom cromaticamente, ou cercando (uma acima, uma abaixo, depois o alvo).'],
  ['Motivo e variação', 'Toque uma ideia de 3 a 5 notas e repita mudando só a última nota para o alvo do acorde atual.'],
  ['Ritmo antes de notas', 'Fixe uma célula rítmica e improvise só com 3 notas. Depois troque a célula.'],
  ['Pergunta e resposta', '2 compassos tocando, 2 de silêncio. O silêncio é parte da frase.'],
  ['Proibido escada', 'Nunca mais de 4 notas seguidas na mesma direção pela escala. Use saltos de terça e arpejos.'],
  ['Valorize o alvo', 'Na nota alvo, use bend, slide ou vibrato e segure.'],
  ['Frase com destino', 'Sobre I–IV–V–I: no I termine na terça; no IV mude de direção e termine na quinta; no V crie tensão sem resolver; no I resolva na tônica ou na terça. Depois repita mudando só o final de cada compasso.'],
];
export function techIndex() {
  const w = phaseWeek();
  if (adv() || S.phase === 3) return 7;
  if (S.phase === 1) return Math.min(w - 1, 3);
  return Math.min(4 + w - 1, 6);
}

export const DRILLS = {
  notas: { name: 'Notas e oitavas', desc: 'Sorteie nota e corda. Ache a nota naquela corda (e a oitava). Cante a nota antes de tocar.' },
  caged: { name: 'CAGED com graus', desc: 'Ache só aquele grau naquele shape, sem montar o acorde antes. Cante o grau antes de tocar.' },
  intervalos: { name: 'Intervalos da tônica', desc: 'Ache o grau em 2 lugares diferentes perto da tônica.' },
  escala: { name: 'Escala dentro do shape', desc: 'Ache cada grau sorteado dentro do shape da escala maior.' },
};

export const MODULES = { A: 'Braço (drills)', B: 'Ouvido', C: 'Tirar de ouvido', D: 'Fraseado', E: 'Progressões' };
