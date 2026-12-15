// Etapa 5: Fantasma a lo Axie, críticos por clase (el cuerpo a cuerpo deja Herido), bloqueo con escudo y contras del Veneno.
import { describe, expect, it } from 'vitest';
import { endTurn, random, RULES, targetsFor } from '../src';
import { h, jugar, mesa } from './helpers';

// p0 Mago (Gnomo 300), p1 Clérigo (Humano 380), p2 Guerrero (Enano 450) contra e0 Clérigo, e1 Druida (Elfo 340), e2 Paladín
const sinCrit = () => mesa(undefined, undefined, { ...RULES, crits: false, hpScale: 1 });
/** semilla cuyo primer tiro da (o no) por debajo de p */
const seedFor = (p: number, want: boolean) => { for (let r = 1; ; r++) if ((random({ rng: r }) < p) === want) return r; };

describe('Fantasma (lastStand)', () => {
  it('un golpe que mata por poco lo deja Fantasma con las vidas de su clase', () => {
    const S = sinCrit(); h(S, 'e1').hp = 50;
    jugar(S, 'p0', 'dardo', 'e1'); // 100 × 0,85 = 85: sobran 35, menos que el 20 % de 340
    expect(h(S, 'e1')).toMatchObject({ state: 'ghost', ghost: 3, hp: 0 });
  });
  it('si el golpe le sobra más del 20 % de su vida máxima, sale directo', () => {
    const S = sinCrit(); h(S, 'e1').hp = 10;
    jugar(S, 'p0', 'apocalipsis', 'e1');
    expect(h(S, 'e1').state).toBe('out');
  });
  it('morir por veneno no da Fantasma', () => {
    const S = sinCrit(); Object.assign(h(S, 'p2'), { hp: 5, st: { poison: 2 } });
    jugar(S, 'p2', 'tajo', 'e0');
    expect(h(S, 'p2').state).toBe('out');
  });
  it('juega cualquier carta y cada una le cuesta una vida; con la última, la carta igual pega', () => {
    const S = sinCrit(); Object.assign(h(S, 'p0'), { hp: 0, state: 'ghost', ghost: 2 });
    jugar(S, 'p0', 'descarga', 'e0');
    expect([h(S, 'p0').ghost, h(S, 'e0').hp]).toEqual([1, 260]);
    jugar(S, 'p0', 'dardo', 'e0');
    expect([h(S, 'p0').state, h(S, 'e0').hp]).toEqual(['out', 180]);
  });
  it('se lo puede atacar: cada ataque le saca 2 vidas y ningún daño, también en área o sin daño', () => {
    const S = sinCrit(); Object.assign(h(S, 'e1'), { hp: 0, state: 'ghost', ghost: 3 });
    expect(targetsFor(S, 'p', { uid: -1, card: 'tajo', owner: 'p2' })).toContain('e1');
    jugar(S, 'p2', 'tajo', 'e1');
    expect([h(S, 'e1').ghost, h(S, 'e1').hp]).toEqual([1, 0]);
    jugar(S, 'p0', 'paralizar', 'e1');
    expect(h(S, 'e1').state).toBe('out');
    const T = sinCrit(); Object.assign(h(T, 'e1'), { hp: 0, state: 'ghost', ghost: 3 });
    jugar(T, 'p0', 'tormenta');
    expect(h(T, 'e1').ghost).toBe(1);
  });
  it('si pasa el turno sin jugar, pierde una vida', () => {
    const S = sinCrit(); Object.assign(h(S, 'p0'), { hp: 0, state: 'ghost', ghost: 3, acted: false });
    Object.assign(h(S, 'p1'), { hp: 0, state: 'ghost', ghost: 3, acted: true });
    endTurn(S, 'p');
    expect([h(S, 'p0').ghost, h(S, 'p1').ghost]).toEqual([2, 3]);
  });
  it('un equipo de puros Fantasmas sigue jugando; pierde cuando salen todos', () => {
    const S = sinCrit();
    for (const id of ['e0', 'e1', 'e2']) Object.assign(h(S, id), { hp: 0, state: 'ghost', ghost: 2 });
    jugar(S, 'p2', 'tajo', 'e0'); jugar(S, 'p2', 'tajo', 'e1');
    expect(S.over).toBeNull();
    jugar(S, 'p0', 'tormenta');
    expect(S.over?.winner).toBe('p');
  });
});

describe('críticos', () => {
  it('×1,5 al daño, avisado en el cast; sin crítico, el daño normal', () => {
    const S = mesa(undefined, undefined, { ...RULES, hpScale: 1 }); S.rng = seedFor(.12, true);
    const ev = jugar(S, 'p2', 'tajo', 'e0');
    expect(ev.find((e) => e.t === 'cast')).toMatchObject({ crit: 1 });
    expect(h(S, 'e0').hp).toBe(380 - 100); // 70 × 0,95 del Guerrero × 1,5
    const T = mesa(undefined, undefined, { ...RULES, hpScale: 1 }); T.rng = seedFor(.12, false);
    jugar(T, 'p2', 'tajo', 'e0');
    expect(h(T, 'e0').hp).toBe(380 - 67);
  });
  it('el crítico cuerpo a cuerpo deja Herido; el de un hechizo, no', () => {
    const S = mesa(undefined, undefined, { ...RULES, hpScale: 1 }); S.rng = seedFor(.12, true);
    jugar(S, 'p2', 'tajo', 'e0');
    expect(h(S, 'e0').st.wound).toBe(1);
    const T = mesa(undefined, undefined, { ...RULES, hpScale: 1 }); T.rng = seedFor(.12, false);
    jugar(T, 'p2', 'tajo', 'e0');
    expect(h(T, 'e0').st.wound).toBeUndefined();
    const U = mesa(undefined, undefined, { ...RULES, hpScale: 1 }); U.rng = seedFor(.06, true);
    const ev = jugar(U, 'p0', 'dardo', 'e0');
    expect([ev.find((e) => e.t === 'cast'), h(U, 'e0').st.wound]).toEqual([expect.objectContaining({ crit: 1 }), undefined]);
  });
  it('×1,5 a la curación', () => {
    const S = mesa(undefined, undefined, { ...RULES, hpScale: 1 }); S.rng = seedFor(.06, true); h(S, 'p0').hp = 50;
    jugar(S, 'p1', 'curarHeridas', 'p0'); // 70 × 1,5
    expect(h(S, 'p0').hp).toBe(50 + 105);
  });
  it('apagados no tiran el azar', () => {
    const S = sinCrit(), r = S.rng;
    jugar(S, 'p2', 'tajo', 'e0');
    expect(S.rng).toBe(r);
  });
});

describe('bloqueo con escudo', () => {
  it('el Paladín a veces frena la mitad de un golpe cuerpo a cuerpo', () => {
    const S = sinCrit(); S.rng = seedFor(.2, true);
    const ev = jugar(S, 'p2', 'tajo', 'e2');
    expect(ev.find((e) => e.t === 'hit')).toMatchObject({ block: 1, v: 35 });
    const T = sinCrit(); T.rng = seedFor(.2, false);
    jugar(T, 'p2', 'tajo', 'e2');
    expect(h(T, 'e2').hp).toBe(h(T, 'e2').max - 70);
  });
  it('no frena hechizos ni tira el azar contra clases sin escudo', () => {
    const S = sinCrit(), r = S.rng;
    jugar(S, 'p0', 'dardo', 'e2'); jugar(S, 'p2', 'tajo', 'e0');
    expect(S.rng).toBe(r);
  });
});

describe('contras del Veneno', () => {
  it('Plegaria y Remover parálisis también sacan el Veneno (+10 por pila)', () => {
    const S = sinCrit();
    Object.assign(h(S, 'p0'), { hp: 200, st: { poison: 3, para: 1 } });
    jugar(S, 'p1', 'plegaria', 'p0');
    expect([h(S, 'p0').st, h(S, 'p0').hp]).toEqual([{}, 250]); // 20 de Plegaria + 30 por las 3 pilas
    Object.assign(h(S, 'e1'), { st: { poison: 2 } }); S.turn = 'e';
    jugar(S, 'e2', 'removerParalisis', 'e1');
    expect(h(S, 'e1').st.poison).toBeUndefined();
  });
});
