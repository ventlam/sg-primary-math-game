// README 里的截图：照现在的画面重新截一遍，存到 docs/（1280×800，家长页 1024×768）。
// 用法：node tools/docshots.mjs　需要 Python 的 Pillow 来转成 jpg（没有的话留下 png）
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import chromium from '@sparticuz/chromium'; import { chromium as pw } from 'playwright-core';
import { STATIONS } from '../site/js/levels.js';
const at = (id) => { const i = STATIONS.findIndex((x) => x.id === id); if (i < 0) throw new Error('没有这一站：' + id); return i; };   // 按 id 找站，前面再补站也不用改这里
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..', 'site'), docs = path.join(here, '..', 'docs');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const server = http.createServer((req, res) => { const f = path.join(root, req.url === '/' ? 'index.html' : req.url.split('?')[0]); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); }).listen(0);
const browser = await pw.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
const open = async (w, h, save) => { const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })).newPage(); await page.goto(`http://localhost:${server.address().port}/`); await page.waitForTimeout(600); await page.evaluate((save) => localStorage.setItem('number-train-v1', JSON.stringify(save)), save); await page.reload(); await page.waitForTimeout(700); return page; };
// 这份存档是最早的记法（按第几站记，没有 v），游戏打开时会自己换成按 id 记
const st = {}; [[0, 3, 6, 6, 3, 3], [1, 2, 5, 6, 2, 3], [2, 2, 4, 6, 2, 2], [3, 1, 6, 6, 3, 3], [4, 1, 8, 10, 2, 2], [5, 2, 5, 6, 2, 3], [6, 1, 4, 6, 2, 2]].forEach(([i, plays, first, total, lvl, best]) => { st[i] = { plays, first, total, lvl, best }; });
const base = { music: false, voice: false, podTaps: 5, pet: 'dragon', pets: { dragon: 12 }, items: ['cap'], wear: ['cap'], stars: 46, open: 8, st, mist: [{ s: 6, q: '27 − 4', a: '24', d: 1 }, { s: 5, q: '26 + 3', a: '28', d: 1 }, { s: 2, q: '8 → 28', a: '26', d: 1 }] };
const page = await open(1280, 800, { ...base, unlockAll: true });
const shot = async (p, name) => { await p.screenshot({ path: path.join(docs, name + '.png') }); };
// 一直出题，直到出到想要的玩法
const round = async (p, i, kind, lvl) => { for (let k = 0; k < 40; k++) { const got = await p.evaluate(([i, k, lvl]) => { window.__game.startStation(i); const { P } = window.__game.state(); if (lvl) P.lvl = lvl; P.ri = 1 + (k % 5); window.__game.nextRound(); return window.__game.state().P.r.spec.kind; }, [i, k, lvl]); if (got === kind) { await p.waitForTimeout(2100); return true; } } console.log('没出到', kind, '站', i + 1); return false; };
const tap = (p, act, k) => p.evaluate(([act, k]) => { const g = document.querySelector(`#world [data-act="${act}"][data-k="${k}"]`); if (g) g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }, [act, k]);
{ const p0 = await open(1280, 800, base); await shot(p0, 'home'); await p0.evaluate(() => document.querySelector('#h-map').click()); await p0.waitForTimeout(400); await shot(p0, 'map'); await p0.close(); }   // 首页和线路图用没有全部打开的进度截，首页停在正要去的那一段
// 小伙伴的家、到站页
await page.evaluate(() => document.querySelector('#h-garage').click()); await page.waitForTimeout(600); await shot(page, 'buddy'); await page.evaluate(() => document.querySelector('#g-close').click());
await page.evaluate((i) => { window.__game.startStation(i); const { P, S } = window.__game.state(); S.stars += 9; P.first = P.n - 1; P.marks = Array.from({ length: P.n }, (_, k) => k !== 3); P.ri = P.n; window.__game.nextRound(); }, at('1B13-3')); await page.waitForTimeout(1700); await shot(page, 'result');
if (await round(page, at('1B14-2'), 'share')) { for (const k of [0, 1, 2, 0, 1]) { await tap(page, 'car', k); await page.waitForTimeout(250); } await page.waitForTimeout(500); await shot(page, 'share'); }
if (await round(page, at('1B15-1'), 'paint')) { await tap(page, 'part', 0); await page.waitForTimeout(500); await shot(page, 'paint'); }
if (await round(page, at('1B13-1'), 'pad', 3)) await shot(page, 'pad');
if (await round(page, at('1B15-1'), 'figs')) await shot(page, 'figs');
if (await round(page, at('1B16-3'), 'chart')) await shot(page, 'chart');
if (await round(page, at('1B17-4'), 'adj')) { for (const k of [0, 0, 1, 1, 1]) { await page.evaluate((k) => document.querySelectorAll('#acts .act')[k].click(), k); await page.waitForTimeout(200); } await page.waitForTimeout(500); await shot(page, 'adj'); }
// 拨钟：往前拨一小时又十分钟；付钱：放上两样钱
if (await round(page, at('1B18-3'), 'clock')) { for (const k of [0, 2, 2]) { await page.evaluate((k) => document.querySelectorAll('#acts .act')[k].click(), k); await page.waitForTimeout(200); } await page.waitForTimeout(500); await shot(page, 'clock'); }
if (await round(page, at('1B19-4'), 'pay')) { for (const k of [0, 1]) { await tap(page, 'coin', k); await page.waitForTimeout(250); } await page.waitForTimeout(500); await shot(page, 'pay'); }
if (await round(page, at('2A1-1'), 'dial')) { for (const k of [0, 0, 1, 2, 2, 2]) { await tap(page, 'up', k); await page.waitForTimeout(150); } await page.waitForTimeout(400); await shot(page, 'dial'); }
if (await round(page, at('2A2-3'), 'bar')) await shot(page, 'bar');
// 排好队的乘客：点过两排；小故事：三道算式等着挑
if (await round(page, at('2A6-2'), 'arr', 2)) { for (const k of [0, 1]) { await tap(page, 'row', k); await page.waitForTimeout(250); } await page.waitForTimeout(400); await shot(page, 'arr'); }
if (await round(page, at('2A6-5'), 'sent', 2)) await shot(page, 'sent');
// 加九十几：走了一大步，退回两小步；圆圈里填符号：四个符号等着挑
if (await round(page, at('2B8-4'), 'near', 2)) { for (const k of [0, 1, 1]) { await page.evaluate((k) => document.querySelectorAll('#acts .act')[k].click(), k); await page.waitForTimeout(250); } await page.waitForTimeout(400); await shot(page, 'near'); }
if (await round(page, at('2B9-3'), 'sym', 2)) await shot(page, 'sym');
// 找钱：台子上放了两个钱；切纸条：切成几份、涂了两份
if (await round(page, at('2B10-3'), 'pay', 2)) { for (const k of [0, 1]) { await page.evaluate(() => { const r = window.__game.state().P.r, g = document.querySelector(`#world [data-act="coin"][data-k="${r.spec.den.length - 1}"]`); if (g) g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); await page.waitForTimeout(250); } await page.waitForTimeout(400); await shot(page, 'change'); }
if (await round(page, at('2B11-3'), 'cutbar', 2)) { const d = await page.evaluate(() => window.__game.state().P.r.spec.v % 100); for (let k = 1; k < d; k++) { await page.evaluate(() => document.querySelectorAll('#acts .act')[0].click()); await page.waitForTimeout(120); } for (const k of [0, 1]) { await tap(page, 'cell', k); await page.waitForTimeout(250); } await page.waitForTimeout(400); await shot(page, 'cutbar'); }
// 加挂一节车：还没动；修好分数纸条：还没挪
if (await round(page, at('2B9-4'), 'hook', 2)) await shot(page, 'hook');
if (await round(page, at('2B11-3'), 'mend', 2)) await shot(page, 'mend');
// 竖式：先从十位借一个十，再写上个位；方块：个位满了十个，还没换
if (await round(page, at('2A3-5'), 'col', 2)) { await tap(page, 'bor', 1); await page.waitForTimeout(600); await tap(page, 'key', await page.evaluate(() => window.__game.state().P.r.exp[2])); await page.waitForTimeout(900); await shot(page, 'col'); }
if (await round(page, at('2A3-2'), 'regroup', 2)) await shot(page, 'regroup');
// 尺子：歪着两三格，还没挪；天平：放上两个砝码，右边还高着
if (await round(page, at('2A4-1'), 'ruler', 2)) await shot(page, 'ruler');
if (await round(page, at('2A5-1'), 'bal', 2)) { for (const k of [0, 0]) { await page.evaluate((k) => document.querySelectorAll('#acts .act')[k].click(), k); await page.waitForTimeout(250); } await page.waitForTimeout(500); await shot(page, 'bal'); }
// 拨钟：从开车的时间往前拨了几下，钟外面留着走过的一圈；水箱：加了两次水
if (await round(page, at('2B12-2'), 'span', 2)) { const n = await page.evaluate(() => { const sp = window.__game.state().P.r.spec; return [sp.adds.length - 1, Math.max(1, Math.floor(sp.dur / sp.adds[sp.adds.length - 1]) - 1)]; }); for (let q = 0; q < Math.min(n[1], 4); q++) { await page.evaluate((k) => document.querySelectorAll('#acts .act')[k].click(), n[0]); await page.waitForTimeout(250); } await page.waitForTimeout(500); await shot(page, 'span'); }
if (await round(page, at('2B13-3'), 'tank', 2)) { const n = await page.evaluate(() => { const sp = window.__game.state().P.r.spec; return [sp.adds.length - 1, Math.max(1, Math.min(2, sp.d - 1))]; }); for (let q = 0; q < n[1]; q++) { await page.evaluate((k) => document.querySelectorAll('#acts .act')[k].click(), n[0]); await page.waitForTimeout(250); } await page.waitForTimeout(500); await shot(page, 'tank'); }   // 一升一升地加（放），还没到牌子上写的那么多
// 图表：照着表贴了几个笑脸，还没贴完；图形：一扇门那样的图形，点亮了两条直的边
{ const ok = await page.evaluate((i) => { const g = window.__game; for (let k = 0; k < 40; k++) { g.startStation(i); const { P } = g.state(); P.warm = false; P.lvl = 2; P.next = null; P.ri = 4; g.nextRound(); const sp = g.state().P.r.spec; if (sp.kind === 'gr2' && sp.build && sp.st[0] >= 2) return true; } return false; }, at('2B14-1')); if (ok) { await page.waitForTimeout(2100); for (const k of [0, 0, 1]) { await tap(page, 'gcol', k); await page.waitForTimeout(250); } await page.waitForTimeout(600); await shot(page, 'gr2'); } else console.log('没出到 gr2'); }
if (await round(page, at('2B15-1'), 'sides', 2)) { await page.evaluate(() => { const r = window.__game.state().P.r; Object.assign(r.spec, { sh: 'arch', ans: 3, opts: [2, 3, 4], nolab: false }); r.need = 3; r.on = []; }); for (const k of [0, 2]) { await tap(page, 'sd', k); await page.waitForTimeout(300); } await page.waitForTimeout(500); await shot(page, 'sides'); }
for (const [kind, n, wait] of [['sling', 4, 3500], ['match', 2, 3000]]) { await page.evaluate(([n, kind]) => window.__game.startRide(n, kind), [n, kind]); await page.waitForTimeout(wait); await shot(page, kind); }
// 守车道：请两位乘客上场，等小石头滚到跟前
await page.evaluate(() => window.__game.startRide(5, 'guard')); await page.waitForTimeout(1500);
const xy = (x, y) => page.evaluate(([x, y]) => { const s = document.querySelector('#stage'), W = s.clientWidth, H = s.clientHeight, u = Math.min(W / 1600, H / 1000); return { x: (W - 1600 * u) / 2 + x * u, y: H - (1000 - y) * u }; }, [x, y]);
for (const [x, y] of [[570, 330], [570, 540], [750, 750]]) { const c = await xy(x, y); await page.mouse.click(c.x, c.y); await page.waitForTimeout(2600); }
await page.waitForTimeout(5000); await shot(page, 'guard');
// 星际夜空
await page.evaluate(() => document.querySelector('#b-home').click()); await page.waitForTimeout(400);
for (let k = 0; k < 3; k++) { await page.click('#b-skin'); await page.waitForTimeout(150); }
await page.evaluate((i) => { window.__game.startStation(i); const { P } = window.__game.state(); P.ri = 1; window.__game.nextRound(); }, at('1B12-1')); await page.waitForTimeout(1900); await shot(page, 'night');
// 家长页
const p2 = await open(1024, 768, base); await p2.click('#h-parents'); await p2.waitForTimeout(400); await shot(p2, 'parents');
await browser.close(); server.close();
try { execFileSync('python3', ['-c', `
from PIL import Image; import glob, os
for f in glob.glob(r'${docs}/*.png'):
    Image.open(f).convert('RGB').save(f[:-4] + '.jpg', quality=86, optimize=True); os.remove(f)
`]); console.log('docs/ 里的截图换好了'); } catch (e) { console.log('没有 Pillow，留下了 png'); }
