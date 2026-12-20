// GET /musica/ost_3.ogg: la música del paquete de Noland (licencia AO-NC-000001). No va a git ni a la imagen:
// compose.yml monta assets/musica en solo lectura. Solo sirve esos nombres (sin barras ni puntos de más) y acepta
// Range, porque el navegador pide el audio por partes.
import { createReadStream, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';

const NOMBRE = /^(ost_\w+\.ogg|licence\.txt)$/;

export function servirMusica(dir: string, req: IncomingMessage, res: ServerResponse, nombre: string) {
  const no = () => { res.writeHead(404, { 'content-type': 'application/json' }); res.end('{"error":"No existe"}'); };
  if (!NOMBRE.test(nombre)) return no();
  const ruta = `${dir}/${nombre}`;
  let size: number;
  try { size = statSync(ruta).size; } catch { return no(); }
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  let a = 0, b = size - 1;
  if (r && (r[1] || r[2])) {
    if (r[1]) { a = Number(r[1]); if (r[2]) b = Math.min(Number(r[2]), size - 1); } else a = size - Number(r[2]); // bytes=-N: los últimos N
    if (a < 0 || a > b) { res.writeHead(416, { 'content-range': `bytes */${size}` }); return res.end(); }
  }
  const parte = !!(r && (r[1] || r[2]));
  res.writeHead(parte ? 206 : 200, {
    'content-type': nombre.endsWith('.ogg') ? 'audio/ogg' : 'text/plain; charset=utf-8',
    'content-length': b - a + 1, 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=86400',
    ...(parte ? { 'content-range': `bytes ${a}-${b}/${size}` } : {}),
  });
  if (req.method === 'HEAD') return res.end();
  createReadStream(ruta, { start: a, end: b }).pipe(res);
}
