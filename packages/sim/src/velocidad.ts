// Fase 3: prototipos de orden por velocidad, medidos aparte. No cambian el motor ni el juego.
//   npx tsx packages/sim/src/velocidad.ts --n 50 [--out archivo.md]
// hoy: turnos como ahora (empieza A)
// a1:  empieza el equipo más rápido (suma de velocidades); si empatan, se sortea
// a2:  turnos como ahora, pero cada héroe juega su primera carta en orden de velocidad (no arranca si un aliado más rápido no jugó)
// b:   a lo Axie: los dos eligen sus cartas a la vez (sin ver las del otro) y se resuelven del héroe más rápido al más lento
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { autoplay, botPlan, CLASS_IDS, CLASSES, endTurn, hero, newGame, other, playCard, RULES, rngFrom, startTurn, targetsFor, whyNot,
  type ClassId, type Hero, type Plan, type Side, type State } from '@te/engine';

const { values } = parseArgs({ options: { n: { type: 'string', default: '10' }, out: { type: 'string' } } });
const n = Number(values.n);
const teams: ClassId[][] = [];
for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 6; c++) teams.push([CLASS_IDS[a], CLASS_IDS[b], CLASS_IDS[c]]);
const spd = (S: State, s: Side) => S.sides[s].heroes.reduce((a, h) => a + h.spd, 0);

// a2: el bot elige solo entre los héroes que ya pueden jugar
function a2(A: ClassId[], B: ClassId[], seed: number): State {
  const S = newGame(A, B, seed, { rules: RULES }), rand = rngFrom(seed ^ 0x5bd1e995);
  let side: Side = 'p';
  startTurn(S, side);
  for (let g = 0; g < 200 && !S.over; g++) {
    const P = S.sides[side], passed = new Set<string>();
    for (let k = 0; k < 40 && !S.over; k++) {
      const can = (h: Hero) => P.hand.some((c) => c.owner === h.id && !whyNot(S, side, c));
      const pend = P.heroes.filter((h) => h.state !== 'out' && !h.acted && !h.st.para && !passed.has(h.id) && can(h));
      const top = Math.max(-1, ...pend.map((h) => h.spd)), hand = P.hand;
      P.hand = hand.filter((c) => hero(S, c.owner).spd >= top && !passed.has(c.owner));
      const pl = botPlan(S, side, rand);
      P.hand = hand;
      if (pl) { playCard(S, side, pl.uid, pl.target); continue; }
      const next = pend.find((h) => h.spd === top);
      if (!next) break;
      passed.add(next.id); // no quiere jugar con este: le pasa al que sigue
    }
    if (S.over) break;
    endTurn(S, side); if (S.over) break;
    side = other(side); startTurn(S, side);
  }
  return S;
}

// b: cada lado planea sobre una copia (como si el rival no jugara) y después se resuelve todo por velocidad
function plan(S: State, side: Side, rand: () => number): (Plan & { side: Side })[] {
  const C = structuredClone(S), out: (Plan & { side: Side })[] = [];
  C.turn = side;
  for (let k = 0; k < 30 && !C.over; k++) { const pl = botPlan(C, side, rand); if (!pl) break; out.push({ ...pl, side }); playCard(C, side, pl.uid, pl.target); }
  return out;
}
function b(A: ClassId[], B: ClassId[], seed: number): State {
  const S = newGame(A, B, seed, { rules: RULES }), rp = rngFrom(seed ^ 0x5bd1e995), re = rngFrom(seed ^ 0x2545f491), tie = rngFrom(seed ^ 0x9e3779b9);
  for (let g = 0; g < 100 && !S.over; g++) {
    startTurn(S, 'p'); if (!S.over) startTurn(S, 'e');
    if (S.over) break;
    const order = new Map([...S.sides.p.heroes, ...S.sides.e.heroes].map((h) => [h.id, h.spd + tie() * .5])); // empate de velocidad: al azar
    const q = [...plan(S, 'p', rp), ...plan(S, 'e', re)].sort((x, y) => order.get(cardOwner(S, y))! - order.get(cardOwner(S, x))!);
    for (const pl of q) {
      if (S.over) break;
      const c = S.sides[pl.side].hand.find((x) => x.uid === pl.uid);
      if (!c) continue;
      S.turn = pl.side;
      if (whyNot(S, pl.side, c)) continue; // el héroe cayó o quedó sin objetivo: la carta se pierde en la mano
      const ts = targetsFor(S, pl.side, c), target = pl.target && !ts.includes(pl.target) ? ts[0] ?? null : pl.target; // el objetivo cayó: al primero que quede
      playCard(S, pl.side, pl.uid, target);
    }
    if (!S.over) { S.turn = 'p'; endTurn(S, 'p'); }
    if (!S.over) { S.turn = 'e'; endTurn(S, 'e'); }
  }
  return S;
}
function cardOwner(S: State, pl: Plan & { side: Side }) { return S.sides[pl.side].hand.find((x) => x.uid === pl.uid)?.owner ?? pl.side + '0'; }

function run(mode: string) {
  const wins = Object.fromEntries(CLASS_IDS.map((c) => [c, 0])), games = { ...wins };
  let total = 0, first = 0, rounds = 0, faster = 0, fasterGames = 0, seed = 1, open = 0;
  const t0 = Date.now();
  for (const A of teams) for (const B of teams) for (let k = 0; k < n; k++, seed++) {
    let S: State;
    if (mode === 'a1') { const x = spd(newGame(A, B, seed, { rules: RULES }), 'p'), y = spd(newGame(A, B, seed, { rules: RULES }), 'e'); S = autoplay(A, B, seed, { rules: RULES, first: x > y ? 'p' : x < y ? 'e' : seed % 2 ? 'p' : 'e' }); }
    else if (mode === 'a2') S = a2(A, B, seed);
    else if (mode === 'b') S = b(A, B, seed);
    else S = autoplay(A, B, seed, { rules: RULES });
    total++; rounds += S.round; [...A, ...B].forEach((c) => games[c]++);
    if (!S.over) { open++; continue; }
    if (S.over.winner === S.first) first++;
    const x = spd(S, 'p'), y = spd(S, 'e');
    if (x !== y) { fasterGames++; if (S.over.winner === (x > y ? 'p' : 'e')) faster++; }
    (S.over.winner === 'p' ? A : B).forEach((c) => wins[c]++);
  }
  console.error(mode, ((Date.now() - t0) / 1000).toFixed(1), 's');
  return { total, first: first / total, rounds: rounds / total, faster: faster / fasterGames, open: open / total, cls: CLASS_IDS.map((c) => wins[c] / games[c]) };
}

const pct = (x: number) => (x * 100).toFixed(1) + ' %';
const modes: [string, string][] = [['hoy', 'Hoy'], ['a1', 'A1: empieza el más rápido'], ['a2', 'A2: héroes en orden de velocidad'], ['b', 'B: a la vez, por velocidad (Axie)']];
const res = modes.map(([m, l]) => [l, run(m)] as const);
const row = (t: string, f: (r: ReturnType<typeof run>) => string) => `| ${t} | ${res.map(([, r]) => f(r)).join(' | ')} |`;
const md = [
  `# Orden por velocidad: prototipos`, '', `${res[0][1].total} partidas por columna (${n} por cruce). Reglas actuales.`, '',
  `| | ${res.map(([l]) => l).join(' | ')} |`, `| --- |${res.map(() => ' --- |').join('')}`,
  row('Gana el que empieza (en B: el equipo A)', (r) => pct(r.first)),
  row('Gana el equipo más rápido', (r) => pct(r.faster)),
  row('Rondas promedio', (r) => r.rounds.toFixed(1)),
  row('Sin terminar', (r) => pct(r.open)),
  ...CLASS_IDS.map((c, i) => row(`${CLASSES[c].n}`, (r) => pct(r.cls[i]))),
].join('\n');
if (values.out) writeFileSync(values.out, md + '\n'); else console.log(md);
