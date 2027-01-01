// 用真的鼠标和手指，按屏幕上的坐标去点画面里的东西（飘着的星星、隧道、铁轨木板、数字键、乘客），
// 看游戏是不是真的收到了。别的脚本是直接给元素发点击，量不出坐标换算有没有错。
// 用法：node tools/taps.mjs 2560x1190 | 1024x768 touch | 390x844 touch
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import chromium from '@sparticuz/chromium'; import { chromium as pw } from 'playwright-core';
import { STATIONS, V1_IDS } from '../site/js/levels.js'; import { SH2 } from '../site/js/geo.js';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..', 'site');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const server = http.createServer((req, res) => { const f = path.join(root, req.url === '/' ? 'index.html' : req.url.split('?')[0]); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); }).listen(0);
const [w, h] = (process.argv[2] || '1280x800').split('x').map(Number), touch = process.argv[3] === 'touch';
const browser = await pw.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
const page = await (await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch })).newPage();
const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`http://localhost:${server.address().port}/`); await page.waitForTimeout(600);
await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('number-train-v1') || '{}'); s.unlockAll = true; s.music = false; s.voice = false; localStorage.setItem('number-train-v1', JSON.stringify(s)); }); await page.reload(); await page.waitForTimeout(600);
const tapAt = async (x, y) => { if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
// 画面里某个能点的东西，此刻在屏幕上的中心
const centre = (act, k) => page.evaluate(([act, k]) => { const g = document.querySelector(`#world [data-act="${act}"][data-k="${k}"]`); if (!g) return null; const r = g.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }, [act, k]);
const state = () => page.evaluate(() => { const { P } = window.__game.state(); const r = P.r; return { kind: r.spec.kind, spec: r.spec, done: !!r.done, phase: r.phase, aboard: r.aboard, val: r.val, d: r.d }; });
const tally = {}; const note = (kind, ok, why) => { const t = tally[kind] ||= { tried: 0, ok: 0, bad: [] }; t.tried++; if (ok) t.ok++; else t.bad.push(why); };
for (let i = +(process.env.FROM || 0); i < +(process.env.TO || STATIONS.length); i++) {   // FROM=52 只点二年级的站，TO=8 只点最前面的八站
  for (const ri of [0, 1, 2, 3, 4]) {
    await page.evaluate(([i, ri]) => { window.__game.startStation(i); const { P } = window.__game.state(); if (ri) { P.ri = ri; window.__game.nextRound(); } }, [i, ri]);
    await page.waitForTimeout(750);
    const st = await state(), sp = st.spec; if (st.done) continue;
    const one = { tunnel: 'tun', fish: 'fish', fix: 'plank', chart: 'plank' }[st.kind];
    if (one) {
      const c = await centre(one, sp.opts.indexOf(sp.ans)); if (!c) { note(st.kind, false, `站${i + 1} 找不到`); continue; }
      await tapAt(c.x, c.y); await page.waitForTimeout(200); const s2 = await state();
      note(st.kind, s2.done, `站${i + 1} 第${ri + 1}题 点了没反应 ${Math.round(c.x)},${Math.round(c.y)} ${c.in ? '' : '在窗口外'}`);
    } else if (st.kind === 'parts' || st.kind === 'make' || st.kind === 'nth' || (st.kind === 'hop' && sp.onesOnly && !sp.far) || (st.kind === 'three' && sp.g.length === 2)) {
      // 一年级上册第 1 到 4 章：要分开的那位乘客、两队乘客、线路上的小步和“好了”、选项，都按坐标真的点
      const box = (sel) => page.evaluate((sel) => { const e = typeof sel === 'number' ? document.querySelectorAll('#acts .act')[sel] : document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }, sel);
      let inside = true; const go = async (c, wait = 170) => { if (!c) { inside = false; return; } inside = inside && c.in; await tapAt(c.x, c.y); await page.waitForTimeout(wait); };
      if (st.kind === 'make') { const want = sp.want.slice(); for (const [k, pc] of sp.pcs.entries()) { const q = want.indexOf(pc.sh); if (q >= 0) { want.splice(q, 1); await go(await centre('pc', k)); } } }
      else if (st.kind === 'nth') await go(await centre('psn', sp.from === 'f' ? sp.k - 1 : sp.n - sp.k));
      else if (st.kind === 'parts') { await go(await centre('psg', sp.a - 1)); await go(await box(0), 500); await go(await box(`#acts .choice[data-v="${sp.ans}"]`)); }
      else if (st.kind === 'three') { await go(await centre('grp', 0)); await go(await centre('grp', 1), 500); await go(await box(`#acts .choice[data-v="${sp.ans}"]`)); }
      else { for (let d = Math.abs(sp.b - sp.a); d > 0; d--) await go(await box(0)); if (sp.steps) await go(await box(3)); await page.waitForTimeout(500); }
      await page.waitForTimeout(150);
      note(st.kind + (sp.steps ? ' steps' : ''), (await state()).done && inside, `站${i + 1} 第${ri + 1}题 ${sp.show} 点完没过${inside ? '' : '，有的在窗口外'}`);
    } else if (st.kind === 'figs') {
      const c = await centre('fig', sp.items.findIndex((x) => x.ok)); await tapAt(c.x, c.y); await page.waitForTimeout(200);
      note('figs', (await state()).done, `站${i + 1} 点了没反应`);
    } else if (st.kind === 'pad') {
      for (const d of String(sp.ans)) { const c = await centre('key', d); await tapAt(c.x, c.y); await page.waitForTimeout(120); }
      const mid = await state(); const c = await centre('key', -2); await tapAt(c.x, c.y); await page.waitForTimeout(250);
      note('pad', mid.val === String(sp.ans) && (await state()).done, `站${i + 1} 按出来的是 ${mid.val}，要的是 ${sp.ans}`);
    } else if (st.kind === 'adj') {
      // 照牌子上下车：下面的按钮按坐标真的点，十位十位、一位一位，再点发车
      const btn = (k) => page.evaluate((k) => { const e = document.querySelectorAll('#acts .act')[k]; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, k);
      for (let q = 0; q < Math.floor(sp.b / 10); q++) { const c = await btn(0); await tapAt(c.x, c.y); await page.waitForTimeout(90); }
      for (let q = 0; q < sp.b % 10; q++) { const c = await btn(1); await tapAt(c.x, c.y); await page.waitForTimeout(90); }
      const c = await btn(4); await tapAt(c.x, c.y); await page.waitForTimeout(250);   // 两块按钮：上十位、上一位、退回、重来、发车
      note('adj', (await state()).phase === 'ask', `站${i + 1} ${sp.show} 按完没到问答`);
    } else if (st.kind === 'clock') {
      // 拨钟：下面的按钮按坐标真的点，最后点发车
      const n = await page.evaluate(() => document.querySelectorAll('#acts .act').length);
      const btn = (k) => page.evaluate((k) => { const e = document.querySelectorAll('#acts .act')[k]; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, k);
      let d = (sp.ans - sp.start + 720) % 720; const hh = Math.floor(d / 60); d %= 60;
      for (let q = 0; q < hh; q++) { const c = await btn(0); await tapAt(c.x, c.y); await page.waitForTimeout(90); }
      if (d >= 30 && sp.type !== 'hour') { const c = await btn(1); await tapAt(c.x, c.y); await page.waitForTimeout(90); d -= 30; }
      for (let q = 0; q < d / 5; q++) { const c = await btn(2); await tapAt(c.x, c.y); await page.waitForTimeout(90); }
      const c = await btn(n - 1); await tapAt(c.x, c.y); await page.waitForTimeout(250);
      note('clock', (await state()).done, `站${i + 1} ${sp.show} 拨完没有发车`);
    } else if (st.kind === 'pay') {
      // 付钱：钱包里的钱按坐标真的点，再点付钱
      let left = sp.ans, miss = false; const den = sp.den.slice().sort((x, y) => y - x);
      for (const v of den) while (left >= v) { const c = await centre('coin', sp.den.indexOf(v)); if (!c || !c.in) miss = true; if (c) await tapAt(c.x, c.y); left -= v; await page.waitForTimeout(110); }
      const c = await page.evaluate(() => { const e = document.querySelectorAll('#acts .act')[1]; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      await tapAt(c.x, c.y); await page.waitForTimeout(250);
      note('pay', (await state()).done && !miss, `站${i + 1} ${sp.show} 点完钱没有付成${miss ? '，有的钱在窗口外' : ''}`);
    } else if (['len', 'rope', 'units', 'match', 'graph'].includes(st.kind)) {
      // 第 10、11 章：画面里的东西和下面的按钮，都按坐标真的点
      const btn = (k) => page.evaluate((k) => { const e = document.querySelectorAll('#acts .act')[k]; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }, k);
      const choice = (v) => page.evaluate((v) => { const e = document.querySelector(`#acts .choice[data-v="${v}"]`); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }, v);
      let inside = true; const go = async (c) => { if (!c) { inside = false; return; } inside = inside && c.in; await tapAt(c.x, c.y); await page.waitForTimeout(170); };
      const far = (L, ask) => L.indexOf((ask === 'long' ? Math.max : Math.min)(...L));
      if (st.kind === 'len') { const L = sp.L, list = sp.mode === 'order' ? L.slice().sort((x, y) => (sp.desc ? y - x : x - y)).map((v) => L.indexOf(v)) : [sp.mode === 'gap' ? L.indexOf(sp.G) : far(L, sp.ask)]; for (const k of list) await go(await centre('rib', k)); }
      else if (st.kind === 'rope') { for (let k = 0; k < sp.L.length; k++) await go(await centre('obj', k)); await page.waitForTimeout(450); await go(await centre('obj', far(sp.L, sp.ask))); }
      else if (st.kind === 'units' || sp.mode === 'fill') { for (let q = 0; q < sp.ans; q++) await go(await btn(0)); await go(await btn(3)); await page.waitForTimeout(450); await go(await choice(sp.ans)); }
      else if (st.kind === 'match') { for (let k = 0; k < Math.min(sp.red, sp.blue); k++) await go(await centre('link', k)); await page.waitForTimeout(450); await go(await choice(sp.ans)); }
      else { if (sp.build) for (let k = 0; k < sp.pile.length; k++) await go(await centre('ico', k)); await page.waitForTimeout(450); await go(sp.pickK != null ? await centre('col', sp.pickK) : await choice(sp.ans)); }
      await page.waitForTimeout(150);
      note(st.kind, (await state()).done && inside, `站${i + 1} 第${ri + 1}题 ${sp.mode || sp.ask || ''} ${sp.show} 点完没过${inside ? '' : '，有的在窗口外'}`);
    } else if (['ruler', 'sense', 'scale', 'bal', 'heavy'].includes(st.kind)) {
      // 第 4、5 章：下面的按钮、选单位的按钮、天平上的包裹，都按坐标真的点
      const box = (sel) => page.evaluate((sel) => { const e = typeof sel === 'number' ? document.querySelectorAll('#acts .act')[sel] : document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }, sel);
      const choice = (v) => box(`#acts .choice[data-v="${v}"]`), n = await page.evaluate(() => document.querySelectorAll('#acts .act').length);
      let inside = true; const go = async (c) => { if (!c) { inside = false; return; } inside = inside && c.in; await tapAt(c.x, c.y); await page.waitForTimeout(170); };
      if (st.kind === 'sense') await go(await choice(sp.us.indexOf(sp.u)));
      else if (st.kind === 'heavy') { const c = await centre('hv', sp.key); if (c) { const hgt = await page.evaluate((k) => document.querySelector(`#world [data-act="hv"][data-k="${k}"]`).getBoundingClientRect().height, sp.key); c.y += hgt * 0.2; } await go(c); }   // 点在画出来的包裹上，不点它上面的空当
      else {
        if (st.kind === 'ruler') for (let q = Math.abs(sp.off); q > 0; q--) await go(await box(sp.off > 0 ? 0 : 1));
        else { const list = st.kind === 'scale' ? sp.adds : sp.ws; let left = sp.v; for (let k = 0; k < list.length; k++) while (left >= list[k]) { await go(await box(k)); left -= list[k]; } }
        await go(await box(n - 1));
        if (st.kind !== 'scale') { await page.waitForTimeout(450); await go(await choice(sp.ans)); }
      }
      await page.waitForTimeout(150);
      note(st.kind, (await state()).done && inside, `站${i + 1} 第${ri + 1}题 ${sp.show} 点完没过${inside ? '' : '，有的在窗口外'}`);
    } else if (['dial', 'split', 'cmp3', 'zoom', 'bond', 'bar', 'fam', 'arr', 'sent'].includes(st.kind)) {
      // 二年级：数字轮的箭头、牌子、格子、数轴上的段和点、拆法、加减号，都按坐标真的点
      const box = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }, sel);
      const choice = (v) => box(`#acts .choice[data-v="${v}"]`);
      let inside = true; const go = async (c) => { if (!c) { inside = false; return; } inside = inside && c.in; await tapAt(c.x, c.y); await page.waitForTimeout(170); };
      if (st.kind === 'dial') { const want = [Math.floor(sp.n / 100), Math.floor(sp.n / 10) % 10, sp.n % 10]; for (let k = 0; k < 3; k++) { const up = want[k] <= 5; for (let q = up ? want[k] : 10 - want[k]; q > 0; q--) await go(await centre(up ? 'up' : 'dn', k)); } await go(await box('#acts .act')); }
      else if (st.kind === 'split') { for (const v of sp.parts) await go(await centre('card', sp.cards.indexOf(v))); }
      else if (st.kind === 'cmp3') { const N = [String(sp.a), String(sp.b)]; if (st.phase === 'col') { await go(await centre('colp', [0, 1, 2].find((q) => N[0][q] !== N[1][q]))); await page.waitForTimeout(450); } await go(await centre('rowp', [sp.a, sp.b].indexOf(sp.ans))); }
      else if (st.kind === 'zoom') { let lo = 0, size = 1000; for (let q = 0; q < sp.depth - 1; q++) { const k = Math.floor((sp.n - lo) / (size / 10)); await go(await centre('seg', k)); lo += k * (size / 10); size /= 10; await page.waitForTimeout(450); } await go(await centre('dotp', Math.round((sp.n - lo) / (size / 10)))); }
      else if (st.kind === 'bond') { const W = sp.ways || sp.pairs.map((pair, k) => ({ ok: k === sp.good })), okK = W.map((w, k) => (w.ok ? k : -1)).filter((k) => k >= 0); for (const k of sp.two ? okK : okK.slice(0, 1)) await go(await centre('sp', k)); await page.waitForTimeout(450); await go(await choice(sp.ans)); }
      else if (st.kind === 'fam') { for (let k = 0; k < sp.tix.length; k++) if (sp.tix[k].ok) await go(await centre('fam', k)); }
      else if (st.kind === 'arr') { if (st.phase === 'count') for (let k = 0; k < sp.g; k++) await go(await centre('row', k)); await page.waitForTimeout(450); await go(await choice(sp.ans)); }
      else if (st.kind === 'sent') { await go(await centre('sen', sp.good)); await page.waitForTimeout(450); await go(await choice(sp.ans)); }
      else { if (st.phase === 'model') { await go(await centre('md', sp.good)); await page.waitForTimeout(470); } await go(await centre('opc', sp.op === '+' ? 0 : 1)); await page.waitForTimeout(450); await go(await choice(sp.ans)); }
      await page.waitForTimeout(150);
      note(st.kind, (await state()).done && inside, `站${i + 1} 第${ri + 1}题 ${sp.show} 点完没过${inside ? '' : '，有的在窗口外'}`);
    } else if (['col', 'colfix', 'regroup'].includes(st.kind)) {
      // 第 3 章：数字键、进位的小格子、答案的数字、方块的格子、下面的按钮，都按坐标真的点
      const box = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }, sel);
      const choice = (v) => box(`#acts .choice[data-v="${v}"]`), cur = () => page.evaluate(() => { const r = window.__game.state().P.r; return { c: r.c, pend: r.pend, done: !!r.done, exp: r.exp, n: r.n }; });
      let inside = true; const go = async (c) => { if (!c) { inside = false; return; } inside = inside && c.in; await tapAt(c.x, c.y); await page.waitForTimeout(170); };
      const D = [Math.floor(sp.ans / 100), Math.floor(sp.ans / 10) % 10, sp.ans % 10];
      if (st.kind === 'col') { for (let g = 0; g < 8; g++) { const q = await cur(); if (q.done || q.c < 0) break; if (q.pend >= 0) { await page.waitForTimeout(450); await go(await centre('cry', q.pend)); } else await go(await centre('key', q.exp[q.c])); } }
      else if (st.kind === 'colfix') { await go(await centre('ad', sp.k)); await page.waitForTimeout(450); await go(await centre('key', D[sp.k])); }
      else {
        if (sp.op === '+') { for (const k of [2, 1]) if ((await cur()).n[k] >= 10) { await go(await centre('rg', k)); await page.waitForTimeout(450); } }
        else { const A = [Math.floor(sp.a / 100), Math.floor(sp.a / 10) % 10, sp.a % 10], B = [Math.floor(sp.b / 100), Math.floor(sp.b / 10) % 10, sp.b % 10], bu = A[2] < B[2]; if (A[1] - bu < B[1]) { await go(await centre('rg', 0)); await page.waitForTimeout(450); } if (bu) { await go(await centre('rg', 1)); await page.waitForTimeout(450); } }
        await go(await box('#acts .act')); await page.waitForTimeout(450); await go(await choice(sp.ans));
      }
      await page.waitForTimeout(150);
      note(st.kind, (await state()).done && inside, `站${i + 1} 第${ri + 1}题 ${sp.show} 点完没过${inside ? '' : '，有的在窗口外'}`);
    } else if (['near', 'sym'].includes(st.kind) || (st.kind === 'hop' && sp.far)) {
      // 二年级下册第 8、9 章：大步小步的按钮、好了、圆圈里的符号、到站以后的选项，都按坐标真的点
      const box = (sel) => page.evaluate((sel) => { const e = typeof sel === 'number' ? document.querySelectorAll('#acts .act')[sel] : document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }, sel);
      const choice = (v) => box(`#acts .choice[data-v="${v}"]`);
      let inside = true; const go = async (c) => { if (!c) { inside = false; return; } inside = inside && c.in; await tapAt(c.x, c.y); await page.waitForTimeout(170); };
      if (st.kind === 'sym') await go(await centre('sym', sp.ans));
      else if (st.kind === 'near') { if (st.phase === 'move') { await go(await box(0)); for (let q = 0; q < sp.k; q++) await go(await box(1)); await go(await box(4)); } await page.waitForTimeout(450); await go(await choice(sp.ans)); }
      else { if (st.phase !== 'ask') { let d = sp.b - sp.a; while (d % 10) { await go(await box(sp.onesOnly ? 0 : 1)); d--; } while (d > 0) { await go(await box(0)); d -= 10; } await page.waitForTimeout(600); } await page.waitForTimeout(450); await go(await choice(sp.ans)); }
      await page.waitForTimeout(150);
      note(st.kind + (st.kind === 'hop' ? ' far' : ''), (await state()).done && inside, `站${i + 1} 第${ri + 1}题 ${sp.show} 点完没过${inside ? '' : '，有的在窗口外'}`);
    } else if (['purses', 'spend', 'cutbar', 'fpick', 'hook', 'mend'].includes(st.kind) || (['pair', 'order', 'ask'].includes(st.kind) && (sp.frac || sp.unit || sp.yn))) {
      // 二年级下册第 10、11 章：钱堆、自己的钱、纸条上的每一份、分数的牌子、下面的按钮和选项，都按坐标真的点
      const box = (sel) => page.evaluate((sel) => { const b = document.querySelectorAll('#acts .act'), e = typeof sel === 'number' ? b[sel < 0 ? b.length + sel : sel] : document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }, sel);
      const choice = (v) => box(`#acts .choice[data-v="${v}"]`), fv = (x) => (sp.frac ? Math.floor(x / 100) / (x % 100) : x);
      let inside = true; const go = async (c) => { if (!c) { inside = false; return; } inside = inside && c.in; await tapAt(c.x, c.y); await page.waitForTimeout(170); };
      if (st.kind === 'purses') await go(await centre('purse', sp.ans));
      else if (st.kind === 'fpick') await go(await centre('fp', sp.ans));
      else if (st.kind === 'spend') { let left = sp.price; for (const k of sp.mine.map((v, k) => k).sort((x, y) => sp.mine[y] - sp.mine[x])) if (sp.mine[k] <= left) { await go(await centre('mine', k)); left -= sp.mine[k]; } await go(await box(-1)); await page.waitForTimeout(450); await go(await choice(sp.ans)); }
      else if (st.kind === 'hook') { for (let k = 0; k < Math.abs(sp.to - sp.g); k++) await go(await box(sp.to > sp.g ? 0 : 1)); await go(await box(-1)); await page.waitForTimeout(450); await go(await choice(sp.ans)); }
      else if (st.kind === 'mend') {   // 切线：挪到那边的那一格，真的点上去
        for (let b = 0; b < sp.at.length; b++) { const to = (b + 1) * sp.m, v = sp.at[b]; if (v !== to) await go(await centre('mcell', to > v ? v : v - 1)); }
        await go(await box(-1)); await page.waitForTimeout(450); for (let k = 0; k < Math.floor(sp.v / 100); k++) await go(await centre('cell', k)); await go(await box(-1));
      }
      else if (st.kind === 'cutbar') {
        if (sp.rest) for (let k = sp.k; k < sp.d; k++) await go(await centre('cell', k));
        else { for (let k = 1; k < sp.v % 100; k++) await go(await box(0)); for (let k = 0; k < Math.floor(sp.v / 100); k++) await go(await centre('cell', k)); }
        await go(await box(-1)); if (sp.rest) { await page.waitForTimeout(450); await go(await choice(sp.ans)); }
      }
      else if (st.kind === 'pair') { const left = sp.nums.map((v, k) => k), fits = (x, y) => (sp.frac ? x % 100 === y % 100 && Math.floor(x / 100) + Math.floor(y / 100) === x % 100 : x + y === sp.sum); while (left.length) { const a = left.shift(), b = left.splice(left.findIndex((k) => fits(sp.nums[k], sp.nums[a])), 1)[0]; await go(await centre('pair', a)); await go(await centre('pair', b)); } }
      else if (st.kind === 'order') { for (const v of sp.nums.slice().sort((x, y) => (sp.desc ? fv(y) - fv(x) : fv(x) - fv(y)))) await go(await centre('ord', sp.nums.indexOf(v))); }
      else { await page.waitForTimeout(450); await go(await choice(sp.ans)); }
      await page.waitForTimeout(200);
      note(st.kind + (st.kind === 'ask' ? (sp.yn ? ' 够不够' : sp.frac ? ' 分数' : ' 钱') : ''), (await state()).done && inside, `站${i + 1} 第${ri + 1}题 ${sp.show} 点完没过${inside ? '' : '，有的在窗口外'}`);
    } else if (['span', 'tank', 'pour'].includes(st.kind)) {
      // 二年级下册第 12、13 章：拨钟的按钮、水箱的按钮、装水的东西、选项，都按坐标真的点
      const box = (sel) => page.evaluate((sel) => { const b = document.querySelectorAll('#acts .act'), e = typeof sel === 'number' ? b[sel < 0 ? b.length + sel : sel] : document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }, sel);
      const choice = (v) => box(`#acts .choice[data-v="${v}"]`);
      let inside = true; const go = async (c) => { if (!c) { inside = false; return; } inside = inside && c.in; await tapAt(c.x, c.y); await page.waitForTimeout(170); };
      if (st.kind === 'pour') {
        for (let k = 0; k < sp.caps.length; k++) for (let q = 0; q < sp.caps[k]; q++) await go(await centre('jar', k));
        await page.waitForTimeout(470); await go(sp.key != null ? await centre('jar', sp.key) : await choice(sp.ans));
      } else {
        let left = st.kind === 'span' ? sp.dur : Math.abs(sp.v - sp.from);
        for (let k = 0; k < sp.adds.length; k++) while (left >= sp.adds[k]) { await go(await box(k)); left -= sp.adds[k]; }
        await go(await box(-1));
        if (st.kind === 'span' || sp.mode !== 'to') { await page.waitForTimeout(470); await go(await choice(sp.ans)); }
      }
      await page.waitForTimeout(200);
      note(st.kind + ' ' + sp.mode, (await state()).done && inside, `站${i + 1} 第${ri + 1}题 ${sp.show} 点完没过${inside ? '' : '，有的在窗口外'}`);
    } else if (['gr2', 'sides', 'shp', 'nxt'].includes(st.kind)) {
      // 二年级下册第 14、15 章：图表的每一列、下面的按钮、图形的边和角、要点出来的图形、要摆的牌子、选项，都按坐标真的点
      const box = (sel) => page.evaluate((sel) => { const b = document.querySelectorAll('#acts .act'), e = typeof sel === 'number' ? b[sel < 0 ? b.length + sel : sel] : document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }, sel);
      const choice = (v) => box(`#acts .choice[data-v="${v}"]`);
      let inside = true; const go = async (c) => { if (!c) { inside = false; return; } inside = inside && c.in; await tapAt(c.x, c.y); await page.waitForTimeout(170); };
      if (st.kind === 'gr2') {
        if (sp.build) for (let k = 0; k < sp.st.length; k++) for (let q = 0; q < sp.st[k]; q++) await go(await centre('gcol', k));
        else if (sp.fix) { await go(await centre('gcol', sp.badK)); await go(await box(sp.shown[sp.badK] < sp.st[sp.badK] ? 0 : 1)); }
        if (sp.build || sp.fix) await go(await box(-1));
        if (!(sp.only || sp.fix)) { await page.waitForTimeout(470); await go(await choice(sp.ans)); }
      } else if (st.kind === 'sides') {
        const g = SH2[sp.sh], els = sp.mode === 'co' ? g.vs.map(() => ({})) : g.e; for (let k = 0; k < els.length; k++) if (!els[k].cv) await go(await centre('sd', k));
        await page.waitForTimeout(1000); await go(await choice(sp.ans));
      } else if (st.kind === 'shp') { for (let k = 0; k < sp.items.length; k++) if (sp.items[k].ok) await go(await centre('shp', k)); }
      else if (sp.mode === 'spot') await go(await centre('cell2', sp.wrong));
      else for (let q = sp.shown; q < sp.row.length; q++) { await go(await centre('bank', sp.bank.indexOf(sp.row[q]))); await page.waitForTimeout(320); }
      await page.waitForTimeout(200);
      note(st.kind + ' ' + (st.kind === 'gr2' ? sp.style + (sp.build ? ' build' : sp.fix ? ' fix' : '') : sp.mode || sp.rule), (await state()).done && inside, `站${i + 1} 第${ri + 1}题 ${sp.show} 点完没过${inside ? '' : '，有的在窗口外'}`);
    } else if (st.kind === 'count' && st.phase === 'load') {
      const c = await page.evaluate(() => { const g = document.querySelector('#world [data-act]'); const r = g.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      await tapAt(c.x, c.y); await page.waitForTimeout(200);
      note('count', ((await state()).aboard || 0) > (st.aboard || 0), `站${i + 1} 点乘客没上车`);
    }
  }
}
// 二年级的连点两下：点完哪一位、点完哪一段，画面换了，第二下落在新出来的东西上，不能算
for (const [id, kind, ri0] of [['2A1-4', 'cmp3'], ['2A1-5', 'zoom'], ['2A2-1', 'bond'], ['2A2-3', 'bar', 0]]) for (const gap of [80, 180, 300]) {
  await page.evaluate(([i, ri]) => { window.__game.startStation(i); const { P } = window.__game.state(); P.warm = false; P.next = null; P.lvl = 2; P.ri = ri; window.__game.nextRound(); }, [STATIONS.findIndex((x) => x.id === id), ri0 ?? 2]); await page.waitForTimeout(500);
  const { spec: sp, kind: now } = await state(), N = [String(sp.a), String(sp.b)]; if (now !== kind) { note('连点两下', false, `${id} 出来的是 ${now}，不是 ${kind}`); continue; }
  const c = kind === 'cmp3' ? await centre('colp', [0, 1, 2].find((q) => N[0][q] !== N[1][q])) : kind === 'zoom' ? await centre('seg', Math.floor(sp.n / 100)) : kind === 'bond' ? await centre('sp', sp.ways.findIndex((w) => w.ok)) : await centre('md', sp.good);
  // 带着一件事的题：挑完图，加号减号出在图的左右两边，第二下点在那里也不能算
  if (kind === 'bar') c.x -= 0.16 * (await page.evaluate((k) => document.querySelector(`#world [data-act="md"][data-k="${k}"]`).getBoundingClientRect().width, sp.good));
  const y = kind === 'cmp3' ? c.y - (await page.evaluate(() => document.querySelector('#world [data-act="colp"]').getBoundingClientRect().height)) / 4 : c.y;   // 一位的正中间是两个数中间的缝，往上挪到上面那个数上
  await tapAt(c.x, y); await page.waitForTimeout(gap); await tapAt(c.x, y); await page.waitForTimeout(60);
  const got = await page.evaluate(() => { const r = window.__game.state().P.r; return { kind: r.spec.kind, phase: r.phase, step: r.step, tries: r.tries, done: !!r.done }; });
  note('连点两下', got.kind === kind && !got.tries && !got.done && (kind === 'zoom' ? got.step === 1 : got.phase === (kind === 'cmp3' ? 'row' : kind === 'bar' ? 'op' : 'ans')), `${kind} 隔 ${gap} 毫秒 ${JSON.stringify(got)}`);
}
// 第 3 章的连点两下：换了一格、拆了一个、借了一个、按对了一位，第二下不能再算一次
for (const [id, ri, kind, act] of [['2A3-2', 0, 'regroup', 'rg'], ['2A3-5', 0, 'regroup', 'rg'], ['2A3-5', 1, 'col', 'bor'], ['2A3-1', 0, 'col', 'key'], ['2A3-3', 3, 'colfix', 'ad']]) for (const gap of [80, 180, 300]) {
  await page.evaluate(([i, ri]) => { window.__game.startStation(i); const { P } = window.__game.state(); P.warm = false; P.next = null; P.lvl = 2; P.ri = ri; window.__game.nextRound(); }, [STATIONS.findIndex((x) => x.id === id), ri]); await page.waitForTimeout(500);
  const { spec: sp, kind: now } = await state(); if (now !== kind) { note('连点两下', false, `${id} 出来的是 ${now}，不是 ${kind}`); continue; }
  const c = await centre(act, kind === 'colfix' ? sp.k : act === 'key' ? sp.ans % 10 : kind === 'col' ? 1 : sp.op === '+' ? 2 : 1);
  await tapAt(c.x, c.y); await page.waitForTimeout(gap); await tapAt(c.x, c.y); await page.waitForTimeout(60);
  const got = await page.evaluate(() => { const r = window.__game.state().P.r; return { kind: r.spec.kind, phase: r.phase, tries: r.tries, done: !!r.done, n: r.n, top: r.top, c: r.c }; });
  const once = kind === 'regroup' ? (sp.op === '+' ? got.n[2] === (sp.a % 10) + (sp.b % 10) - 10 : got.n[2] === (sp.a % 10) + 10) : act === 'key' ? got.c === 1 : kind === 'col' ? got.top[2] === (sp.a % 10) + 10 : got.phase === 'fix';
  note('连点两下', got.kind === kind && !got.tries && !got.done && once, `${kind} 隔 ${gap} 毫秒 ${JSON.stringify(got)}`);
}
// 页面上的答案按钮也真的点一下
for (const i of [13, 14, 16]) {
  await page.evaluate((i) => { window.__game.startStation(i); const { P } = window.__game.state(); P.lvl = 3; P.ri = 5; window.__game.nextRound(); }, i); await page.waitForTimeout(750);
  const st = await state(); if (st.kind !== 'pad') continue;
  for (const d of String(st.spec.ans)) { const c = await centre('key', d); await tapAt(c.x, c.y); await page.waitForTimeout(120); }
  const mid = await state(); const c = await centre('key', -2); await tapAt(c.x, c.y); await page.waitForTimeout(250);
  note('pad', mid.val === String(st.spec.ans) && (await state()).done, `站${i + 1} 按出来的是 ${mid.val}，要的是 ${st.spec.ans}`);
}
for (const i of [2, 5, 9, 10, 14, 22, 23].map((k) => STATIONS.findIndex((x) => x.id === V1_IDS[k]))) {   // 最早那一版的第 3、6、10……站：按 id 找，前面再加站也还是它们
  await page.evaluate((i) => { window.__game.startStation(i); const { P } = window.__game.state(); P.ri = 1; window.__game.nextRound(); }, i); await page.waitForTimeout(750);
  const b = await page.evaluate(() => { const e = [...document.querySelectorAll('#acts button')].find((x) => !x.disabled); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
  if (!b) continue; const before = JSON.stringify(await state()) + await page.evaluate(() => document.querySelector('#world').innerHTML.length + document.querySelector('#acts').innerHTML);
  await tapAt(b.x, b.y); await page.waitForTimeout(250);
  const after = JSON.stringify(await state()) + await page.evaluate(() => document.querySelector('#world').innerHTML.length + document.querySelector('#acts').innerHTML);
  note('下面的按钮', after !== before && b.in, `站${i + 1} 按钮点了没变化 ${Math.round(b.x)},${Math.round(b.y)}${b.in ? '' : ' 在窗口外'}`);
}
// 连点两下：前一下做完动手的一步，后一下不能算成答案；停一停再点，要算
for (const [id, ri, kind] of [['1B10-2', 0, 'rope'], ['1B10-3', 1, 'units'], ['1B11-2', 1, 'match'], ['1B17-2', 1, 'adj']]) for (const gap of [80, 180, 300]) {
  await page.evaluate(([i, ri]) => { window.__game.startStation(i); const { P } = window.__game.state(); P.lvl = 2; P.ri = ri; window.__game.nextRound(); }, [STATIONS.findIndex((x) => x.id === id), ri]); await page.waitForTimeout(500);
  const { spec: sp } = await state(), last = async () => (kind === 'rope' ? centre('obj', sp.L.length - 1) : page.evaluate(() => { const r = document.querySelector('#acts .act.go').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }));
  if (kind === 'rope') for (let k = 0; k < sp.L.length - 1; k++) { const c = await centre('obj', k); await tapAt(c.x, c.y); await page.waitForTimeout(120); }
  else await page.evaluate(([n, adj]) => { const b = (k) => document.querySelectorAll('#acts .act')[k].click(); for (let q = 0; q < (adj ? Math.floor(n / 10) : n); q++) b(0); if (adj) for (let q = 0; q < n % 10; q++) b(1); }, [kind === 'adj' ? sp.b : sp.ans, kind === 'adj']);
  const c = await last(); await tapAt(c.x, c.y); await page.waitForTimeout(gap); await tapAt(c.x, c.y); await page.waitForTimeout(60);
  const got = await page.evaluate(() => { const r = window.__game.state().P.r; return { kind: r.spec.kind, phase: r.phase, tries: r.tries, done: !!r.done }; }); let ok = got.kind === kind && got.phase === 'ask' && !got.tries && !got.done;
  if (ok) { await page.waitForTimeout(450); const a = kind === 'rope' ? await centre('obj', sp.L.indexOf((sp.ask === 'long' ? Math.max : Math.min)(...sp.L))) : await page.evaluate((v) => { const r = document.querySelector(`#acts .choice[data-v="${v}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sp.ans); await tapAt(a.x, a.y); await page.waitForTimeout(100); ok = (await state()).done; }
  note('连点两下', ok, `${kind} 隔 ${gap} 毫秒 ${JSON.stringify(got)}`);
}
// 第 4、5 章的连点两下：挪好、放好以后按“好了”，紧跟着的第二下落在新出来的答案上不能算；包裹点错了，紧跟着的第二下不再记一次错
for (const [id, ri, kind] of [['2A4-1', 0, 'ruler'], ['2A5-1', 0, 'bal'], ['2A5-3', 0, 'heavy']]) for (const gap of [80, 180, 300]) {
  await page.evaluate(([i, ri]) => { window.__game.startStation(i); const { P } = window.__game.state(); P.warm = false; P.next = null; P.lvl = 2; P.ri = ri; window.__game.nextRound(); }, [STATIONS.findIndex((x) => x.id === id), ri]); await page.waitForTimeout(500);
  const { spec: sp, kind: now } = await state(); if (now !== kind) { note('连点两下', false, `${id} 出来的是 ${now}，不是 ${kind}`); continue; }
  if (kind === 'heavy') {
    const k = (sp.key + 1) % sp.cs.length, c = await centre('hv', k), hgt = await page.evaluate((k) => document.querySelector(`#world [data-act="hv"][data-k="${k}"]`).getBoundingClientRect().height, k);
    await tapAt(c.x, c.y + hgt * 0.2); await page.waitForTimeout(gap); await tapAt(c.x, c.y + hgt * 0.2); await page.waitForTimeout(60);
    const got = await page.evaluate(() => { const r = window.__game.state().P.r; return { tries: r.tries, done: !!r.done }; });
    note('连点两下', got.tries === 1 && !got.done, `${kind} 隔 ${gap} 毫秒 ${JSON.stringify(got)}`); continue;
  }
  await page.evaluate(([kind, sp]) => { const b = (k) => document.querySelectorAll('#acts .act')[k].click(); if (kind === 'ruler') for (let q = Math.abs(sp.off); q > 0; q--) b(sp.off > 0 ? 0 : 1); else { let left = sp.v; sp.ws.forEach((w, k) => { while (left >= w) { b(k); left -= w; } }); } }, [kind, sp]);
  const c = await page.evaluate(() => { const r = document.querySelector('#acts .act.go').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await tapAt(c.x, c.y); await page.waitForTimeout(gap); await tapAt(c.x, c.y); await page.waitForTimeout(60);
  const got = await page.evaluate(() => { const r = window.__game.state().P.r; return { kind: r.spec.kind, phase: r.phase, tries: r.tries, done: !!r.done }; }); let ok = got.phase === 'ask' && !got.tries && !got.done;
  if (ok) { await page.waitForTimeout(450); const a = await page.evaluate((v) => { const r = document.querySelector(`#acts .choice[data-v="${v}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sp.ans); await tapAt(a.x, a.y); await page.waitForTimeout(100); ok = (await state()).done; }
  note('连点两下', ok, `${kind} 隔 ${gap} 毫秒 ${JSON.stringify(got)}`);
}
// 第 12、13 章的连点两下：拨好、加好以后按“好了”，紧跟着的第二下落在新出来的答案上不能算；倒完最后一杯，紧跟着的第二下不能算成“选这一样”
for (const [id, ri, kind] of [['2B12-2', 0, 'span'], ['2B13-3', 0, 'tank'], ['2B13-1', 0, 'pour']]) for (const gap of [80, 180, 300]) {
  await page.evaluate(([i, ri]) => { window.__game.startStation(i); const { P } = window.__game.state(); P.warm = false; P.next = null; P.lvl = 2; P.ri = ri; window.__game.nextRound(); }, [STATIONS.findIndex((x) => x.id === id), ri]); await page.waitForTimeout(500);
  const { spec: sp, kind: now } = await state(); if (now !== kind) { note('连点两下', false, `${id} 出来的是 ${now}，不是 ${kind}`); continue; }
  if (kind === 'pour') {
    await page.evaluate((sp) => { const tap = (k) => document.querySelector(`#world [data-act="jar"][data-k="${k}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })); sp.caps.forEach((c, k) => { for (let q = 0; q < c - (k === sp.key ? 1 : 0); q++) tap(k); }); }, sp);
    await page.waitForTimeout(120); const c = await centre('jar', sp.key);
    await tapAt(c.x, c.y); await page.waitForTimeout(gap); await tapAt(c.x, c.y); await page.waitForTimeout(60);
    const got = await page.evaluate(() => { const r = window.__game.state().P.r; return { phase: r.phase, tries: r.tries, done: !!r.done }; }); let ok = got.phase === 'pick' && !got.tries && !got.done;
    if (ok) { await page.waitForTimeout(470); await tapAt(c.x, c.y); await page.waitForTimeout(100); ok = (await state()).done; }
    note('连点两下', ok, `${kind} 隔 ${gap} 毫秒 ${JSON.stringify(got)}`); continue;
  }
  await page.evaluate(([kind, sp]) => { const b = (k) => document.querySelectorAll('#acts .act')[k].click(); let left = kind === 'span' ? sp.dur : Math.abs(sp.v - sp.from); sp.adds.forEach((w, k) => { while (left >= w) { b(k); left -= w; } }); }, [kind, sp]);
  const c = await page.evaluate(() => { const r = document.querySelector('#acts .act.go').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await tapAt(c.x, c.y); await page.waitForTimeout(gap); await tapAt(c.x, c.y); await page.waitForTimeout(60);
  const got = await page.evaluate(() => { const r = window.__game.state().P.r; return { kind: r.spec.kind, phase: r.phase, tries: r.tries, done: !!r.done }; }); let ok = got.phase === 'ask' && !got.tries && !got.done;
  if (ok) { await page.waitForTimeout(450); const a = await page.evaluate((v) => { const r = document.querySelector(`#acts .choice[data-v="${v}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sp.ans); await tapAt(a.x, a.y); await page.waitForTimeout(100); ok = (await state()).done; }
  note('连点两下', ok, `${kind} 隔 ${gap} 毫秒 ${JSON.stringify(got)}`);
}
// 第 14、15 章的连点两下：图表画好以后按“好了”，紧跟着的第二下落在新出来的答案上不能算；摆牌子连点两下，只摆上一张
for (const [id, ri, kind] of [['2B14-1', 0, 'gr2'], ['2B15-4', 0, 'nxt']]) for (const gap of [80, 180, 300]) {
  await page.evaluate(([i, ri]) => { window.__game.startStation(i); const { P } = window.__game.state(); P.warm = false; P.next = null; P.lvl = 2; P.ri = ri; window.__game.nextRound(); }, [STATIONS.findIndex((x) => x.id === id), ri]); await page.waitForTimeout(500);
  const { spec: sp, kind: now } = await state(); if (now !== kind) { note('连点两下', false, `${id} 出来的是 ${now}，不是 ${kind}`); continue; }
  if (kind === 'nxt') {
    const c = await centre('bank', sp.bank.indexOf(sp.row[sp.shown]));
    await tapAt(c.x, c.y); await page.waitForTimeout(gap); await tapAt(c.x, c.y); await page.waitForTimeout(60);
    const got = await page.evaluate(() => { const r = window.__game.state().P.r; return { fill: r.fill, tries: r.tries, done: !!r.done }; });
    note('连点两下', got.fill === 1 && !got.tries && !got.done, `${kind} 隔 ${gap} 毫秒 ${JSON.stringify(got)}`); continue;
  }
  await page.evaluate((sp) => { const tap = (k) => document.querySelector(`#world [data-act="gcol"][data-k="${k}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })); sp.st.forEach((n, k) => { for (let q = 0; q < n; q++) tap(k); }); }, sp);
  const c = await page.evaluate(() => { const r = document.querySelector('#acts .act.go').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await tapAt(c.x, c.y); await page.waitForTimeout(gap); await tapAt(c.x, c.y); await page.waitForTimeout(60);
  const got = await page.evaluate(() => { const r = window.__game.state().P.r; return { kind: r.spec.kind, phase: r.phase, tries: r.tries, done: !!r.done }; }); let ok = got.phase === 'ask' && !got.tries && !got.done;
  if (ok) { await page.waitForTimeout(450); const a = await page.evaluate((v) => { const r = document.querySelector(`#acts .choice[data-v="${v}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sp.ans); await tapAt(a.x, a.y); await page.waitForTimeout(100); ok = (await state()).done; }
  note('连点两下', ok, `${kind} 隔 ${gap} 毫秒 ${JSON.stringify(got)}`);
}
// 还没弄对就连点两下“好了”“发车”：只记一次错，不会马上跳到第二次的提示；停一停再按，才记第二次
for (const kind of ['ruler', 'scale', 'bal', 'unitsM', 'units', 'match', 'clock', 'pay', 'adj', 'build', 'alight', 'dial', 'regroup', 'span', 'tank', 'gr2', 'parts']) for (const gap of [80, 300]) {
  const found = await page.evaluate(([kind, ids]) => { for (const [i, n] of ids) for (let ri = 0; ri < n; ri++) { window.__game.startStation(i); const { P } = window.__game.state(); P.warm = false; P.next = null; P.lvl = 2; P.ri = ri; window.__game.nextRound(); const sp = window.__game.state().P.r.spec; if (sp.kind === kind.replace('M', '') && (sp.kind !== 'units' || !!sp.m === (kind === 'unitsM')) && (kind !== 'match' || sp.mode === 'fill') && (kind !== 'gr2' || sp.build)) return true; } return false; }, [kind, STATIONS.map((x, i) => [i, x.rounds]).filter(([i]) => { for (let q = 0; q < STATIONS[i].rounds; q++) if (STATIONS[i].gen(2, q, false).kind === kind.replace('M', '')) return true; return false; })]);
  if (!found) { note('没弄对时连点两下', false, `没有找到 ${kind}`); continue; }
  await page.waitForTimeout(500);
  const c = await page.evaluate(() => { const r = document.querySelector('#acts .act.go').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }), tries = () => page.evaluate(() => window.__game.state().P.r.tries);
  await tapAt(c.x, c.y); await page.waitForTimeout(gap); await tapAt(c.x, c.y); await page.waitForTimeout(60); const one = await tries();
  await page.waitForTimeout(460); await tapAt(c.x, c.y); await page.waitForTimeout(60); const two = await tries();
  note('没弄对时连点两下', one === 1 && two === 2, `${kind} 隔 ${gap} 毫秒：连点后记了 ${one} 次，再按一次后记了 ${two} 次`);
}
// 开题的按钮连点两下：第二下落在刚出来的一题上，不能算成答错；停一停再点，要点得动
for (const [name, sel] of [['再开一次', '#r-again'], ['现在复习', '#p-review'], ['再来一组', '#r-again']]) for (const id of name === '再开一次' ? ['1B10-4', '1B11-3', '1B13-4', '1B13-8', '1B17-2', '2A1-4', '2A3-3', '2A4-3'] : ['', '', '']) for (const gap of [80, 250]) {
  const i = STATIONS.findIndex((x) => x.id === id); if (id && i < 0) { note('开题的按钮连点两下', false, '没有这一站 ' + id); continue; }
  await page.evaluate(([name, i, ids]) => {
    const g = window.__game, { S } = g.state(), end = () => { const { P } = g.state(); P.ri = P.n; P.first = P.n; P.marks = Array(P.n).fill(true); g.nextRound(); };
    ids.forEach((id) => { S.st[id] = { plays: 1, first: 5, total: 6, lvl: 2, best: 2, rv: { first: 1, step: 0, due: 2, flag: false, last: null } }; });
    if (name === '再开一次') { g.startStation(i); end(); } else if (name === '再来一组') { g.startReview(); end(); } else { document.querySelector('#b-home').click(); document.querySelector('#h-parents').click(); document.querySelector('#p-review').scrollIntoView({ block: 'center' }); }
  }, [name, i, STATIONS.filter((x) => x.quick && !x.big).map((x) => x.id)]);
  await page.waitForTimeout(500);
  const c = await page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel), tries = () => page.evaluate(() => { const { P, screen } = window.__game.state(); return screen === 'play' && P && P.r ? P.r.tries : -1; });
  await tapAt(c.x, c.y); await page.waitForTimeout(gap); await tapAt(c.x, c.y); await page.waitForTimeout(80); const one = await tries();
  note('开题的按钮连点两下', one === 0, `${name} ${id} 隔 ${gap} 毫秒：记了 ${one} 次`);
  // 停一停，点一个错的：这一下要算
  const wrong = await page.evaluate(() => { const r = window.__game.state().P.r, sp = r.spec; return { tunnel: 'tun', fish: 'fish' }[sp.kind] ? [{ tunnel: 'tun', fish: 'fish' }[sp.kind], sp.opts.findIndex((v) => v !== sp.ans)] : null; });
  if (wrong && one === 0) { await page.waitForTimeout(460); const w = await centre(...wrong); await tapAt(w.x, w.y); await page.waitForTimeout(120); const two = await tries(); note('开题的按钮连点两下', two === 1, `${name} ${id} 停一停再点，记了 ${two} 次`); }
}
// 首页和线路图：换一段、打开线路图、点一个大站回首页、点站牌、关上线路图
{ await page.evaluate(() => document.querySelector('#b-home').click()); await page.waitForTimeout(500);
  const at = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; }, sel);
  const see = () => page.evaluate(() => ({ part: document.querySelector('.cnum').textContent, map: !document.querySelector('#hmap').hidden, go: document.querySelector('#h-go').dataset.i }));
  const step = async (sel, want, name) => { const b = await at(sel); if (!b) { note('首页和线路图', false, name + ' 找不到'); return; } await tapAt(b.x, b.y); await page.waitForTimeout(300); const now = await see(); note('首页和线路图', b.in && want(now), `${name} 点了以后 ${JSON.stringify(now)}${b.in ? '' : ' 在窗口外'}`); };
  const first = await see();
  await step('.pg.prev', (n) => +n.part === +first.part - 1, '左箭头'); await step('.pg.next', (n) => n.part === first.part, '右箭头');
  await step('#h-map', (n) => n.map, '线路图按钮'); await step('.mgrid .mc:nth-of-type(3)', (n) => !n.map && n.part === '3', '线路图上的第三段');   // 这一册的第三段：最后点的是哪一册，线路图就开在哪一册
  await step('.tiles .stn', (n) => n.go !== first.go, '站牌'); await step('#h-map', (n) => n.map, '线路图按钮'); await step('#m-close', (n) => !n.map, '关上线路图'); }
console.log(`${w}x${h}${touch ? ' 手指' : ' 鼠标'}`, JSON.stringify(Object.fromEntries(Object.entries(tally).map(([k, v]) => [k, `${v.ok}/${v.tried}` + (v.bad.length ? ' ' + v.bad.slice(0, 3).join('；') : '')]))), 'errors', errors);
await browser.close(); server.close();
