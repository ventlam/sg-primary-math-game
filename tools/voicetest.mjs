// 录音是不是要念哪句取哪句：打开游戏不下录音，进一站很快出声，念的是对的那一句；服务器不肯只给一段、目录过期、目录没了、录音没了，各会怎样
// 用法：node tools/voicetest.mjs [zh|en]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import chromium from '@sparticuz/chromium'; import { chromium as pw } from 'playwright-core';
import { handler } from '../serve.mjs';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..', 'site'), lang = process.argv[2] || 'zh', send = handler(root);
let mode = '', got = [];
const big = (req) => { const m = /(\d+)-(\d+)/.exec(req.headers.range || ''); return !m || m[2] - m[1] > 60000; };   // 一句大约一万字节，后台一段十来万
const server = http.createServer((req, res) => {
  const name = req.url.split('?')[0].replace('/voice/', ''), book = name.startsWith('index-'), voice = req.url.startsWith('/voice/');
  if (voice) { const m = /(\d+)-(\d+)/.exec(req.headers.range || ''); got.push({ name, book, part: !!m, len: m ? m[2] - m[1] + 1 : 0 }); }
  if (voice && (mode === '断网' || (mode === '没有目录' && book) || (mode === '后来断网' && !book) || (mode === '后台装不上' && !book && big(req)))) return res.destroy();
  if (mode === '不肯只给一段') delete req.headers.range;
  if (mode === '目录过期' && book) { const b = JSON.parse(fs.readFileSync(path.join(root, 'voice', name))); for (const f in b.files) for (const p in b.files[f].at) b.files[f].at[p][0] += 5000; return res.end(JSON.stringify(b)); }
  send(req, res);
}).listen(0);
const browser = await pw.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true }), errors = [], bad = [];
const check = (name, ok, more = '') => { console.log(`${ok ? '对' : '不对'}　${mode || '平常'}：${name}　${more}`); if (!ok) bad.push(name); };
// 开一页新的，进第 i 站，记下念出来的每一段有多长、设备自带的朗读念了什么
async function run(m, i, wait) {
  mode = m; got = []; const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage(); page.on('pageerror', (e) => errors.push(m + ' ' + e));
  await page.addInitScript((lang) => {
    localStorage.setItem('number-train-v1', JSON.stringify({ lang, music: false, unlockAll: true, podTaps: 9 })); window.__said = []; window.__dev = [];
    const s = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.__said.push([Math.round(performance.now() - window.__t0), +this.buffer.duration.toFixed(2)]); return s.apply(this, a); };
    Object.getPrototypeOf(speechSynthesis).speak = (u) => window.__dev.push(u.text);
  }, lang);
  await page.goto(`http://localhost:${server.address().port}/`); await page.waitForTimeout(700); const home = got.slice();
  await page.mouse.click(640, 780); await page.evaluate((i) => { window.__t0 = performance.now(); window.__game.startStation(i); const { P } = window.__game.state(); P.warm = false; P.ri = 0; window.__game.nextRound(); }, i);
  const text = await page.evaluate(() => window.__game.lastText()); await page.waitForTimeout(wait);
  const r = await page.evaluate(() => ({ said: window.__said, dev: window.__dev, clips: window.__game.clipCount(), missing: window.__game.voiceMissing.slice() }));
  return { page, home, text, ...r };
}
const all = {}; for (const f of fs.readdirSync(path.join(root, 'voice'))) if (f.startsWith(lang + '-')) Object.assign(all, (await import(path.join(root, 'voice', f))).default);
const split = (s) => (s.replace(/\b([ap])\.(m)\./gi, '$1\u2024$2\u2024').match(/[^。！？.!?]+[。！？.!?]+/g) || [s]).map((x) => x.replace(/\u2024/g, '.').trim());
// 这几句录音本来有多长
const lengths = (page, text) => page.evaluate(async (b64) => { const c = new OfflineAudioContext(1, 1, 44100), out = []; for (const x of b64) out.push(+(await c.decodeAudioData(Uint8Array.from(atob(x), (ch) => ch.charCodeAt(0)).buffer)).duration.toFixed(2)); return out; }, split(text).map((p) => all[p]));
const same = (a, b) => a.length > 0 && a.every((x, k) => Math.abs(x - b[k]) < 0.06);

{ const r = await run('', 35, 5000), len = await lengths(r.page, r.text);
  check('打开游戏只取目录', r.home.length === 1 && r.home[0].book, r.home.map((x) => x.name).join(' '));
  check('念的就是题目这几句', same(r.said.map((x) => x[1]).slice(0, len.length), len), `${r.text}　${r.said[0] && r.said[0][0]} 毫秒出声`);
  const parts = got.filter((x) => x.part); check('都是一段一段取的，没有下整个文件', parts.length > 0 && !got.some((x) => !x.part && !x.book), parts.length + ' 段，' + (parts.reduce((a, x) => a + x.len, 0) / 1e6).toFixed(2) + ' MB');
  await r.page.context().close(); }
// 后台一直没装上，只靠一句一句取：第一题念完以后断网，下一题开头说的话应当已经取来了
{ const r = await run('后台装不上', 21, 4000); check('照样念题目', r.said.length >= split(r.text).length && !r.dev.length, r.text);
  mode = '断网'; await r.page.evaluate(() => { window.__said = []; const { P } = window.__game.state(); P.ri++; window.__game.nextRound(); }); const text = await r.page.evaluate(() => window.__game.lastText()); await r.page.waitForTimeout(4000);
  const said = await r.page.evaluate(() => window.__said.map((x) => x[1])), len = await lengths(r.page, text); mode = '后台装不上'; check('下一题开头说的话提前取来了', same(said.slice(0, len.length), len), text); await r.page.context().close(); }
for (const m of ['不肯只给一段', '目录过期', '没有目录']) { const r = await run(m, 21, 5000), len = await lengths(r.page, r.text); check('照样念对', same(r.said.map((x) => x[1]).slice(0, len.length), len) && !r.dev.length, `${r.text}　${r.said[0] && r.said[0][0]} 毫秒出声`); await r.page.context().close(); }
for (const m of ['断网', '后来断网']) { const r = await run(m, 21, 2500); check('改用设备自带的朗读', !r.said.length && r.dev.join('').replace(/\s/g, '').startsWith(r.text.replace(/\s/g, '')), r.dev.join(' | ')); check('不算成没有录音', r.missing.length === 0); await r.page.context().close(); }
console.log('不对的', bad.length, 'errors', errors); await browser.close(); server.close(); process.exit(bad.length || errors.length ? 1 : 0);
