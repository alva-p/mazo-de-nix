// Simulación de balance bot contra bot. Uso:
//   npm run sim -- [--n 10] [--proto] [--set clave=valor ...] [--out archivo.md]
//   npm run sim -- --compare [--n 10] [--out archivo.md]   tabla con cada cambio de la etapa 4, acumulado
// Cada cruce de equipos (20 × 20) se juega n veces; empieza siempre el equipo A, como en el prototipo.
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { autoplay, CLASS_IDS, CLASSES, PROTO_RULES, RULES, cardOf, classCards, newGame, type ClassId, type Rules } from '@te/engine';

const { values } = parseArgs({ options: {
  n: { type: 'string', default: '10' }, set: { type: 'string', multiple: true, default: [] }, out: { type: 'string' },
  proto: { type: 'boolean', default: false }, compare: { type: 'boolean', default: false },
} });
const n = Number(values.n);

const teams: ClassId[][] = [];
for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 6; c++) teams.push([CLASS_IDS[a], CLASS_IDS[b], CLASS_IDS[c]]);

// por clase:carta, contando cada lado de cada partida en que la clase juega
interface CardStat { games: number; played: number; plays: number; winPlayed: number; winNot: number }
interface Result { total: number; first: number; byRounds: number; draws: number; rounds: number; cls: Record<string, number>; teamWins: Record<string, number>; cards: Record<string, CardStat>; secs: number }
function run(rules: Rules): Result {
  const wins = Object.fromEntries(CLASS_IDS.map((c) => [c, 0])), games = { ...wins }, teamWins: Record<string, number> = {};
  const cards: Record<string, CardStat> = {};
  let total = 0, first = 0, byRounds = 0, draws = 0, rounds = 0, seed = 1;
  const t0 = Date.now();
  for (const A of teams) for (const B of teams) for (let k = 0; k < n; k++) {
    const used = { p: new Map<string, number>(), e: new Map<string, number>() };
    const S = autoplay(A, B, seed, { rules }, undefined, (S, side, c) => {
      const key = S.sides[side].heroes.find((h) => h.id === c.owner)!.cls + ':' + c.card;
      used[side].set(key, (used[side].get(key) ?? 0) + 1);
    });
    seed++;
    for (const [side, team] of [['p', A], ['e', B]] as const) for (const cls of team) for (const card of classCards(S.rules, cls)) {
      const key = cls + ':' + card, st = (cards[key] ??= { games: 0, played: 0, plays: 0, winPlayed: 0, winNot: 0 }), u = used[side].get(key) ?? 0, won = S.over?.winner === side;
      st.games++; st.plays += u;
      if (u) { st.played++; if (won) st.winPlayed++; } else if (won) st.winNot++;
    }
    total++; rounds += S.round; [...A, ...B].forEach((c) => games[c]++);
    if (!S.over) { draws++; continue; } // tope de 200 turnos de autoplay
    if (S.over.winner === 'p') first++;
    if (S.over.reason === 'rounds') byRounds++;
    const W = S.over.winner === 'p' ? A : B;
    W.forEach((c) => wins[c]++);
    teamWins[W.join('+')] = (teamWins[W.join('+')] ?? 0) + 1;
  }
  const cls = Object.fromEntries(CLASS_IDS.map((c) => [c, wins[c] / games[c]]));
  return { total, first: first / total, byRounds: byRounds / total, draws: draws / total, rounds: rounds / total, cls, teamWins, cards, secs: (Date.now() - t0) / 1000 };
}

const pct = (x: number) => (x * 100).toFixed(1) + ' %';
const flag = (x: number, lo: number, hi: number) => (x < lo || x > hi ? ' ⚠' : '');
const name = (t: string) => t.split('+').map((c) => CLASSES[c as ClassId].n).join(' + ');

let md: string;
if (values.compare) {
  // cada paso suma un cambio sobre el anterior; el último es RULES
  const steps: [string, Partial<Rules>][] = [
    ['Prototipo', {}],
    ['+ Guerrero Enano', { races: RULES.races }],
    ['+ Maná inicial 3 / 4 y robo 4 / 5', { startMana: RULES.startMana, firstMana: RULES.firstMana, firstHand: RULES.firstHand }],
    ['+ Sangrado desde la 15', { bleedFrom: RULES.bleedFrom }],
    ['+ Cartas de costo 0 (con Herida y Plegaria)', { extraCards: true }],
    ['+ Apuñalar 30 %', { cardMods: { apunalar: RULES.cardMods.apunalar } }],
    ['+ Cartas preparadas', { prepCards: true }],
    ['+ Ajustes de 7 cartas (actual)', { cardMods: RULES.cardMods }],
  ];
  let acc: Rules = { ...PROTO_RULES };
  const res = steps.map(([label, change]) => { acc = { ...acc, ...change }; const r = run(acc); console.error(`${label}: ${r.secs.toFixed(1)} s`); return [label, r] as const; });
  const row = (title: string, f: (r: Result) => string) => `| ${title} | ${res.map(([, r]) => f(r)).join(' | ')} |`;
  md = [
    `# Etapa 4: cada cambio, acumulado`, '',
    `${res[0][1].total} partidas por columna (${n} por cruce de equipos). ⚠ = fuera de la meta (clases 45–55 %, el que empieza 48–52 %).`, '',
    `| | ${res.map(([l]) => l).join(' | ')} |`, `| --- |${res.map(() => ' --- |').join('')}`,
    row('Gana el que empieza', (r) => pct(r.first) + flag(r.first, .48, .52)),
    row('Termina por desempate de ronda 20', (r) => pct(r.byRounds)),
    row('Empates (tope de turnos)', (r) => pct(r.draws)),
    row('Rondas promedio', (r) => r.rounds.toFixed(1)),
    ...CLASS_IDS.map((c) => row(CLASSES[c].n, (r) => pct(r.cls[c]) + flag(r.cls[c], .45, .55))),
    '',
  ].join('\n');
} else {
  const rules: Rules = { ...(values.proto ? PROTO_RULES : RULES) };
  for (const kv of values.set!) {
    const [k, v] = kv.split('=');
    if (!(k in RULES)) throw new Error(`regla desconocida: ${k} (hay: ${Object.keys(RULES).join(', ')})`);
    (rules as unknown as Record<string, unknown>)[k] = JSON.parse(v);
  }
  const r = run(rules), ranked = Object.entries(r.teamWins).sort((a, b) => b[1] - a[1]);
  md = [
    `# Simulación de balance`, '',
    `Reglas: ${values.proto ? 'prototipo' : 'actuales'}${values.set!.length ? ' con ' + values.set!.map((s) => '`' + s + '`').join(', ') : ''} · ${r.total} partidas (${n} por cruce) · ${r.secs.toFixed(1)} s`, '',
    `| Medida | Valor |`, `| --- | --- |`,
    `| Gana el que empieza | ${pct(r.first)}${flag(r.first, .48, .52)} |`,
    `| Termina por desempate de ronda 20 | ${pct(r.byRounds)} |`,
    `| Empates (tope de turnos) | ${pct(r.draws)} |`,
    `| Rondas promedio | ${r.rounds.toFixed(1)} |`, '',
    `| Clase | Gana |`, `| --- | --- |`,
    ...CLASS_IDS.map((c) => `| ${CLASSES[c].n} | ${pct(r.cls[c])}${flag(r.cls[c], .45, .55)} |`), '',
    `Mejores equipos: ${ranked.slice(0, 3).map(([t, w]) => `${name(t)} (${w})`).join(', ')}`, '',
    `Peores equipos: ${ranked.slice(-3).map(([t, w]) => `${name(t)} (${w})`).join(', ')}`, '',
    `## Cartas`, '',
    `Por partida en que juega la clase. "Gana" es la victoria del lado que la tiene, según si la jugó al menos una vez o nunca:`,
    `jugarla en partidas largas sube su número, así que sirve para comparar cartas de la misma clase, no como verdad absoluta.`, '',
    `| Clase | Carta | Costo | Veces por partida | Se juega en | Gana si la juega | Gana si no |`, `| --- | --- | --- | --- | --- | --- | --- |`,
    ...Object.entries(r.cards).map(([key, st]) => {
      const [cls, card] = key.split(':'), c = cardOf(newGame([], [], 0, { rules }), card);
      return `| ${CLASSES[cls as ClassId].n} | ${c.n} | ${c.cost} | ${(st.plays / st.games).toFixed(2)} | ${pct(st.played / st.games)} | ${st.played ? pct(st.winPlayed / st.played) : '-'} | ${st.played < st.games ? pct(st.winNot / (st.games - st.played)) : '-'} |`;
    }).sort(),
    '',
  ].join('\n');
}

if (values.out) writeFileSync(values.out, md);
console.log(md);
