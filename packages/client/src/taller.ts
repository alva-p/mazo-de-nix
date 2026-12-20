// Taller de luz: el campo de AO con iluminación 2D, niebla, partículas y posproceso en WebGL2, para probar looks.
// Solo local: taller.html no está en el build de vite.config.ts. Nada de acá lo usa el juego.
import * as E from '@te/engine';
import { layers, M, setManifest, type Fx, type Gear, type Manifest, type View } from './figuras';

// ---------- ajustes ----------
type Range = [k: string, n: string, min: number, max: number, step: number];
const GROUPS: Record<string, (Range | [k: string, n: string, opts: string[]] | [k: string, n: string, color: 'color'])[]> = {
  Luz: [['hora', 'Hora', 0, 24, .1], ['sol', 'Sol', 0, 3, .05], ['cielo', 'Cielo', 0, 2, .05], ['rebote', 'Rebote de color', 0, 1, .05],
    ['gi', 'Luz de hechizos', 0, 30, .5], ['relieve', 'Relieve', 0, 10, .1], ['brillo', 'Brillo / mojado', 0, 3, .05],
    ['contorno', 'Contorno', 0, 3, .05], ['antorcha', 'Antorchas', 0, 8, .1], ['radio', 'Radio antorcha', 10, 200, 1], ['cursor', 'Luz en el cursor', 0, 6, .1]],
  Sombras: [['sombra', 'Sombras', 0, 1, .05], ['largo', 'Largo', 0, 60, 1], ['ao', 'Oclusión', 0, 1, .05], ['nubes', 'Nubes', 0, 1, .05]],
  Atmósfera: [['niebla', 'Niebla', 0, 1, .01], ['alto', 'Niebla arriba', 0, 1, .05], ['textura', 'Textura', 0, 1, .05], ['rayos', 'Rayos de sol', 0, 3, .05],
    ['viento', 'Viento', -3, 3, .1], ['part', 'Partículas', ['nada', 'brasas', 'polvo', 'lluvia', 'nieve', 'luciérnagas']], ['cant', 'Cantidad', 0, 4, .1]],
  Cámara: [['ev', 'Exposición', -3, 3, .05], ['kelvin', 'Balance (K)', 3000, 12000, 50], ['tm', 'Tonemap', ['ACES', 'AgX', 'Filmic', 'Reinhard', 'Ninguno']],
    ['contraste', 'Contraste', .5, 2, .01], ['sat', 'Saturación', 0, 2, .01], ['split', 'Virado', 0, 1, .01], ['tsomb', 'Tono sombras', 'color'], ['tluz', 'Tono luces', 'color'],
    ['bloom', 'Bloom', 0, 3, .05], ['umbral', 'Umbral bloom', 0, 3, .05], ['tilt', 'Tilt-shift', 0, 1, .01], ['foco', 'Foco', 0, 1, .01],
    ['vineta', 'Viñeta', 0, 1.5, .01], ['grano', 'Grano', 0, .3, .005], ['ca', 'Aberración', 0, 4, .05], ['dist', 'Distorsión', -.3, .4, .01], ['poster', 'Posterizar', 0, 16, 1]],
  'Sensación': [['shake', 'Temblor', 0, 2, .05], ['stop', 'Hit stop (ms)', 0, 300, 5], ['squash', 'Squash & stretch', 0, 1, .05]],
};
const DEF: Record<string, number | string> = {
  hora: 16.8, sol: 1.3, cielo: .55, rebote: .4, gi: 8, relieve: 2.5, brillo: .15, contorno: 1, antorcha: 2.5, radio: 60, cursor: 0,
  sombra: .75, largo: 22, ao: .5, nubes: .3, niebla: .07, alto: .6, textura: .6, rayos: .3, viento: 1, part: 'polvo', cant: 1,
  ev: 0, kelvin: 6500, tm: 'ACES', contraste: 1.08, sat: 1.1, split: .3, tsomb: '#3d6080', tluz: '#ffb070', bloom: .6, umbral: 1, tilt: .3, foco: .6,
  vineta: .45, grano: .04, ca: .5, dist: .04, poster: 0, shake: 1, stop: 90, squash: .5, mapa: 'nix',
};
const PRESETS: Record<string, Record<string, number | string>> = {
  Atardecer: {},
  Mediodía: { hora: 12.5, sol: 1.6, cielo: .7, niebla: .04, rayos: .2, split: .1, kelvin: 6800 },
  Noche: { hora: 22.5, antorcha: 4.5, radio: 75, niebla: .15, part: 'luciérnagas', cant: 1.5, kelvin: 5600, bloom: 1, umbral: .6 },
  Tormenta: { hora: 14, sol: .5, cielo: .45, nubes: .9, brillo: .8, niebla: .2, textura: .8, rayos: 0, viento: 2.5, part: 'lluvia', cant: 2.5, contraste: 1.2, sat: .65, kelvin: 7500 },
  Sueño: { hora: 17, tm: 'AgX', bloom: 1.1, umbral: .5, tilt: .6, foco: .55, vineta: .8, sat: 1.3, part: 'brasas', cant: 1.5, rayos: .8, niebla: .12 },
  Retro: { poster: 6, grano: .12, ca: 1.6, dist: .16, vineta: 1, tm: 'Reinhard', contraste: 1.25 },
};
const P: Record<string, any> = { ...DEF, ...JSON.parse(localStorage.getItem('taller') ?? '{}') };
const save = () => localStorage.setItem('taller', JSON.stringify(P));

// ---------- color ----------
// temperatura de color a RGB lineal (aprox. de Tanner Helland)
function kelvin(k: number): [number, number, number] {
  const t = k / 100, c = (x: number) => Math.min(1, Math.max(0, x / 255)) ** 2.2;
  const r = t <= 66 ? 255 : 329.7 * (t - 60) ** -.1332;
  const g = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * (t - 60) ** -.0755;
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
  return [c(r), c(g), c(b)];
}
const mul = (a: number[], s: number) => a.map((x) => x * s) as [number, number, number];
const mix = (a: number[], b: number[], t: number) => a.map((x, i) => x + (b[i] - x) * t) as [number, number, number];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// ---------- escena ----------
const W = 544, H = 256, OUT = 3; // lo que se ve del mapa (17×8 baldosas de 32) y cuánto se agranda
const canvas = document.getElementById('c') as HTMLCanvasElement;
canvas.width = W * OUT; canvas.height = H * OUT;
const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d')!; };
const alb = mk(), emit = mk(), mask = mk();
const img = (src: string) => new Promise<HTMLImageElement>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(i); i.src = '/' + src; });

interface Hero { x: number; y: number; L: { img: HTMLImageElement; off: number[] }[]; sq: number; sqv: number; flash: number; ph: number }
interface Cast { f: Fx; x: number; y: number; s: number; t: number; hit: boolean; h: Hero; col: number[]; shake: boolean }
interface Part { x: number; y: number; vx: number; vy: number; l: number; L: number; k: string }
let mapImg: HTMLImageElement, view = [0, 0], heroes: Hero[] = [], casts: Cast[] = [], parts: Part[] = [];
let torches: [number, number][] = [[70, 70], [470, 190]], mouse = [-999, -999];
const fxCol: Record<string, number[]> = {};

const TEAM: [string, View][] = [['mago', 'you'], ['clerigo', 'you'], ['guerrero', 'you'], ['asesino', 'foe'], ['druida', 'foe'], ['cazador', 'foe']];
async function loadMap(id: string) {
  const m = M.maps.find((x) => x.id === id) ?? M.maps[0];
  mapImg = await img(m.background); view = [m.view[0] * 32, m.view[1] * 32];
  const spots = [...m.you, ...m.foe];
  heroes = await Promise.all(TEAM.map(async ([c, v], i) => ({
    x: spots[i][0] * 32 - view[0], y: spots[i][1] * 32 - view[1], sq: 0, sqv: 0, flash: 0, ph: i * 1.7,
    L: await Promise.all(layers(M.heroes[c].default as Gear, v).reverse().map(async (l) => ({ img: await img(l.url), off: l.off }))),
  })));
}
// color medio de un efecto, para la luz que tira
async function fxColor(key: string) {
  if (fxCol[key]) return fxCol[key];
  const i = await img(M.fx[key].sheet), c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
  const x = c.getContext('2d')!; x.drawImage(i, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data, s = [0, 0, 0];
  for (let p = 0; p < d.length; p += 4) { const w = d[p + 3] * (d[p] + d[p + 1] + d[p + 2]); s[0] += d[p] * w; s[1] += d[p + 1] * w; s[2] += d[p + 2] * w; }
  const mx = Math.max(...s, 1);
  return (fxCol[key] = s.map((v) => (v / mx) ** 2.2));
}

function drawHero(c: CanvasRenderingContext2D, h: Hero, t: number) {
  const [fw, fh] = M.equipo.size, [tx, ty] = M.equipo.tile, k = h.sq * .25 * P.squash, br = Math.sin(t * 2.5 + h.ph) * .015;
  c.save(); c.translate(h.x + 16, h.y + 32); c.scale(1 + k, 1 - k + br); c.translate(-h.x - 16, -h.y - 32);
  for (const l of h.L) c.drawImage(l.img, 0, 0, fw, fh, h.x - tx + l.off[0], h.y - ty + l.off[1], fw, fh);
  c.restore();
}

async function cast(h: Hero) {
  const id = (document.getElementById('hechizo') as HTMLSelectElement).value, card = M.cards[id], f = M.fx[card.fx!];
  const s = Math.max(...f.frame) < 48 ? 2 : 1; // los efectos chicos se agrandan, como en el juego
  casts.push({ f, s, t: 0, hit: false, h, shake: !!card.shake, col: await fxColor(card.fx!),
    x: h.x + f.offset[0] - f.frame[0] * (s - 1) / 2, y: h.y + f.offset[1] - f.frame[1] * (s - 1) / 2 });
  if (card.sound) new Audio('/' + card.sound).play().catch(() => {});
}

// ---------- partículas ----------
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
function spawn(k: string, x = rnd(0, W), y = rnd(0, H)) {
  const w = P.viento * 12;
  const o: Record<string, Omit<Part, 'k'>> = {
    brasas: { x, y: H + 2, vx: w + rnd(-6, 6), vy: rnd(-30, -12), l: 0, L: rnd(3, 7) },
    polvo: { x, y, vx: w * .4 + rnd(-2, 2), vy: rnd(-2, 2), l: 0, L: rnd(4, 9) },
    lluvia: { x: rnd(-60, W), y: -8, vx: w * 6 + 40, vy: rnd(300, 380), l: 0, L: 1.2 },
    nieve: { x: rnd(-40, W), y: -4, vx: w, vy: rnd(10, 22), l: 0, L: 14 },
    luciérnagas: { x, y, vx: rnd(-5, 5), vy: rnd(-5, 5), l: 0, L: rnd(4, 8) },
    chispa: { x, y, vx: rnd(-90, 90), vy: rnd(-120, 10), l: 0, L: rnd(.3, .8) },
  };
  parts.push({ ...o[k], k });
}
const RATE: Record<string, number> = { brasas: 25, polvo: 12, lluvia: 300, nieve: 30, luciérnagas: 3 };
function stepParts(dt: number) {
  const r = (RATE[P.part] ?? 0) * P.cant * dt;
  for (let n = Math.floor(r + Math.random()); n-- > 0;) spawn(P.part);
  for (const p of parts) {
    p.l += dt;
    if (p.k === 'chispa') p.vy += 260 * dt;
    if (p.k === 'nieve' || p.k === 'polvo') p.vx += Math.sin(p.l * 2 + p.y) * 8 * dt;
    if (p.k === 'luciérnagas') { p.vx += rnd(-30, 30) * dt; p.vy += rnd(-30, 30) * dt; }
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  parts = parts.filter((p) => p.l < p.L && p.y < H + 10);
}
function drawParts() {
  for (const p of parts) {
    const f = Math.sin(Math.PI * p.l / p.L); // aparece y se apaga
    if (p.k === 'lluvia') { alb.strokeStyle = 'rgba(180,200,230,.45)'; alb.beginPath(); alb.moveTo(p.x, p.y); alb.lineTo(p.x - p.vx * .02, p.y - p.vy * .02); alb.stroke(); }
    else if (p.k === 'nieve') { alb.fillStyle = `rgba(240,245,255,${.9 * f})`; alb.fillRect(p.x, p.y, 1, 1); }
    else if (p.k === 'polvo') { alb.fillStyle = `rgba(230,210,170,${.5 * f})`; alb.fillRect(p.x, p.y, 1, 1); }
    else if (p.k === 'brasas') { emit.fillStyle = `rgba(255,${120 + 80 * Math.random() | 0},40,${f})`; emit.fillRect(p.x, p.y, 1, 1); }
    else if (p.k === 'luciérnagas') { emit.fillStyle = `rgba(200,255,120,${f * (.5 + .5 * Math.sin(p.l * 6))})`; emit.fillRect(p.x, p.y, 1, 1); }
    else { emit.fillStyle = `rgba(255,230,160,${1 - p.l / p.L})`; emit.fillRect(p.x, p.y, 1, 1); }
  }
}

// ---------- WebGL ----------
const gl = canvas.getContext('webgl2', { antialias: false })!;
gl.getExtension('EXT_color_buffer_float');
const VS = `#version 300 es
out vec2 v; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); v = p; gl_Position = vec4(p * 2. - 1., 0, 1); }`;
const COMMON = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.03; a *= .5; } return s; }
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
`;
// Luz: relieve sacado de la luminancia, sol con nubes y sombras de las figuras, antorchas y hechizos con sombra,
// contorno, cielo de hemisferio con rebote de color, oclusión al pie, luz de los hechizos sobre el entorno (mips), niebla y rayos.
const LIGHT = COMMON + `
uniform sampler2D uAlb, uEmit, uMask; uniform vec2 uRes; uniform float uT;
uniform vec3 uSunDir, uSunCol, uSky, uGnd; uniform vec4 uL[8]; uniform vec3 uLC[8]; uniform int uN;
uniform float uBump, uSpec, uShadow, uShadowLen, uAO, uRim, uGI, uBleed, uClouds, uFog, uFogH, uFogTex, uRays, uWind;
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float msk(vec2 p){ return texelFetch(uMask, ivec2(clamp(p, vec2(0), uRes - 1.)), 0).a; }
float hgt(vec2 p){ return lum(texelFetch(uAlb, ivec2(clamp(p, vec2(0), uRes - 1.)), 0).rgb); }
// sombra suave: camina desde el píxel hacia la luz sobre la silueta de las figuras
float shade(vec2 p, vec2 d, float len, float j){ float s = 0.;
  for (int i = 1; i <= 10; i++) { float t = (float(i) - j) / 10. * len; s = max(s, msk(p + d * t) * (1. - t / max(len, 1.) * .6)); } return 1. - s; }
void main(){
  vec2 uv = vec2(v.x, 1. - v.y), p = uv * uRes, pp = floor(p) + .5;
  vec3 alb = lin(texelFetch(uAlb, ivec2(p), 0).rgb);
  float m = msk(pp), j = hash(p + fract(uT) * 13.);
  vec3 n = normalize(vec3((hgt(pp - vec2(1, 0)) - hgt(pp + vec2(1, 0))) * uBump, (hgt(pp - vec2(0, 1)) - hgt(pp + vec2(0, 1))) * uBump, 1));
  vec2 wind = vec2(uWind, uWind * .3) * uT;
  float gloss = uSpec * (.3 + lum(alb));
  vec3 L = uSunDir, V = vec3(0, 0, 1);
  float vis = 1. - uClouds * smoothstep(.45, .75, fbm(p / 140. + wind * .02));
  if (m < .5) vis *= mix(1., shade(pp, normalize(L.xy), uShadowLen / max(L.z, .15), j), uShadow);
  float rim = m > .5 ? 1. - msk(pp + normalize(L.xy) * 2.) : 0.;
  vec3 direct = uSunCol * vis * (max(dot(n, L), 0.) + rim * uRim);
  vec3 spec = uSunCol * vis * pow(max(dot(n, normalize(L + V)), 0.), 40.) * gloss;
  vec3 scat = uSky * .45 + uSunCol * .12;
  for (int i = 0; i < 8; i++) { if (i >= uN) break;
    vec2 d = uL[i].xy - p; float r = uL[i].w, d2 = dot(d, d), dl = sqrt(d2);
    float att = pow(clamp(1. - pow(dl / (r * 3.), 4.), 0., 1.), 2.) / (1. + d2 / (r * r));
    vec3 Ld = normalize(vec3(d, uL[i].z));
    float sv = m < .5 ? mix(1., shade(pp, d / max(dl, 1e-3), max(dl - 14., 0.), j), uShadow) : 1.;
    float rl = m > .5 ? 1. - msk(pp + d / max(dl, 1e-3) * 2.) : 0.;
    vec3 c = uLC[i] * att * sv;
    direct += c * (max(dot(n, Ld), 0.) + rl * uRim);
    spec += c * pow(max(dot(n, normalize(Ld + V)), 0.), 40.) * gloss;
    scat += uLC[i] * .15 / (1. + d2 / (r * r));
  }
  vec3 bleed = lin(textureLod(uAlb, uv, 4.).rgb);
  vec3 amb = mix(uGnd, uSky, -n.y * .5 + .5) * mix(vec3(1), bleed / max(lum(bleed), .02), uBleed * .5); // tiñe sin oscurecer
  float ao = 1. - uAO * (m < .5 ? textureLod(uMask, uv - vec2(0, 4. / uRes.y), 2.5).a * 1.5 : 0.);
  vec4 e = texelFetch(uEmit, ivec2(p), 0);
  vec3 em = lin(e.rgb) * 3., gi = (lin(textureLod(uEmit, uv, 4.).rgb) + lin(textureLod(uEmit, uv, 6.).rgb)) * uGI;
  vec3 col = alb * ((direct + amb) * ao + gi) + spec;
  col = col * (1. - e.a * .5) + em;
  float fog = clamp(uFog * mix(1., 1. - uv.y, uFogH) * mix(1., fbm(p / 50. + wind * .05) * 1.6, uFogTex), 0., 1.);
  vec2 perp = normalize(vec2(-L.y, L.x) + 1e-4);
  float shaft = pow(fbm(vec2(dot(p, perp) / 18. + uT * .03, uT * .02)), 3.) * uRays;
  o = vec4(mix(col, scat, fog) + uSunCol * shaft * (fog + .15) * 2., 1);
}`;
const DOWN = COMMON + `uniform sampler2D uSrc; uniform vec2 uPx;
void main(){ o = (texture(uSrc, v + uPx) + texture(uSrc, v - uPx) + texture(uSrc, v + vec2(uPx.x, -uPx.y)) + texture(uSrc, v - vec2(uPx.x, -uPx.y))) * .25; }`;
const BLUR = COMMON + `uniform sampler2D uSrc; uniform vec2 uDir;
void main(){ float w[5] = float[](.227027, .1945946, .1216216, .054054, .016216); vec3 c = texture(uSrc, v).rgb * w[0];
  for (int i = 1; i < 5; i++) c += (texture(uSrc, v + uDir * float(i)).rgb + texture(uSrc, v - uDir * float(i)).rgb) * w[i];
  o = vec4(c, 1); }`;
// Cámara: distorsión, temblor, aberración, tilt-shift, bloom, exposición, balance, tonemap, virado, viñeta, posterizado y grano.
const POST = COMMON + `
uniform sampler2D uLit, uBlur; uniform float uT, uEV, uContrast, uSat, uSplit, uBloom, uThr, uDof, uFocus, uVig, uGrain, uCA, uDist, uPost, uPix, uFlash;
uniform vec3 uWB, uShTint, uHiTint; uniform vec2 uCam; uniform int uTM;
vec3 aces(vec3 x){ return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
vec3 hable(vec3 x){ x *= 2.; vec3 c = ((x * (.15 * x + .05) + .004) / (x * (.15 * x + .5) + .06)) - .0667; return c / .7333; }
vec3 agx(vec3 v){
  v = mat3(.842479, .042328, .042376, .078434, .878469, .078434, .079224, .079166, .879143) * v;
  v = (clamp(log2(max(v, 1e-10)), -12.47393, 4.026069) + 12.47393) / 16.5;
  vec3 v2 = v * v, v4 = v2 * v2;
  v = 15.5 * v4 * v2 - 40.14 * v4 * v + 31.96 * v4 - 6.868 * v2 * v + .4298 * v2 + .1191 * v - .00232;
  v = mat3(1.196879, -.052897, -.052972, -.098021, 1.151903, -.098043, -.099030, -.098961, 1.151074) * v;
  return pow(max(v, 0.), vec3(2.2)); }
void main(){
  vec2 c = v - .5; float r2 = dot(c, c);
  vec2 uv = .5 + c * (1. + uDist * r2 * 2.) + uCam, ca = c * uCA * .006;
  vec3 col = vec3(texture(uLit, uv + ca).r, texture(uLit, uv).g, texture(uLit, uv - ca).b), bl = texture(uBlur, uv).rgb;
  col = mix(col, bl, clamp(abs(uv.y - uFocus) * 5. * uDof, 0., 1.));
  col += max(bl - uThr, 0.) * uBloom;
  col = col * exp2(uEV) * uWB + uFlash;
  col = uTM == 0 ? aces(col) : uTM == 1 ? agx(col) : uTM == 2 ? hable(col) : uTM == 3 ? col / (1. + col) : clamp(col, 0., 1.);
  col = pow(clamp(col, 0., 1.), vec3(1. / 2.2));
  col = (col - .5) * uContrast + .5;
  float l = lum(col);
  col = mix(vec3(l), col, uSat) + (mix(uShTint, uHiTint, smoothstep(0., 1., l)) - .5) * uSplit;
  col *= 1. - uVig * smoothstep(.05, .5, r2);
  if (uPost > 0.) { vec2 q = floor(gl_FragCoord.xy / uPix);
    float d = fract(52.9829189 * fract(dot(q, vec2(.06711056, .00583715)))) - .5; col = floor(col * uPost + d + .5) / uPost; }
  col += (hash(gl_FragCoord.xy + fract(uT) * 100.) - .5) * uGrain;
  o = vec4(col, 1);
}`;
function program(fs: string) {
  const p = gl.createProgram()!;
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]] as const) {
    const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)!);
    gl.attachShader(p, sh);
  }
  gl.linkProgram(p);
  // un setter por uniform, según su tipo
  const set: Record<string, (v: any) => void> = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const a = gl.getActiveUniform(p, i)!, l = gl.getUniformLocation(p, a.name);
    set[a.name.replace('[0]', '')] = ({ [gl.FLOAT]: (v: number) => gl.uniform1f(l, v), [gl.FLOAT_VEC2]: (v: number[]) => gl.uniform2fv(l, v),
      [gl.FLOAT_VEC3]: (v: number[]) => gl.uniform3fv(l, v), [gl.FLOAT_VEC4]: (v: number[]) => gl.uniform4fv(l, v) } as Record<number, (v: any) => void>)[a.type]
      ?? ((v: number) => gl.uniform1i(l, v));
  }
  return (u: Record<string, unknown>) => { gl.useProgram(p); for (const k in u) set[k]?.(u[k]); gl.drawArrays(gl.TRIANGLES, 0, 3); };
}
function tex(w = W, h = H, float = false) {
  const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
  if (float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, float ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, float ? gl.LINEAR : gl.NEAREST);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  return t;
}
function target(w: number, h: number) {
  const t = tex(w, h, true), f = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  return { t, f, w, h };
}
const tAlb = tex(), tEmit = tex(), tMask = tex();
const lit = target(W * OUT, H * OUT), q1 = target(W * OUT / 4, H * OUT / 4), q2 = target(W * OUT / 4, H * OUT / 4);
const pLight = program(LIGHT), pDown = program(DOWN), pBlur = program(BLUR), pPost = program(POST);
function upload(t: WebGLTexture, c: CanvasRenderingContext2D, unit: number, premul = false) {
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c.canvas); gl.generateMipmap(gl.TEXTURE_2D);
}
function pass(to: { f: WebGLFramebuffer; w: number; h: number } | null, src: WebGLTexture | null, run: () => void) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, to?.f ?? null); gl.viewport(0, 0, to?.w ?? canvas.width, to?.h ?? canvas.height);
  if (src) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); }
  run();
}

// ---------- cuadro ----------
let last = performance.now(), tw = 0, stop = 0, trauma = 0, flash = 0;
function frame(now: number) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  const wdt = stop > 0 ? 0 : dt; stop -= dt; tw += wdt; // hit stop: el mundo se congela, la cámara no
  trauma = Math.max(0, trauma - dt * 1.6); flash = Math.max(0, flash - dt * 4);
  stepParts(wdt);
  for (const h of heroes) { h.sqv += (-320 * h.sq - 14 * h.sqv) * wdt; h.sq += h.sqv * wdt; h.flash = Math.max(0, h.flash - wdt * 5); }
  for (const c of casts) {
    c.t += wdt;
    if (!c.hit && c.t > c.f.frames / c.f.fps * .35) {
      c.hit = true; c.h.sq = 1; c.h.sqv = 0; c.h.flash = 1; stop = P.stop / 1000; trauma = Math.min(1, trauma + (c.shake ? 1 : .45));
      if (c.shake) flash = .4;
      for (let i = 0; i < 24; i++) spawn('chispa', c.h.x + 16, c.h.y + 8);
    }
  }
  casts = casts.filter((c) => c.t < c.f.frames / c.f.fps);

  // albedo, emisión y silueta de las figuras
  for (const c of [alb, emit, mask]) c.clearRect(0, 0, W, H);
  alb.drawImage(mapImg, -view[0], -view[1]);
  const order = [...heroes].sort((a, b) => a.y - b.y);
  for (const h of order) { drawHero(alb, h, tw); drawHero(mask, h, tw); }
  emit.filter = 'brightness(0) invert(1)';
  for (const h of order) if (h.flash > 0) { emit.globalAlpha = h.flash; drawHero(emit, h, tw); }
  emit.filter = 'none'; emit.globalAlpha = 1;
  const lights: number[][] = [];
  torches.forEach(([x, y], i) => {
    const fl = .8 + .2 * Math.sin(tw * 11 + i * 3) * Math.sin(tw * 7.3 + i);
    emit.fillStyle = '#ff8a2a'; emit.fillRect(x - 1, y - 3, 3, 4); emit.fillStyle = '#fff3c0'; emit.fillRect(x, y - 2 + (fl > .9 ? 0 : 1), 1, 2);
    lights.push([x, y, 16, P.radio, ...mul(kelvin(1900), P.antorcha * fl)]);
  });
  for (const c of casts) {
    const fr = Math.floor(c.t * c.f.fps) % c.f.frames, [fw, fh] = c.f.frame, env = Math.sin(Math.PI * c.t * c.f.fps / c.f.frames);
    emit.drawImage(fxImgs[c.f.sheet], fr * fw, 0, fw, fh, c.x, c.y, fw * c.s, fh * c.s);
    lights.push([c.h.x + 16, c.h.y + 10, 22, 55, ...mul(c.col, 7 * env * (.85 + .15 * Math.random()))]);
  }
  if (P.cursor > 0 && mouse[0] > -99) lights.push([mouse[0], mouse[1], 24, 70, ...mul(kelvin(4200), P.cursor)]);
  drawParts();
  upload(tAlb, alb, 0); upload(tEmit, emit, 1, true); upload(tMask, mask, 2);

  // sol y luna según la hora
  const a = (P.hora - 6) / 12 * Math.PI, el = Math.sin(a), day = el > -.08;
  const sa = day ? a : a - Math.PI, sel = Math.max(Math.abs(Math.sin(sa)), .05);
  const sunDir = [-Math.cos(sa), -.55, sel * 1.4], len = Math.hypot(...sunDir);
  const sunCol = day ? mul(mix([1, 1, 1], kelvin(2000 + 4000 * clamp01(el * 1.6)), .6), P.sol * clamp01((el + .08) * 5)) : mul(kelvin(9500), P.sol * .18 * clamp01(-el * 4));
  const sky = mul(mix([.05, .07, .16], mix([.75, .55, .5], [.6, .72, 1], clamp01((el - .1) * 2.5)), clamp01((el + .15) * 4)), P.cielo);
  const wb = kelvin(6500).map((x, i) => x / kelvin(P.kelvin)[i]), wl = (wb[0] * .2126 + wb[1] * .7152 + wb[2] * .0722);
  const n = Math.min(8, lights.length), L = new Float32Array(32), LC = new Float32Array(24);
  lights.slice(0, 8).forEach((l, i) => { L.set(l.slice(0, 4), i * 4); LC.set(l.slice(4), i * 3); });

  pass(lit, null, () => pLight({ uAlb: 0, uEmit: 1, uMask: 2, uRes: [W, H], uT: tw, uSunDir: sunDir.map((x) => x / len), uSunCol: sunCol, uSky: sky, uGnd: mul(mix(sky, [.5, .4, .3], .5), .5),
    uL: L, uLC: LC, uN: n, uBump: P.relieve, uSpec: P.brillo, uShadow: P.sombra, uShadowLen: P.largo, uAO: P.ao, uRim: P.contorno, uGI: P.gi, uBleed: P.rebote,
    uClouds: P.nubes, uFog: P.niebla, uFogH: P.alto, uFogTex: P.textura, uRays: P.rayos, uWind: P.viento }));
  pass(q1, lit.t, () => pDown({ uSrc: 0, uPx: [1 / lit.w, 1 / lit.h] }));
  for (const s of [1, 2.5]) {
    pass(q2, q1.t, () => pBlur({ uSrc: 0, uDir: [s / q1.w, 0] }));
    pass(q1, q2.t, () => pBlur({ uSrc: 0, uDir: [0, s / q1.h] }));
  }
  const sh = trauma * trauma * P.shake * 6, t = now / 1000;
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, q1.t);
  pass(null, lit.t, () => pPost({ uLit: 0, uBlur: 1, uT: t, uEV: P.ev, uWB: wb.map((x) => x / wl), uTM: ['ACES', 'AgX', 'Filmic', 'Reinhard', 'Ninguno'].indexOf(P.tm),
    uContrast: P.contraste, uSat: P.sat, uSplit: P.split, uShTint: hex(P.tsomb), uHiTint: hex(P.tluz), uBloom: P.bloom, uThr: P.umbral, uDof: P.tilt, uFocus: 1 - P.foco,
    uVig: P.vineta, uGrain: P.grano, uCA: P.ca, uDist: P.dist, uPost: P.poster, uPix: OUT, uFlash: flash,
    uCam: [Math.sin(t * 71) * sh / W, Math.sin(t * 53 + 1) * sh / H] }));
  requestAnimationFrame(frame);
}

// ---------- interfaz ----------
const fxImgs: Record<string, HTMLImageElement> = {};
const panel = document.getElementById('panel')!;
function buildPanel() {
  panel.innerHTML = Object.entries(GROUPS).map(([g, ps]) => `<details open><summary>${g}</summary>${ps.map(([k, n, a, b, s]) =>
    Array.isArray(a) ? `<label>${n}<select data-k="${k}">${a.map((o) => `<option${o === P[k] ? ' selected' : ''}>${o}</option>`).join('')}</select><span></span></label>`
    : a === 'color' ? `<label>${n}<input type="color" data-k="${k}" value="${P[k]}"><span></span></label>`
    : `<label>${n}<input type="range" data-k="${k}" min="${a}" max="${b}" step="${s}" value="${P[k]}"><output>${P[k]}</output></label>`).join('')}</details>`).join('');
}
panel.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement, k = el.dataset.k!;
  P[k] = el.type === 'range' ? +el.value : el.value;
  if (el.nextElementSibling?.tagName === 'OUTPUT') el.nextElementSibling.textContent = el.value;
  save();
});
canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); mouse = [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; });
canvas.addEventListener('pointerleave', () => { mouse = [-999, -999]; });
canvas.addEventListener('click', () => {
  const [x, y] = mouse, h = heroes.find((h) => x > h.x - 4 && x < h.x + 36 && y > h.y - 22 && y < h.y + 32);
  if (h) return void cast(h);
  const i = torches.findIndex(([tx, ty]) => Math.hypot(tx - x, ty - y) < 8);
  if (i >= 0) torches.splice(i, 1); else torches.push([Math.round(x), Math.round(y)]);
});

async function main() {
  setManifest(await fetch('/manifest.json').then((r) => r.json()) as Manifest);
  await Promise.all(Object.values(M.fx).map(async (f) => { fxImgs[f.sheet] = await img(f.sheet); }));
  const mapa = document.getElementById('mapa') as HTMLSelectElement, hechizo = document.getElementById('hechizo') as HTMLSelectElement;
  mapa.innerHTML = M.maps.map((m) => `<option value="${m.id}"${m.id === P.mapa ? ' selected' : ''}>${m.name}</option>`).join('');
  hechizo.innerHTML = Object.entries(M.cards).filter(([, c]) => c.fx).map(([id]) => `<option value="${id}">${E.CARD[id]?.n ?? id}</option>`).join('');
  hechizo.value = 'apocalipsis';
  mapa.onchange = () => { P.mapa = mapa.value; save(); loadMap(P.mapa); };
  document.getElementById('presets')!.innerHTML = Object.keys(PRESETS).map((k) => `<button data-p="${k}">${k}</button>`).join(' ');
  document.getElementById('presets')!.onclick = (e) => {
    const k = (e.target as HTMLElement).dataset.p; if (!k) return;
    Object.assign(P, DEF, { mapa: P.mapa }, PRESETS[k]); save(); buildPanel();
  };
  document.getElementById('copiar')!.onclick = () => navigator.clipboard.writeText(JSON.stringify({ ...P, antorchas: torches }));
  const h = PRESETS[decodeURIComponent(location.hash.slice(1))]; if (h) Object.assign(P, DEF, { mapa: P.mapa }, h); // taller.html#Noche
  buildPanel();
  await loadMap(P.mapa);
  requestAnimationFrame(frame);
}
main();
