// Salas del 1 contra 1. El servidor tiene la única copia de la partida: los jugadores mandan jugadas y reciben
// lo que pueden ver (vista): ni la mano ni las cartas preparadas del rival, ni el orden de los mazos, ni el azar.
import * as E from '@te/engine';
import { randomInt, randomUUID } from 'node:crypto';

export type Mensaje =
  | { t: 'rps'; secs: number }
  | { t: 'rpsres'; p: E.Hand; e: E.Hand; winner: E.Side | null }
  | { t: 'estado'; S: E.State; ev: E.GameEvent[]; mapa: string; segs: number | null }
  | { t: 'aviso'; msg: string };
type Canal = (m: Mensaje) => void;
type Timer = ReturnType<typeof setTimeout>;
interface Jugador { token: string; team: E.ClassId[]; mano: E.Hand | null; canales: Set<Canal>; fuera?: Timer; avisado?: boolean }
interface Sala { code: string; mapa: string; jug: Partial<Record<E.Side, Jugador>>; S: E.State | null; fase: 'espera' | 'rps' | 'orden' | 'juego'; ganador?: E.Side; timer?: Timer; vence?: number; tocada: number }

export const salas = new Map<string, Sala>();
export const MAX_SALAS = 200, VIDA_SALA = 2 * 60 * 60 * 1000, ESPERA_ORDEN = 15_000;
/** una sala que nadie llegó a jugar (sigue en 'espera') se tira a los 15 min, para que no la dejen colgada ocupando lugar */
export const ESPERA_SALA = 15 * 60 * 1000;
/** tiempo por turno; al vencer, el servidor termina el turno solo */
export const TURNO_SEGS = 75;
/** sin conexión: GRACIA para reconectar sin aviso (EventSource reintenta solo), después AUSENCIA hasta perder por abandono */
export const GRACIA = 10_000, AUSENCIA = 60_000;
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const azar = () => randomInt(2 ** 30) / 2 ** 30;
const SIDES: E.Side[] = ['p', 'e'];

export class ErrorSala extends Error {}
const falla = (msg: string): never => { throw new ErrorSala(msg); };

function equipo(team: unknown): E.ClassId[] {
  if (!Array.isArray(team) || team.length !== 3 || new Set(team).size !== 3 || !team.every((c) => (E.CLASS_IDS as string[]).includes(c))) falla('Equipo inválido: tres clases distintas');
  return team as E.ClassId[];
}
const nuevoJugador = (team: unknown): Jugador => ({ token: randomUUID(), team: equipo(team), mano: null, canales: new Set() });

export function limpiar(ahora = Date.now()) {
  for (const [, s] of salas) if (ahora - s.tocada > (s.fase === 'espera' ? ESPERA_SALA : VIDA_SALA)) borrar(s);
}
function borrar(s: Sala) {
  clearTimeout(s.timer); for (const l of SIDES) clearTimeout(s.jug[l]?.fuera);
  salas.delete(s.code);
}

export function crearSala(team: unknown, mapa: unknown) {
  if (typeof mapa !== 'string' || !/^[a-z0-9-]{1,24}$/.test(mapa)) falla('Mapa inválido');
  limpiar();
  if (salas.size >= MAX_SALAS) falla('Hay demasiadas salas abiertas, probá en un rato');
  let code: string;
  do code = Array.from({ length: 5 }, () => LETRAS[randomInt(LETRAS.length)]).join(''); while (salas.has(code));
  const p = nuevoJugador(team);
  salas.set(code, { code, mapa: mapa as string, jug: { p }, S: null, fase: 'espera', tocada: Date.now() });
  return { code, token: p.token, lado: 'p' as E.Side };
}

const sala = (code: unknown) => (typeof code === 'string' && salas.get(code.toUpperCase())) || falla('No existe esa sala');

export function unirse(code: unknown, team: unknown) {
  const s = sala(code);
  if (s.jug.e) falla('La sala ya está llena');
  const e = s.jug.e = nuevoJugador(team);
  empezarRps(s);
  return { code: s.code, token: e.token, lado: 'e' as E.Side };
}

function enviar(s: Sala, lado: E.Side, m: Mensaje) { for (const c of s.jug[lado]?.canales ?? []) c(m); }
const aTodos = (s: Sala, m: Mensaje) => SIDES.forEach((l) => enviar(s, l, m));

function empezarRps(s: Sala) {
  s.fase = 'rps'; s.jug.p!.mano = s.jug.e!.mano = null;
  aTodos(s, { t: 'rps', secs: E.RPS_SECONDS });
  clearTimeout(s.timer); s.timer = setTimeout(() => resolverRps(s), (E.RPS_SECONDS + 1) * 1000); // +1 s por la demora de la red
}
function resolverRps(s: Sala) {
  clearTimeout(s.timer);
  const r = E.rpsRound(s.jug.p!.mano, s.jug.e!.mano, azar);
  aTodos(s, { t: 'rpsres', ...r });
  if (!r.winner) { s.timer = setTimeout(() => empezarRps(s), 1500); return; }
  s.fase = 'orden'; s.ganador = r.winner;
  s.timer = setTimeout(() => empezarJuego(s, r.winner!), ESPERA_ORDEN); // si el ganador no elige, empieza él
}
function empezarJuego(s: Sala, first: E.Side) {
  clearTimeout(s.timer);
  s.fase = 'juego';
  s.S = E.newGame(s.jug.p!.team, s.jug.e!.team, randomInt(2 ** 32), { first });
  const ev = E.startTurn(s.S, first);
  reloj(s); difundir(s, ev);
}
/** arranca el reloj del turno que empieza; con la partida terminada lo apaga */
function reloj(s: Sala) {
  clearTimeout(s.timer); s.vence = undefined;
  if (s.S!.over) return;
  s.vence = Date.now() + TURNO_SEGS * 1000;
  s.timer = setTimeout(() => terminarTurno(s, s.S!.turn!), TURNO_SEGS * 1000);
}
function terminarTurno(s: Sala, lado: E.Side) {
  const ev = E.endTurn(s.S!, lado);
  if (!s.S!.over) ev.push(...E.startTurn(s.S!, E.other(lado)));
  reloj(s); difundir(s, ev);
}
function abandono(s: Sala, lado: E.Side) {
  const rival = E.other(lado);
  if (s.fase !== 'juego') { enviar(s, rival, { t: 'aviso', msg: 'Tu rival se fue de la sala.' }); return borrar(s); }
  if (s.S!.over) return;
  s.S!.over = { winner: rival, reason: 'abandono' };
  reloj(s); difundir(s, [{ t: 'end', ...s.S!.over }]);
}

/** Lo que ve un lado: las cartas ocultas quedan como '?' y sin uid (el uid delata la carta: se reparten en orden antes de mezclar). */
export function vista(S: E.State, lado: E.Side): E.State {
  const v = structuredClone(S), oculta = { uid: 0, card: '?', owner: '' };
  v.rng = 0;
  for (const l of SIDES) v.sides[l].deck = v.sides[l].deck.map(() => oculta);
  const f = v.sides[E.other(lado)];
  f.hand = f.hand.map(() => oculta); f.prepared = f.prepared.map(() => oculta);
  return v;
}
const tapar = (ev: E.GameEvent[], lado: E.Side) => ev.map((e) => (e.t === 'prepare' && e.side !== lado ? { ...e, uid: 0 } : e));
function difundir(s: Sala, ev: E.GameEvent[]) {
  for (const l of SIDES) enviar(s, l, estado(s, l, tapar(ev, l)));
}
function estado(s: Sala, lado: E.Side, ev: E.GameEvent[]): Mensaje {
  return { t: 'estado', S: vista(s.S!, lado), ev, mapa: s.mapa, segs: s.vence ? Math.max(0, Math.ceil((s.vence - Date.now()) / 1000)) : null };
}

export function accion(code: unknown, body: Record<string, unknown>) {
  const s = sala(code);
  const lado = SIDES.find((l) => s.jug[l] && s.jug[l]!.token === body.token) ?? falla('No sos de esta sala');
  s.tocada = Date.now();
  switch (body.a) {
    case 'mano':
      if (s.fase !== 'rps') falla('No es momento de elegir mano');
      if (!(E.HANDS as unknown[]).includes(body.mano)) falla('Mano inválida');
      s.jug[lado]!.mano = body.mano as E.Hand;
      if (s.jug.p!.mano && s.jug.e!.mano) resolverRps(s);
      return;
    case 'orden':
      if (s.fase !== 'orden' || s.ganador !== lado) falla('No te toca elegir');
      return empezarJuego(s, body.primero ? lado : E.other(lado));
    case 'jugar': {
      if (s.fase !== 'juego') falla('La partida no empezó');
      if (!Number.isInteger(body.uid)) falla('Carta inválida');
      if (body.objetivo != null && (typeof body.objetivo !== 'string' || !/^[pe][0-2]$/.test(body.objetivo))) falla('Objetivo inválido');
      let ev: E.GameEvent[];
      try { ev = E.playCard(s.S!, lado, body.uid as number, body.objetivo as string | null); } catch (err) { return falla((err as Error).message); }
      if (s.S!.over) reloj(s);
      return difundir(s, ev);
    }
    case 'fin': {
      if (s.fase !== 'juego' || s.S!.over) falla('La partida no está en juego');
      if (s.S!.turn !== lado) falla('No es tu turno');
      return terminarTurno(s, lado);
    }
    default: falla('Acción desconocida');
  }
}

/** Se suscribe a los mensajes de la sala; manda enseguida dónde está la partida (sirve también al reconectar). */
export function conectar(code: unknown, token: unknown, canal: Canal) {
  const s = sala(code);
  const lado = SIDES.find((l) => s.jug[l]?.token === token) ?? falla('No sos de esta sala');
  const j = s.jug[lado]!;
  if (j.canales.size >= 3) falla('Demasiadas conexiones abiertas');
  j.canales.add(canal);
  clearTimeout(j.fuera);
  if (j.avisado) { j.avisado = false; enviar(s, E.other(lado), { t: 'aviso', msg: 'Tu rival volvió.' }); }
  if (s.fase === 'rps') canal({ t: 'rps', secs: E.RPS_SECONDS });
  if (s.fase === 'juego') canal(estado(s, lado, []));
  return () => {
    j.canales.delete(canal);
    if (j.canales.size || s.fase === 'espera' || s.S?.over || !salas.has(s.code)) return;
    j.fuera = setTimeout(() => {
      j.avisado = true;
      enviar(s, E.other(lado), { t: 'aviso', msg: `Tu rival se desconectó. Si no vuelve en ${AUSENCIA / 1000} segundos, ganás.` });
      j.fuera = setTimeout(() => abandono(s, lado), AUSENCIA);
    }, GRACIA);
  };
}
