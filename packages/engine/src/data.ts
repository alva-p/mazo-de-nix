// ===== DATOS (todo el juego sale de estas tablas) =====
export type SchoolId = 'arcana' | 'acero' | 'sombra' | 'fe';
export type RaceId = 'humano' | 'elfo' | 'elfoOscuro' | 'enano' | 'gnomo' | 'orco';
export type ClassId = 'mago' | 'clerigo' | 'guerrero' | 'asesino' | 'druida' | 'paladin';
export type StatusId = 'poison' | 'para' | 'root' | 'invis' | 'vuln' | 'bless' | 'rally' | 'taunt' | 'wound';
/** Cartas preparadas: se juegan boca abajo y se activan solas en el turno del rival. */
export type PrepTrigger = 'enemyArcana' | 'enemyMelee' | 'allyDying';
export type Target = 'enemy' | 'ally' | 'allyGhost' | 'self' | 'enemies' | 'allies';
export type Rarity = 'comun' | 'rara' | 'epica';

export interface Fx {
  pierce?: number; paraIfNoShield?: number; paralyze?: number; failIfFaster?: number; exhaust?: number;
  poison?: number; cleansePoison?: number; lowBonus?: number; revive?: number; cleanseCC?: number;
  invis?: number; bonusActed?: number; taunt?: number; bonusCC?: number; rally?: number;
  healLowest?: number; root?: number; vuln?: number; bless?: number;
  wound?: number; thorns?: number;
}
export interface CardDef {
  id: string; n: string; cost: number; dmg?: number; shield?: number; heal?: number;
  school: SchoolId; rar: Rarity; target: Target; melee?: number; fx: Fx; art: string; text: string; nuevo?: number;
  prep?: PrepTrigger;
}

export const SCHOOLS: Record<SchoolId, { n: string; c: string; beats: SchoolId | null }> = {
  arcana: { n: 'Arcana', c: '#8a63ff', beats: 'acero' },
  acero: { n: 'Acero', c: '#d0623f', beats: 'sombra' },
  sombra: { n: 'Sombra', c: '#2fa572', beats: 'arcana' },
  fe: { n: 'Fe', c: '#e3aa22', beats: null },
};
export const RACES: Record<RaceId, { n: string; hp: number; spd: number; trait: string }> = {
  humano: { n: 'Humano', hp: 380, spd: 35, trait: '+10 % de escudo' },
  elfo: { n: 'Elfo', hp: 340, spd: 42, trait: '+10 % de curación' },
  elfoOscuro: { n: 'Elfo oscuro', hp: 350, spd: 38, trait: '+10 % de daño de Sombra' },
  enano: { n: 'Enano', hp: 450, spd: 28, trait: 'Inmune a Inmovilizado' },
  gnomo: { n: 'Gnomo', hp: 300, spd: 40, trait: 'Su primera carta de Arcana cuesta 1 menos' },
  orco: { n: 'Orco', hp: 420, spd: 32, trait: '+10 % de daño de Acero' },
};
/** block: chance de bloquear con el escudo un golpe cuerpo a cuerpo (le saca blockCut del daño); solo las clases que llevan escudo.
 *  crit: chance de crítico (×critMult al daño y la curación de la carta); force: daño base con crits (el precio de critear más); souls: vidas de Fantasma.
 *  Pegadores: más crítico, menos daño base y menos vidas. */
export const CLASSES: Record<ClassId, { n: string; race: RaceId; school: SchoolId; cards: string[]; crit: number; force: number; souls: number; block: number }> = {
  mago: { n: 'Mago', race: 'gnomo', school: 'arcana', cards: ['dardo', 'descarga', 'paralizar', 'apocalipsis'], crit: .06, force: 1, souls: 3, block: 0 },
  clerigo: { n: 'Clérigo', race: 'humano', school: 'fe', cards: ['curarHeridas', 'bendicion', 'luz', 'resucitar'], crit: .06, force: 1, souls: 3, block: 0 },
  guerrero: { n: 'Guerrero', race: 'orco', school: 'acero', cards: ['tajo', 'embestida', 'martillo', 'grito'], crit: .12, force: 0.95, souls: 2, block: .2 },
  asesino: { n: 'Asesino', race: 'elfoOscuro', school: 'sombra', cards: ['flecha', 'apunalar', 'invisibilidad', 'emboscada'], crit: .2, force: 0.9, souls: 2, block: 0 },
  druida: { n: 'Druida', race: 'elfo', school: 'sombra', cards: ['enredadera', 'nube', 'curarVeneno', 'tormenta'], crit: .06, force: 1, souls: 3, block: 0 },
  paladin: { n: 'Paladín', race: 'enano', school: 'acero', cards: ['juramento', 'golpeSagrado', 'curarHeridas', 'removerParalisis'], crit: .08, force: 1, souls: 2, block: .2 },
};
export const CLASS_IDS = Object.keys(CLASSES) as ClassId[];

export const CARDS: CardDef[] = [
  { id: 'dardo', n: 'Dardo mágico', cost: 1, dmg: 90, school: 'arcana', rar: 'comun', target: 'enemy', fx: { pierce: .3 }, art: 'dart', text: 'Ignora el 30 % del escudo.' },
  { id: 'descarga', n: 'Descarga eléctrica', cost: 2, dmg: 120, school: 'arcana', rar: 'rara', target: 'enemy', fx: { paraIfNoShield: 1 }, art: 'bolt', text: 'Si el objetivo no tiene escudo, lo Paraliza.' },
  { id: 'paralizar', n: 'Paralizar', cost: 2, shield: 30, school: 'arcana', rar: 'rara', target: 'enemy', fx: { paralyze: 1, failIfFaster: 1 }, art: 'chain', text: 'Paraliza al objetivo. Falla si es más rápido que el lanzador.' },
  { id: 'apocalipsis', n: 'Apocalipsis', cost: 4, dmg: 220, school: 'arcana', rar: 'epica', target: 'enemy', fx: { pierce: 1, exhaust: 1 }, art: 'meteor', text: 'Ignora todo el escudo. Quedás Agotado: no ganás maná el próximo turno.' },
  { id: 'tormenta', n: 'Tormenta de fuego', cost: 3, dmg: 70, school: 'arcana', rar: 'rara', target: 'enemies', fx: { vuln: 1 }, art: 'flame', text: 'Golpea a todos los enemigos y los deja Vulnerables.' },
  { id: 'flecha', n: 'Flecha envenenada', cost: 1, dmg: 50, shield: 20, school: 'sombra', rar: 'comun', target: 'enemy', fx: { poison: 3 }, art: 'arrow', text: 'Aplica 3 de Veneno.' },
  { id: 'nube', n: 'Nube tóxica', cost: 2, dmg: 30, school: 'sombra', rar: 'rara', target: 'enemies', fx: { poison: 2 }, art: 'cloud', text: 'Aplica 2 de Veneno a cada enemigo.' },
  { id: 'curarVeneno', n: 'Curar veneno', cost: 0, shield: 10, school: 'fe', rar: 'comun', target: 'ally', fx: { cleansePoison: 10 }, art: 'drop', text: 'Quita el Veneno de un aliado y lo cura 10 por pila.' },
  { id: 'curarHeridas', n: 'Curar heridas', cost: 2, heal: 90, school: 'fe', rar: 'comun', target: 'ally', fx: { lowBonus: 30 }, art: 'heart', text: 'Si el aliado tiene menos del 50 % de vida, cura 30 más.' },
  { id: 'resucitar', n: 'Resucitar', cost: 3, school: 'fe', rar: 'epica', target: 'allyGhost', fx: { revive: .4 }, art: 'wings', text: 'Devuelve a un aliado Fantasma con 40 % de vida. Una vez por partida.' },
  { id: 'removerParalisis', n: 'Remover parálisis', cost: 0, shield: 10, school: 'fe', rar: 'comun', target: 'ally', fx: { cleanseCC: 1 }, art: 'unchain', text: 'Quita Parálisis e Inmovilizado de un aliado.' },
  { id: 'invisibilidad', n: 'Invisibilidad', cost: 1, shield: 40, school: 'sombra', rar: 'comun', target: 'self', fx: { invis: 1 }, art: 'eye', text: 'Te volvés Invisible: no te eligen mientras haya otro aliado en pie.' },
  { id: 'apunalar', n: 'Apuñalar', cost: 1, dmg: 90, shield: 10, school: 'sombra', rar: 'comun', target: 'enemy', melee: 1, fx: { bonusActed: .5 }, art: 'dagger', text: '+50 % de daño si el objetivo jugó una carta en su último turno.' },
  { id: 'juramento', n: 'Juramento de escudo', cost: 1, shield: 110, school: 'acero', rar: 'comun', target: 'self', fx: { taunt: 1 }, art: 'shield', text: 'Los ataques a un solo objetivo van a este héroe hasta tu próximo turno.' },
  { id: 'martillo', n: 'Golpe de martillo', cost: 2, dmg: 110, shield: 30, school: 'acero', rar: 'rara', target: 'enemy', melee: 1, fx: { bonusCC: .5 }, art: 'hammer', text: '+50 % de daño si el objetivo está Paralizado o Inmovilizado.' },
  { id: 'grito', n: 'Grito de guerra', cost: 1, shield: 30, school: 'fe', rar: 'comun', target: 'allies', fx: { rally: .2 }, art: 'horn', text: 'Tus aliados hacen 20 % más de daño en su próximo ataque.' },
  { id: 'luz', n: 'Luz sagrada', cost: 1, dmg: 70, school: 'fe', rar: 'comun', target: 'enemy', fx: { healLowest: 20 }, art: 'ray', text: 'Cura 20 a tu aliado con menos vida.', nuevo: 1 },
  { id: 'enredadera', n: 'Enredadera', cost: 1, dmg: 50, school: 'sombra', rar: 'comun', target: 'enemy', fx: { root: 1 }, art: 'vine', text: 'Inmoviliza al objetivo: no puede usar cartas cuerpo a cuerpo.', nuevo: 1 },
  { id: 'bendicion', n: 'Bendición', cost: 1, heal: 20, school: 'fe', rar: 'comun', target: 'ally', fx: { bless: 1 }, art: 'sun', text: 'Cura 20 y Bendice: el próximo golpe le hace 20 % menos.', nuevo: 1 },
  { id: 'emboscada', n: 'Emboscada', cost: 2, dmg: 100, school: 'sombra', rar: 'rara', target: 'enemy', melee: 1, fx: { vuln: 1 }, art: 'claw', text: 'Deja al objetivo Vulnerable.', nuevo: 1 },
  { id: 'tajo', n: 'Tajo', cost: 1, dmg: 70, shield: 20, school: 'acero', rar: 'comun', target: 'enemy', melee: 1, fx: {}, art: 'sword', text: 'Un golpe firme y sin vueltas.', nuevo: 1 },
  { id: 'embestida', n: 'Embestida', cost: 2, dmg: 70, school: 'acero', rar: 'rara', target: 'enemy', melee: 1, fx: { root: 1 }, art: 'burst', text: 'Inmoviliza al objetivo.', nuevo: 1 },
  { id: 'golpeSagrado', n: 'Golpe sagrado', cost: 2, dmg: 80, school: 'acero', rar: 'rara', target: 'enemy', melee: 1, fx: { healLowest: 40 }, art: 'sunhammer', text: 'Cura 40 a tu aliado con menos vida.', nuevo: 1 },
  // etapa 4: costo 0 para las clases que no tenían (juegan como Fantasma)
  { id: 'chispa', n: 'Chispa', cost: 0, dmg: 30, school: 'arcana', rar: 'comun', target: 'enemy', fx: {}, art: 'spark', text: 'Un destello arcano.' },
  { id: 'plegaria', n: 'Plegaria', cost: 0, heal: 20, school: 'fe', rar: 'comun', target: 'ally', fx: { cleanseCC: 1 }, art: 'pray', text: 'Cura 20 y quita Parálisis e Inmovilizado a un aliado.' },
  { id: 'pomo', n: 'Golpe de pomo', cost: 0, dmg: 25, shield: 15, school: 'acero', rar: 'comun', target: 'enemy', melee: 1, fx: {}, art: 'pommel', text: 'Golpe corto con la empuñadura.' },
  { id: 'corteProfundo', n: 'Corte profundo', cost: 0, dmg: 20, school: 'sombra', rar: 'comun', target: 'enemy', melee: 1, fx: { wound: 1 }, art: 'cut', text: 'Deja Herido: cura 50 % menos hasta el final de su próximo turno.' },
  // etapa 4: cartas preparadas
  { id: 'contrahechizo', n: 'Contrahechizo', cost: 2, school: 'arcana', rar: 'rara', target: 'self', prep: 'enemyArcana', fx: {}, art: 'counter', text: 'Preparada. Anula la próxima carta de Arcana del rival (la paga igual).' },
  { id: 'trampaEspinas', n: 'Trampa de espinas', cost: 1, school: 'sombra', rar: 'rara', target: 'self', prep: 'enemyMelee', fx: { thorns: 60, root: 1 }, art: 'thorns', text: 'Preparada. Cuando un enemigo juega cuerpo a cuerpo, recibe 60 y queda Inmovilizado.' },
  { id: 'ultimoAliento', n: 'Último aliento', cost: 1, school: 'fe', rar: 'rara', target: 'self', prep: 'allyDying', fx: {}, art: 'lastbreath', text: 'Preparada. Cuando un aliado va a quedar Fantasma, queda con 1 de vida.' },
];
export const EXTRA_CARDS: Partial<Record<ClassId, string[]>> = { mago: ['chispa'], clerigo: ['plegaria'], guerrero: ['pomo'], asesino: ['corteProfundo'] };
export const PREP_CARDS: Partial<Record<ClassId, string[]>> = { mago: ['contrahechizo'], druida: ['trampaEspinas'], paladin: ['ultimoAliento'] };
export const CARD: Record<string, CardDef> = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const STATUS: Record<StatusId, { n: string; d: string }> = {
  poison: { n: 'Veneno', d: 'Pierde 6 de vida por pila cada vez que actúa. Baja 1 pila por turno.' },
  para: { n: 'Parálisis', d: 'Su próxima carta se pierde sin efecto.' },
  root: { n: 'Inmovilizado', d: 'No puede usar cartas cuerpo a cuerpo este turno.' },
  invis: { n: 'Invisible', d: 'No lo pueden elegir mientras haya otro aliado en pie. Se pierde al atacar.' },
  vuln: { n: 'Vulnerable', d: 'Recibe 20 % más de daño del próximo golpe.' },
  bless: { n: 'Bendecido', d: 'Recibe 20 % menos de daño del próximo golpe.' },
  rally: { n: 'Furia', d: 'Su próximo ataque hace 20 % más de daño.' },
  taunt: { n: 'Juramento', d: 'Los ataques a un solo objetivo tienen que ir a este héroe.' },
  wound: { n: 'Herida', d: 'Cura 50 % menos hasta el final de su próximo turno.' },
};

export interface Rules {
  startMana: number; manaPerTurn: number; maxMana: number; firstDraw: number; draw: number;
  maxHand: number; ghostTurns: number; maxRounds: number; poisonPerStack: number;
  /** maná y robo del primer turno del que empieza */
  firstMana: number; firstHand: number;
  /** desde esta ronda cada héroe pierde bleedBase (+bleedStep por ronda) al empezar su turno; 0 = apagado y desempate por vida */
  bleedFrom: number; bleedBase: number; bleedStep: number;
  extraCards: boolean; prepCards: boolean; maxPrepared: number;
  /** Fantasma a lo Axie: vidas por clase (souls), −1 por carta que juega, −2 por ataque que recibe, −1 si pasa el turno sin jugar;
   *  juega cualquier carta y se lo puede atacar. No queda Fantasma si muere por veneno o sangrado, o si el golpe le sobra más de lastStandCut × vida máxima.
   *  Apagado: el Fantasma del prototipo (ghostTurns turnos, solo costo 0, no se lo ataca). */
  lastStand: boolean; lastStandCut: number;
  /** críticos con la chance de cada clase */
  crits: boolean; critMult: number;
  /** un crítico cuerpo a cuerpo deja Herido (cura 50 % menos): la contra de la curación para los que pegan */
  critWound: boolean;
  /** bloqueo con escudo (CLASSES.block) */
  blocks: boolean; blockCut: number;
  /** cambia la raza de una clase */
  races: Partial<Record<ClassId, RaceId>>;
  /** retoques de cartas para balance: { apunalar: { fx: { bonusActed: .3 } } } */
  cardMods: Record<string, Partial<Omit<CardDef, 'fx'>> & { fx?: Fx }>;
}
/** Reglas del prototipo, sin ningún cambio de la etapa 4. */
export const PROTO_RULES: Rules = {
  startMana: 3, manaPerTurn: 3, maxMana: 10, firstDraw: 5, draw: 4, maxHand: 10, ghostTurns: 2, maxRounds: 20, poisonPerStack: 6,
  firstMana: 3, firstHand: 5, bleedFrom: 0, bleedBase: 20, bleedStep: 10, extraCards: false, prepCards: false, maxPrepared: 2, races: {}, cardMods: {},
  lastStand: false, lastStandCut: .2, crits: false, critMult: 1.5, critWound: false, blocks: false, blockCut: .5,
};
/** Reglas actuales del juego. */
export const RULES: Rules = {
  ...PROTO_RULES,
  // los dos arrancan con 3 de maná y 5 cartas, como el prototipo; quién empieza sale de piedra, papel o tijera (docs/sim/09)
  bleedFrom: 10, bleedStep: 20, // como la luna de sangre de Axie: así la curación no estira la partida (docs/sim/11)
  extraCards: true, prepCards: true,
  lastStand: true, crits: true, critWound: true, blocks: true,
  races: { guerrero: 'enano', paladin: 'humano' },
  cardMods: {
    apunalar: { fx: { bonusActed: .3 }, text: '+30 % de daño si el objetivo jugó una carta en su último turno.' },
    // iteración de balance (docs/sim/04-etapa4-acumulado.md)
    dardo: { dmg: 100 },
    chispa: { dmg: 40 },
    contrahechizo: { cost: 1 },
    luz: { dmg: 80, fx: { healLowest: 30 }, text: 'Cura 30 a tu aliado con menos vida.' },
    curarHeridas: { heal: 100 },
    flecha: { fx: { poison: 2 }, text: 'Aplica 2 de Veneno.' },
    emboscada: { dmg: 90 },
    // el Veneno no tenía más contra que el Druida, que es el que envenena (docs/sim/12-contras.md)
    plegaria: { fx: { cleanseCC: 1, cleansePoison: 10 }, text: 'Cura 20 y quita Parálisis, Inmovilizado y Veneno a un aliado (+10 por pila).' },
    removerParalisis: { fx: { cleanseCC: 1, cleansePoison: 10 }, text: 'Quita Parálisis, Inmovilizado y Veneno de un aliado (+10 de vida por pila de Veneno).' },
  },
};
