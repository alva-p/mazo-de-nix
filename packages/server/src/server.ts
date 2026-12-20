// Servidor del 1 contra 1, sin dependencias: HTTP para las jugadas y Server-Sent Events para avisar a cada jugador.
//   POST /salas {team, mapa}            → {code, token, lado}
//   POST /salas/CODE/unirse {team}      → {code, token, lado}
//   GET  /salas/CODE/eventos?token=…    → mensajes de la partida (sala.ts: Mensaje)
//   POST /salas/CODE {token, a, …}      → jugada: mano, orden, jugar, fin
//   GET  /musica/ost_N.ogg              → música de zona (musica.ts)
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { servirMusica } from './musica';
import { accion, conectar, crearSala, ErrorSala, limpiar, unirse } from './sala';

const PUERTO = Number(process.env.PUERTO ?? 8787), MUSICA = process.env.MUSICA ?? '/app/musica';
const ORIGENES = (process.env.ORIGENES ?? 'https://mazo-de-nix.vercel.app,http://localhost:5199').split(',');

// Límite por IP para crear y unirse a salas: evita que uno solo llene las 200 salas o pruebe códigos a lo bruto.
// Detrás del túnel de Cloudflare la IP real viene en cf-connecting-ip; en local cae al socket.
const VENTANA = 60_000, TOPE_IP = 30;
const golpes = new Map<string, { n: number; hasta: number }>();
const ipDe = (req: IncomingMessage) =>
  (req.headers['cf-connecting-ip'] as string) || (req.headers['x-forwarded-for'] as string)?.split(',')[0].trim() || req.socket.remoteAddress || '?';
function limitado(req: IncomingMessage): boolean {
  const ip = ipDe(req), now = Date.now();
  let g = golpes.get(ip);
  if (!g || now > g.hasta) { g = { n: 0, hasta: now + VENTANA }; golpes.set(ip, g); }
  return ++g.n > TOPE_IP;
}

function leer(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((ok, mal) => {
    let txt = '';
    // cortar sin matar el socket (req.pause): así el handler puede contestar un error limpio en vez de un reset
    req.on('data', (d) => { txt += d; if (txt.length > 2048) { req.pause(); mal(new ErrorSala('Pedido muy grande')); } });
    req.on('end', () => { try { const j = JSON.parse(txt || '{}'); ok(j && typeof j === 'object' ? j : {}); } catch { mal(new ErrorSala('JSON inválido')); } });
  });
}
const json = (res: ServerResponse, code: number, body: unknown) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body ?? { ok: true })); };

createServer(async (req, res) => {
  const origen = req.headers.origin;
  if (origen && ORIGENES.includes(origen)) res.setHeader('access-control-allow-origin', origen);
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' }); return res.end(); }
  const url = new URL(req.url ?? '/', 'http://x'), parts = url.pathname.split('/').filter(Boolean);
  try {
    if (req.method === 'GET' && url.pathname === '/salud') return json(res, 200, { ok: true });
    if ((req.method === 'GET' || req.method === 'HEAD') && parts[0] === 'musica' && parts.length === 2) return servirMusica(MUSICA, req, res, parts[1]);
    if (parts[0] !== 'salas') return json(res, 404, { error: 'No existe' });
    if (req.method === 'POST' && parts.length === 1) { if (limitado(req)) return json(res, 429, { error: 'Demasiados pedidos, probá en un minuto' }); const b = await leer(req); return json(res, 200, crearSala(b.team, b.mapa)); }
    if (req.method === 'POST' && parts.length === 3 && parts[2] === 'unirse') { if (limitado(req)) return json(res, 429, { error: 'Demasiados pedidos, probá en un minuto' }); const b = await leer(req); return json(res, 200, unirse(parts[1], b.team)); }
    if (req.method === 'POST' && parts.length === 2) { accion(parts[1], await leer(req)); return json(res, 200, null); }
    if (req.method === 'GET' && parts.length === 3 && parts[2] === 'eventos') {
      // cabeceras antes de conectar: conectar ya puede mandar el primer mensaje; si falla, json() las reemplaza
      for (const [k, v] of Object.entries({ 'content-type': 'text/event-stream', 'cache-control': 'no-cache', 'x-accel-buffering': 'no' })) res.setHeader(k, v);
      const salir = conectar(parts[1], url.searchParams.get('token'), (m) => res.write(`data: ${JSON.stringify(m)}\n\n`));
      res.write(': hola\n\n');
      const latido = setInterval(() => res.write(': latido\n\n'), 25_000); // Cloudflare corta a los 100 s sin datos
      res.on('close', () => { clearInterval(latido); salir(); }); // req 'close' salta apenas se lee el pedido, no al cortar
      return;
    }
    return json(res, 404, { error: 'No existe' });
  } catch (err) {
    if (err instanceof ErrorSala) return json(res, 400, { error: err.message });
    console.error(err); return json(res, 500, { error: 'Error del servidor' });
  }
}).listen(PUERTO, () => console.log(`Mazo de Nix: servidor en el puerto ${PUERTO}`));
setInterval(() => {
  limpiar();
  const now = Date.now();
  for (const [ip, g] of golpes) if (now > g.hasta) golpes.delete(ip); // que el mapa de IPs no crezca para siempre
}, 10 * 60 * 1000);
