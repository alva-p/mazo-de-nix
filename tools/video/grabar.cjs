// Graba una partida armada contra el bot, con la hora de cada cuadro y de cada sonido, para armar un video con audio en sincronía.
//   npm run dev -w @te/client -- --port 5199                     (en otra terminal)
//   node tools/video/grabar.cjs <carpeta> <semilla> bardo,mago,guerrero "Canción de Celeridad,Golpe de pomo;Apocalipsis,Tajo"
//   python3 tools/video/armar.py <carpeta> compartir/video.mp4 [--desde 30 --hasta 46.6] [--musica assets/campo/ullathorpe.mp3]
// La semilla fija la partida (rival y mazo): probá varias hasta que la mano traiga las cartas del plan (una ronda por ";").
// Pide playwright-core (PLAYWRIGHT=ruta si no está instalado) y Chromium (CHROME=ruta del ejecutable).
const fs = require('fs');
const { chromium } = require(process.env.PLAYWRIGHT ?? 'playwright-core');
const [out, seed, team, plan] = process.argv.slice(2);
const PLAN = plan.split(';').map((r) => r.split(','));
(async () => {
  fs.mkdirSync(out + '/f', { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }); // en otros tamaños el mapa no llena la mesa
  await ctx.addInitScript((s) => {
    let a = s >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    localStorage.setItem('te-volumen', '0.8');
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { (window.__snd ||= []).push([Date.now() / 1000, this.src, this.volume]); return play.call(this); };
  }, +seed);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const cdp = await ctx.newCDPSession(p); const frames = []; let n = 0;
  cdp.on('Page.screencastFrame', (f) => { const name = `f/${String(n++).padStart(5, '0')}.jpg`; fs.writeFileSync(`${out}/${name}`, Buffer.from(f.data, 'base64')); frames.push([f.metadata.timestamp, name]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await p.goto('http://localhost:5199/'); await p.waitForSelector('[data-pick]');
  while (await p.locator('[data-pick][aria-pressed="true"]').count()) await p.locator('[data-pick][aria-pressed="true"]').first().click();
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: 1600, maxHeight: 900 });
  await p.mouse.move(800, 450); await p.waitForTimeout(1500);
  for (const c of team.split(',')) { const el = p.locator(`[data-pick="${c}"]`); await el.hover(); await p.waitForTimeout(700); await el.click(); await p.waitForTimeout(600); }
  await p.locator('#play').hover(); await p.waitForTimeout(600); await p.click('#play'); await p.waitForSelector('.orden');
  for (const ronda of PLAN) {
    await p.waitForFunction(() => document.querySelector('.turn')?.textContent?.includes('Elegí') || document.querySelector('.endscreen'), null, { timeout: 120000 });
    if (await p.locator('.endscreen').count()) break;
    await p.waitForTimeout(1500);
    for (const name of ronda) {
      const c = p.locator('.hand .card:not(.off):not(.jugada)').filter({ has: p.locator('.name', { hasText: new RegExp(`^${name}$`) }) }).first();
      if (!(await c.count())) { console.log('no está en la mano (o no alcanza el maná):', name); continue; }
      await c.hover(); await p.waitForTimeout(900); await c.click(); await p.waitForTimeout(600);
      const t = p.locator('.hero.target'); if (await t.count()) { const tt = t.nth(Math.min(1, (await t.count()) - 1)); await tt.hover(); await p.waitForTimeout(600); await tt.click(); await p.waitForTimeout(500); }
    }
    await p.locator('#end').hover(); await p.waitForTimeout(500); await p.click('#end');
    await p.waitForFunction(() => !document.querySelector('.turn')?.textContent?.includes('Elegí'), null, { timeout: 10000 });
    await p.waitForFunction(() => document.querySelector('.turn')?.textContent?.includes('Elegí') || document.querySelector('.endscreen'), null, { timeout: 120000 });
  }
  await p.waitForTimeout(1200);
  await cdp.send('Page.stopScreencast');
  const snd = await p.evaluate(() => window.__snd || []);
  fs.writeFileSync(`${out}/datos.json`, JSON.stringify({ frames, snd, log: await p.locator('.log p').allTextContents(), errs }));
  await b.close(); console.log('cuadros', frames.length, 'sonidos', snd.length, 'errores', errs);
})().catch((e) => { console.error('FALLA', e.message); process.exit(1); });
