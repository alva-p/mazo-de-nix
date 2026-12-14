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
    for (const k of ['SCHOOLS', 'RACES', 'CLASSES', 'CARDS', 'STATUS', 'RULES'] as const) expect(E[k]).toEqual(proto[k]);
  });

  it('400 partidas con semilla: mismos eventos y mismo estado en cada paso', () => {
    // compatibilidad: el bot del prototipo usaba el mismo azar que la partida
    const api = { ...E, botPlan: (S: E.State, side: E.Side) => E.botPlan(S, side, () => E.random(S)) };
    const got = CASES.map(({ A, B, seed }: any) => ({ A, B, seed, ...traceGame(api, A, B, seed) }));
    expect(golden).toHaveLength(400);
    const diff = got.filter((g: any, i: number) => g.hash !== golden[i].hash);
    expect(diff.map((d: any) => d.seed)).toEqual([]);
  });
});
