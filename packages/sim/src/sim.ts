// Simulación de balance bot contra bot. Uso:
//   npm run sim -- [--n 10] [--set clave=valor ...] [--out archivo.md]
// Cada cruce de equipos (20 × 20) se juega n veces; empieza siempre el equipo A, como en el prototipo.
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { autoplay, CLASS_IDS, CLASSES, RULES, type ClassId, type Rules } from '@te/engine';

const { values } = parseArgs({ options: { n: { type: 'string', default: '10' }, set: { type: 'string', multiple: true, default: [] }, out: { type: 'string' } } });
const n = Number(values.n);
const rules: Partial<Rules> = {};
for (const kv of values.set!) {
  const [k, v] = kv.split('=');
  if (!(k in RULES)) throw new Error(`regla desconocida: ${k} (hay: ${Object.keys(RULES).join(', ')})`);
  (rules as Record<string, unknown>)[k] = JSON.parse(v);
}

const teams: ClassId[][] = [];
for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 6; c++) teams.push([CLASS_IDS[a], CLASS_IDS[b], CLASS_IDS[c]]);

const wins = Object.fromEntries(CLASS_IDS.map((c) => [c, 0])), games = { ...wins }, teamWins: Record<string, number> = {};
let total = 0, first = 0, byRounds = 0, rounds = 0, seed = 1;
const t0 = Date.now();
for (const A of teams) for (const B of teams) for (let k = 0; k < n; k++) {
  const S = autoplay(A, B, seed++, { rules });
  const winner = S.over?.winner ?? 'e'; // no pasa: la partida siempre termina (hay prueba)
  total++; rounds += S.round;
  if (winner === 'p') first++;
  if (S.over?.reason === 'rounds') byRounds++;
  const W = winner === 'p' ? A : B;
  W.forEach((c) => wins[c]++); [...A, ...B].forEach((c) => games[c]++);
  teamWins[W.join('+')] = (teamWins[W.join('+')] ?? 0) + 1;
}

const pct = (a: number, b: number) => (a / b * 100).toFixed(1) + ' %';
const name = (t: string) => t.split('+').map((c) => CLASSES[c as ClassId].n).join(' + ');
const ranked = Object.entries(teamWins).sort((a, b) => b[1] - a[1]);
const md = [
  `# Simulación de balance`, '',
  `Reglas cambiadas: ${Object.keys(rules).length ? '`' + JSON.stringify(rules) + '`' : 'ninguna'} · ${total} partidas (${n} por cruce) · ${((Date.now() - t0) / 1000).toFixed(1)} s`, '',
  `| Medida | Valor |`, `| --- | --- |`,
  `| Gana el que empieza | ${pct(first, total)} |`,
  `| Termina por límite de rondas | ${pct(byRounds, total)} |`,
  `| Rondas promedio | ${(rounds / total).toFixed(1)} |`, '',
  `| Clase | Gana |`, `| --- | --- |`,
  ...CLASS_IDS.map((c) => `| ${CLASSES[c].n} | ${pct(wins[c], games[c])} |`), '',
  `Mejores equipos: ${ranked.slice(0, 3).map(([t, w]) => `${name(t)} (${w})`).join(', ')}`, '',
  `Peores equipos: ${ranked.slice(-3).map(([t, w]) => `${name(t)} (${w})`).join(', ')}`, '',
].join('\n');

if (values.out) writeFileSync(values.out, md);
console.log(md);
