// 站间小游戏的本地检查：每种、每个难度各自动玩一遍，用真的鼠标或触摸事件，截图，报错。
// 用法：node ridetest.mjs [desk|phone] [skin 点几下] [只测哪一种]　环境变量 SIZE=2560x1190 换窗口大小
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..', 'site');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const server = http.createServer((req, res) => {
  const f = path.join(root, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
}).listen(0);
const port = server.address().port;
const browser = await pw.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
const dev = process.argv[2] || 'desk', skinClicks = +(process.argv[3] || 0), only = process.argv[4];
const phone = dev === 'phone';
const errors = [];
const ctx = await browser.newContext({ viewport: process.env.SIZE ? { width: +process.env.SIZE.split('x')[0], height: +process.env.SIZE.split('x')[1] } : phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, hasTouch: phone, deviceScaleFactor: 1 });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`http://localhost:${port}/`); await page.waitForTimeout(600);
for (let k = 0; k < skinClicks; k++) { await page.click('#b-skin'); await page.waitForTimeout(100); }
if (process.argv[5] === 'en') { await page.click('#b-lang'); await page.waitForTimeout(3000); }
const cdp = phone ? await ctx.newCDPSession(page) : null;
// 画面坐标换成屏幕坐标（竖着拿手机时画面是横过来的）
const toClient = (p) => page.evaluate((p) => {
  const st = document.querySelector('#stage'), r = st.getBoundingClientRect(), m = getComputedStyle(st).transform.split(',');
  const turned = m.length > 4 && Math.abs(parseFloat(m[1])) > 0.5;
  // 画面铺满窗口：1600×1000 的设计区域按比例放大，左右居中、贴着底边；转过来的时候宽高对调
  const W = st.clientWidth, H = st.clientHeight, u = Math.min(W / 1600, H / 1000), lx = (W - 1600 * u) / 2 + p.x * u, ly = H - (1000 - p.y) * u;
  return turned ? { x: r.right - ly, y: r.top + lx } : { x: r.left + lx, y: r.top + ly };
}, p);
const ev = async (type, c) => { if (phone) await cdp.send('Input.dispatchTouchEvent', { type: { down: 'touchStart', move: 'touchMove', up: 'touchEnd' }[type], touchPoints: type === 'up' ? [] : [{ x: Math.round(c.x), y: Math.round(c.y) }] }); else if (type === 'down') { await page.mouse.move(c.x, c.y); await page.mouse.down(); } else if (type === 'move') await page.mouse.move(c.x, c.y); else await page.mouse.up(); };
const tap = async (p) => { const c = await toClient(p); await ev('down', c); await ev('up', c); };
const dragTo = async (a, b, steps = 6) => { const ca = await toClient(a), cb = await toClient(b); await ev('down', ca); for (let k = 1; k <= steps; k++) { await ev('move', { x: ca.x + (cb.x - ca.x) * k / steps, y: ca.y + (cb.y - ca.y) * k / steps }); await page.waitForTimeout(16); } await ev('up', cb); };
const kinds = ['whack', 'match', 'slice', 'sling', 'guard', 'stars'];
for (let n = +(process.env.FROM || 1); n <= +(process.env.TO || 34); n++) {
  const kind = kinds[(n - 1) % 6], lvl = 1 + Math.floor((n - 1) / 6); if (only && only !== kind) continue;
  const before = await page.evaluate(() => window.__game.state().S.stars);
  await page.evaluate((n) => window.__game.startRide(n), n);
  const t0 = Date.now(); let shot = false, acts = 0;
  for (;;) {
    const st = await page.evaluate(() => ({ screen: window.__game.state().screen, r: window.__game.ride(), text: window.__game.lastText() }));
    if (st.screen !== 'ride') break;
    if (Date.now() - t0 > 60000) { errors.push(kind + ' did not end'); break; }
    if (process.env.QUICK && Date.now() - t0 > 2500) { await page.evaluate(() => document.querySelector('#b-home').click()); break; }
    const d = st.r && st.r.d;
    if (kind === 'whack' && d && d.length) { await tap(d[0]); acts++; }
    else if (kind === 'match' && d) { if (acts % 2) await dragTo(d[0], d[1]); else { await tap(d[0]); await page.waitForTimeout(60); await tap(d[1]); } acts++; await page.waitForTimeout(500); }
    else if (kind === 'slice' && d && d.length) { const f = d[0]; await dragTo({ x: f.x - 150, y: f.y + 40 }, { x: f.x + 150, y: f.y + 100 }, 5); acts++; }
    else if (kind === 'sling' && d) { await dragTo(d.from, d.to, 8); acts++; await page.waitForTimeout(700); }
    else if (kind === 'guard' && d) { await tap(d); acts++; await page.waitForTimeout(500); }
    else if (kind === 'stars') { const c = await toClient({ x: 800, y: 600 }); await ev('down', c); await page.waitForTimeout(500); await ev('up', c); await page.waitForTimeout(400); acts++; }
    if (!shot && Date.now() - t0 > (kind === 'match' ? 9000 : 7000)) { shot = true; await page.screenshot({ path: path.join(here, '..', 'shots', `ride-${dev}${skinClicks ? '-s' + skinClicks : ''}-${kind}-${lvl}.png`) }); }
    await page.waitForTimeout(120);
  }
  const s = await page.evaluate(() => ({ stars: window.__game.state().S.stars, text: window.__game.lastText() }));
  console.log(n, kind, 'lvl', lvl, 'secs', ((Date.now() - t0) / 1000).toFixed(1), 'acts', acts, 'stars +' + (s.stars - before), '|', s.text);
  await page.waitForTimeout(1900);
}
console.log('missing voice', await page.evaluate(() => window.__game.voiceMissing));
console.log('errors', errors);
await browser.close(); server.close();
