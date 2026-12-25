// 在无头浏览器里：语音数据装得上吗，每段都解得开吗，念题目的时候真的在放吗
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import chromium from '@sparticuz/chromium'; import { chromium as pw } from 'playwright-core';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..', 'site');
const server = http.createServer((req, res) => { const f = path.join(root, req.url === '/' ? 'index.html' : req.url.split('?')[0]); if (!fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8' }); res.end(fs.readFileSync(f)); }).listen(0);
const browser = await pw.launch({ args: [...chromium.args, '--autoplay-policy=no-user-gesture-required'], executablePath: await chromium.executablePath(), headless: true });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`http://localhost:${server.address().port}/`); await page.waitForTimeout(2500);
const r = await page.evaluate(async () => {
  const out = {};
  const mods = await Promise.all(['zh', 'en'].flatMap((l) => ['base', 'more', 'num', 'add', 'sub', 'ride', 'lv', 'c14'].map((f) => import(`./voice/${l}-${f}.js`))));
  const all = Object.assign({}, ...mods.map((m) => m.default)); out.clips = Object.keys(all).length;
  const ctx = new AudioContext(); let bad = 0, secs = 0;
  for (const k in all) { const bin = atob(all[k]), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); try { const b = await ctx.decodeAudioData(u.buffer); secs += b.duration; if (b.duration < 0.4) bad++; } catch (e) { bad++; } }
  out.undecodable = bad; out.minutes = +(secs / 60).toFixed(1); out.loaded = window.__game.clipCount();
  // 数一数真的开始播了几段
  let started = 0; const orig = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { started++; return orig.apply(this, a); };
  window.__game.startStation(0); await new Promise((res) => setTimeout(res, 2500)); out.afterPrompt = started; out.text = window.__game.lastText();
  window.__game.startStation(5); await new Promise((res) => setTimeout(res, 6500)); out.afterBoard = started; out.text2 = window.__game.lastText();
  out.missing = window.__game.voiceMissing.slice();
  return out;
});
console.log(JSON.stringify(r, null, 1)); console.log('errors', errors);
await browser.close(); server.close();
