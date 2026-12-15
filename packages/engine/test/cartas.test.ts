import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CARDS, CLASS_IDS, classCards, endTurn, RULES, startTurn, targetsFor } from '../src';
import { h, jugar, mesa, motivo } from './helpers';

describe('cartas', () => {
  it('Dardo mágico: 90, ignora 30 % del escudo; el Gnomo paga 1 menos su primera Arcana', () => {
    const S = mesa();
    jugar(S, 'p0', 'dardo', 'e0');
    expect(h(S, 'e0').hp).toBe(290);
    expect(S.sides.p.mana).toBe(10); // costo 1 - 1 del Gnomo
    h(S, 'e0').shield = 100;
    jugar(S, 'p0', 'dardo', 'e0'); // usa 70 del escudo, pasan 20
    expect([h(S, 'e0').hp, h(S, 'e0').shield, S.sides.p.mana]).toEqual([270, 30, 9]);
  });
  it('Descarga eléctrica: Paraliza solo si no había escudo', () => {
    const S = mesa();
    jugar(S, 'p0', 'descarga', 'e0');
    expect(h(S, 'e0').hp).toBe(260);
    expect(h(S, 'e0').st.para).toBe(1);
    h(S, 'e2').shield = 1;
    jugar(S, 'p0', 'descarga', 'e2');
    expect(h(S, 'e2').st.para).toBeUndefined();
  });
  it('Paralizar: falla contra alguien más rápido; da 30 de escudo', () => {
    const S = mesa();
    jugar(S, 'p0', 'paralizar', 'e2'); // Enano 28 < Gnomo 40
    expect(h(S, 'e2').st.para).toBe(1);
    const ev = jugar(S, 'p0', 'paralizar', 'e1'); // Elfo 42 > 40
    expect(ev).toContainEqual({ t: 'miss', id: 'e1' });
    expect(h(S, 'e1').st.para).toBeUndefined();
    expect(h(S, 'p0').shield).toBe(60);
  });
  it('Apocalipsis: 220 que ignoran todo el escudo y deja Agotado', () => {
    const S = mesa();
    h(S, 'e0').shield = 500;
    jugar(S, 'p0', 'apocalipsis', 'e0');
    expect([h(S, 'e0').hp, h(S, 'e0').shield]).toEqual([160, 500]);
    expect(S.sides.p.exhausted).toBe(true);
    const mana = S.sides.p.mana;
    endTurn(S, 'p'); startTurn(S, 'e'); endTurn(S, 'e'); startTurn(S, 'p');
    expect(S.sides.p.mana).toBe(mana);
    expect(S.sides.p.exhausted).toBe(false);
  });
  it('Tormenta de fuego: golpea a todos y los deja Vulnerables', () => {
    const S = mesa();
    jugar(S, 'p0', 'tormenta');
    expect(h(S, 'e0').hp).toBe(310);
    for (const id of ['e0', 'e1', 'e2']) { expect(h(S, id).hp).toBeLessThan(h(S, id).max); expect(h(S, id).st.vuln).toBe(1); }
  });
  it('Flecha envenenada: 50, 3 de Veneno, 20 de escudo', () => {
    const S = mesa();
    jugar(S, 'p0', 'flecha', 'e0');
    expect([h(S, 'e0').hp, h(S, 'e0').st.poison, h(S, 'p0').shield]).toEqual([330, 3, 20]);
  });
  it('Nube tóxica: 30 y 2 de Veneno a cada enemigo; las pilas se suman', () => {
    const S = mesa();
    jugar(S, 'p0', 'nube'); jugar(S, 'p0', 'nube');
    expect(h(S, 'e0').hp).toBe(320);
    for (const id of ['e0', 'e1', 'e2']) expect(h(S, id).st.poison).toBe(4);
  });
  it('Curar veneno: quita el Veneno y cura 10 por pila', () => {
    const S = mesa();
    Object.assign(h(S, 'p1'), { hp: 200 }); h(S, 'p1').st.poison = 3;
    jugar(S, 'p0', 'curarVeneno', 'p1');
    expect([h(S, 'p1').hp, h(S, 'p1').st.poison, h(S, 'p0').shield]).toEqual([230, undefined, 10]);
  });
  it('Curar heridas: 90, o 120 si tiene menos del 50 %', () => {
    const S = mesa();
    h(S, 'p2').hp = 300; jugar(S, 'p0', 'curarHeridas', 'p2'); expect(h(S, 'p2').hp).toBe(390);
    h(S, 'p2').hp = 100; jugar(S, 'p0', 'curarHeridas', 'p2'); expect(h(S, 'p2').hp).toBe(220);
    for (let i = 0; i < 3; i++) jugar(S, 'p0', 'curarHeridas', 'p2');
    expect(h(S, 'p2').hp).toBe(420); // nunca pasa el máximo
  });
  it('Resucitar: vuelve con 40 % y solo una vez por partida', () => {
    const S = mesa();
    Object.assign(h(S, 'p2'), { hp: 0, state: 'ghost', ghost: 2 });
    expect(motivo(S, 'p1', 'resucitar')).toBeNull();
    jugar(S, 'p1', 'resucitar', 'p2');
    expect([h(S, 'p2').state, h(S, 'p2').hp]).toEqual(['alive', 168]);
    Object.assign(h(S, 'p0'), { hp: 0, state: 'ghost', ghost: 2 });
    expect(motivo(S, 'p1', 'resucitar')).toBe('Resucitar ya se usó en esta partida');
  });
  it('Dardo 80 que ignora 20 % del escudo; la Descarga deja Torpeza y no paraliza', () => {
    const S = mesa(undefined, undefined, { ...RULES, crits: false, hpScale: 1 }); h(S, 'e0').shield = 50;
    jugar(S, 'p0', 'dardo', 'e0'); expect(h(S, 'e0').hp).toBe(380 - 40); // 80 - (50 × 0,8)
    jugar(S, 'p0', 'descarga', 'e0');
    expect([h(S, 'e0').hp, h(S, 'e0').st.slow, h(S, 'e0').st.para]).toEqual([380 - 40 - 110, 2, undefined]); // le quedaban 10 de escudo
  });
  it('Elemental de agua cura 30 a cada aliado; Juicio pega 80', () => {
    const S = mesa(['druida', 'paladin', 'mago'], undefined, { ...RULES, crits: false, hpScale: 1 });
    for (const id of ['p0', 'p1', 'p2']) h(S, id).hp = 100;
    jugar(S, 'p0', 'elementalAgua');
    expect(['p0', 'p1', 'p2'].map((id) => h(S, id).hp)).toEqual([133, 130, 130]); // Elfo: +10 %
    jugar(S, 'p1', 'juicio', 'e1'); expect(h(S, 'e1').hp).toBe(340 - 80);
  });
  it('un Fantasma no se puede resucitar a sí mismo', () => {
    const S = mesa();
    Object.assign(h(S, 'p1'), { hp: 0, state: 'ghost', ghost: 2 });
    expect(targetsFor(S, 'p', { uid: 0, card: 'resucitar', owner: 'p1' })).toEqual([]);
  });
  it('Remover parálisis: quita Parálisis e Inmovilizado', () => {
    const S = mesa();
    Object.assign(h(S, 'p2').st, { para: 1, root: 1 });
    jugar(S, 'p0', 'removerParalisis', 'p2');
    expect(h(S, 'p2').st).toEqual({});
  });
  it('Invisibilidad: no lo eligen si hay otro aliado; se pierde al hacer daño', () => {
    const S = mesa();
    jugar(S, 'p0', 'invisibilidad');
    expect(h(S, 'p0').shield).toBe(40);
    expect(targetsFor(S, 'e', { uid: 0, card: 'luz', owner: 'e0' })).toEqual(['p1', 'p2']);
    jugar(S, 'p0', 'dardo', 'e0');
    expect(h(S, 'p0').st.invis).toBeUndefined();
  });
  it('Invisible igual puede ser elegido si es el único vivo', () => {
    const S = mesa();
    h(S, 'p0').st.invis = 1;
    for (const id of ['p1', 'p2']) Object.assign(h(S, id), { hp: 0, state: 'ghost', ghost: 2 });
    expect(targetsFor(S, 'e', { uid: 0, card: 'luz', owner: 'e0' })).toEqual(['p0']);
  });
  it('Apuñalar: 90, +50 % si el objetivo jugó carta en su último turno', () => {
    const S = mesa();
    jugar(S, 'p0', 'apunalar', 'e0'); expect(h(S, 'e0').hp).toBe(290);
    h(S, 'e0').acted = true;
    jugar(S, 'p0', 'apunalar', 'e0'); expect(h(S, 'e0').hp).toBe(155);
  });
  it('Juramento de escudo: 110 de escudo y atrae los ataques, aunque haya Invisible', () => {
    const S = mesa();
    h(S, 'p0').st.invis = 1;
    jugar(S, 'p2', 'juramento');
    expect(h(S, 'p2').shield).toBe(110);
    expect(targetsFor(S, 'e', { uid: 0, card: 'luz', owner: 'e0' })).toEqual(['p2']);
    endTurn(S, 'p'); startTurn(S, 'e'); endTurn(S, 'e'); startTurn(S, 'p');
    expect([h(S, 'p2').st.taunt, h(S, 'p2').shield]).toEqual([undefined, 0]);
  });
  it('Golpe de martillo: 110, +50 % contra Paralizado o Inmovilizado', () => {
    const S = mesa();
    jugar(S, 'p0', 'martillo', 'e0'); expect(h(S, 'e0').hp).toBe(270);
    h(S, 'e0').st.root = 1;
    jugar(S, 'p0', 'martillo', 'e0'); expect(h(S, 'e0').hp).toBe(105);
    expect(h(S, 'p0').shield).toBe(60);
  });
  it('Grito de guerra: Furia a todos los aliados, se gasta en el próximo ataque', () => {
    const S = mesa();
    jugar(S, 'p0', 'grito');
    for (const id of ['p0', 'p1', 'p2']) expect(h(S, id).st.rally).toBe(.2);
    jugar(S, 'p0', 'tajo', 'e0');
    expect(h(S, 'e0').hp).toBe(296); // 70 × 1,2
    expect(h(S, 'p0').st.rally).toBeUndefined();
    expect(h(S, 'p1').st.rally).toBe(.2);
  });
  it('Luz sagrada: 70 y cura 20 al aliado con menos vida (proporcional)', () => {
    const S = mesa();
    h(S, 'p1').hp = 200; h(S, 'p2').hp = 210; // 53 % contra 50 %
    jugar(S, 'p0', 'luz', 'e0');
    expect([h(S, 'e0').hp, h(S, 'p1').hp, h(S, 'p2').hp]).toEqual([310, 200, 230]);
  });
  it('Enredadera: 50 e Inmoviliza; el Enano es inmune', () => {
    const S = mesa();
    jugar(S, 'p0', 'enredadera', 'e0');
    expect([h(S, 'e0').hp, h(S, 'e0').st.root]).toEqual([330, 1]);
    const ev = jugar(S, 'p0', 'enredadera', 'e2');
    expect(ev).toContainEqual({ t: 'immune', id: 'e2', k: 'root' });
    expect(h(S, 'e2').st.root).toBeUndefined();
  });
  it('no se juega fuera de turno', () => {
    expect(() => jugar(mesa(), 'e1', 'bendicion', 'e0')).toThrow('No es tu turno');
  });
  it('Bendición: cura 20 y el próximo golpe hace 20 % menos', () => {
    const S = mesa();
    h(S, 'p0').hp = 200;
    jugar(S, 'p1', 'bendicion', 'p0');
    expect([h(S, 'p0').hp, h(S, 'p0').st.bless]).toEqual([220, 1]);
    endTurn(S, 'p'); startTurn(S, 'e'); S.sides.e.mana = 10;
    jugar(S, 'e0', 'tajo', 'p0'); // Acero contra Arcana: pierde, ×0,85 ×0,8
    expect(h(S, 'p0').hp).toBe(220 - Math.round(70 * .85 * .8));
    expect(h(S, 'p0').st.bless).toBeUndefined();
  });
  it('Emboscada: 100 y deja Vulnerable (+20 % al próximo golpe)', () => {
    const S = mesa();
    jugar(S, 'p0', 'emboscada', 'e0'); expect(h(S, 'e0').hp).toBe(280);
    jugar(S, 'p0', 'tajo', 'e0'); expect(h(S, 'e0').hp).toBe(196);
    expect(h(S, 'e0').st.vuln).toBeUndefined();
  });
  it('Tajo: 70 y 20 de escudo', () => {
    const S = mesa();
    jugar(S, 'p0', 'tajo', 'e0');
    expect([h(S, 'e0').hp, h(S, 'p0').shield]).toEqual([310, 20]);
  });
  it('Embestida: 70 e Inmoviliza', () => {
    const S = mesa();
    jugar(S, 'p0', 'embestida', 'e0');
    expect([h(S, 'e0').hp, h(S, 'e0').st.root]).toEqual([310, 1]);
  });
  it('Golpe sagrado: 80 y cura 40 al aliado con menos vida', () => {
    const S = mesa();
    h(S, 'p1').hp = 100;
    jugar(S, 'p0', 'golpeSagrado', 'e0');
    expect([h(S, 'e0').hp, h(S, 'p1').hp]).toEqual([300, 140]);
  });
  it('hay una prueba que juega cada carta', () => {
    const src = readFileSync(fileURLToPath(import.meta.url), 'utf8');
    expect(CARDS.filter((c) => !src.includes(`', '${c.id}'`)).map((c) => c.id)).toEqual([]);
  });
});

describe('razas', () => {
  it('Orco: +10 % con Acero', () => { const S = mesa(); jugar(S, 'p2', 'tajo', 'e0'); expect(h(S, 'e0').hp).toBe(303); });
  it('Elfo oscuro: +10 % con Sombra', () => {
    const S = mesa(['asesino', 'clerigo', 'guerrero']); jugar(S, 'p0', 'apunalar', 'e0'); expect(h(S, 'e0').hp).toBe(281);
  });
  it('Humano: +10 % de escudo', () => { const S = mesa(); jugar(S, 'p1', 'grito'); expect(h(S, 'p1').shield).toBe(33); });
  it('Elfo: +10 % de curación recibida', () => {
    const S = mesa(['druida', 'clerigo', 'guerrero']); h(S, 'p0').hp = 300;
    jugar(S, 'p1', 'curarHeridas', 'p0'); expect(h(S, 'p0').hp).toBe(340); // 99 pero tope 340
    h(S, 'p0').hp = 200; jugar(S, 'p1', 'curarHeridas', 'p0'); expect(h(S, 'p0').hp).toBe(299);
  });
  it('Gnomo: solo la primera carta de Arcana cuesta 1 menos', () => {
    const S = mesa(); S.sides.p.mana = 5;
    jugar(S, 'p0', 'descarga', 'e0'); jugar(S, 'p0', 'descarga', 'e0');
    expect(S.sides.p.mana).toBe(2);
  });
});

describe('escuelas', () => {
  it('+15 % si vence, −15 % si pierde, neutro contra Fe', () => {
    const S = mesa();
    jugar(S, 'p0', 'descarga', 'e2'); // Arcana vence a Acero
    jugar(S, 'p0', 'descarga', 'e1'); // Sombra vence a Arcana
    jugar(S, 'p0', 'descarga', 'e0');
    expect([450 - h(S, 'e2').hp, 340 - h(S, 'e1').hp, 380 - h(S, 'e0').hp]).toEqual([138, 102, 120]);
  });
});

describe('cálculo de daño', () => {
  it('multiplica todo, redondea una sola vez y recién ahí absorbe el escudo', () => {
    const S = mesa();
    // Orco con Furia, Martillo (Acero, +50 % por Parálisis) contra Druida (Sombra) Vulnerable y Bendecido con 50 de escudo
    h(S, 'p2').st.rally = .2;
    Object.assign(h(S, 'e1'), { shield: 50 }); Object.assign(h(S, 'e1').st, { para: 1, vuln: 1, bless: 1 });
    const ev = jugar(S, 'p2', 'martillo', 'e1');
    const total = Math.round(110 * 1.15 * 1.1 * 1.2 * 1.5 * 1.2 * .8);
    expect(ev).toContainEqual({ t: 'hit', id: 'e1', v: total - 50, abs: 50, adv: 1 });
    expect(h(S, 'e1').hp).toBe(340 - (total - 50));
  });
  it('el daño no deja la vida por debajo de 0 y el héroe queda Fantasma', () => {
    const S = mesa(); h(S, 'e0').hp = 10; h(S, 'e0').st.poison = 2;
    jugar(S, 'p0', 'dardo', 'e0');
    expect(h(S, 'e0')).toMatchObject({ hp: 0, state: 'ghost', ghost: 2, st: {} });
  });
});

describe('etapa 4 (reglas actuales)', () => {
  const nueva = (p?: Parameters<typeof mesa>[0], e?: Parameters<typeof mesa>[1]) => mesa(p, e, { ...RULES, crits: false, hpScale: 1 }); // sin el azar de los críticos (los prueba fantasma.test.ts) y con la vida de la raza tal cual
  const turnoRival = (S: ReturnType<typeof mesa>) => { endTurn(S, 'p'); startTurn(S, 'e'); S.sides.e.mana = 10; S.sides.e.hand = []; };

  it('Guerrero Enano: 450 de vida, inmune a Inmovilizado, sin bono de Orco', () => {
    const S = nueva();
    expect(h(S, 'p2')).toMatchObject({ race: 'enano', hp: 450, spd: 28 });
    jugar(S, 'p2', 'tajo', 'e0'); expect(h(S, 'e0').hp).toBe(310);
  });
  it('Apuñalar: +30 % (antes 50 %)', () => {
    const S = nueva(); h(S, 'e0').acted = true;
    jugar(S, 'p0', 'apunalar', 'e0'); expect(h(S, 'e0').hp).toBe(380 - 117);
  });
  it('Chispa: 40, costo 0, la juega un Fantasma y no gasta el descuento del Gnomo', () => {
    const S = nueva(); Object.assign(h(S, 'p0'), { hp: 0, state: 'ghost', ghost: 2 });
    jugar(S, 'p0', 'chispa', 'e0');
    expect([h(S, 'e0').hp, S.sides.p.mana, h(S, 'p0').gnomeUsed]).toEqual([340, 10, false]);
  });
  it('Plegaria: cura 20 y quita Parálisis', () => {
    const S = nueva(); h(S, 'p2').hp = 300; h(S, 'p2').st.para = 1;
    jugar(S, 'p1', 'plegaria', 'p2');
    expect([h(S, 'p2').hp, h(S, 'p2').st.para]).toEqual([320, undefined]);
  });
  it('Golpe de pomo: 25 cuerpo a cuerpo y 15 de escudo', () => {
    const S = nueva(); jugar(S, 'p0', 'pomo', 'e0');
    expect([h(S, 'e0').hp, h(S, 'p0').shield]).toEqual([355, 15]);
  });
  it('Corte profundo: 20 y Herida (cura la mitad) hasta el final del turno del herido', () => {
    const S = nueva(); jugar(S, 'p0', 'corteProfundo', 'e0');
    expect([h(S, 'e0').hp, h(S, 'e0').st.wound]).toEqual([360, 1]);
    turnoRival(S); h(S, 'e0').hp = 300;
    jugar(S, 'e0', 'curarHeridas', 'e0'); expect(h(S, 'e0').hp).toBe(335); // 70 a la mitad
    endTurn(S, 'e'); expect(h(S, 'e0').st.wound).toBeUndefined();
  });
  it('Contrahechizo: queda boca abajo y anula la próxima carta del rival, sea cual sea, que la paga igual', () => {
    const S = nueva();
    const ev = jugar(S, 'p1', 'contrahechizo');
    expect(ev).toEqual([{ t: 'prepare', side: 'p', hero: 'p1', uid: S.uid }]);
    expect(S.sides.p.prepared.map((c) => c.card)).toEqual(['contrahechizo']);
    turnoRival(S);
    const ev2 = jugar(S, 'e0', 'descarga', 'p2');
    expect(ev2).toContainEqual({ t: 'trigger', side: 'p', card: 'contrahechizo', on: 'e0' });
    expect([h(S, 'p2').hp, S.sides.e.mana, S.sides.p.prepared.length]).toEqual([450, 8, 0]);
    const T = nueva(); jugar(T, 'p1', 'contrahechizo'); turnoRival(T);
    expect(jugar(T, 'e2', 'tajo', 'p2')).toContainEqual({ t: 'trigger', side: 'p', card: 'contrahechizo', on: 'e2' });
    expect(h(T, 'p2').hp).toBe(450);
    jugar(S, 'e0', 'descarga', 'p2'); expect(h(S, 'p2').hp).toBeLessThan(450);
  });
  it('Trampa de espinas: el que juega cuerpo a cuerpo recibe 60 e Inmovilizado; su carta igual sale', () => {
    const S = nueva(); jugar(S, 'p1', 'trampaEspinas');
    turnoRival(S);
    jugar(S, 'e0', 'tajo', 'p0');
    expect([h(S, 'e0').hp, h(S, 'e0').st.root, h(S, 'p0').hp]).toEqual([320, 1, 300 - Math.round(70 * .85)]);
  });
  it('Trampa de espinas que mata: la carta del rival se pierde', () => {
    const S = nueva(); jugar(S, 'p1', 'trampaEspinas');
    turnoRival(S); h(S, 'e0').hp = 10;
    const ev = jugar(S, 'e0', 'tajo', 'p0');
    expect(ev).toContainEqual(expect.objectContaining({ t: 'cast', fizzle: 1 }));
    expect([h(S, 'e0').state, h(S, 'p0').hp]).toEqual(['ghost', 300]);
  });
  it('Último aliento: el aliado que iba a caer queda con 1', () => {
    const S = nueva(); jugar(S, 'p1', 'ultimoAliento');
    turnoRival(S); h(S, 'p0').hp = 50;
    const ev = jugar(S, 'e0', 'luz', 'p0');
    expect(ev).toContainEqual({ t: 'trigger', side: 'p', card: 'ultimoAliento', on: 'p0' });
    expect(h(S, 'p0')).toMatchObject({ hp: 1, state: 'alive' });
  });
  it('preparadas: máximo 2, sin repetir, y se van si su dueño sale de la partida', () => {
    const S = nueva();
    jugar(S, 'p1', 'ultimoAliento');
    expect(motivo(S, 'p1', 'ultimoAliento')).toBe('Ya tenés esa carta preparada');
    jugar(S, 'p1', 'trampaEspinas');
    expect(motivo(S, 'p0', 'contrahechizo')).toBe('Máximo 2 cartas preparadas');
    Object.assign(h(S, 'p1'), { hp: 0, state: 'ghost', ghost: 1, acted: false });  // pasa el turno sin jugar: pierde su última vida
    endTurn(S, 'p');
    expect(S.sides.p.prepared).toEqual([]);
  });
});

// p0 Cazador (Elfo 340, vel 42, Acero), p1 Bardo (Humano, vel 35), p2 Guerrero; e0 Clérigo (vel 35, Fe), e1 Druida (vel 42), e2 Paladín (vel 28)
describe('Cazador y Bardo', () => {
  const m = () => mesa(['cazador', 'bardo', 'guerrero']);
  it('Flecha certera: +30 % si actúa antes; con la misma velocidad, no', () => {
    const S = m(); jugar(S, 'p0', 'flechaCertera', 'e0'); expect(h(S, 'e0').hp).toBe(380 - 78);
    jugar(S, 'p0', 'flechaCertera', 'e1'); expect(h(S, 'e1').hp).toBe(340 - 69); // 60 × 1,15 de Acero contra Sombra
  });
  it('Tiro rápido: 20, +30 % si actúa antes', () => { const S = m(); jugar(S, 'p0', 'tiroRapido', 'e0'); expect(h(S, 'e0').hp).toBe(380 - 26); });
  it('Flecha élfica: 60 y Torpeza por dos finales de turno', () => {
    const S = m(); jugar(S, 'p0', 'flechaElfica', 'e0');
    expect([h(S, 'e0').hp, h(S, 'e0').st.slow]).toEqual([320, 2]);
  });
  it('Flecha eléctrica: ignora la mitad del escudo', () => {
    const S = m(); h(S, 'e0').shield = 100; jugar(S, 'p0', 'flechaElectrica', 'e0');
    expect([h(S, 'e0').hp, h(S, 'e0').shield]).toEqual([340, 50]);
  });
  it('Lluvia de flechas: 40 a cada enemigo', () => {
    const S = m(); jugar(S, 'p0', 'lluviaFlechas');
    expect([h(S, 'e0').hp, h(S, 'e2').hp]).toEqual([340, 410]);
  });
  it('Canción de Celeridad: Celeridad a los aliados y escudo al Bardo', () => {
    const S = m(); jugar(S, 'p1', 'cancionCeleridad');
    expect(['p0', 'p1', 'p2'].map((id) => h(S, id).st.haste)).toEqual([2, 2, 2]);
    expect(h(S, 'p1').shield).toBe(33);
  });
  it('Balada de Torpeza: 80 y Torpeza', () => {
    const S = m(); jugar(S, 'p1', 'baladaTorpeza', 'e0');
    expect([h(S, 'e0').hp, h(S, 'e0').st.slow]).toEqual([300, 2]);
  });
  it('Acorde estridente: Paraliza al más lento, falla contra el más rápido', () => {
    const S = m(); jugar(S, 'p1', 'acordeEstridente', 'e2'); jugar(S, 'p1', 'acordeEstridente', 'e1');
    expect([h(S, 'e2').st.para, h(S, 'e1').st.para]).toEqual([1, undefined]);
  });
  it('Curar heridas leves y Nota disonante', () => {
    const S = m(); h(S, 'p2').hp = 300; jugar(S, 'p1', 'curarLeves', 'p2'); jugar(S, 'p1', 'notaDisonante', 'e0');
    expect([h(S, 'p2').hp, h(S, 'e0').hp]).toEqual([335, 355]);
  });
  it('Curar heridas graves es solo del Clérigo y Leves del Bardo; el Druida trae Curar veneno de extra', () => {
    const con = (id: string) => CLASS_IDS.filter((k) => classCards(RULES, k).includes(id));
    expect([con('curarHeridas'), con('curarLeves'), con('curarVeneno')]).toEqual([['clerigo'], ['bardo'], ['druida']]);
  });
});
