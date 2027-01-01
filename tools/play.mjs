// 本地检查：起一个小服务器，用无头浏览器逐站自动玩一遍，截图，报错。
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
import { handler } from '../serve.mjs';
import { fmt, STATIONS } from '../site/js/levels.js';
import { SH2 } from '../site/js/geo.js';
import { STR } from '../site/js/i18n.js';
const frV = (x) => Math.floor(x / 100) / (x % 100), frT = (x) => Math.floor(x / 100) + '/' + (x % 100);   // 分数记成“分子乘 100 加分母”
import { watchHits, printHits } from './hitwatch.mjs';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..', 'site');
const server = http.createServer(handler(root)).listen(0);
const port = server.address().port;
const browser = await pw.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
const mode = process.argv[2] || 'shots';
const errors = [];
const mk = async (vp, touch) => { const ctx = await browser.newContext({ viewport: vp, hasTouch: touch, deviceScaleFactor: 1 }); const page = await ctx.newPage(); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message)); await page.goto('http://localhost:' + port + '/'); await page.waitForTimeout(600); return page; };
const out = (n) => path.join(here, '..', 'shots', n + '.png');
fs.mkdirSync(path.join(here, '..', 'shots'), { recursive: true });
// 一次就答对的题，答对那一刻上面的话不该变：要是换成了前一步的话，说明换到下一步时没有记下现在问的是哪一句（game.js 里用 ask，不用 say）。
// 竖式不看：“满十了，点一下小格子”是做完了就该撤掉的提示
const watchAsk = (page) => page.evaluate(() => {
  const w = window.__ask = { seen: 0, back: [] }; let cur = null, prev = '', done = false;
  setInterval(() => {
    const { P, screen } = window.__game.state(), r = P && P.r, text = document.querySelector('#ptext').textContent;
    if (!r || screen !== 'play') { cur = null; return; }
    if (r !== cur) { cur = r; done = false; } else if (r.done && !done) { done = true; if (!r.tries && r.spec.kind !== 'col') { w.seen++; if (text !== prev) w.back.push(`${r.spec.kind} ${r.spec.show}：“${prev}”变成“${text}”`); } }
    prev = text;
  }, 20);
});
const tellAsk = async (page) => { const w = await page.evaluate(() => window.__ask); console.log(`一次答对的 ${w.seen} 题里，答对那一刻上面的话变了的 ${w.back.length} 题`, w.back.slice(0, 6)); };
// 自动答一题：按题型做对的操作
async function solve(page, wrongFirst) {
  const info = await page.evaluate(() => { const { P } = window.__game.state(); if (!P || !P.r) return null; const r = P.r; return { kind: r.spec.kind, spec: r.spec, phase: r.phase, done: r.done, ri: P.ri, n: P.n, now: r.now, put: r.put, d: r.d, lo: r.lo, size: r.size, step: r.step, c: r.c, exp: r.exp, rn: r.n, off: r.off, cur: r.cur, on: r.on, el: r.el, out: r.out, cnt: r.cnt, fill: r.fill }; });
  if (!info || info.done) return info;
  const sp = info.spec;
  const clickAct = async (sel) => { const h = await page.$(sel); if (h) await h.click({ force: true }); };
  const choose = async (v) => { const st = await page.evaluate((v) => { const b = document.querySelector(`#acts .choice[data-v="${v}"]`); if (!b) return 'missing'; if (b.disabled) return 'disabled'; b.click(); return 'ok'; }, v); if (st !== 'ok') console.log('  choose', v, st, info.kind, info.phase, JSON.stringify(sp.opts)); };
  if (info.kind === 'count') { if (info.phase === 'load') { const hs = await page.$$('#world [data-act]'); for (const h of hs) { await h.click({ force: true }).catch(() => {}); await page.waitForTimeout(30); } const left = await page.$$('#world [data-act]'); for (const h of left) await h.click({ force: true }).catch(() => {}); } else { if (wrongFirst) { const w = sp.opts.find((x) => x !== sp.ans); await choose(w); await page.waitForTimeout(100); } await choose(sp.ans); } }
  else if (info.kind === 'build') { const t = Math.floor(sp.n / 10), u = sp.n % 10; const bs = (await page.$$('#acts .act')).map((h) => ({ click: () => h.evaluate((b) => { if (!b.disabled) b.click(); }) })); if (wrongFirst) { await bs[4].click(); await page.waitForTimeout(100); } for (let k = 0; k < t; k++) await bs[0].click(); for (let k = 0; k < u; k++) await bs[1].click(); await bs[4].click(); }
  else if (info.kind === 'adj') { if (info.phase === 'move') { const bs = (await page.$$('#acts .act')).map((h) => ({ click: () => h.evaluate((b) => { if (!b.disabled) b.click(); }) })); if (wrongFirst) { await bs[4].click(); await page.waitForTimeout(100); } for (let k = 0; k < Math.floor(sp.b / 10); k++) await bs[0].click(); for (let k = 0; k < sp.b % 10; k++) await bs[1].click(); await bs[4].click(); } else { if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans); } }
  else if (info.kind === 'clock') {   // 拨钟：先按小时，再按半小时、五分钟，最后发车
    if (info.phase !== 'move') await choose(sp.ans);
    else {
      const press = (k) => page.evaluate((k) => { const b = document.querySelectorAll('#acts .act'); const e = b[k < 0 ? b.length + k : k]; if (e && !e.disabled) e.click(); }, k);
      if (wrongFirst) { await press(-1); await page.waitForTimeout(100); }
      let d = (sp.ans - info.now + 720) % 720; const h = Math.floor(d / 60); d %= 60;
      for (let k = 0; k < h; k++) { await press(0); await page.waitForTimeout(30); }
      if (d >= 30 && sp.type !== 'hour') { await press(1); d -= 30; }
      for (let k = 0; k < d / 5; k++) { await press(2); await page.waitForTimeout(30); }
      await press(-1);
    }
  }
  else if (info.kind === 'pay') {   // 付钱：从大到小把钱点上去，再按付钱
    if (info.phase !== 'move') await choose(sp.ans);
    else {
      const press = (k) => page.evaluate((k) => { const e = document.querySelectorAll('#acts .act')[k]; if (e && !e.disabled) e.click(); }, k);
      const coin = (k) => page.evaluate((k) => { const g = document.querySelector(`#world [data-act="coin"][data-k="${k}"]`); if (g) g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }, k);
      if (wrongFirst) { await press(1); await page.waitForTimeout(100); }
      for (let k = 0; k < (info.put || []).length; k++) await press(0);
      let left = sp.ans; const den = sp.den.slice().sort((x, y) => y - x);
      for (const v of den) while (left >= v) { await coin(sp.den.indexOf(v)); left -= v; await page.waitForTimeout(30); }
      await press(1);
    }
  }
  else if (info.kind === 'hop') {
    if (info.phase !== 'ask' && sp.onesOnly) {   // 0 到 10 的线路：只有小步。接着数、往回数：开 k 站再按好了
      const bs = (await page.$$('#acts .act')).map((h) => ({ click: () => h.evaluate((b) => { if (!b.disabled) b.click(); }) }));
      if (sp.steps && wrongFirst) { await bs[bs.length - 1].click(); await page.waitForTimeout(1200); }
      for (let d = Math.abs(sp.b - sp.a); d > 0; d--) { await bs[0].click(); await page.waitForTimeout(60); }
      if (sp.steps) await bs[bs.length - 1].click(); else if (sp.far) await page.waitForTimeout(950);
    }
    else if (info.phase !== 'ask') { let d = sp.b - sp.a; const bs = (await page.$$('#acts .act')).map((h) => ({ click: () => h.evaluate((b) => { if (!b.disabled) b.click(); }) })); while (d % 10) { await bs[1].click(); await page.waitForTimeout(60); d--; } while (d > 0) { await bs[0].click(); await page.waitForTimeout(60); d -= 10; } if (sp.far) await page.waitForTimeout(950); }
    if (sp.far) { if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans); }   // 凑成一百：到站以后再答一共开了多少站
  }
  else if (info.kind === 'near') {   // 先走一大步（100），再一小步一小步退回来，按好了，再答到了几号站
    if (info.phase === 'move') { const bs = (await page.$$('#acts .act')).map((h) => ({ click: () => h.evaluate((b) => { if (!b.disabled) b.click(); }) })); if (wrongFirst) { await bs[4].click(); await page.waitForTimeout(470); } await bs[0].click(); for (let k = 0; k < sp.k; k++) { await bs[1].click(); await page.waitForTimeout(40); } await bs[4].click(); await page.waitForTimeout(470); }
    if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans);
  }
  else if (info.kind === 'sym') { const tapS = (k) => page.evaluate((k) => { const g = document.querySelector(`#world [data-act="sym"][data-k="${k}"]`); if (g) g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }, k); if (wrongFirst) { await tapS((sp.ans + 1) % (sp.cmp ? 3 : 4)); await page.waitForTimeout(120); } await tapS(sp.ans); }
  else if (info.kind === 'compare') { const big = sp.x > sp.y ? 0 : 1; const k = sp.ask === 'more' ? big : 1 - big; if (wrongFirst) { await clickAct(`#world [data-act="pick"][data-k="${1 - k}"] rect[fill-opacity]`); await page.waitForTimeout(100); } await page.evaluate((k) => { const g = document.querySelector(`#world [data-act="pick"][data-k="${k}"]`); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }, k); }
  else if (info.kind === 'board') { if (info.phase === 'fill') await choose(10 - (sp.a % 10)); else if (info.phase === 'load') { for (let k = 0; k < 12; k++) { const ok = await page.evaluate(() => { const g = document.querySelector('#world [data-act="on"]'); if (!g) return false; g.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; }); if (!ok) break; } } else await choose(sp.ans); }
  else if (info.kind === 'alight') { if (info.phase === 'bell') { const bs = (await page.$$('#acts .act')).map((h) => ({ click: () => h.evaluate((b) => { if (!b.disabled) b.click(); }) })); for (let k = 0; k < sp.b; k++) await bs[0].click(); await bs[2].click(); } else await choose(sp.ans); }
  else if (info.kind === 'fact' || info.kind === 'ask') { if (wrongFirst) { const w = sp.opts.find((x) => x !== sp.ans); await choose(w); await page.waitForTimeout(100); } await choose(sp.ans); }
  else if (info.kind === 'three') { if (info.phase !== 'ask') { const g = sp.g; let pair = [0, 1]; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if ((g[i] + g[j]) % 10 === 0) pair = [i, j]; const order = [...pair, [0, 1, 2].find((x) => !pair.includes(x))]; for (const k of order) { await page.evaluate((k) => { const q = document.querySelector(`#world [data-act="grp"][data-k="${k}"]`); if (q) q.dispatchEvent(new MouseEvent('click', { bubbles: true })); }, k); await page.waitForTimeout(40); } } else await choose(sp.ans); }
  else {
    // 新玩法：都在画面里点。wrongFirst 时先点一个错的
    const tap = (act, k) => page.evaluate(([act, k]) => { const g = document.querySelector(`#world [data-act="${act}"][data-k="${k}"]`); if (!g) return false; g.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; }, [act, k]);
    if (info.kind === 'tunnel' || info.kind === 'fish' || info.kind === 'fix' || info.kind === 'chart') {
      const act = { tunnel: 'tun', fish: 'fish', fix: 'plank', chart: 'plank' }[info.kind];
      if (wrongFirst) { await tap(act, sp.opts.findIndex((x) => x !== sp.ans)); await page.waitForTimeout(120); }
      await tap(act, sp.opts.indexOf(sp.ans));
    } else if (info.kind === 'eq') {
      if (info.phase === 'count') { for (let k = 0; k < sp.g; k++) { await tap('box', k); await page.waitForTimeout(40); } } else { if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans); }
    } else if (info.kind === 'share') {
      if (info.phase === 'deal') { if (wrongFirst) { for (let k = 0; k < sp.n; k++) await tap('car', k < sp.n - 1 ? k % sp.g : (k + 1) % sp.g); await page.waitForTimeout(150); const st = await page.evaluate(() => window.__game.state().P.r.cars); const hi = st.indexOf(Math.max(...st)), lo = st.indexOf(Math.min(...st)); await tap('car', hi); await tap('car', lo); } else for (let k = 0; k < sp.n; k++) { await tap('car', k % sp.g); } } else { if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans); }
    } else if (info.kind === 'grp') {
      if (info.phase === 'call') { for (let k = 0; k < sp.ans; k++) { await page.evaluate(() => { const b = document.querySelector('#b-call'); if (b) b.click(); }); await page.waitForTimeout(60); } } else { if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans); }
    } else if (info.kind === 'make') {   // 拼图形：点能拼成上面图形的两块
      const want = sp.want.slice(), idx = []; sp.pcs.forEach((pc, k) => { const q = want.indexOf(pc.sh); if (q >= 0) { want.splice(q, 1); idx.push(k); } });
      if (wrongFirst) { const no = sp.pcs.findIndex((pc, k) => !idx.includes(k)); await tap('pc', idx[0]); await tap('pc', no); await page.waitForTimeout(150); }
      await tap('pc', idx[0]); await page.waitForTimeout(60); await tap('pc', idx[1]);
    } else if (info.kind === 'nth') {   // 第几个：点从前面（后面）数第 k 位
      const want = sp.from === 'f' ? sp.k - 1 : sp.n - sp.k;
      if (wrongFirst) { await tap('psn', (want + 1) % sp.n); await page.waitForTimeout(150); }
      await tap('psn', want);
    } else if (info.kind === 'parts') {   // 分坐红车蓝车：点第 a 位，按好了，再答蓝车坐了几位
      if (info.phase === 'split') { if (wrongFirst) { await tap('psg', sp.a % sp.n); await page.evaluate(() => document.querySelector('#acts .act').click()); await page.waitForTimeout(500); } await tap('psg', sp.a - 1); await page.evaluate(() => document.querySelector('#acts .act').click()); await page.waitForTimeout(200); }
      if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans);
    } else if (info.kind === 'figs') {
      if (wrongFirst) { await tap('fig', sp.items.findIndex((x) => !x.ok)); await page.waitForTimeout(120); }
      await tap('fig', sp.items.findIndex((x) => x.ok));
    } else if (info.kind === 'paint') {
      if (wrongFirst) { await page.evaluate(() => document.querySelector('#b-ok').click()); await page.waitForTimeout(120); }
      for (let k = 0; k < sp.need; k++) await tap('part', k);
      await page.evaluate(() => document.querySelector('#b-ok').click());
    } else if (info.kind === 'join') {
      if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans);
    } else if (info.kind === 'pad') {
      if (wrongFirst) { await tap('key', (sp.ans + 1) % 10); await tap('key', -2); await page.waitForTimeout(120); }
      for (const d of String(sp.ans)) await tap('key', d);
      await tap('key', -2);
    } else if (info.kind === 'order') {
      const ov = (x) => (sp.frac ? frV(x) : x), sorted = sp.nums.slice().sort((x, y) => (sp.desc ? ov(y) - ov(x) : ov(x) - ov(y)));
      if (wrongFirst) { await tap('ord', sp.nums.indexOf(sorted[sorted.length - 1])); await page.waitForTimeout(120); }
      for (const v of sorted) { await tap('ord', sp.nums.indexOf(v)); await page.waitForTimeout(60); }
    } else if (info.kind === 'ticket') {
      if (wrongFirst) { await tap('tick', sp.tix.findIndex((x) => !x.ok)); await page.waitForTimeout(120); }
      for (let k = 0; k < sp.tix.length; k++) if (sp.tix[k].ok) { await tap('tick', k); await page.waitForTimeout(60); }
    } else if (info.kind === 'len') {
      const L = sp.L;
      if (sp.mode === 'order') { const sorted = L.slice().sort((x, y) => (sp.desc ? y - x : x - y)); if (wrongFirst) { await tap('rib', L.indexOf(sorted[sorted.length - 1])); await page.waitForTimeout(120); } for (const v of sorted) { await tap('rib', L.indexOf(v)); await page.waitForTimeout(60); } }
      else { const k = sp.mode === 'gap' ? L.indexOf(sp.G) : L.indexOf((sp.ask === 'long' ? Math.max : Math.min)(...L)); if (wrongFirst) { await tap('rib', (k + 1) % L.length); await page.waitForTimeout(120); } await tap('rib', k); }
    } else if (info.kind === 'rope') {
      if (info.phase === 'measure') for (let k = 0; k < sp.L.length; k++) { await tap('obj', k); await page.waitForTimeout(60); }
      else { const k = sp.L.indexOf((sp.ask === 'long' ? Math.max : Math.min)(...sp.L)); if (wrongFirst) { await tap('obj', (k + 1) % sp.L.length); await page.waitForTimeout(120); } await tap('obj', k); }
    } else if (info.kind === 'units' || (info.kind === 'match' && sp.mode === 'fill')) {   // 下面的按钮：加一个、退回、重来、好了
      if (info.phase === 'move') { const bs = (k) => page.evaluate((k) => { const b = document.querySelectorAll('#acts .act')[k]; if (b && !b.disabled) b.click(); }, k); if (wrongFirst) { await bs(3); await page.waitForTimeout(120); } for (let k = 0; k < sp.ans; k++) { await bs(0); await page.waitForTimeout(40); } await bs(3); }
      else { if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans); }
    } else if (['ruler', 'scale', 'bal'].includes(info.kind)) {   // 第 4、5 章动手的三种：下面的按钮按到位，再按好了；到了问答就选答案
      const n = await page.evaluate(() => document.querySelectorAll('#acts .act').length), bs = (k) => page.evaluate((k) => { const b = document.querySelectorAll('#acts .act')[k]; if (b && !b.disabled) b.click(); }, k);
      if (info.phase === 'move') {
        if (wrongFirst) { await bs(n - 1); await page.waitForTimeout(120); }
        if (info.kind === 'ruler') for (let q = Math.abs(info.off); q > 0; q--) { await bs(info.off > 0 ? 0 : 1); await page.waitForTimeout(40); }
        else { const list = info.kind === 'scale' ? sp.adds : sp.ws; let left = sp.v - (info.kind === 'scale' ? info.cur : info.on.reduce((a, b) => a + b, 0)); for (let k = 0; k < list.length; k++) while (left >= list[k]) { await bs(k); left -= list[k]; await page.waitForTimeout(40); } }
        await bs(n - 1);
      } else { if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans); }
    } else if (info.kind === 'sense') {   // 选单位
      const k = sp.us.indexOf(sp.u); if (wrongFirst) { await choose(1 - k); await page.waitForTimeout(100); } await choose(k);
    } else if (info.kind === 'heavy') {   // 点重的（轻的）那个包裹
      if (wrongFirst) { await tap('hv', (sp.key + 1) % sp.cs.length); await page.waitForTimeout(500); } await tap('hv', sp.key);
    } else if (info.kind === 'match') {
      if (info.phase === 'move') for (let k = 0; k < Math.min(sp.red, sp.blue); k++) { await tap('link', k); await page.waitForTimeout(50); }
      else { if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans); }
    } else if (info.kind === 'graph') {
      if (info.phase === 'build') for (let k = 0; k < sp.pile.length; k++) { await tap('ico', k); await page.waitForTimeout(40); }
      else if (sp.pickK != null) { if (wrongFirst) { await tap('col', (sp.pickK + 1) % sp.c.length); await page.waitForTimeout(120); } await tap('col', sp.pickK); }
      else { if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans); }
    } else if (info.kind === 'dial') {   // 三个数字轮：每一格按“加一”拨到位，再按好了
      const ok = () => page.evaluate(() => { const b = document.querySelector('#acts .act'); if (b && !b.disabled) b.click(); });
      if (wrongFirst) { await ok(); await page.waitForTimeout(120); }
      const want = [Math.floor(sp.n / 100), Math.floor(sp.n / 10) % 10, sp.n % 10];
      for (let k = 0; k < 3; k++) for (let q = (want[k] - info.d[k] + 10) % 10; q > 0; q--) { await tap('up', k); await page.waitForTimeout(25); }
      await ok();
    } else if (info.kind === 'split') {   // 拆数：把几百、几十、几的牌子点上去
      const bad = sp.cards.map((v, k) => k).filter((k) => !sp.parts.includes(sp.cards[k]));
      if (wrongFirst) { for (let j = 0; j < sp.parts.length; j++) await tap('card', bad[j]); await page.waitForTimeout(120); }
      for (const v of sp.parts) { await tap('card', sp.cards.indexOf(v)); await page.waitForTimeout(40); }
    } else if (info.kind === 'cmp3') {   // 先点从哪一位分出大小，再点大的（小的）那个数
      const N = [String(sp.a), String(sp.b)], first = [0, 1, 2].find((i) => N[0][i] !== N[1][i]), row = [sp.a, sp.b].indexOf(sp.ans);
      if (info.phase === 'col') { if (wrongFirst) { await tap('colp', (first + 1) % 3); await page.waitForTimeout(120); } await tap('colp', first); await page.waitForTimeout(470); }
      if (wrongFirst) { await tap('rowp', 1 - row); await page.waitForTimeout(120); }
      await tap('rowp', row);
    } else if (info.kind === 'zoom') {   // 一层一层点这个数在的那一段，最后点它在的那个点
      let lo = info.lo, size = info.size;
      for (let st = info.step; st < sp.depth - 1; st++) { const k = Math.floor((sp.n - lo) / (size / 10)); if (wrongFirst && st === 0) { await tap('seg', (k + 1) % 10); await page.waitForTimeout(120); } await tap('seg', k); lo += k * (size / 10); size /= 10; await page.waitForTimeout(470); }   // 线刚放大的 0.45 秒里点了不算
      await tap('dotp', Math.round((sp.n - lo) / (size / 10)));
    } else if (info.kind === 'bond') {   // 先点对的拆法，再算
      // 新的出法 sp.ways：拆前面的、拆后面的都有，第三档两种对的都要点
      const W = sp.ways || sp.pairs.map((pair, k) => ({ pair, ok: k === sp.good })), okK = W.map((w, k) => (w.ok ? k : -1)).filter((k) => k >= 0);
      if (info.phase === 'split') { if (wrongFirst) { await tap('sp', W.findIndex((w) => !w.ok)); await page.waitForTimeout(120); } for (const k of sp.two ? okK : okK.slice(0, 1)) { await tap('sp', k); await page.waitForTimeout(120); } await page.waitForTimeout(350); }
      if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans);
    } else if (info.kind === 'arr') {   // 排好队的乘客：一排一排（一列一列）点着数，再选一共多少
      if (info.phase === 'count') { for (let k = 0; k < sp.g; k++) { await tap('row', k); await page.waitForTimeout(40); } } else { if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans); }
    } else if (info.kind === 'sent') {   // 小故事：先挑算式，再算
      if (info.phase === 'pick') { if (wrongFirst) { await tap('sen', (sp.good + 1) % 3); await page.waitForTimeout(120); } await tap('sen', sp.good); await page.waitForTimeout(470); }
      if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans);
    } else if (info.kind === 'fam') {   // 一张图能写出哪几道算式：对的都点
      if (wrongFirst) { await tap('fam', sp.tix.findIndex((x) => !x.ok)); await page.waitForTimeout(120); }
      for (let k = 0; k < sp.tix.length; k++) if (sp.tix[k].ok) { await tap('fam', k); await page.waitForTimeout(60); }
    } else if (info.kind === 'bar') {   // 先点加号还是减号，再算
      const k = sp.op === '+' ? 0 : 1;
      let ph = info.phase;
      if (ph === 'model') { if (wrongFirst) { await tap('md', 1 - sp.good); await page.waitForTimeout(120); } await tap('md', sp.good); await page.waitForTimeout(470); ph = 'op'; }   // 带着一件事的题：先挑画对的那张图
      if (ph === 'op') { if (wrongFirst) { await tap('opc', 1 - k); await page.waitForTimeout(120); } await tap('opc', k); await page.waitForTimeout(470); }
      if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans);
    } else if (info.kind === 'col') {   // 竖式：从个位起一位一位按数字；等着点进位的小格子，就点一下
      const cur = () => page.evaluate(() => { const r = window.__game.state().P.r; return { c: r.c, pend: r.pend, done: !!r.done, exp: r.exp }; });
      if (wrongFirst) { await tap('key', (info.exp[info.c] + 1) % 10); await page.waitForTimeout(120); }
      for (let g = 0; g < 8; g++) { const q = await cur(); if (q.done || q.c < 0) break; if (q.pend >= 0) { await page.waitForTimeout(470); await tap('cry', q.pend); } else await tap('key', q.exp[q.c]); await page.waitForTimeout(60); }
    } else if (info.kind === 'colfix') {   // 找错：先点算错的那一位，再按对的数字
      if (info.phase === 'find') { if (wrongFirst) { await tap('ad', (sp.k + 1) % 3); await page.waitForTimeout(120); } await tap('ad', sp.k); await page.waitForTimeout(470); }
      const d = [Math.floor(sp.ans / 100), Math.floor(sp.ans / 10) % 10, sp.ans % 10][sp.k];
      if (wrongFirst) { await tap('key', (d + 1) % 10); await page.waitForTimeout(120); } await tap('key', d);
    } else if (info.kind === 'regroup') {   // 方块：满十个的换掉（不够拿的拆开），按按钮，再回答
      if (info.phase === 'work') {
        const press = () => page.evaluate(() => { const b = document.querySelector('#acts .act'); if (b && !b.disabled) b.click(); });
        if (wrongFirst) { await press(); await page.waitForTimeout(120); }
        if (sp.op === '+') { for (const k of [2, 1]) { const n = await page.evaluate(() => window.__game.state().P.r.n); if (n[k] >= 10) { await tap('rg', k); await page.waitForTimeout(470); } } }
        else { const A = [Math.floor(sp.a / 100), Math.floor(sp.a / 10) % 10, sp.a % 10], B = [Math.floor(sp.b / 100), Math.floor(sp.b / 10) % 10, sp.b % 10], bu = A[2] < B[2]; if (A[1] - bu < B[1]) { await tap('rg', 0); await page.waitForTimeout(470); } if (bu) { await tap('rg', 1); await page.waitForTimeout(470); } }
        await press(); await page.waitForTimeout(470);
      }
      if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans);
    } else if (info.kind === 'pair') {
      const left = sp.nums.map((v, k) => k), fits = (x, y) => (sp.frac ? x % 100 === y % 100 && Math.floor(x / 100) + Math.floor(y / 100) === x % 100 : x + y === sp.sum);
      if (wrongFirst) { const i = 0, j = left.find((k) => k !== 0 && !fits(sp.nums[k], sp.nums[0])); if (j != null) { await tap('pair', i); await tap('pair', j); await page.waitForTimeout(120); } }
      while (left.length) { const i = left.shift(), jx = left.findIndex((k) => fits(sp.nums[k], sp.nums[i])), j = left.splice(jx, 1)[0]; await tap('pair', i); await page.waitForTimeout(40); await tap('pair', j); await page.waitForTimeout(60); }
    } else if (info.kind === 'purses' || info.kind === 'fpick') {   // 点最多的那堆钱、点涂对的那个图
      const act = info.kind === 'purses' ? 'purse' : 'fp', n = (sp.piles || sp.items).length;
      if (wrongFirst) { await tap(act, (sp.ans + 1) % n); await page.waitForTimeout(120); }
      await tap(act, sp.ans);
    } else if (info.kind === 'spend') {   // 自己的钱从大到小递过去，付得正好，按付钱，再答还剩多少
      const last = () => page.evaluate(() => { const b = document.querySelectorAll('#acts .act'); const e = b[b.length - 1]; if (e && !e.disabled) e.click(); });
      if (info.phase === 'move') {
        if (wrongFirst) { await last(); await page.waitForTimeout(470); }
        let left = sp.price; for (const k of sp.mine.map((v, k) => k).sort((x, y) => sp.mine[y] - sp.mine[x])) if (sp.mine[k] <= left) { await tap('mine', k); left -= sp.mine[k]; await page.waitForTimeout(30); }
        await last(); await page.waitForTimeout(470);
      }
      if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans);
    } else if (info.kind === 'hook') {   // 下面一列挂成牌子上那么多节，发车，再说一共多少位
      const press = (k) => page.evaluate((k) => { const b = document.querySelectorAll('#acts .act'); const e = b[k < 0 ? b.length + k : k]; if (e && !e.disabled) e.click(); }, k);
      if (info.phase === 'move') {
        if (wrongFirst) { await press(-1); await page.waitForTimeout(470); }
        const n = await page.evaluate(() => window.__game.state().P.r.n); for (let k = 0; k < Math.abs(sp.to - n); k++) { await press(sp.to > n ? 0 : 1); await page.waitForTimeout(30); }
        await press(-1); await page.waitForTimeout(470);
      } else { if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans); }
    } else if (info.kind === 'mend') {   // 从左到右把切线一格一格挪到对的地方，按好了；再涂，再按好了
      const press = () => page.evaluate(() => { const e = document.querySelector('#acts .act'); if (e && !e.disabled) e.click(); }), at = () => page.evaluate(() => window.__game.state().P.r.at);
      if (info.phase === 'move') {
        if (wrongFirst) { await press(); await page.waitForTimeout(470); }
        for (let b = 0; b < sp.at.length; b++) for (let g = 0; g < 4; g++) { const v = (await at())[b], to = (b + 1) * sp.m; if (v === to) break; await tap('mcell', to > v ? v : v - 1); await page.waitForTimeout(30); }
        await press(); await page.waitForTimeout(470);
      } else if (info.phase === 'ask') await choose(sp.ans);
      else { const on = await page.evaluate(() => window.__game.state().P.r.on); for (const k of on) await tap('cell', k); for (let k = 0; k < Math.floor(sp.v / 100); k++) { await tap('cell', k); await page.waitForTimeout(30); } await press(); }
    } else if (info.kind === 'cutbar') {   // 切成分母那么多份，涂上分子那么多份，按好了；“把剩下的涂满”再答后来涂的是几分之几
      const press = (k) => page.evaluate((k) => { const b = document.querySelectorAll('#acts .act'); const e = b[k < 0 ? b.length + k : k]; if (e && !e.disabled) e.click(); }, k);
      if (info.phase === 'move') {
        if (wrongFirst) { await press(-1); await page.waitForTimeout(470); }
        if (sp.rest) { for (let k = sp.k; k < sp.d; k++) { await tap('cell', k); await page.waitForTimeout(30); } }
        else { for (let k = info.d; k < sp.v % 100; k++) { await press(0); await page.waitForTimeout(30); } for (let k = 0; k < Math.floor(sp.v / 100); k++) { await tap('cell', k); await page.waitForTimeout(30); } }
        await press(-1); await page.waitForTimeout(470);
      }
      if (sp.rest || info.phase === 'ask') { if (wrongFirst && sp.rest) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans); }
    } else if (info.kind === 'span' || info.kind === 'tank') {   // 拨钟走过多久、水箱加水放水：下面的按钮按到位，再按好了；到了问答就选答案
      const press = (k) => page.evaluate((k) => { const b = document.querySelectorAll('#acts .act'); const e = b[k < 0 ? b.length + k : k]; if (e && !e.disabled) e.click(); }, k);
      if (info.phase === 'move') {
        if (wrongFirst) { await press(-1); await page.waitForTimeout(470); }
        let left = info.kind === 'span' ? sp.dur - info.el : Math.abs(sp.v - info.cur);
        for (let k = 0; k < sp.adds.length; k++) while (left >= sp.adds[k]) { await press(k); left -= sp.adds[k]; await page.waitForTimeout(30); }
        await press(-1); await page.waitForTimeout(470);
      }
      if (info.phase === 'ask' || info.kind === 'span' || sp.mode !== 'to') { if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans); }
    } else if (info.kind === 'pour') {   // 把水都倒出来，再点装得最多（最少）的那一样，或者选答案
      if (info.phase === 'move') { for (let k = 0; k < sp.caps.length; k++) for (let q = info.out[k]; q < sp.caps[k]; q++) { await tap('jar', k); await page.waitForTimeout(30); } await page.waitForTimeout(470); }
      if (sp.key != null) { if (wrongFirst) { await tap('jar', (sp.key + 1) % sp.caps.length); await page.waitForTimeout(470); } await tap('jar', sp.key); }
      else { if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans); }
    } else if (info.kind === 'gr2') {   // 图表：一列一列点到位（改错的那一题先点那一列，再按加减），按好了；到了问答就选答案
      const press = (k) => page.evaluate((k) => { const b = document.querySelectorAll('#acts .act'); const e = b[k < 0 ? b.length + k : k]; if (e && !e.disabled) e.click(); }, k);
      if (info.phase !== 'ask') {
        if (wrongFirst) { await press(-1); await page.waitForTimeout(470); }
        if (sp.build && info.cnt.some((v, k) => v > sp.st[k])) { await press(-2); info.cnt = sp.st.map(() => 0); }
        for (let k = 0; k < sp.st.length; k++) { let d = sp.st[k] - info.cnt[k]; if (!d) continue; if (sp.fix) { await tap('gcol', k); await page.waitForTimeout(30); } for (; d; d -= Math.sign(d)) { if (sp.fix) await press(d > 0 ? 0 : 1); else await tap('gcol', k); await page.waitForTimeout(30); } }
        await press(-1); await page.waitForTimeout(470);
      }
      if (info.phase === 'ask' || !(sp.only || sp.fix)) { if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans); }
    } else if (info.kind === 'sides') {   // 点每一条直的边（每一条边、每一个角），再选有几条
      if (info.phase === 'tap') { const g = SH2[sp.sh], els = sp.mode === 'co' ? g.vs.map(() => ({})) : g.e; if (wrongFirst) { const c = els.findIndex((e) => e.cv); if (c >= 0) { await tap('sd', c); await page.waitForTimeout(120); } } for (let k = 0; k < els.length; k++) if (!els[k].cv) { await tap('sd', k); await page.waitForTimeout(40); } await page.waitForTimeout(1000); }
      else if (info.phase === 'wait') await page.waitForTimeout(1000);
      if (wrongFirst) { await choose(sp.opts.find((x) => x !== sp.ans)); await page.waitForTimeout(100); } await choose(sp.ans);
    } else if (info.kind === 'shp') {   // 把对的都点出来
      if (wrongFirst) { await tap('shp', sp.items.findIndex((x) => !x.ok)); await page.waitForTimeout(120); }
      for (let k = 0; k < sp.items.length; k++) if (sp.items[k].ok) { await tap('shp', k); await page.waitForTimeout(60); }
    } else if (info.kind === 'nxt') {   // 接着摆：一张一张摆上去；找摆错的那一个
      if (sp.mode === 'spot') { if (wrongFirst) { await tap('cell2', (sp.wrong + 1) % sp.row.length); await page.waitForTimeout(120); } await tap('cell2', sp.wrong); }
      else { if (wrongFirst) { await tap('bank', sp.bank.findIndex((v) => v !== sp.row[sp.shown + info.fill])); await page.waitForTimeout(480); } for (let i = sp.shown + info.fill; i < sp.row.length; i++) { await tap('bank', sp.bank.indexOf(sp.row[i])); await page.waitForTimeout(480); } }
    }
  }
  return info;
}
if (mode === 'games') {
  // 六种新玩法各截两张：刚出题、答对之后；再各截一张答错两次后的提示
  const page = await mk({ width: 1280, height: 800 }, false);
  for (let k = 0; k < +(process.argv[3] || 0); k++) { await page.click('#b-skin'); await page.waitForTimeout(250); }
  const where = { fix: [0, 2], fish: [0, 3], ticket: [1, 1], tunnel: [2, 3], order: [3, 1], pair: [7, 0], fishcard: [5, 4], ticketsub: [6, 4], tunnel3: [11, 4] };
  for (const [nm, [st, ri]] of Object.entries(where)) {
    await page.evaluate(([st, ri]) => { window.__game.startStation(st); const { P } = window.__game.state(); P.warm = false; P.n = P.st.rounds; P.ri = ri; window.__game.nextRound(); }, [st, ri]);
    await page.waitForTimeout(900); await page.screenshot({ path: out('g-' + nm + '-1') });
    await solve(page, true); await page.waitForTimeout(500); await page.screenshot({ path: out('g-' + nm + '-2') });
  }
  for (const [nm, [st, ri]] of Object.entries({ fix: [0, 2], tunnel: [2, 3], pair: [7, 0] })) {
    await page.evaluate(([st, ri]) => { window.__game.startStation(st); const { P } = window.__game.state(); P.warm = false; P.n = P.st.rounds; P.ri = ri; window.__game.nextRound(); }, [st, ri]);
    await page.waitForTimeout(700);
    await page.evaluate(() => { const { P } = window.__game.state(); const sp = P.r.spec; const act = { tunnel: 'tun', fix: 'plank', pair: 'pair' }[sp.kind]; const tap = (k) => document.querySelector(`#world [data-act="${act}"][data-k="${k}"]`)?.dispatchEvent(new MouseEvent('click', { bubbles: true })); if (sp.kind === 'pair') { for (let rep = 0; rep < 2; rep++) { const j = sp.nums.findIndex((v, k) => k !== 0 && v + sp.nums[0] !== sp.sum); tap(0); tap(j); } } else sp.opts.forEach((v, k) => { if (v !== sp.ans) tap(k); }); });
    await page.waitForTimeout(500); await page.screenshot({ path: out('g-' + nm + '-hint') });
  }
}
if (mode === 'shots') {
  const page = await mk({ width: 1280, height: 800 }, false);
  await page.screenshot({ path: out('home') });
  const from = +(process.argv[4] || 0), to = +(process.argv[5] || 52);
  for (let i = from; i < to; i++) {
    await page.evaluate((i) => window.__game.startStation(i), i);
    await page.waitForTimeout(900);
    if (i >= 2 && i !== 4 && i !== 12) { await solve(page, false); await page.waitForTimeout(2300); }
    await page.screenshot({ path: out('s' + (i + 1) + 'a') });
    // 做到这一题的中间状态再截一张
    const info = await solve(page, false); await page.waitForTimeout(500);
    await page.screenshot({ path: out('s' + (i + 1) + 'b') });
    console.log(i + 1, info && info.kind, JSON.stringify(info && info.spec.show));
  }
} else if (mode === 'full') {
  const page = await mk({ width: 1024, height: 768 }, true);
  if (process.argv[3] === 'en') { await page.click('#b-lang'); await page.waitForTimeout(1500); }
  const from = +(process.argv[4] || 0), to = +(process.argv[5] || 52);
  await watchAsk(page);
  for (let i = from; i < to; i++) {
    await page.evaluate((i) => window.__game.startStation(i), i);
    await page.waitForTimeout(700);
    let guard = 0, kinds = new Set();
    while (guard++ < 80) {
      const scr = await page.evaluate(() => window.__game.state().screen);
      if (scr === 'result') break;
      const info = await solve(page, guard % 5 === 0);
      if (info) kinds.add(info.kind);
      await page.waitForTimeout(info && info.done ? 400 : 250);
    }
    const res = await page.evaluate(() => { const { S, screen } = window.__game.state(); return { screen, stars: S.stars, at: S.at }; });
    console.log('station', i + 1, [...kinds].join(','), JSON.stringify(res), 'steps', guard);
    if (i === 0) await page.screenshot({ path: out('result') });
  }
  await tellAsk(page);
  console.log('voice', await page.evaluate(() => ({ clips: window.__game.clipCount(), missing: window.__game.voiceMissing })));
  await page.evaluate(() => { document.querySelector('#r-home').click(); }); await page.waitForTimeout(300);
  await page.screenshot({ path: out('home-after') });
  await page.click('#h-parents'); await page.waitForTimeout(200); await page.screenshot({ path: out('parents') });
  await page.click('#p-close'); await page.click('#h-garage'); await page.waitForTimeout(200); await page.screenshot({ path: out('garage') });
}
if (mode === 'kids') {   // 两种孩子：每题都先错好几次的，和每题都想很久的。看会不会卡住、错题本记得对不对
  // 用法：node tools/play.mjs kids [从第几站] [到第几站]　　SLOW=3000 是想很久的孩子（不故意选错）；KLANG=en 用英文玩
  // VP=844x390 换窗口大小；HIT=1 一边玩一边量能点的范围（见 hitwatch.mjs）；LVL=2 一直出第二档的题（先挑图的题只在第二档出）
  const [vw, vh] = (process.env.VP || '1024x768').split('x').map(Number), page = await mk({ width: vw, height: vh }, true);
  if (process.env.HIT) await watchHits(page);
  const from = +(process.argv[3] || 36) - 1, to = +(process.argv[4] || STATIONS.length), slow = +(process.env.SLOW || 0), pin = +(process.env.LVL || 0);
  if (process.env.KLANG === 'en') { await page.evaluate(() => document.querySelector('#b-lang').click()); await page.waitForTimeout(400); }   // KLANG=en：用英文玩
  // 答对后旧提示要撤掉：在页面里每 20 毫秒看一眼上面的题目条。答错那一下换上去的话记作提示；到答对的那一刻，上面要是还是那句提示，就记下来
  await page.evaluate(() => {
    const w = window.__calm = { seen: 0, stale: [], talk: 0 }; let cur = null, tries = 0, prev = '', hint = null, done = false;
    setInterval(() => {
      const { P, screen } = window.__game.state(), r = P && P.r, text = document.querySelector('#ptext').textContent;
      if (!r || screen !== 'play') { cur = null; return; }
      if (r !== cur) { cur = r; tries = r.tries; hint = null; done = false; prev = text; }
      if (r.tries > tries) { tries = r.tries; if (text !== prev) hint = text; }
      if (r.done && !done) { done = true; if (hint) { w.seen++; if (text === hint) w.stale.push(`${r.spec.kind} ${r.spec.show}：${text}`); if (window.__game.talking()) w.talk++; } }
      prev = text;
    }, 20);
  });
  const st = () => page.evaluate(() => { const { P, S, screen } = window.__game.state(); const r = P && P.r; return r && screen !== 'result' ? { kind: r.spec.kind, spec: r.spec, phase: r.phase || '', done: !!r.done, reveal: !!r.reveal, total: r.total, i: P.i, src: r.src != null ? r.src : P.i, ri: P.ri, lvl: P.lvl, now: Date.now(), mist: S.mist, clk: r.now, d: r.d, c: r.c, lang: S.lang } : null; });
  const tapW = (act, k) => page.evaluate(([act, k]) => { const g = document.querySelector(`#world [data-act="${act}"][data-k="${k}"]`); if (g) g.dispatchEvent(new MouseEvent('click', { bubbles: true })); return !!g; }, [act, k]);
  const btn = (k) => page.evaluate((k) => { const b = document.querySelectorAll('#acts .act')[k]; if (b && !b.disabled) b.click(); }, k);
  const pickBtn = (v) => page.evaluate((v) => { const b = document.querySelector(`#acts .choice[data-v="${v}"]`); if (b && !b.disabled) { b.click(); return true; } return false; }, v);
  const tally = {}, bad = [], lvls = [];
  const note = (k, ok, why) => { const t = tally[k] ||= [0, 0]; t[1]++; if (ok) t[0]++; else bad.push(why); };
  for (let i = from; i < to; i++) {
    await page.evaluate((i) => window.__game.startStation(i), i); await page.waitForTimeout(600);
    const seen = new Set(); let guard = 0, stuck = 0, lastKey = '';
    while (guard++ < 140) {
      if (pin) await page.evaluate((l) => { const { P } = window.__game.state(); if (P) P.lvl = l; }, pin);   // LVL=2：答错了也不降档，下一题还出这一档
      const s = await st(); if (!s) break;
      if (s.done) { await page.waitForTimeout(350); continue; }
      const sp = s.spec, key = `${s.ri}:${s.kind}:${s.phase}`, where = `第 ${i + 1} 站 第 ${s.ri + 1} 题 ${s.kind}${s.phase ? '/' + s.phase : ''} ${sp.show}`;
      if (key === lastKey) { if (++stuck > 14) { bad.push(where + ' 卡住了'); break; } } else { stuck = 0; lastKey = key; }
      if (slow) { if (!seen.has(key)) { seen.add(key); await page.waitForTimeout(slow); } }
      else if (!seen.has(key)) {
        seen.add(key); const wrong = []; let logs = true;
        const one = { tunnel: 'tun', fish: 'fish', fix: 'plank', chart: 'plank' }[s.kind], L = (v) => (sp.yn ? STR[s.lang][v ? 'ynYes' : 'ynNo'] : sp.frac ? frT(v) : sp.unit === 'so' ? ({ zh: ['正方体', '长方体', '圆柱', '圆锥', '球'], en: ['cube', 'cuboid', 'cylinder', 'cone', 'sphere'] })[s.lang][v] : sp.unit ? fmt(v, sp.unit) : v);   // 带单位的题，错题本记的是“3:30”“25 元”这样的字
        const last = () => page.evaluate(() => document.querySelectorAll('#acts .act').length - 1);   // “好了”“发车”隔 0.45 秒才再算一次，所以下面按它的地方都停 470 毫秒
        if (one) { for (let k = 0; k < sp.opts.length; k++) if (sp.opts[k] !== sp.ans) { await tapW(one, k); wrong.push(L(sp.opts[k])); await page.waitForTimeout(60); } }
        else if (s.kind === 'pad') { for (let q = 1; q <= 3; q++) { const w = (sp.ans + q) % 100; for (const d of String(w)) await tapW('key', d); await tapW('key', -2); wrong.push(L(w)); await page.waitForTimeout(60); } }
        else if (s.kind === 'clock' && s.phase === 'move') { for (let q = 0; q < 3; q++) { await btn(await last()); wrong.push(fmt(s.clk, 'time')); await page.waitForTimeout(470); } }
        else if (s.kind === 'pay' && s.phase === 'move') { for (let q = 0; q < 3; q++) { await btn(1); wrong.push(fmt((sp.laid || []).reduce((x, y) => x + y, 0), sp.unit)); await page.waitForTimeout(470); } }   // 台子上本来就有钱的，记的是台子上一共有多少
        else if (s.kind === 'compare') { const big = sp.x > sp.y ? 0 : 1, k = sp.ask === 'more' ? 1 - big : big; for (let q = 0; q < 3; q++) { await tapW('pick', k); wrong.push([sp.x, sp.y][k]); await page.waitForTimeout(60); } }
        else if (s.kind === 'ticket') { for (let k = 0; k < sp.tix.length; k++) if (!sp.tix[k].ok) { await tapW('tick', k); wrong.push(null); await page.waitForTimeout(60); } logs = false; }
        else if (s.kind === 'order') { const ov = sp.nums.map((x) => (sp.frac ? frV(x) : x)), far = sp.nums[ov.indexOf(sp.desc ? Math.min(...ov) : Math.max(...ov))]; for (let q = 0; q < 3; q++) { await tapW('ord', sp.nums.indexOf(far)); wrong.push(null); await page.waitForTimeout(60); } logs = false; }
        else if (s.kind === 'build') { for (let q = 0; q < 3; q++) { await btn(await last()); wrong.push(0); await page.waitForTimeout(470); } }
        else if (s.kind === 'make') { const want = sp.want.slice(), idx = []; sp.pcs.forEach((pc, k) => { const q = want.indexOf(pc.sh); if (q >= 0) { want.splice(q, 1); idx.push(k); } }); const no = sp.pcs.map((pc, k) => k).filter((k) => !idx.includes(k)); for (const k of no) { await tapW('pc', idx[0]); await tapW('pc', k); wrong.push(sp.pcs[idx[0]].sh + '+' + sp.pcs[k].sh); await page.waitForTimeout(120); } }
        else if (s.kind === 'nth') { const want = sp.from === 'f' ? sp.k - 1 : sp.n - sp.k; for (const k of [(want + 1) % sp.n, (want + 2) % sp.n]) { await tapW('psn', k); wrong.push((sp.from === 'f' ? k : sp.n - 1 - k) + 1); await page.waitForTimeout(120); } }
        else if (s.kind === 'parts' && s.phase === 'split') { for (let q = 0; q < 3; q++) { await btn(0); wrong.push(0); await page.waitForTimeout(470); } }   // 一位没点就按好了
        else if (s.kind === 'hop' && sp.steps) { for (let q = 0; q < 3; q++) { await btn(await last()); wrong.push(sp.a); await page.waitForTimeout(1200); } }   // 一站没开就按好了
        else if (s.kind === 'adj' && s.phase === 'move') { for (let q = 0; q < 3; q++) { await btn(await last()); wrong.push(sp.a); await page.waitForTimeout(470); } }
        else if (s.kind === 'near' && s.phase === 'move') { for (let q = 0; q < 3; q++) { await btn(await last()); wrong.push((sp.op === '+' ? '+' : '−') + 0); await page.waitForTimeout(470); } }   // 一步没走就按好了
        else if (s.kind === 'sym') { const S = sp.cmp ? ['>', '<', '='] : ['+', '−', '×', '÷']; for (let k = 0; k < S.length; k++) if (k !== sp.ans) { await tapW('sym', k); wrong.push(S[k]); await page.waitForTimeout(60); } }
        else if (s.kind === 'purses') { for (let k = 0; k < sp.piles.length; k++) if (k !== sp.ans) { await tapW('purse', k); wrong.push(fmt(sp.vals[k], sp.unit)); await page.waitForTimeout(60); } }
        else if (s.kind === 'fpick') { for (let k = 0; k < sp.items.length; k++) if (k !== sp.ans) { await tapW('fp', k); wrong.push(frT(sp.items[k].v) + (sp.items[k].uneven ? '≠' : '')); await page.waitForTimeout(60); } }
        else if (s.kind === 'spend' && s.phase === 'move') { for (let q = 0; q < 3; q++) { await btn(await last()); wrong.push(fmt(0, sp.unit)); await page.waitForTimeout(470); } }   // 一个钱都没递就按付钱
        else if (s.kind === 'hook' && s.phase === 'move') { for (let q = 0; q < 3; q++) { await btn(await last()); wrong.push(sp.g + ' × ' + sp.k); await page.waitForTimeout(470); } }   // 一节没挂就发车
        else if (s.kind === 'mend' && (s.phase === 'move' || s.phase === 'paint')) { await page.waitForTimeout(470); for (let q = 0; q < 3; q++) { await btn(0); wrong.push(s.phase === 'move' ? frT(sp.v) + '≠' : '0/' + (sp.v % 100)); await page.waitForTimeout(470); } }   // 切线没挪、没涂就按好了
        else if (s.kind === 'cutbar' && s.phase === 'move') { for (let q = 0; q < 3; q++) { await btn(await last()); wrong.push('0/' + s.d); await page.waitForTimeout(470); } }   // 没切没涂就按好了
        else if (s.kind === 'alight' && s.phase === 'bell') { for (let q = 0; q < 3; q++) { await btn(2); wrong.push(null); await page.waitForTimeout(470); } logs = false; }
        else if (s.kind === 'len') { const Ls = sp.L, want = sp.mode === 'gap' ? Ls.indexOf(sp.G) : sp.mode === 'order' ? Ls.indexOf((sp.desc ? Math.max : Math.min)(...Ls)) : Ls.indexOf((sp.ask === 'long' ? Math.max : Math.min)(...Ls)); for (let k = 0; k < Ls.length; k++) if (k !== want) { await tapW('rib', k); wrong.push(null); await page.waitForTimeout(60); } logs = false; }
        else if (s.kind === 'rope' && s.phase === 'ask') { await page.waitForTimeout(450); const want = sp.L.indexOf((sp.ask === 'long' ? Math.max : Math.min)(...sp.L)); for (let q = 0; q < 2; q++) { await tapW('obj', (want + 1) % sp.L.length); wrong.push(null); await page.waitForTimeout(60); } logs = false; }
        else if ((s.kind === 'units' || (s.kind === 'match' && sp.mode === 'fill')) && s.phase === 'move') { for (let q = 0; q < 3; q++) { await btn(await last()); wrong.push(0); await page.waitForTimeout(470); } }   // 一个都没加就按好了
        else if (s.kind === 'graph' && s.phase === 'ask' && sp.pickK != null) { for (let k = 0; k < sp.c.length; k++) if (k !== sp.pickK) { await tapW('col', k); wrong.push(null); await page.waitForTimeout(60); } logs = false; }
        else if (s.kind === 'dial') { for (let q = 0; q < 3; q++) { await btn(0); wrong.push(0); await page.waitForTimeout(470); } }   // 一格都没拨就按好了
        else if (s.kind === 'split') { const no = sp.cards.map((v, k) => k).filter((k) => !sp.parts.includes(sp.cards[k])).slice(0, sp.parts.length); for (let q = 0; q < 2; q++) { for (const k of no) await tapW('card', k); wrong.push(no.map((k) => sp.cards[k]).join(' + ')); await page.waitForTimeout(60); } }
        else if (s.kind === 'cmp3' && s.phase === 'col') { const N = [String(sp.a), String(sp.b)], first = [0, 1, 2].find((q) => N[0][q] !== N[1][q]); for (let k = 0; k < 3; k++) if (k !== first) { await tapW('colp', k); wrong.push(null); await page.waitForTimeout(60); } logs = false; }
        else if (s.kind === 'cmp3') { const k = 1 - [sp.a, sp.b].indexOf(sp.ans); for (let q = 0; q < 2; q++) { await tapW('rowp', k); wrong.push([sp.a, sp.b][k]); await page.waitForTimeout(60); } }
        else if (s.kind === 'zoom') { const k = (Math.floor(sp.n / 100) + 1) % 10; for (let q = 0; q < 2; q++) { await tapW('seg', k); wrong.push(`${k * 100}–${(k + 1) * 100}`); await page.waitForTimeout(60); } }
        else if (s.kind === 'bond' && s.phase === 'split') { const W = sp.ways || sp.pairs.map((pair, k) => ({ pair, ok: k === sp.good })); for (let k = 0; k < W.length; k++) if (!W[k].ok) { await tapW('sp', k); wrong.push(W[k].pair.join(' , ')); await page.waitForTimeout(60); } }
        else if (s.kind === 'bar' && s.phase === 'model') { await tapW('md', 1 - sp.good); wrong.push(sp.op === '+' ? '−' : '+'); await page.waitForTimeout(60); }
        else if (s.kind === 'fam') { for (let k = 0; k < sp.tix.length; k++) if (!sp.tix[k].ok) { await tapW('fam', k); wrong.push(sp.tix[k].label.replace(/ /g, '')); await page.waitForTimeout(60); } }
        else if (s.kind === 'sent' && s.phase === 'pick') { for (let k = 0; k < 3; k++) if (k !== sp.good) { await tapW('sen', k); wrong.push(sp.sen[k].replace(/ /g, '')); await page.waitForTimeout(60); } }
        else if (s.kind === 'bar' && s.phase === 'op') { const k = sp.op === '+' ? 1 : 0; await tapW('opc', k); wrong.push(k ? '−' : '+'); await page.waitForTimeout(60); }
        else if (s.kind === 'col') { const lab = (s.lang === 'zh' ? ['百', '十', '个'] : ['100s', '10s', '1s'])[2], d = sp.ans % 10; for (let q = 1; q <= 3; q++) { await tapW('key', (d + q) % 10); wrong.push(`${lab} ${(d + q) % 10}`); await page.waitForTimeout(60); } }   // 个位连错三次：游戏替孩子写上
        else if (s.kind === 'colfix' && s.phase === 'find') { const lab = s.lang === 'zh' ? ['百', '十', '个'] : ['100s', '10s', '1s']; for (let k = 0; k < 3; k++) if (k !== sp.k) { await tapW('ad', k); wrong.push(`${lab[k]} ✗`); await page.waitForTimeout(60); } }
        else if (s.kind === 'colfix') { const lab = (s.lang === 'zh' ? ['百', '十', '个'] : ['100s', '10s', '1s'])[sp.k], d = [Math.floor(sp.ans / 100), Math.floor(sp.ans / 10) % 10, sp.ans % 10][sp.k]; await page.waitForTimeout(450); for (let q = 1; q <= 2; q++) { await tapW('key', (d + q) % 10); wrong.push(`${lab} ${(d + q) % 10}`); await page.waitForTimeout(60); } }
        else if (s.kind === 'regroup' && s.phase === 'work') { for (let q = 0; q < 2; q++) { await btn(0); wrong.push(null); await page.waitForTimeout(470); } logs = false; }   // 还没换（没拆）就按按钮
        else if (['ruler', 'scale', 'bal'].includes(s.kind) && s.phase === 'move') { for (let q = 0; q < 3; q++) { await btn(await last()); wrong.push(s.kind === 'ruler' ? sp.len - sp.off : 0); await page.waitForTimeout(470); } }   // 没挪、没加就按好了
        else if (s.kind === 'gr2' && (s.phase === 'build' || s.phase === 'fix')) { for (let q = 0; q < 3; q++) { await btn(await last()); wrong.push((sp.fix ? sp.shown : sp.st.map(() => 0)).map((v) => v * sp.per).join(' ')); await page.waitForTimeout(470); } }   // 没画、没改就按好了
        else if (s.kind === 'sides' && s.phase === 'tap') { const k = sp.mode === 'co' ? -1 : SH2[sp.sh].e.findIndex((e) => e.cv); if (k >= 0) for (let q = 0; q < 3; q++) { await tapW('sd', k); wrong.push('⌒'); await page.waitForTimeout(60); } }   // 点弯的那条边
        else if (s.kind === 'shp') { for (let k = 0; k < sp.items.length; k++) if (!sp.items[k].ok) { await tapW('shp', k); wrong.push(sp.items[k].so != null ? '◆' + sp.items[k].so : sp.items[k].sh); await page.waitForTimeout(60); } }
        else if (s.kind === 'nxt' && sp.mode === 'spot') { for (let k = 0; k < sp.row.length; k++) if (k !== sp.wrong) { await tapW('cell2', k); wrong.push(k + 1); await page.waitForTimeout(60); } }
        else if (s.kind === 'nxt') { for (let k = 0; k < sp.bank.length; k++) if (sp.bank[k] !== sp.row[sp.shown]) { await tapW('bank', k); wrong.push(k + 1); await page.waitForTimeout(470); } }
        else if (s.kind === 'sense') { await page.waitForTimeout(450); const k = 1 - sp.us.indexOf(sp.u); if (await pickBtn(k)) wrong.push(sp.us[k]); await page.waitForTimeout(60); }
        else if (s.kind === 'heavy') { for (let k = 0; k < sp.cs.length; k++) if (k !== sp.key) { await tapW('hv', k); wrong.push(k + 1); await page.waitForTimeout(60); } }
        else if (s.kind === 'span' && s.phase === 'move') { const t12 = (m) => ((m - 60 + 7200) % 720) + 60; for (let q = 0; q < 3; q++) { await btn(await last()); wrong.push(fmt(t12(sp.mode === 'back' ? sp.end : sp.start), 'time')); await page.waitForTimeout(470); } }   // 没拨就按好了
        else if (s.kind === 'tank' && s.phase === 'move') { for (let q = 0; q < 3; q++) { await btn(await last()); wrong.push(sp.from); await page.waitForTimeout(470); } }   // 没加水、没放水就按好了
        else if (s.kind === 'pour' && s.phase === 'move' && sp.key != null) { for (let k = 0; k < sp.caps.length; k++) for (let q = 0; q < sp.caps[k]; q++) { await tapW('jar', k); await page.waitForTimeout(30); } await page.waitForTimeout(470); for (let k = 0; k < sp.caps.length; k++) if (k !== sp.key) { await tapW('jar', k); wrong.push(sp.caps[k]); await page.waitForTimeout(470); } }   // 先把水都倒出来，再把不对的一样一样点过去
        else if (await page.evaluate(() => !!document.querySelector('#acts .choice'))) { await page.waitForTimeout(450); /* 刚开始问的 0.45 秒里点了不算 */ const opts = await page.evaluate(() => [...document.querySelectorAll('#acts .choice')].map((b) => +b.dataset.v)); const right = s.kind === 'board' && s.phase === 'fill' ? 10 - (sp.a % 10) : sp.ans; for (const v of opts) if (v !== right) { if (await pickBtn(v)) wrong.push(s.phase === 'fill' ? null : L(v)); await page.waitForTimeout(60); } if (s.phase === 'fill') logs = false; }
        if (wrong.length) {
          await page.waitForTimeout(150); const s2 = await st();
          const fresh = s2 ? s2.mist.filter((m) => m.d >= s.now) : [];
          const okLog = !logs || (fresh.length === wrong.length && fresh.every((m) => m.s === STATIONS[s.src].id && m.q === sp.show) && String(fresh[0].a) === String(wrong[wrong.length - 1]));
          note(s.kind + (s.phase ? '/' + s.phase : ''), s2 && (!s2.done || s.kind === 'col') && okLog, where + (s2 && s2.done ? ' 选错了却算过了' : ` 错题本记了 ${fresh.length} 条，应当 ${wrong.length} 条：${JSON.stringify(fresh.slice(0, 2))}`));
          if (s.kind === 'parts' && s.phase === 'split') note('parts 错三次以后替孩子分好', s2 && s2.phase === 'ask', where + ' 错三次以后没有替孩子分好');
          if (s.kind === 'near' && s.phase === 'move') note('near 错三次以后替孩子走好', s2 && s2.phase === 'ask', where + ' 错三次以后没有替孩子走好');
          if (s.kind === 'adj' && s.phase === 'move') note('adj 错三次以后替孩子安排', s2 && s2.phase === 'ask' && s2.total === sp.ans, where + ' 错三次以后没有替孩子安排好');
          if (s.kind === 'clock' && s.phase === 'move') note('clock 错三次以后替孩子拨好', s2 && s2.phase === 'ask' && s2.clk === sp.ans, where + ' 错三次以后没有替孩子拨好');
          if (s.kind === 'pay' && s.phase === 'move') note('pay 错三次以后替孩子放好', s2 && s2.phase === 'ask', where + ' 错三次以后没有替孩子放好');
          if (s.kind === 'gr2' && s.phase !== 'ask') note('gr2 错三次以后替孩子弄好', s2 && s2.phase === 'ask', where + ' 错三次以后没有替孩子弄好');
          if (s.kind === 'sides' && s.phase === 'tap') note('sides 错三次以后替孩子点好', s2 && s2.phase === 'ask', where + ' 错三次以后没有替孩子点好');
          if (s.kind === 'mend' && s.phase !== 'ask') note('mend 错三次以后替孩子弄好', s2 && s2.phase === (s.phase === 'move' ? 'paint' : 'ask'), where + ' 错三次以后没有替孩子弄好');
          if (['spend', 'cutbar', 'hook', 'span', 'tank'].includes(s.kind) && s.phase === 'move') note(s.kind + ' 错三次以后替孩子弄好', s2 && s2.phase === 'ask', where + ' 错三次以后没有替孩子弄好');
          if (s.kind === 'col') note('col 错三次以后替孩子写上这一位', s2 && (s2.done || s2.c < s.c), where + ' 错三次以后没有替孩子写上');
          if (s.kind === 'dial') note('dial 错三次以后替孩子拨好', s2 && s2.d && s2.d[0] * 100 + s2.d[1] * 10 + s2.d[2] === sp.n, where + ' 错三次以后没有替孩子拨好');
          if (['units', 'match', 'ruler', 'scale', 'bal'].includes(s.kind) && s.phase === 'move') note(s.kind + ' 错三次以后替孩子弄好', s2 && s2.phase === 'ask', where + ' 错三次以后没有替孩子弄好');
        }
      }
      await solve(page, false); await page.waitForTimeout(260);
    }
    const res = await page.evaluate(() => { const { S, screen, P } = window.__game.state(); return { screen, lvl: P ? P.lvl : S.st[S.st.length - 1] && null }; });
    const rec = await page.evaluate((id) => { const { S } = window.__game.state(); return S.st[id] ? S.st[id].lvl : null; }, STATIONS[i].id);
    lvls.push(rec); if (res.screen !== 'result') bad.push(`第 ${i + 1} 站没有玩到到站，停在 ${res.screen}`);
    console.log('station', i + 1, res.screen, '到站时的档', rec, 'steps', guard);
  }
  console.log(slow ? `想很久的孩子（每题等 ${slow} 毫秒）` : '一直先选错的孩子', JSON.stringify(Object.fromEntries(Object.entries(tally).map(([k, v]) => [k, v[0] + '/' + v[1]]))));
  const calm = await page.evaluate(() => window.__calm); for (const x of calm.stale) bad.push('答对了，旧提示还留着：' + x);
  console.log(`答错再答对的 ${calm.seen} 题里，答对那一刻上面还留着旧提示的 ${calm.stale.length} 题，旧提示的声音还在念的 ${calm.talk} 题`);
  console.log('不对的地方', bad.length, bad.slice(0, 12)); console.log('errors', errors.slice(0, 5));
  if (process.env.HIT) await printHits(page, `${vw}×${vh}　`);
}
if (mode === 'new') {   // 第 14、15 章每种玩法各截一张：刚开始、做到一半、答错两次以后
  const page = await mk(process.env.PHONE ? { width: 390, height: 844 } : { width: 1280, height: 800 }, !!process.env.PHONE);
  for (let k = 0; k < +(process.argv[3] || 0); k++) { await page.click('#b-skin'); await page.waitForTimeout(100); }
  const lvl = +(process.argv[4] || 2), seen = new Set();
  for (const st of [13, 14, 15, 17, 18, 19]) {
    await page.evaluate((st) => window.__game.startStation(st), st); await page.waitForTimeout(500);
    for (let k = 0; k < 9; k++) {
      await page.evaluate((lvl) => { const P = window.__game.state().P; if (P) { P.lvl = lvl; P.streak = 0; } }, lvl);
      const info = await page.evaluate(() => { const { P } = window.__game.state(); return P && P.r ? { kind: P.r.spec.kind, ask: P.r.spec.ask, phase: P.r.phase, direct: P.r.spec.direct, warm: P.r.spec.warm } : null; });
      if (!info) break;
      const id = info.kind + (info.ask ? '-' + info.ask : '') + (info.direct ? '-direct' : '');
      if (!seen.has(id) && !info.warm && ['eq', 'share', 'grp', 'figs', 'paint', 'join'].includes(info.kind)) {
        seen.add(id); await page.waitForTimeout(700); await page.screenshot({ path: out((process.env.PHONE ? 'p' : 'n') + '-' + id + '-1') });
        const tapk = (act, k) => page.evaluate(([act, k]) => { const g = document.querySelector(`#world [data-act="${act}"][data-k="${k}"]`); if (g) g.dispatchEvent(new MouseEvent('click', { bubbles: true })); }, [act, k]);
        if (info.kind === 'eq' && !info.direct) { await tapk('box', 0); await tapk('box', 1); }
        else if (info.kind === 'share' && !info.direct) { for (let q = 0; q < 60; q++) await tapk('car', 0); }
        else if (info.kind === 'grp' && !info.direct) { await page.evaluate(() => document.querySelector('#b-call').click()); }
        else if (info.kind === 'figs') { const bad = await page.evaluate(() => window.__game.state().P.r.spec.items.map((x, i) => (x.ok ? -1 : i)).filter((i) => i >= 0)); await tapk('fig', bad[0]); await page.waitForTimeout(200); await tapk('fig', bad[1]); }
        else if (info.kind === 'paint') { await tapk('part', 0); await page.evaluate(() => { const P = window.__game.state().P; if (P.r.spec.need === 1) { document.querySelector('#world [data-act="part"][data-k="1"]').dispatchEvent(new MouseEvent('click', { bubbles: true })); } }); }
        else { await page.evaluate(() => { const b = [...document.querySelectorAll('#acts .choice')]; const P = window.__game.state().P; const w = b.filter((x) => +x.dataset.v !== P.r.spec.ans); w[0].click(); w[1] && w[1].click(); }); }
        await page.waitForTimeout(600); await page.screenshot({ path: out((process.env.PHONE ? 'p' : 'n') + '-' + id + '-2') }); console.log(id, await page.evaluate(() => window.__game.lastText()));
        if (info.kind === 'share' && !info.direct) { await page.evaluate(() => { const P = window.__game.state().P; const r = P.r; }); }
      }
      // 往下做完这一题
      for (let q = 0; q < 4; q++) { const i2 = await solve(page, false); if (!i2 || i2.done) break; await page.waitForTimeout(250); }
      await page.waitForTimeout(1900);
    }
  }
  await page.evaluate(() => document.querySelector('#b-home').click()); await page.waitForTimeout(400); await page.screenshot({ path: out((process.env.PHONE ? 'p' : 'n') + '-home') });
}
if (mode === 'pad') {
  const page = await mk({ width: 1280, height: 800 }, false);
  for (const [st, name] of [[7, 'add'], [2, 'near']]) {
    await page.evaluate((st) => { window.__game.startStation(st); }, st); await page.waitForTimeout(500);
    for (let k = 0; k < 14; k++) {
      await page.evaluate(() => { const P = window.__game.state().P; if (P) { P.lvl = 3; P.streak = 0; } });
      const info = await page.evaluate(() => { const { P } = window.__game.state(); return P && P.r ? { kind: P.r.spec.kind, card: P.r.spec.card, say: window.__game.lastText() } : null; });
      if (!info) break;
      if (info.kind === (name === 'add' ? 'pad' : 'fish') && (name === 'add' || !info.card)) {
        await page.waitForTimeout(500); await page.screenshot({ path: out('pad-' + name + '-1') }); console.log(name, info.say);
        if (name === 'add') { for (let w = 0; w < 2; w++) { await page.evaluate(() => { const c = (k) => document.querySelector(`#world [data-act="key"][data-k="${k}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })); c(1); c(-2); }); await page.waitForTimeout(400); } await page.screenshot({ path: out('pad-add-2') }); console.log('after two misses:', await page.evaluate(() => window.__game.lastText())); }
        break;
      }
      await solve(page, false); await page.waitForTimeout(1900);
    }
  }
}
if (mode === 'extra') {
  const page = await mk({ width: 1280, height: 800 }, false);
  await page.evaluate(() => window.__game.startStation(0)); await page.waitForTimeout(800);
  await page.evaluate(() => { window.__game.state().P.combo = 5; document.querySelector('#b-express').disabled = false; }); 
  await page.evaluate(() => window.__game.express()); await page.waitForTimeout(1300);
  await page.screenshot({ path: out('express') });
  await page.waitForTimeout(2600);
  await page.evaluate(() => window.__game.startRide(1)); await page.waitForTimeout(1500);
  await page.mouse.move(600, 400); await page.mouse.down(); await page.waitForTimeout(1200);
  await page.screenshot({ path: out('ride') });
  await page.mouse.up(); await page.waitForTimeout(12500);
  console.log('after ride:', await page.evaluate(() => { const { screen, S, P } = window.__game.state(); return { screen, stars: S.stars, st: P && P.i }; }));
  // 英文
  await page.evaluate(() => window.__game.startStation(6)); await page.waitForTimeout(600);
  await solve(page, false); await page.waitForTimeout(2300);
  await page.click('#b-lang'); await page.waitForTimeout(300);
  await page.screenshot({ path: out('en-alight') });
  await page.evaluate(() => document.querySelector('#b-home').click()); await page.waitForTimeout(300);
  await page.screenshot({ path: out('en-home') });
  await page.evaluate(() => window.__game.startStation(3)); await page.waitForTimeout(600);
  await solve(page, false); await page.waitForTimeout(2300);
  await page.evaluate(() => { const P = window.__game.state().P; P.lvl = 3; }); 
  for (let k = 0; k < 2; k++) { await solve(page, false); await page.waitForTimeout(2300); }
  await page.screenshot({ path: out('en-compare-hidden') });
  await page.evaluate(() => window.__game.startStation(2)); await page.waitForTimeout(600);
  await solve(page, false); await page.waitForTimeout(2300);
  await page.screenshot({ path: out('en-hop') });
  // 竖着拿的手机
  const ph = await mk({ width: 390, height: 844 }, true);
  await ph.screenshot({ path: out('phone-home') });
  await ph.evaluate(() => window.__game.startStation(0)); await ph.waitForTimeout(900);
  await ph.screenshot({ path: out('phone-s1') });
  const box = await ph.evaluate(() => { const b = document.querySelector('#world [data-act] rect[fill-opacity]').getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; });
  console.log('phone tap target px (portrait, rotated):', box);
  // 平板点按区域
  const pad = await mk({ width: 1024, height: 768 }, true);
  await pad.evaluate(() => window.__game.startStation(0)); await pad.waitForTimeout(900);
  console.log('ipad tap targets px:', await pad.evaluate(() => [...document.querySelectorAll('#world [data-act] rect[fill-opacity]')].slice(0, 3).map((e) => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; })));
}
if (mode === 'skins') {
  // 四套皮肤：首页、数数、大步小步、比一比、加法、特快、接星星，各截一张
  const page = await mk({ width: 1280, height: 800 }, false);
  const ids = ['space', 'cloud', 'city', 'night'];
  for (let k = 0; k < 4; k++) {
    await page.evaluate(() => window.__game.startStation(-1)).catch(() => {});
    await page.click('#b-home', { force: true }).catch(() => {});
    await page.waitForTimeout(300);
    if (k) { await page.click('#b-skin'); await page.waitForTimeout(400); }
    const id = await page.evaluate(() => window.__game.state().S.skin);
    await page.waitForTimeout(1900);
    await page.screenshot({ path: out('k-' + id + '-home') });
    for (const [i, nm] of [[0, 'count'], [2, 'hop'], [3, 'cmp'], [5, 'board'], [8, 'fact']]) {
      await page.evaluate((i) => window.__game.startStation(i), i); await page.waitForTimeout(1000);
      if (i >= 2) { await solve(page, false); await page.waitForTimeout(2400); }
      await page.screenshot({ path: out('k-' + id + '-' + nm) });
    }
    await page.evaluate(() => { const { P } = window.__game.state(); P.combo = 5; window.__game.express(); }); await page.waitForTimeout(1300);
    await page.screenshot({ path: out('k-' + id + '-express') });
    await page.waitForTimeout(2600);
    await page.evaluate(() => window.__game.startRide(1)); await page.waitForTimeout(2500);
    await page.screenshot({ path: out('k-' + id + '-ride') });
    await page.click('#b-home', { force: true }).catch(() => {}); await page.waitForTimeout(300);
    console.log('skin', id);
  }
  // 换皮肤时正在玩：不该打断这一题
  await page.evaluate(() => window.__game.startStation(5)); await page.waitForTimeout(900);
  const before = await page.evaluate(() => window.__game.lastText());
  await page.click('#b-skin'); await page.waitForTimeout(500);
  const after = await page.evaluate(() => ({ t: window.__game.lastText(), skin: window.__game.state().S.skin, sc: window.__game.state().screen }));
  console.log('mid-play switch', before === after.t, after);
}
if (mode === 'reveal') {
  const page = await mk({ width: 1280, height: 800 }, false);
  await page.evaluate(() => { window.__game.startStation(0); }); await page.waitForTimeout(700);
  await page.evaluate(() => { const P = window.__game.state().P; P.lvl = 3; P.ri = 1; }); 
  await solve(page, false); await page.waitForTimeout(2300);
  for (let k = 0; k < 6; k++) { const ok = await page.evaluate(() => { const g = document.querySelector('#world [data-act]'); if (!g) return false; g.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; }); if (!ok) break; await page.waitForTimeout(40); }
  for (let k = 0; k < 14; k++) await page.evaluate(() => { const g = document.querySelector('#world [data-act]'); if (g) g.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
  await page.waitForTimeout(300);
  const sp = await page.evaluate(() => window.__game.state().P.r.spec);
  const wrong = sp.opts.filter((x) => x !== sp.ans);
  for (const w of wrong) { await page.evaluate((w) => document.querySelector(`#acts .choice[data-v="${w}"]`).click(), w); await page.waitForTimeout(300); }
  await page.waitForTimeout(700);
  await page.screenshot({ path: out('reveal') });
  console.log('reveal spec', sp.show, 'mistakes', await page.evaluate(() => window.__game.state().S.mist.length));
  // 加一站：双胞胎
  await page.evaluate(() => { window.__game.startStation(5); }); await page.waitForTimeout(700);
  await solve(page, false); await page.waitForTimeout(2300);
  await page.evaluate(() => { const P = window.__game.state().P; P.lvl = 3; });
  for (let k = 0; k < 3; k++) { await solve(page, false); await page.waitForTimeout(300); }
  await page.waitForTimeout(2300);
  await page.screenshot({ path: out('twins') });
  console.log('twins spec', JSON.stringify(await page.evaluate(() => window.__game.state().P.r.spec)));
}
console.log('errors:', errors);
await browser.close(); server.close();
