// 照设计规范（docs/design-spec.md）修的几处，用真的鼠标或手指走一遍：
// 清空进度先确认；谁上车，坐下的就是谁；一节车厢坐满，窗一起亮一下、不挡着下一位上车。
// 答错以后题目还在、提示说得对、做完一步旧提示就撤。“答对后撤掉旧提示”在 tools/play.mjs kids 里查（每一站都查）。
// 用法：node tools/spec.mjs [touch]　touch 是竖着拿的手机，画面转了四分之一圈
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import chromium from '@sparticuz/chromium'; import { chromium as pw } from 'playwright-core';
import { STATIONS } from '../site/js/levels.js';
const ix = (id) => { const i = STATIONS.findIndex((x) => x.id === id); if (i < 0) throw new Error('没有这一站：' + id); return i; };
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..', 'site'), touch = process.argv[2] === 'touch';
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const server = http.createServer((req, res) => { const f = path.join(root, req.url === '/' ? 'index.html' : req.url.split('?')[0]); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); }).listen(0);
const browser = await pw.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
const ctx = await browser.newContext(touch ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
const res = [], check = (name, ok, more = '') => res.push(`${ok ? '对' : '不对'} ${name}${ok ? '' : ' ' + more}`);
const KEY = 'number-train-v1', open = async (save) => { await page.goto(`http://localhost:${server.address().port}/`); await page.evaluate(([k, s]) => (s ? localStorage.setItem(k, JSON.stringify(s)) : localStorage.removeItem(k)), [KEY, save]); await page.reload(); await page.waitForTimeout(500); };
const at = (sel) => page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
const tapAt = async (c, wait = 160) => { if (touch) await page.touchscreen.tap(c.x, c.y); else await page.mouse.click(c.x, c.y); await page.waitForTimeout(wait); };
const tap = async (sel, wait) => tapAt(await at(sel), wait);
const disk = () => page.evaluate((k) => localStorage.getItem(k), KEY), S = () => page.evaluate(() => window.__game.state().S), R = () => page.evaluate(() => { const r = window.__game.state().P.r; return JSON.parse(JSON.stringify({ aboard: r.aboard, pods: r.pods, ones: r.ones, phase: r.phase, cars: r.cars, left: r.left, spec: r.spec, items: r.items })); });
const go = (i, kind, lvl = 2) => page.evaluate(([i, kind, lvl]) => { for (let q = 0; q < 80; q++) { window.__game.startStation(i); const { P } = window.__game.state(); P.warm = false; P.n = P.st.rounds; P.lvl = lvl; P.ri = q % P.n; window.__game.nextRound(); const s = P.r.spec; if (s.kind === kind && !s.direct) return true; } return false; }, [i, kind, lvl]);
const base = { lang: 'zh', music: false, voice: false };
// 乘客身子的颜色：一样东西里（站台上的一位、一队，车上的一个座位）按画的先后列出来。乘客的样子跟着编号走，颜色对得上，就是同一位
const BODY = ['#FF6B6B', '#FFC233', '#2FD3B0', '#4D9BFF', '#A77BFF'];
const colors = (sel) => page.evaluate(([sel, BODY]) => [...document.querySelectorAll(sel)].map((e) => [...e.querySelectorAll('rect')].map((x) => x.getAttribute('fill')).filter((f) => BODY.includes(f))), [sel, BODY]);
const seats = async () => (await colors('#world .trainwrap g[clip-path="url(#cw)"]')).map((c) => c[0] || null);   // 大车厢的每个座位上是谁（空座是 null）
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ───────── 一、清空进度要先确认 ───────── */
{
  await open({ ...base, skin: 'city', stars: 12 }); await page.evaluate(() => window.__game.startStation(0)); await page.waitForTimeout(200);
  await page.evaluate(() => document.querySelector('#b-home').click()); await page.waitForTimeout(300); await tap('#h-parents');
  const before = await disk(), st0 = Object.keys((await S()).st).length;
  check('清空进度不和开关排在一起，单独放在下面', await page.evaluate(() => !document.querySelector('.togs #p-reset') && !!document.querySelector('.wipe #p-reset') && /学习记录|learning record/.test(document.querySelector('.wipe').textContent)));
  await page.evaluate(() => document.querySelector('#p-reset').scrollIntoView({ block: 'center' })); await page.waitForTimeout(200);
  const ask = async () => { await tap('#p-reset'); return page.evaluate(() => ({ box: !!document.querySelector('.confirm'), focus: document.activeElement && document.activeElement.id, says: (document.querySelector('.confirm') || {}).textContent || '' })); };
  let a = await ask();
  check('点“清空进度”先问一遍，什么都还没删', a.box && (await disk()) === before && st0 > 0, JSON.stringify(a));
  check('问的时候写明会删掉什么，默认停在“保留进度”上', a.focus === 'p-keep' && /学习记录/.test(a.says) && /星星/.test(a.says) && /小伙伴/.test(a.says), JSON.stringify(a));
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  check('按 Esc：不清空', !(await page.$('.confirm')) && (await disk()) === before);
  await ask(); await tap('.confirm h2'); await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  check('点过框里的字再按 Esc：框关上，不清空', !(await page.$('.confirm')) && (await disk()) === before);
  await ask(); await tapAt({ x: 6, y: 6 });
  check('点到框外面：不清空', !(await page.$('.confirm')) && (await disk()) === before);
  await ask(); await tap('#p-keep');
  check('点“保留进度”：不清空', !(await page.$('.confirm')) && (await disk()) === before);
  await ask(); await page.reload(); await page.waitForTimeout(500);
  check('问到一半刷新网页：进度还在', (await disk()) === before && Object.keys((await S()).st).length === st0);
  await tap('#h-parents'); await page.evaluate(() => document.querySelector('#p-reset').scrollIntoView({ block: 'center' })); await page.waitForTimeout(200); await ask(); await tap('#p-wipe');
  let s = await S();
  check('点“清空”：学习记录、星星、开到哪一站都清了，语言和皮肤留着', !Object.keys(s.st).length && !s.at && !s.pet && s.stars === 0 && s.lang === 'zh' && s.skin === 'city', JSON.stringify({ st: s.st, stars: s.stars, skin: s.skin }));
  await page.reload(); await page.waitForTimeout(500); s = await S();
  check('清空以后重新打开网页，还是清空后的样子', !Object.keys(s.st).length && s.stars === 0 && s.skin === 'city', JSON.stringify({ st: s.st, stars: s.stars }));
  await open({ ...base, lang: 'en', stars: 3 }); await tap('#h-parents'); await page.evaluate(() => document.querySelector('#p-reset').scrollIntoView({ block: 'center' })); await page.waitForTimeout(200); a = await ask();
  check('英文也写明会删掉什么', a.focus === 'p-keep' && /learning record/.test(a.says) && /stars/.test(a.says) && /buddy/.test(a.says), a.says);
}

/* ───────── 二、谁上车，坐下的就是谁 ───────── */
// 点站台上的 sel，上车以后新坐下的几位，颜色要和它一样、先后也一样；原来坐着的不变
const boardAndCompare = async (name, sel, n) => {
  const was = await seats(), had = was.filter(Boolean).length, mine = (await colors(sel))[0];
  await tap(sel); const now = await seats();
  check(name, mine && mine.length === n && same(now.slice(had, had + n), mine) && same(now.slice(0, had), was.slice(0, had)), JSON.stringify({ mine, got: now.slice(had, had + n) }));
};
{ // 数一数：先点最后一位，再点一队十位的，再点中间的，再点剩下的
  await open(base); await go(ix('1B12-1'), 'count', 2); await page.waitForTimeout(700);
  const r = await R(), T = r.pods.length, U = r.ones.length, one = (k) => `#world [data-act="one"][data-k="${k}"]`, pod = (k) => `#world [data-act="pod"][data-k="${k}"]`;
  const order = [['one', U - 1], ['pod', T - 1], ...(U > 2 ? [['one', 1]] : []), ...Array.from({ length: T - 1 }, (_, k) => ['pod', k]), ...Array.from({ length: U }, (_, k) => ['one', k]).filter(([, k]) => k !== U - 1 && !(U > 2 && k === 1))];
  for (const [a, k] of order) await boardAndCompare(`数一数 ${r.spec.n}：点${a === 'pod' ? '第 ' + (k + 1) + ' 队十位的' : '第 ' + (k + 1) + ' 位'}，坐下的就是他们`, a === 'pod' ? pod(k) : one(k), a === 'pod' ? 10 : 1);
  check('数一数：都上车了，人数对', (await R()).aboard === r.spec.n && (await seats()).filter(Boolean).length === r.spec.n);
}
{ // 再上几位：从后往前点
  await open(base); await go(ix('1B13-1'), 'board', 2); await page.waitForTimeout(700);
  const r = await R(); for (let k = r.items.length - 1; k >= 0; k--) await boardAndCompare(`再上几位 ${r.spec.show}：点第 ${k + 1} 个，坐下的就是他`, `#world [data-act="on"][data-k="${k}"]`, r.items[k].n);
}
{ // 三队乘客：先点第三队
  await open(base); await go(ix('1B13-7'), 'three', 2); await page.waitForTimeout(700);
  const r = await R(); for (const k of [2, 0, 1]) await boardAndCompare(`三队乘客 ${r.spec.show}：点第 ${k + 1} 队，坐下的就是他们`, `#world [data-act="grp"][data-k="${k}"]`, r.spec.g[k]);
}
{ // 检票：票对的乘客，从后往前请上车
  await open(base); await go(ix('1B12-2'), 'ticket', 2); await page.waitForTimeout(700);
  const r = await R(), ok = r.spec.tix.map((x, k) => (x.ok ? k : -1)).filter((k) => k >= 0).reverse();
  for (const k of ok.slice(0, -1)) await boardAndCompare(`检票 ${r.spec.show}：点第 ${k + 1} 位，坐下的就是他`, `#world [data-act="tick"][data-k="${k}"]`, 1);
}
{ // 分得一样多：上车的是站台上排在最前面的一位；退回一位，他回到站台上原来的地方
  await open(base); await go(ix('1B14-2'), 'share', 2); await page.waitForTimeout(700);
  const r = await R(), crowd = async () => (await colors('#world')).flat().slice(-(await R()).left || 9999), car = async (i) => (await colors(`#world [data-act="car"][data-k="${i}"]`))[0];
  const all = async () => { const c = (await colors('#world'))[0], L = (await R()).left; return L ? c.slice(c.length - L) : []; };   // 站台上的人画在最后
  const c0 = await all(); await tap('#world [data-act="car"][data-k="1"]'); const c1 = await all(), in1 = await car(1);
  check('分得一样多：上车的是站台上最前面的那一位', in1.length === 1 && in1[0] === c0[0] && same(c1, c0.slice(1)), JSON.stringify({ in1, first: c0[0] }));
  await tap('#world [data-act="car"][data-k="0"]'); const in0 = await car(0); check('分得一样多：第二位上了另一节车，也是他', in0.length === 1 && in0[0] === c0[1], JSON.stringify({ in0, second: c0[1] }));
  await page.evaluate(() => document.querySelector('#acts [data-tip="undo"]').click()); await page.waitForTimeout(160);
  check('分得一样多：退回一位，他回到站台上原来的地方', same(await all(), c0.slice(1)) && (await car(0)).length === 0, JSON.stringify(await all()));
}
{ // 要几节小车：来一节车，接走的是站台上最前面的几位
  await open(base); await go(ix('1B14-3'), 'grp', 2); await page.waitForTimeout(700);
  const r = await R(), k = r.spec.k, crowdNow = async () => { const c = (await colors('#world'))[0]; return c; };
  const c0 = await crowdNow(); await page.evaluate(() => document.querySelector('#b-call').click()); await page.waitForTimeout(200); const c1 = await crowdNow();
  check('要几节小车：车上坐的是站台上最前面的几位', same(c1.slice(0, k), c0.slice(0, k)) && same(c1.slice(k), c0.slice(k)) && c1.length === c0.length, JSON.stringify({ car: c1.slice(0, k), front: c0.slice(0, k) }));
}

{ // 照牌子安排乘客：请车上的哪一位下来，走的就是哪一位，后面的往前坐；退回一步，他回到原来的座位；拖下来、一次下来十位也认人
  await open(base); await go(ix('1B12-2'), 'build', 2); await page.waitForTimeout(700);
  const cdp = touch ? await page.context().newCDPSession(page) : null;
  const drag = async (a, b) => { const pts = Array.from({ length: 9 }, (_, k) => ({ x: a.x + (b.x - a.x) * k / 8, y: a.y + (b.y - a.y) * k / 8 }));
    if (touch) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pts[0]] }); for (const q of pts.slice(1)) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [q] }); await page.waitForTimeout(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else { await page.mouse.move(pts[0].x, pts[0].y); await page.mouse.down(); for (const q of pts.slice(1)) { await page.mouse.move(q.x, q.y); await page.waitForTimeout(16); } await page.mouse.up(); }
    await page.waitForTimeout(300); };
  const on = async () => (await seats()).filter(Boolean), cut = (a, k, n = 1) => a.filter((_, i) => i < k || i >= k + n);
  await tap('.act.ten'); await tap('.act.ten'); for (let k = 0; k < 4; k++) await tap('.act.one'); await page.waitForTimeout(300);
  const c0 = await on(); let k = 2; while (k < 9 && same(cut(c0, k), cut(c0, c0.length - 1))) k++;   // 挑一位：他走和最后一位走，看得出不一样
  // 屏幕小（竖着拿的手机）时一个座位不到 48 像素，点不准：改成没坐满的那一节整节能点，点一下请最后上车的那一位下来
  const seatPx = await page.evaluate(() => { const e = document.querySelector('#world [data-act="off"]').getBoundingClientRect(); return Math.min(e.width, e.height); }), perSeat = await page.evaluate(() => document.querySelectorAll('#world [data-act="off"]').length > 1);
  check(`安排乘客：车上能点的地方不小于 48 像素（现在 ${Math.round(seatPx)} 像素，${perSeat ? '一位一位点' : '整节点'}）`, seatPx >= 47.5);
  if (perSeat) {
    await tap(`#world [data-act="off"][data-k="${k}"]`, 900); const c1 = await on();
    check(`安排乘客：点第 ${k + 1} 个座位上的那一位，走的就是他，后面的往前坐`, c0.length === 24 && same(c1, cut(c0, k)), JSON.stringify({ k, c0, c1 }));
    await tap('#acts [data-tool]', 300); check('安排乘客：退回一步，他回到原来的座位', same(await on(), c0));
    { let j = 12; while (j < 20 && same(cut(c0, j), cut(c0, c0.length - 1))) j++;
      const a = await at(`#world [data-act="off"][data-k="${j}"]`), rail = await at('#acts .act.ten'); await drag(a, touch ? { x: rail.x + 90, y: a.y } : { x: a.x, y: rail.y - 90 });
      check(`安排乘客：把第 ${j + 1} 个座位上的那一位拖下来，走的就是他`, same(await on(), cut(c0, j)), JSON.stringify({ j, c0, now: await on() })); await tap('#acts [data-tool]', 300); }
  } else {
    await tap('#world [data-act="off"]', 900); const c1 = await on();
    check('安排乘客（小屏幕）：点没坐满的那一节，下来的是最后上车的那一位', c0.length === 24 && same(c1, cut(c0, 23)), JSON.stringify({ c0, c1 }));
    await tap('#acts [data-tool]', 300); check('安排乘客（小屏幕）：退回一步，他回到原来的座位', same(await on(), c0));
    { const a = await at('#world [data-act="off"]'), rail = await at('#acts .act.ten'); await drag(a, touch ? { x: rail.x + 90, y: a.y } : { x: a.x, y: rail.y - 90 });
      check('安排乘客（小屏幕）：从那一节往下拖，下来的也是最后上车的那一位', same(await on(), cut(c0, 23)), JSON.stringify({ c0, now: await on() })); await tap('#acts [data-tool]', 300); }
  }
  await tap('#world [data-act="off10"]', 900); const c2 = await on();
  check('安排乘客：−10，下来的是那一节的十位，剩下的还是原来的人', same(c2, cut(c0, 10, 10)), JSON.stringify({ c0, c2 }));
  await tap('#acts [data-tool]', 300); check('安排乘客：退回一步，十位回到原来的座位', same(await on(), c0));
  await tap('#acts [data-tool]:nth-of-type(2)', 300); check('安排乘客：重来，车空了', (await on()).length === 0);
}

/* ───────── 四、招牌动作：一节车厢坐满，窗一起亮一下 ───────── */
const glows = () => page.evaluate(() => [...document.querySelectorAll('#world .winglow')].map((g) => ({ delay: g.style.animationDelay, op: +getComputedStyle(g).opacity })));
{ // 一次上十位也算；亮的时候第十一位照样能上车
  await open(base); await go(ix('1B12-1'), 'count', 2); await page.waitForTimeout(700);
  const r = await R();
  check('数一数：还没坐满，窗不亮', (await glows()).length === 0);
  await tap('#world [data-act="pod"][data-k="0"]', 60); const g1 = await glows();
  check('数一数：十位一起上车，这一节的窗一起亮', g1.length === 1, JSON.stringify(g1));
  if (r.ones.length) { await tap('#world [data-act="one"][data-k="0"]', 60); const g2 = await glows(), now = await R(); check('窗还亮着，第十一位照样上了车；接着刚才的地方亮，不从头来', now.aboard === 11 && g2.length === 1 && parseFloat(g2[0].delay) < -50, JSON.stringify({ aboard: now.aboard, g2 })); }
  await page.waitForTimeout(900); await page.evaluate(() => window.__game.state().P.r && document.querySelector('#b-say').click()); const g3 = await glows();
  check('亮一下就收住：过一会儿看不见了', g3.every((g) => g.op < 0.05), JSON.stringify(g3));
}
{ // 一位一位上：第十位坐下的时候亮
  // “先坐满这节”那一站的题，上车以后正好跨过一节。先答“再上几位就坐满”，再一位一位点
  await open(base); await go(ix('1B13-3'), 'board', 2); await page.waitForTimeout(700); let r = await R();
  if (r.phase === 'fill') { await page.evaluate((v) => document.querySelector(`#acts .choice[data-v="${v}"]`).click(), 10 - (r.spec.a % 10)); await page.waitForTimeout(300); r = await R(); }
  let seen = 0, should = 0, aboard = r.spec.a;
  for (let k = 0; k < r.items.length; k++) { const was = aboard; aboard += r.items[k].n; await tap(`#world [data-act="on"][data-k="${k}"]`, 60); const g = await glows(); const full = Math.floor(aboard / 10) > Math.floor(was / 10); if (full) { should++; if (g.length === 1) seen++; } await page.waitForTimeout(900); }
  check(`再上几位 ${r.spec.show}：第十位坐下，这一节的窗亮了`, should > 0 && seen === should, JSON.stringify({ should, seen }));
}
{ // 设备开了“减弱动态效果”：不闪，亮着停一小会儿再收掉
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(base); await go(ix('1B12-1'), 'count', 2); await page.waitForTimeout(700);
  await tap('#world [data-act="pod"][data-k="0"]', 60); const g1 = await glows(); await page.waitForTimeout(1100); const g2 = await glows();
  check('减弱动态效果：坐满的那一节亮着不闪，看得出坐满了', g1.length === 1 && g1[0].op > 0.5, JSON.stringify(g1));
  check('减弱动态效果：过一会儿自己收掉', g2.length === 0, JSON.stringify(g2));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
}

/* ───────── 五、做到一半换语言：画面里的字跟着换，不留着原来的 ───────── */
{
  await open({ ...base, unlockAll: true });
  const got = await page.evaluate(() => {
    const g = window.__game, seen = new Set(), bad = [], lang = () => document.querySelector('#b-lang').click(), zh = /[\u4e00-\u9fff]/;
    const left = (sel) => [...document.querySelectorAll(sel)].map((e) => e.textContent).filter((x) => zh.test(x));
    for (let i = 0; i < 143; i++) for (const lvl of [1, 2, 3]) { g.startStation(i); const n = g.state().P.st.rounds; for (let ri = 0; ri < n; ri++) {
      const { P } = g.state(); P.warm = false; P.n = n; P.lvl = lvl; P.ri = ri; P.next = null; g.nextRound(); const r = g.state().P.r, sp = r.spec, key = [sp.kind, r.phase, sp.pic && sp.pic.t, sp.tale, sp.type, lvl].join(); if (seen.has(key)) continue; seen.add(key);
      lang(); const x = [...left('#world text'), ...left('#acts button'), ...left('#ptext')]; if (x.length) bad.push(key + '：' + x[0]); lang();
    } }
    return { n: seen.size, bad };
  });
  check(`做到一半换成英文，画面、按钮、题目条里都没有留着中文（${got.n} 种题）`, got.n > 60 && !got.bad.length, `${got.bad.length} 种：${got.bad.slice(0, 5).join('；')}`);
}

/* ───────── 六、答错以后：题目还在，提示说得对，做完一步旧提示就撤 ───────── */
{
  await open(base); const last = () => page.evaluate(() => window.__game.lastText()), P = (f) => page.evaluate(`(() => { const r = window.__game.state().P.r, sp = r.spec; return ${f}; })()`);
  const until = async (text, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms && (await last()) !== text) await page.waitForTimeout(100); return last(); };   // 声音念完了才换，所以等到换了为止
  // 问的那一句是什么：一出题就记下来。点错一个选项，提示说完，上面要换回这一句；提示还在的时候按小喇叭，念的也是这一句
  const wrong = async () => { const v = await P('sp.opts.findIndex((x) => x !== sp.ans)'), a = await P(`sp.kind === 'tunnel' ? 'tun' : 'fish'`); await tap(`#world [data-act="${a}"][data-k="${v}"]`, 80); };
  for (const [id, kind] of [['1B13-5', 'tunnel'], ['1B12-3', 'fish']]) {
    await go(ix(id), kind, 2); await page.waitForTimeout(700); const q = await last(); await wrong(); const hint = await last(), back = await until(q);
    check(`${kind === 'tunnel' ? '选隧道' : '点星星'}：答错以后先请他再想一想，说完题目又回来`, hint !== q && back === q, JSON.stringify({ q, hint, back }));
    await go(ix(id), kind, 2); await page.waitForTimeout(700); const q2 = await last(); await wrong(); await tap('#b-say', 80); const say = await last();
    check(`${kind === 'tunnel' ? '选隧道' : '点星星'}：答错以后马上按小喇叭，念的是题目`, say === q2, JSON.stringify({ q2, say }));
  }
  // 换语言的时候提示还在：过一会儿换回来的是新语言的题目
  await go(ix('1B13-5'), 'tunnel', 2); await page.waitForTimeout(700); await wrong(); await page.evaluate(() => document.querySelector('#b-lang').click()); await page.waitForTimeout(3200); const en = await last(); await page.evaluate(() => document.querySelector('#b-lang').click());
  check('答错以后换成英文：回来的是英文的题目', !/[\u4e00-\u9fff]/.test(en) && /\d/.test(en), en);

  // 比两队人数，和往秤上加沙子，说的是各自的话
  for (const [id, kind, word, enWord] of [['1B11-2', 'match', '队|位', 'team|many'], ['2A5-1', 'scale', '重', 'heavy']]) for (const lang of ['zh', 'en']) {
    await open({ ...base, lang }); await page.evaluate(([i, kind]) => { const g = window.__game; for (let q = 0; q < 200; q++) { g.startStation(i); const { P } = g.state(); P.warm = false; P.n = P.st.rounds; P.lvl = 2; P.ri = q % P.n; g.nextRound(); const sp = g.state().P.r.spec; if (sp.kind === kind && (kind !== 'match' || sp.mode === 'fill')) return; } throw new Error('没出 ' + kind); }, [ix(id), kind]);
    await page.waitForTimeout(700); await tap('#acts .act.go', 80); const less = await last(); const re = new RegExp(lang === 'zh' ? word : enWord, 'i'), other = new RegExp(kind === 'match' ? '重|heavy' : '队|team', 'i');
    check(`${kind === 'match' ? '两队请到一样多' : '往秤上加沙子'}（${lang}）：还不够的时候说的是这一题的话`, re.test(less) && !other.test(less), less);
  }

  // 竖式：点了进位的小格子、借了位，叫他点那一格的话马上撤掉
  await open(base);
  const col = (op, test) => page.evaluate(([is, op, test]) => { const g = window.__game, ok = new Function('sp', 'return ' + test); for (const i of is) for (let q = 0; q < 400; q++) { g.startStation(i); const { P } = g.state(); P.warm = false; P.n = P.st.rounds; P.lvl = 1 + (q % 3); P.ri = (q >> 2) % P.n; g.nextRound(); const sp = g.state().P.r.spec; if (sp.kind === 'col' && sp.op === op && sp.help === 'tap' && ok(sp)) return true; } return false; }, [STATIONS.map((_, i) => i).filter((i) => i >= 52), op, test]);
  const key = async (d) => { await tap(`#world [data-act="key"][data-k="${d}"]`, 120); };
  check('竖式：找得到要孩子自己点进位的题', await col('+', 'sp.a % 10 + sp.b % 10 >= 10 && sp.a % 100 + sp.b % 100 < 100'));
  { await page.waitForTimeout(700); const q = await last(), u = await P('sp.ans % 10'); await key(u); const tell = await last(); await page.waitForTimeout(4200); const still = await last(); await tap('#world [data-act="cry"][data-k="1"]', 120); const now = await last();
    check('竖式：满十了，叫他点小格子；没点之前一直说这一句', tell !== q && still === tell, JSON.stringify({ q, tell, still }));
    check('竖式：点了小格子，那一句马上换回来', now === q, JSON.stringify({ q, now })); }
  check('竖式：找得到要孩子自己借位的题', await col('-', 'sp.a % 10 < sp.b % 10 && Math.floor(sp.a / 10) % 10 > Math.floor(sp.b / 10) % 10'));
  { await page.waitForTimeout(700); const q = await last(), u = await P('sp.ans % 10'); await key((u + 1) % 10); const tell = await last(); await tap('#world [data-act="bor"][data-k="1"]', 120); const now = await last();
    check('竖式：不够减，叫他借一个；借好了，那一句马上换回来', tell !== q && now === q, JSON.stringify({ q, tell, now })); }

  // 大步小步：到站以后手还在点
  for (const [name, sel] of [['＋10', '#acts .act.one'], ['＋1', '#acts .act.one:nth-of-type(2)'], ['退回一步', '#acts [data-tool]'], ['重来', '#acts [data-tool]:nth-of-type(2)']]) {
    await go(ix('1B12-3'), 'hop', 1); await page.waitForTimeout(700); const st = await P('({ a: sp.a, b: sp.b })'), d = st.b - st.a;
    for (let k = 0; k < Math.floor(d / 10); k++) await tap('#acts .act.one', 60); for (let k = 0; k < d % 10; k++) await tap('#acts .act.one:nth-of-type(2)', 60);
    await tap(sel, 60); await page.waitForTimeout(550); const r = await P('({ tries: r.tries, pos: r.pos, done: r.done })');
    check(`开大步小步：到站以后又点了一下“${name}”，还是一次就对`, r.tries === 0 && r.pos === st.b && r.done, JSON.stringify({ ...st, ...r }));
  }
}

console.log(touch ? '竖着拿的手机，手指' : '电脑，鼠标'); for (const x of res) console.log('  ', x);
console.log('不对的', res.filter((x) => x.startsWith('不对')).length, 'errors', errors);
await browser.close(); server.close();
