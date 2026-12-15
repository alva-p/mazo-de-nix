// La etapa 2 no cambia reglas: el motor nuevo tiene que jugar exactamente igual que el prototipo.
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import * as E from '../src';

const require = createRequire(import.meta.url);
const { traceGame, CASES } = require('./golden/trace.cjs');
const golden = require('./golden/golden.json');
const proto = require('../../../legacy/engine-proto.cjs');

describe('igual al prototipo', () => {
  it('mismas tablas de datos', () => {
    for (const k of ['SCHOOLS', 'RACES'] as const) expect(E[k]).toEqual(proto[k]);
    // crit, force, souls y block son de la etapa 5 (solo se usan con crits/lastStand/blocks)
    expect(Object.fromEntries(Object.entries(E.CLASSES).filter(([k]) => k in proto.CLASSES).map(([k, { crit, force, souls, block, speed, ...c }]) => [k, c]))).toEqual(proto.CLASSES);
    for (const c of proto.CARDS) expect(E.CARD[c.id]).toEqual(c);
    // la descripción sigue a las reglas de hoy; el nombre, al prototipo
    for (const [k, v] of Object.entries(proto.STATUS) as [E.StatusId, { n: string }][]) expect(E.STATUS[k].n).toEqual(v.n);
    for (const [k, v] of Object.entries(proto.RULES)) expect(E.PROTO_RULES[k as keyof E.Rules]).toEqual(v);
  });

  it('con PROTO_RULES, 400 partidas con semilla: mismos eventos y mismo estado en cada paso', () => {
    // compatibilidad: el bot del prototipo usaba el mismo azar que la partida
    const api = {
      ...E,
      newGame: (A: E.ClassId[], B: E.ClassId[], seed: number) => E.newGame(A, B, seed, { rules: E.PROTO_RULES }),
      botPlan: (S: E.State, side: E.Side) => E.botPlan(S, side, () => E.random(S)),
    };
    const got = CASES.map(({ A, B, seed }: any) => ({ A, B, seed, ...traceGame(api, A, B, seed) }));
    expect(golden).toHaveLength(400);
    const diff = got.filter((g: any, i: number) => g.hash !== golden[i].hash);
    expect(diff.map((d: any) => d.seed)).toEqual([]);
  });
});
