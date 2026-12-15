// Graba una partida contra el bot (Mago, Cazador y Guerrero) y anota en eventos.json en qué segundo pasa cada cosa.
//   npm run dev -w @te/client -- --port 5199     (en otra terminal)
//   node tools/video/grabar.cjs <carpeta> [semilla] [ancho] [alto]
// Pide playwright-core (PLAYWRIGHT=ruta si no está instalado) y Chromium (CHROME=ruta del ejecutable).
// El webm sale un poco más lento que el reloj: segundo del video ≈ segundo de eventos.json × (duración del webm / último evento).
// Recortes que se usaron para docs/media y compartir/ (V = el webm):
//   GIF:  ffmpeg -ss A -to B -i V -vf "crop=840:600:400:100,fps=12,scale=520:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle" x.gif
//   MP4:  ffmpeg -ss A -to B -i V -vf "scale=1280:720:flags=lanczos,fps=30,format=yuv420p" -c:v libx264 -crf 20 -movflags +faststart -an x.mp4
const { chromium } = require(process.env.PLAYWRIGHT ?? 'playwright-core');
const [out, seed = '1', W = '1600', H = '900'] = process.argv.slice(2);
const PRIO = ['Apocalipsis', 'Descarga eléctrica', 'Lluvia de flechas', 'Flecha eléctrica', 'Flecha élfica', 'Flecha certera', 'Golpe de martillo', 'Tajo', 'Dardo mágico', 'Tiro rápido', 'Embestida'];
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME });
  const ctx = await b.newContext({ viewport: { width: +W, height: +H }, recordVideo: { dir: out, size: { width: +W, height: +H } } });
  await ctx.addInitScript((s) => { let a = s >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, +seed);
  const p = await ctx.newPage(); const T0 = Date.now(); const ev = []; const mark = (s) => ev.push([(Date.now() - T0) / 1000, s]);
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:5199/'); await p.waitForSelector('[data-pick]'); mark('select'); await p.waitForTimeout(1500);
  while (await p.locator('[data-pick][aria-pressed="true"]').count()) await p.locator('[data-pick][aria-pressed="true"]').first().click();
  for (const c of ['mago', 'cazador', 'guerrero']) { await p.click(`[data-pick="${c}"]`); await p.waitForTimeout(500); }
  await p.waitForTimeout(800); await p.click('#play'); await p.waitForSelector('.orden', { timeout: 8000 }); mark('board');
  let last = '';
  const poll = async () => { const l = await p.evaluate(() => [...document.querySelectorAll('.log p')].map((x) => x.textContent)); const i = l.lastIndexOf(last); for (const x of l.slice(i + 1)) mark(x); if (l.length) last = l[l.length - 1]; const fx = await p.evaluate(() => [...new Set([...document.querySelectorAll('.sheet')].map((d) => (d.style.backgroundImage.match(/fx-([a-z0-9]+)\.png/) || [])[1]).filter(Boolean))]); for (const f of fx) mark('fx ' + f); };
  for (let r = 0; r < 20; r++) {
    await p.waitForFunction(() => document.querySelector('.turn')?.textContent?.includes('Elegí') || document.querySelector('.endscreen'), null, { timeout: 120000 });
    if (await p.locator('.endscreen').count()) { mark('fin'); await p.waitForTimeout(3000); break; }
    mark('elegir'); await p.waitForTimeout(900);
    for (let k = 0; k < 5; k++) {
      const hand = p.locator('.hand .card:not(.off):not(.jugada)'); if (!(await hand.count())) break;
      let c = hand.first();
      for (const n of PRIO) { const m = hand.filter({ hasText: n }); if (await m.count()) { c = m.first(); break; } }
      await c.hover(); await p.waitForTimeout(350); await c.click(); await p.waitForTimeout(450);
      const t = p.locator('.hero.target'); if (await t.count()) { const tt = t.nth((r + k) % (await t.count())); await tt.hover(); await p.waitForTimeout(300); await tt.click(); await p.waitForTimeout(400); }
    }
    await p.waitForTimeout(500); await p.click('#end'); mark('resolver');
    const t1 = Date.now();
    while (Date.now() - t1 < 60000) { await poll(); if (await p.evaluate(() => document.querySelector('.turn')?.textContent?.includes('Elegí') || !!document.querySelector('.endscreen'))) break; await p.waitForTimeout(80); }
  }
  require('fs').writeFileSync(`${out}/eventos.json`, JSON.stringify({ ev, errs }, null, 0));
  await ctx.close(); await b.close(); console.log('listo', ev.length, 'errores', errs.length);
})().catch((e) => { console.error('FALLA', e.message); process.exit(1); });
