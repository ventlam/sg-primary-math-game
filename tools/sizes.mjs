// 各种窗口大小下把每个画面截一张，看画面有没有铺满、有没有东西跑出屏幕。
// 用法：node tools/sizes.mjs 1288x598 [touch] [skin 点几下] [en]　图存到 shots/sizes/
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import chromium from '@sparticuz/chromium'; import { chromium as pw } from 'playwright-core';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..', 'site');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const server = http.createServer((req, res) => { const f = path.join(root, req.url === '/' ? 'index.html' : req.url.split('?')[0]); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); }).listen(0);
const [w, h] = (process.argv[2] || '1280x800').split('x').map(Number), touch = process.argv[3] === 'touch', skinClicks = +(process.argv[4] || 0), en = process.argv[5] === 'en';
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const tag = `${w}x${h}${skinClicks ? '-s' + skinClicks : ''}${en ? '-en' : ''}`, dir = path.join(here, '..', 'shots', 'sizes'); fs.mkdirSync(dir, { recursive: true });
const browser = await pw.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
const page = await (await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 })).newPage();
const errors = []; page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`http://localhost:${server.address().port}/`); await page.waitForTimeout(700);
await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('number-train-v1') || '{}'); s.unlockAll = true; s.music = false; s.voice = false; s.stars = 120; localStorage.setItem('number-train-v1', JSON.stringify(s)); }); await page.reload(); await page.waitForTimeout(700);
for (let k = 0; k < skinClicks; k++) { await page.click('#b-skin'); await page.waitForTimeout(120); }
if (en) { await page.click('#b-lang'); await page.waitForTimeout(600); }
const shot = async (name) => { if (only && !only.some((o) => name.startsWith(o))) return; await page.screenshot({ path: path.join(dir, `${tag}-${name}.png`) }); };
const want = (name) => !only || only.some((o) => name.startsWith(o));
// 画面里有没有该点的东西跑到窗口外面
const outside = async (name) => {
  const bad = await page.evaluate(() => { const out = []; const W = innerWidth, H = innerHeight; for (const e of document.querySelectorAll('#stage button, #stage [data-act], #prompt, #starcount, #home h1')) { if (e.closest('[hidden]')) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue; if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) out.push((e.id || e.className.baseVal || e.className || e.tagName) + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(',')); } return out; });
  if (bad.length) console.log('  出了窗口', name, bad.slice(0, 4));
};
if (want('home')) { await shot('home'); await outside('home'); }
// 每种站的第一题（多半是回头看看的小游戏）和第二题（这一站动手的玩法）
for (const i of [0, 1, 2, 3, 5, 6, 7, 8, 9, 11, 13, 14, 15, 17, 18]) {
  for (const ri of [0, 1, 3]) {
    const name = `s${i + 1}-${ri}`; if (!want(name)) continue;
    await page.evaluate(([i, ri]) => { window.__game.startStation(i); const { P } = window.__game.state(); if (ri) { P.ri = ri; window.__game.nextRound(); } }, [i, ri]);
    await page.waitForTimeout(900); await shot(name); await outside(name);
  }
}
if (want('express')) { await page.evaluate(() => { window.__game.startStation(0); const { P } = window.__game.state(); P.combo = 5; window.__game.express(); }); await page.waitForTimeout(1300); await shot('express'); }
if (want('pad')) { await page.evaluate(() => { window.__game.startStation(13); const { P } = window.__game.state(); P.lvl = 3; P.ri = 5; window.__game.nextRound(); }); await page.waitForTimeout(900); await shot('pad'); await outside('pad'); }
for (const kind of ['whack', 'match', 'slice', 'sling', 'guard', 'stars']) {
  const name = 'ride-' + kind; if (!want(name)) continue;
  await page.evaluate((kind) => window.__game.startRide(7, kind), kind); await page.waitForTimeout(kind === 'guard' ? 9000 : 4500); await shot(name); await outside(name);
}
if (want('garage') || want('parents') || want('result')) {
  await page.evaluate(() => { document.querySelector('#b-home').click(); }); await page.waitForTimeout(400);
  await page.click('#h-garage'); await page.waitForTimeout(300); await shot('garage'); await outside('garage');
  await page.evaluate(() => document.querySelector('#garage button:last-of-type, #garage .act.soft')?.click()); await page.waitForTimeout(200);
  await page.reload(); await page.waitForTimeout(600); await page.click('#h-parents'); await page.waitForTimeout(300); await shot('parents'); await outside('parents');
}
console.log(tag, 'errors', errors);
await browser.close(); server.close();
