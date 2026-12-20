import { mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { afterAll, describe, expect, it } from 'vitest';
import { servirMusica } from '../src/musica';

const dir = mkdtempSync(`${tmpdir()}/musica-`);
writeFileSync(`${dir}/ost_3.ogg`, '0123456789');
writeFileSync(`${dir}/secreto.txt`, 'no');
const srv = createServer((req, res) => servirMusica(dir, req, res, decodeURIComponent(req.url!.slice(1)))).listen(0);
const pedir = (nombre: string, range?: string) => fetch(`http://localhost:${(srv.address() as AddressInfo).port}/${encodeURIComponent(nombre)}`, { headers: range ? { range } : {} });
afterAll(() => srv.close());

describe('música', () => {
  it('sirve el archivo entero o por partes', async () => {
    let r = await pedir('ost_3.ogg');
    expect([r.status, r.headers.get('content-type'), await r.text()]).toEqual([200, 'audio/ogg', '0123456789']);
    r = await pedir('ost_3.ogg', 'bytes=2-4');
    expect([r.status, r.headers.get('content-range'), await r.text()]).toEqual([206, 'bytes 2-4/10', '234']);
    r = await pedir('ost_3.ogg', 'bytes=7-');
    expect(await r.text()).toBe('789');
    r = await pedir('ost_3.ogg', 'bytes=-3');
    expect(await r.text()).toBe('789');
    expect((await pedir('ost_3.ogg', 'bytes=20-')).status).toBe(416);
  });
  it('solo los nombres de la música: nada de otros archivos ni rutas', async () => {
    for (const n of ['secreto.txt', '../secreto.txt', 'ost_3.ogg/..', '..%2Fsecreto.txt', 'ost_9.ogg']) expect((await pedir(n)).status).toBe(404);
  });
});
