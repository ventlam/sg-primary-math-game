// 鼠标停在一样东西上会念它是什么。把每个画面里能点的东西都查一遍：有没有话可念、每句有没有录音、念的数和上面写的数是不是一样；
// 再用真的鼠标停上去，看是不是真的出声，题目还在念的时候会不会等。
// 用法：node tools/tips.mjs zh | en
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import chromium from '@sparticuz/chromium'; import { chromium as pw } from 'playwright-core';
import { STATIONS } from '../site/js/levels.js'; import { handler } from '../serve.mjs';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..', 'site'), lang = process.argv[2] || 'zh';
const server = http.createServer(handler(root)).listen(0);
const have = new Set(); for (const f of fs.readdirSync(path.join(root, 'voice'))) if (f.startsWith(lang + '-')) for (const k of Object.keys((await import(path.join(root, 'voice', f))).default)) have.add(k);
const split = (s) => (s.replace(/\b([ap])\.(m)\./gi, '$1\u2024$2\u2024').match(/[^。！？.!?]+[。！？.!?]+/g) || [s]).map((x) => x.replace(/\u2024/g, '.').trim());
const browser = await pw.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
await page.addInitScript(() => { window.__starts = 0; const s = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.__starts++; return s.apply(this, a); }; });
const open = async (save) => { await page.goto(`http://localhost:${server.address().port}/`); await page.evaluate(([l, s]) => localStorage.setItem('number-train-v1', JSON.stringify({ lang: l, music: false, ...s })), [lang, save]); await page.reload(); await page.waitForTimeout(500); };
const bad = [], kinds = {}; let n = 0;
// 这个画面里能点的、能看的，一样一样问它会念什么
const audit = async (where) => {
  const list = await page.evaluate(() => {
    const over = ['garage', 'panel', 'result', 'hmap'].map((id) => document.getElementById(id)).find((e) => !e.hidden), rr = window.__game.state().P && window.__game.state().P.r, done = rr && rr.done, face = rr && (rr.spec.face || rr.spec.frac || ['yj', 'dc', 'ap'].includes(rr.spec.unit));   // 分数念的是“五分之三”，几元几角、上午下午的时间只问“是这一个吗”，也不比对   // 选项是钟面、硬币的题，上面的字不是答案，不比对
    return [...(over || document.getElementById('stage')).querySelectorAll('button, [data-act], [data-num], [data-tip], #g-room')].filter((e) => !e.closest('[hidden]') && !(done && e.dataset.act) && getComputedStyle(e).display !== 'none' && e.getClientRects().length).map((e) => ({ what: e.id || e.dataset.act || e.dataset.tip || e.className, tip: window.__game.tipOf(e), text: !face && (['tun', 'fish', 'plank', 'ord', 'pair', 'tick'].includes(e.dataset.act) || e.matches('.choice')) ? e.textContent.trim() : '' }));
  });
  for (const x of list) {
    n++; kinds[x.what] = (kinds[x.what] || 0) + 1;
    if (!x.tip || /undefined|\{/.test(x.tip)) { bad.push(`${where} ${x.what} 没有话念：${x.tip}`); continue; }
    for (const q of split(x.tip)) if (!have.has(q)) bad.push(`${where} ${x.what} 没有录音：${q}`);
    const a = (x.text.match(/\d+/g) || []).filter((v) => +v <= 109).join(','), b = (x.tip.match(/\d+/g) || []).join(','); /* 三位数不念出来，念的是“这个数”那一类的话 */ if (x.text && a !== b) bad.push(`${where} ${x.what} 写的是 ${x.text}，念的是 ${x.tip}`);
  }
};
const eachPart = async (where) => { while (await page.evaluate(() => !document.querySelector('.pg.prev').disabled)) await page.evaluate(() => document.querySelector('.pg.prev').click()); for (;;) { await audit(where + ' 第' + await page.evaluate(() => document.querySelector('.cnum').textContent) + '段'); if (await page.evaluate(() => document.querySelector('.pg.next').disabled)) break; await page.evaluate(() => document.querySelector('.pg.next').click()); } };   // 首页一段一段翻着查
const map = async (where) => { await page.evaluate(() => document.querySelector('#h-map').click()); await audit(where); await page.evaluate(() => document.querySelector('#m-close').click()); };
await open({}); await eachPart('首页（新）'); await map('线路图（新）'); await page.evaluate(() => document.querySelector('#h-garage').click()); await audit('家（没有伙伴）');
await open({ voice: false, unlockAll: true, stars: 500, pet: 'fox', pets: { fox: 3, whale: 17 }, items: ['cap'], wear: ['cap'] }); await eachPart('首页（全开）'); await map('线路图（全开）');
await page.evaluate(() => document.querySelector('#h-garage').click()); for (const t of ['pet', 'wear', 'train']) { await page.evaluate((t) => document.querySelector(`.tab[data-t="${t}"]`).click(), t); await audit('家 ' + t); }
await page.evaluate(() => { document.querySelector('#g-close').click(); document.querySelector('#h-parents').click(); }); await audit('家长页'); await page.evaluate(() => document.querySelector('#p-reset').click()); await page.waitForTimeout(150); await audit('清空进度的确认框'); await page.evaluate(() => { document.querySelector('#p-keep').click(); document.querySelector('#p-close').click(); });
for (let i = +(process.env.FROM || 0); i < STATIONS.length; i++) for (let ri = 0; ri < 10; ri++) for (const lvl of [1, 2, 3]) {
  const ok = await page.evaluate(([i, ri, lvl]) => { window.__game.startStation(i); const { P } = window.__game.state(); if (ri >= P.n) return false; P.lvl = lvl; P.ri = ri; window.__game.nextRound(); return true; }, [i, ri, lvl]);
  if (!ok) continue; await audit(`站${i + 1} 第${ri + 1}题 ${lvl}档`);
  // 走一步再查：选答案的按钮、−10、涂过的格子这些要做到一半才出来
  await page.evaluate(() => { const r = window.__game.state().P.r, k = r.spec.kind, c = (s) => { const e = document.querySelector(s); if (e) e.dispatchEvent(new MouseEvent('click', { bubbles: true })); }; if (k === 'build') { c('.act.ten'); c('.act.one'); } else if (k === 'count') for (let q = 0; q < 14; q++) c('#world [data-act]'); else if (k === 'board') for (let q = 0; q < 12; q++) c('#world [data-act="on"]'); else if (k === 'eq') for (let q = 0; q < r.spec.g; q++) c(`#world [data-act="box"][data-k="${q}"]`); else if (k === 'hook') { r.n = r.spec.to; c('.act.go'); } else if (k === 'mend') { r.at = r.at.map((_, q) => (q + 1) * r.spec.m); c('.act.go'); } else if (k === 'share') c('#world [data-act="car"]'); else if (k === 'paint') c('#world [data-act="part"]'); else if (k === 'adj' || k === 'near') { c('.act.ten'); c('.act.one'); } else if (k === 'clock') c('#acts .act'); else if (k === 'pay') { c('#world [data-act="coin"]'); c('#world [data-act="coin"]'); } else if (k === 'rope') r.spec.L.forEach((_, q) => c(`#world [data-act="obj"][data-k="${q}"]`)); else if (k === 'units' || (k === 'match' && r.spec.mode === 'fill') || ['ruler', 'scale', 'bal'].includes(k)) { c('.act.one'); c('.act.one'); } else if (k === 'match') { c('#world [data-act="link"]'); } else if (k === 'graph' && r.spec.build) r.spec.pile.forEach((_, q) => c(`#world [data-act="ico"][data-k="${q}"]`)); else if (k === 'split') c('#world [data-act="card"]'); else if (k === 'cmp3') { const N = [String(r.spec.a), String(r.spec.b)]; c(`#world [data-act="colp"][data-k="${[0, 1, 2].find((q) => N[0][q] !== N[1][q])}"]`); } else if (k === 'zoom') { for (let q = 0; q < r.spec.depth - 1; q++) { r.hold = 0; c(`#world [data-act="seg"][data-k="${Math.floor((r.spec.n - r.lo) / (r.size / 10))}"]`); } } else if (k === 'bond') c(`#world [data-act="sp"][data-k="${r.spec.ways ? r.spec.ways.findIndex((w) => w.ok) : r.spec.good}"]`); else if (k === 'bar') { if (r.phase === 'model') c(`#world [data-act="md"][data-k="${r.spec.good}"]`); r.hold = 0; c(`#world [data-act="opc"][data-k="${r.spec.op === '+' ? 0 : 1}"]`); } else if (k === 'fam') c(`#world [data-act="fam"][data-k="${r.spec.tix.findIndex((x) => x.ok)}"]`); else if (k === 'arr') c('#world [data-act="row"]'); else if (k === 'sent') c(`#world [data-act="sen"][data-k="${r.spec.good}"]`); else if (k === 'col') c(`#world [data-act="key"][data-k="${r.exp[2]}"]`); else if (k === 'colfix') c(`#world [data-act="ad"][data-k="${r.spec.k}"]`); else if (k === 'regroup') { const A = [Math.floor(r.spec.a / 100), Math.floor(r.spec.a / 10) % 10, r.spec.a % 10], bu = A[2] < r.bt[2]; for (const q of r.spec.op === '+' ? [2, 1] : [0, 1]) if (r.spec.op === '+' ? r.n[q] >= 10 : q === 0 ? A[1] - bu < r.bt[1] : bu) { r.hold = 0; c(`#world [data-act="rg"][data-k="${q}"]`); } r.hold = 0; c('#acts .act'); } });
  await audit(`站${i + 1} 第${ri + 1}题 ${lvl}档 做到一半`);
}
for (const ok of [true, false]) { await page.evaluate((ok) => { window.__game.startStation(0); const { P } = window.__game.state(); P.first = ok ? P.n : 2; P.marks = Array.from({ length: P.n }, (_, k) => ok || k < 2); P.ri = P.n; window.__game.nextRound(); }, ok); await page.waitForTimeout(100); await audit('到站页'); }
if (process.env.MISSING) fs.writeFileSync(process.env.MISSING, JSON.stringify([...new Set(bad)]));
console.log(lang, '查了', n, '样，不对的', bad.length, [...new Set(bad)].slice(0, 12)); console.log('  ', JSON.stringify(kinds));

// 真的把鼠标停上去
const res = [], check = (name, ok, more = '') => res.push(`${ok ? '对' : '不对'} ${name}${more}`);
const starts = () => page.evaluate(() => window.__starts), at = async (sel) => { const h = await page.$(sel); if (!h) throw new Error('画面上没有 ' + sel); const b = await h.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const hover = async (sel) => { const [x, y] = await at(sel); await page.mouse.move(x - 3, y - 3); await page.mouse.move(x, y); };
const quiet = async () => { for (let k = 0; k < 80 && await page.evaluate(() => window.__game.talking()); k++) await page.waitForTimeout(150); };
await open({ stars: 30 }); await page.mouse.click(640, 780); 
await page.evaluate(() => document.querySelector('.stn').click()); await quiet();
const dwell = async (sel) => { const a = await starts(); await hover(sel); for (let k = 0; k < 10 && await starts() === a; k++) await page.waitForTimeout(200); check('停在 ' + sel, await starts() > a); await quiet(); };
for (const sel of ['#h-garage', '#h-parents', '#b-lang', '.stn[data-i="3"]', '#starcount', '#h-map']) { const a = await starts(); await hover(sel); for (let k = 0; k < 10 && await starts() === a; k++) await page.waitForTimeout(200);   /* 停 0.35 秒才念，第一段录音还要去取、再解码：最多等两秒 */ check('停在 ' + sel, await starts() > a); await quiet(); }
await page.evaluate(() => document.querySelector('#h-map').click()); await page.waitForTimeout(200); await dwell('.mc.cur'); await dwell('.mc.lock'); await page.evaluate(() => document.querySelector('#m-close').click());   // 线路图上的大站
{ const a = await starts(); await hover('#h-parents'); await page.waitForTimeout(120); await page.mouse.move(640, 790); await page.waitForTimeout(700); check('一晃而过不念', await starts() === a); }
{ await page.evaluate((i) => { window.__game.startStation(i); const { P } = window.__game.state(); P.warm = false; P.ri = 0; window.__game.nextRound(); }, STATIONS.findIndex((x) => x.id === '1B12-2')); /* “十个和一个”：有大步、小步两个按钮。按 id 找，前面再加站也不用改 */ await page.waitForTimeout(400); const a = await starts(); await hover('.act.ten'); await page.waitForTimeout(900);
  const mid = await starts(); check('题目还在念就先等着', mid - a <= 1 && await page.evaluate(() => window.__game.talking()), ` 多了 ${mid - a} 段`); await quiet(); await page.waitForTimeout(700); check('题目念完接着念提示', await starts() > mid); await quiet();
  const b = await starts(); await hover('.act.one'); await page.waitForTimeout(500); await quiet(); check('换一个按钮就念另一句', await starts() > b);
  const c = await starts(); await page.mouse.move(640, 300); await page.waitForTimeout(100); await hover('.act.one'); await page.waitForTimeout(700); check('同一句 6 秒里不重复', await starts() === c); }
{ await page.evaluate(() => { document.querySelector('#b-home').click(); document.querySelector('#h-parents').click(); document.querySelector('#p-say').click(); document.querySelector('#p-close').click(); }); await page.waitForTimeout(200); const a = await starts(); await hover('#h-garage'); await page.waitForTimeout(800); check('关掉读题声音以后不念', await starts() === a); }
console.log(lang, res.join('\n   ')); console.log('errors', errors);
await browser.close(); server.close(); process.exit(bad.length || errors.length || res.some((x) => x.startsWith('不对')) ? 1 : 0);
