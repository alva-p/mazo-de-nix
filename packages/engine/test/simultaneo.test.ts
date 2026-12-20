import { describe, expect, it } from 'vitest';
import { autoplay, newGame, planError, PROTO_RULES, resolveRound, RULES, startRound, type Rules, type Side, type State } from '../src';
import { h } from './helpers';

// p0 Mago (Gnomo, vel 40), p1 Clérigo (Humano 35), p2 Guerrero (Orco 32)
// e0 Clérigo (Humano 35), e1 Druida (Elfo 42), e2 Paladín (Enano 28, −2 de clase = 26)
function ronda(rules: Partial<Rules> = {}): State {
  const S = newGame(['mago', 'clerigo', 'guerrero'], ['clerigo', 'druida', 'paladin'], 1, { rules: { ...PROTO_RULES, simultaneous: true, ...rules } });
  startRound(S);
  for (const s of ['p', 'e'] as const) { S.sides[s].hand = []; S.sides[s].mana = 10; }
  return S;
}
const poner = (S: State, owner: string, card: string) => { const uid = ++S.uid; S.sides[owner[0] as Side].hand.push({ uid, card, owner }); return uid; };

describe('modo a la vez', () => {
  it('actúa primero el más rápido: si deja Fantasma al lento, la carta del lento se pierde con su maná', () => {
    const S = ronda(); h(S, 'p0').hp = 10;
    const ev = resolveRound(S, { p: [{ uid: poner(S, 'p0', 'dardo'), target: 'e1' }], e: [{ uid: poner(S, 'e1', 'enredadera'), target: 'p0' }] });
    expect(h(S, 'p0').state).toBe('ghost');
    expect(h(S, 'e1').hp).toBe(340);
    expect(S.sides.p.mana).toBe(10); // dardo cuesta 0 para el Gnomo
    expect(ev.some((e) => e.t === 'cast' && e.hero === 'p0' && e.fizzle)).toBe(true);
  });
  it('el escudo y el Juramento se ponen antes de que nadie actúe; el golpe va al que juró aunque apuntara a otro', () => {
    const S = ronda();
    resolveRound(S, { p: [{ uid: poner(S, 'p0', 'dardo'), target: 'e0' }], e: [{ uid: poner(S, 'e2', 'juramento'), target: null }] });
    expect(h(S, 'e0').hp).toBe(380);
    expect(h(S, 'e2').hp).toBe(450 - (103 - 77)); // 90 × 1,15 = 103; el escudo de 110 frena 77 (Dardo ignora 30 %)
  });
  it('Fantasma: cada carta de la ronda le saca 1 vida (2 si lo atacan); no pierde otra por no jugar', () => {
    const S = ronda({ lastStand: true }); Object.assign(h(S, 'p0'), { hp: 0, state: 'ghost', ghost: 3 });
    resolveRound(S, { p: [{ uid: poner(S, 'p2', 'tajo'), target: 'e0' }], e: [{ uid: poner(S, 'e1', 'enredadera'), target: 'p1' }] });
    expect([h(S, 'p0').state, h(S, 'p0').ghost]).toEqual(['ghost', 1]);
    const T = ronda({ lastStand: true }); Object.assign(h(T, 'p0'), { hp: 0, state: 'ghost', ghost: 3 });
    resolveRound(T, { p: [], e: [{ uid: poner(T, 'e1', 'enredadera'), target: 'p0' }] });
    expect(h(T, 'p0').ghost).toBe(1);
  });
  it('Veneno a lo Kojin: cada carta de la ronda saca 1,5 por pila a cada envenenado, y no baja solo', () => {
    const S = ronda({ poisonPerCard: 1.5 }); h(S, 'e1').st.poison = 3; // 4,5 → 5
    resolveRound(S, { p: [{ uid: poner(S, 'p2', 'tajo'), target: 'e0' }], e: [{ uid: poner(S, 'e2', 'tajo'), target: 'p1' }] });
    expect([h(S, 'e1').hp, h(S, 'e1').st.poison]).toEqual([340 - 10, 3]);
  });
  it('no deja jugar más maná del que hay ni la misma carta dos veces', () => {
    const S = ronda(); S.sides.p.mana = 3;
    const a = poner(S, 'p2', 'martillo'), b = poner(S, 'p2', 'martillo');
    expect(planError(S, 'p', [{ uid: a, target: 'e0' }, { uid: b, target: 'e0' }])).toBe('Falta maná');
    expect(planError(S, 'p', [{ uid: a, target: 'e0' }, { uid: a, target: 'e0' }])).toBe('carta inexistente');
    expect(planError(S, 'p', [{ uid: a, target: 'p1' }])).toBe('objetivo inválido');
    expect(() => resolveRound(S, { p: [{ uid: a, target: 'e0' }, { uid: b, target: 'e0' }], e: [] })).toThrow('Falta maná');
  });
  it('cada héroe juega hasta 4 cartas por ronda', () => {
    const S = ronda(); S.sides.p.mana = 99;
    const plan = [1, 2, 3, 4, 5].map(() => ({ uid: poner(S, 'p2', 'tajo'), target: 'e0' }));
    expect(planError(S, 'p', plan.slice(0, 4))).toBeNull();
    expect(planError(S, 'p', [...plan.slice(0, 4), { uid: poner(S, 'p1', 'tajo'), target: 'e0' }])).toBeNull(); // otro héroe sí
    expect(planError(S, 'p', plan)).toBe('Máximo 4 cartas por héroe');
  });
  it('el orden de los 6 se fija al empezar la ronda; los empates se sortean ahí', () => {
    const S = ronda();
    expect(S.order[0]).toBe('e1'); expect(S.order[1]).toBe('p0');
    expect(S.order.slice(2, 4).sort()).toEqual(['e0', 'p1']);
    expect(S.order.slice(4)).toEqual(['p2', 'e2']);
  });
  it('Torpeza cuenta para el orden de la ronda siguiente y después se va', () => {
    const S = ronda();
    h(S, 'e1').st.slow = 2; // como si se la pusieran en esta ronda
    resolveRound(S, { p: [], e: [] }); startRound(S);
    expect(S.order.indexOf('e1')).toBe(3); // 42 × 0,8 = 33,6: detrás de Mago y los dos de 35, antes del Guerrero de 32
    resolveRound(S, { p: [], e: [] }); startRound(S);
    expect(h(S, 'e1').st.slow).toBeUndefined(); expect(S.order[0]).toBe('e1');
  });
  it('bonusFirst: pega más si actúa antes que el objetivo', () => {
    const golpe = (al: boolean) => {
      const S = ronda({ cardMods: { tajo: { fx: { bonusFirst: .5 } } } });
      if (al) S.order.reverse();
      resolveRound(S, { p: [{ uid: poner(S, 'p2', 'tajo'), target: 'e2' }], e: [] });
      return 450 - h(S, 'e2').hp;
    };
    expect(golpe(false)).toBeCloseTo(golpe(true) * 1.5, -1);
  });
  it('bot contra bot: las partidas terminan', () => {
    for (let seed = 1; seed <= 20; seed++) expect(autoplay(['mago', 'clerigo', 'guerrero'], ['asesino', 'druida', 'paladin'], seed, { rules: { ...RULES, simultaneous: true } }).over).not.toBeNull();
  });
});
