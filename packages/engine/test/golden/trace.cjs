// Traza canónica de una partida bot contra bot. La usan make-golden (motor viejo) y la prueba del motor nuevo.
const { createHash } = require('node:crypto');

const IGNORED = new Set(['log', 'discard', 'immune', 'exhaust', 'noMana']); // mensajes, no estado
const canon = (v) => JSON.stringify(v, (_, x) =>
  x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x);

function snapshot(S) {
  const side = (P) => ({
    mana: P.mana, turns: P.turns, exhausted: P.exhausted, reviveUsed: P.reviveUsed,
    hand: P.hand.map((c) => c.uid + c.card), deck: P.deck.map((c) => c.uid), discard: P.discard.map((c) => c.uid),
    heroes: P.heroes.map((h) => [h.hp, h.shield, h.st, h.state, h.ghost, h.acted, h.gnomeUsed]),
  });
  return { round: S.round, turn: S.turn, over: S.over && S.over.winner, p: side(S.sides.p), e: side(S.sides.e) };
}
// 'end' y 'revive' traen datos extra en el motor nuevo (motivo como código, vida al volver), que el estado ya compara
const events = (ev) => ev.filter((e) => !IGNORED.has(e.t)).map((e) =>
  e.t === 'end' ? { t: 'end', winner: e.winner } : e.t === 'revive' ? { t: 'revive', id: e.id } : e);

// api: {newGame, startTurn, playCard, endTurn, botPlan(S, side)}
function traceGame(api, A, B, seed, keep = false) {
  const out = [];
  const rec = (ev, S) => out.push(canon(events(ev)), canon(snapshot(S)));
  const S = api.newGame(A, B, seed);
  let side = 'p';
  rec(api.startTurn(S, 'p'), S);
  for (let g = 0; g < 200 && !S.over; g++) {
    for (let n = 0; n < 30 && !S.over; n++) {
      const pl = api.botPlan(S, side);
      if (!pl) break;
      rec(api.playCard(S, side, pl.uid, pl.target), S);
    }
    if (S.over) break;
    rec(api.endTurn(S, side), S);
    if (S.over) break;
    side = side === 'p' ? 'e' : 'p';
    rec(api.startTurn(S, side), S);
  }
  if (keep) return out;
  return { hash: createHash('sha256').update(out.join('\n')).digest('hex').slice(0, 16), winner: S.over ? S.over.winner : 'draw', round: S.round, steps: out.length / 2 };
}

const CLASS_IDS = ['mago', 'clerigo', 'guerrero', 'asesino', 'druida', 'paladin'];
const TEAMS = [];
for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 6; c++) TEAMS.push([CLASS_IDS[a], CLASS_IDS[b], CLASS_IDS[c]]);
// 400 partidas: todos los cruces de equipos, una semilla distinta cada una
const CASES = TEAMS.flatMap((A, i) => TEAMS.map((B, j) => ({ A, B, seed: i * 20 + j + 1 })));

module.exports = { traceGame, CASES };
