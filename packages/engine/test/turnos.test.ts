import { describe, expect, it } from 'vitest';
import { endTurn, newGame, PROTO_RULES, startTurn } from '../src';
import { h, jugar, mesa, motivo } from './helpers';

describe('turnos', () => {
  it('maná: 3, +3 por turno, tope 10, lo no gastado se guarda', () => {
    const S = newGame(['mago', 'clerigo', 'guerrero'], ['clerigo', 'druida', 'paladin'], 7, { rules: PROTO_RULES });
    const manas: number[] = [];
    startTurn(S, 'p'); manas.push(S.sides.p.mana);
    for (let i = 0; i < 4; i++) { endTurn(S, 'p'); startTurn(S, 'e'); endTurn(S, 'e'); startTurn(S, 'p'); manas.push(S.sides.p.mana); }
    expect(manas).toEqual([3, 6, 9, 10, 10]);
  });
  it('robo: 5 el primer turno, 4 después; mano máxima 10 y lo demás se descarta', () => {
    const S = newGame(['mago', 'clerigo', 'guerrero'], ['clerigo', 'druida', 'paladin'], 7, { rules: PROTO_RULES });
    startTurn(S, 'p'); expect(S.sides.p.hand).toHaveLength(5);
    endTurn(S, 'p'); startTurn(S, 'e'); endTurn(S, 'e');
    const ev = startTurn(S, 'p'); expect(S.sides.p.hand).toHaveLength(9);
    expect(ev.filter((e) => e.t === 'discard')).toHaveLength(0);
    endTurn(S, 'p'); startTurn(S, 'e'); endTurn(S, 'e');
    const ev2 = startTurn(S, 'p');
    expect(S.sides.p.hand).toHaveLength(10);
    expect(ev2.filter((e) => e.t === 'discard')).toHaveLength(3);
  });
  it('mazo: 2 copias de las 4 cartas de cada héroe', () => {
    const S = newGame(['mago', 'clerigo', 'guerrero'], ['clerigo', 'druida', 'paladin'], 7, { rules: PROTO_RULES });
    expect(S.sides.p.deck).toHaveLength(24);
    expect(S.sides.p.deck.filter((c) => c.card === 'dardo')).toHaveLength(2);
  });
  it('al empezar el turno se borran escudos y Juramento propios, no los del rival', () => {
    const S = mesa();
    jugar(S, 'p2', 'juramento'); h(S, 'e0').shield = 9;
    endTurn(S, 'p'); startTurn(S, 'e');
    expect(h(S, 'p2').shield).toBe(110);
    expect(h(S, 'e0').shield).toBe(0);
  });
  it('la ronda sube cuando juega el que empieza', () => {
    const S = mesa(); expect(S.round).toBe(1);
    endTurn(S, 'p'); startTurn(S, 'e'); expect(S.round).toBe(1);
    endTurn(S, 'e'); startTurn(S, 'p'); expect(S.round).toBe(2);
    const T = newGame(['mago'], ['mago'], 1, { first: 'e', rules: PROTO_RULES });
    startTurn(T, 'e'); expect(T.round).toBe(1);
  });
});

describe('estados', () => {
  it('Veneno: −6 por pila al jugar una carta, −1 pila al terminar su turno', () => {
    const S = mesa(); h(S, 'p2').st.poison = 2;
    jugar(S, 'p2', 'tajo', 'e0');
    expect(h(S, 'p2').hp).toBe(408);
    endTurn(S, 'p');
    expect(h(S, 'p2').st.poison).toBe(1);
  });
  it('Veneno que mata: la carta se pierde pero se paga', () => {
    const S = mesa(); h(S, 'p2').hp = 5; h(S, 'p2').st.poison = 1;
    const ev = jugar(S, 'p2', 'martillo', 'e0');
    expect(ev[0]).toMatchObject({ t: 'cast', fizzle: 1 });
    expect([h(S, 'p2').state, h(S, 'e0').hp, S.sides.p.mana]).toEqual(['ghost', 380, 8]);
  });
  it('Parálisis: la próxima carta se pierde (paga el maná); se va al terminar su turno', () => {
    const S = mesa(); h(S, 'p2').st.para = 1;
    const ev = jugar(S, 'p2', 'martillo', 'e0');
    expect(ev[0]).toMatchObject({ t: 'cast', fizzle: 1 });
    expect([h(S, 'e0').hp, S.sides.p.mana, h(S, 'p2').st.para]).toEqual([380, 8, undefined]);
    h(S, 'p1').st.para = 1; endTurn(S, 'p');
    expect(h(S, 'p1').st.para).toBeUndefined();
  });
  it('Inmovilizado: no juega cuerpo a cuerpo; sí a distancia; se va al terminar su turno', () => {
    const S = mesa(); h(S, 'p2').st.root = 1;
    expect(motivo(S, 'p2', 'tajo')).toBe('Inmovilizado: no puede usar cuerpo a cuerpo');
    expect(motivo(S, 'p2', 'grito')).toBeNull();
    endTurn(S, 'p'); expect(h(S, 'p2').st.root).toBeUndefined();
  });
  it('Fantasma: no es objetivo, solo juega costo 0, sale a los 2 turnos y sus cartas se van', () => {
    const S = mesa(['druida', 'clerigo', 'guerrero']);
    h(S, 'p0').hp = 1; endTurn(S, 'p'); startTurn(S, 'e'); S.sides.e.mana = 10;
    jugar(S, 'e0', 'luz', 'p0');
    expect(h(S, 'p0').state).toBe('ghost');
    expect(motivo(S, 'e0', 'luz')).toBeNull(); // hay otros objetivos
    endTurn(S, 'e'); startTurn(S, 'p');
    expect(motivo(S, 'p0', 'nube')).toBe('Un Fantasma solo juega cartas de costo 0');
    expect(motivo(S, 'p0', 'curarVeneno')).toBeNull();
    endTurn(S, 'p'); expect(h(S, 'p0').state).toBe('ghost');
    startTurn(S, 'e'); endTurn(S, 'e'); startTurn(S, 'p'); endTurn(S, 'p');
    expect(h(S, 'p0').state).toBe('out');
    const P = S.sides.p;
    expect([...P.hand, ...P.deck, ...P.discard].some((c) => c.owner === 'p0')).toBe(false);
  });
  it('el Fantasma no recibe daño de ataques en área', () => {
    const S = mesa(); Object.assign(h(S, 'e0'), { hp: 0, state: 'ghost', ghost: 2 });
    jugar(S, 'p0', 'tormenta');
    expect(h(S, 'e0').hp).toBe(0);
  });
});

describe('fin de partida', () => {
  it('se pierde cuando no queda ningún héroe vivo', () => {
    const S = mesa(); for (const id of ['e0', 'e1']) Object.assign(h(S, id), { hp: 0, state: 'ghost', ghost: 2 });
    h(S, 'e2').hp = 1;
    const ev = jugar(S, 'p0', 'dardo', 'e2');
    expect(ev.at(-1)).toEqual({ t: 'end', winner: 'p', reason: 'wipe' });
    expect(motivo(S, 'p0', 'dardo')).toBe('La partida terminó');
  });
  it('en la ronda 20 gana quien tiene más vida total', () => {
    const S = mesa(); S.round = 20; endTurn(S, 'p'); expect(S.over).toBeNull();
    startTurn(S, 'e'); h(S, 'p0').hp = 1;
    expect(endTurn(S, 'e').at(-1)).toMatchObject({ t: 'end', winner: 'e', reason: 'rounds' });
  });
});

describe('etapa 4: turnos (reglas actuales)', () => {
  it('los dos arrancan con 3 de maná y 5 cartas', () => {
    const S = newGame(['mago', 'clerigo', 'guerrero'], ['clerigo', 'druida', 'paladin'], 7);
    startTurn(S, 'p'); expect([S.sides.p.mana, S.sides.p.hand.length]).toEqual([3, 5]);
    endTurn(S, 'p'); startTurn(S, 'e'); expect([S.sides.e.mana, S.sides.e.hand.length]).toEqual([3, 5]);
  });
  it('vida × 0,85; desde la ronda 12 cada héroe pierde 20 al empezar su turno, +20 por ronda; sin desempate en la 20', () => {
    const S = newGame(['mago', 'clerigo', 'guerrero'], ['clerigo', 'druida', 'paladin'], 7);
    startTurn(S, 'p'); S.round = 10; endTurn(S, 'p'); startTurn(S, 'e'); endTurn(S, 'e');
    startTurn(S, 'p'); expect(S.sides.p.heroes.map((x) => x.hp)).toEqual([260, 320, 380]); // ronda 11: 300, 380 y 450 × 0,85
    endTurn(S, 'p'); startTurn(S, 'e'); endTurn(S, 'e');
    const ev = startTurn(S, 'p'); // ronda 12
    expect(ev.filter((e) => e.t === 'hit')).toHaveLength(3);
    expect(S.sides.p.heroes.map((x) => x.hp)).toEqual([240, 300, 360]);
    endTurn(S, 'p'); startTurn(S, 'e'); expect(S.sides.e.heroes.map((x) => x.hp)).toEqual([300, 270, 300]); // Paladín humano: 320 - 20
    endTurn(S, 'e'); startTurn(S, 'p'); expect(S.sides.p.heroes.map((x) => x.hp)).toEqual([200, 260, 320]); // ronda 13: 40
    S.round = 20; endTurn(S, 'p'); startTurn(S, 'e'); endTurn(S, 'e');
    expect(S.over).toBeNull();
  });
});
