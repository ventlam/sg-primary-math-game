// 隔几天复习、家长页的“今天”，在真的浏览器里走一遍：
// 旧存档升级以后进度一个数不变；到了日子的站在下一站开头出来，答对往后排、答错明天再来；
// 家长页先说今天，再给一组马上能开始的复习；过了一天，“今天”从头记。
// 用法：node tools/review.mjs [touch]　touch 是竖着拿的手机
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import chromium from '@sparticuz/chromium'; import { chromium as pw } from 'playwright-core';
import { STATIONS } from '../site/js/levels.js';
import { dayOf } from '../site/js/review.js';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..', 'site'), touch = process.argv[2] === 'touch';
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const server = http.createServer((req, res) => { const f = path.join(root, req.url === '/' ? 'index.html' : req.url.split('?')[0]); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); }).listen(0);
const browser = await pw.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
const ctx = await browser.newContext(touch ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
const res = [], check = (name, ok, more = '') => res.push(`${ok ? '对' : '不对'} ${name}${ok ? '' : ' ' + more}`);
const KEY = 'number-train-v1', open = async (save) => { await page.goto(`http://localhost:${server.address().port}/`); await page.evaluate(([k, s]) => (s ? localStorage.setItem(k, JSON.stringify(s)) : localStorage.removeItem(k)), [KEY, save]); await page.reload(); await page.waitForTimeout(500); };
const at = (sel) => page.evaluate((sel) => { const e = document.querySelector(sel); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
const tap = async (sel, wait = 200) => { const c = await at(sel); await page.waitForTimeout(120); const d = await at(sel); if (touch) await page.touchscreen.tap(d.x, d.y); else await page.mouse.click(d.x, d.y); await page.waitForTimeout(wait); };
const S = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__game.state().S))), disk = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const now = () => page.evaluate(() => { const { P, screen } = window.__game.state(), r = P && P.r; return { screen, review: !!(P && P.review), ri: P && P.ri, n: P && P.n, src: r && r.src, kind: r && r.spec.kind, warm: r && !!r.spec.warm, done: r && !!r.done, opts: r && r.spec.opts, ans: r && r.spec.ans }; });
// 回头看的题是选隧道或者点星星：点第 k 个
const pickOpt = (k) => page.evaluate((k) => { const g = document.querySelector(`#world [data-act="tun"][data-k="${k}"], #world [data-act="fish"][data-k="${k}"]`); if (g) g.dispatchEvent(new MouseEvent('click', { bubbles: true })); return !!g; }, k);
const answer = async (wrongFirst) => { const s = await now(); if (wrongFirst) { await pickOpt(s.opts.findIndex((x) => x !== s.ans)); await page.waitForTimeout(250); } await pickOpt(s.opts.indexOf(s.ans)); await page.waitForTimeout(1800); };
// 开一站。开头回头看的题有一半是要动手的，这里不会自动答：同一站重新抽，抽到选隧道、点星星为止
const openWarm = async (i) => { await page.evaluate(([i, ids]) => { const g = window.__game; g.startStation(i); const { P, S } = g.state(); for (let k = 0; k < 80 && !['tunnel', 'fish'].includes(P.r.spec.kind); k++) { if (P.r.src != null) delete S.st[ids[P.r.src]].wd; g.nextRound(); } }, [i, STATIONS.map((x) => x.id)]); await page.waitForTimeout(600); };
const panel = async () => { await page.evaluate(() => document.querySelector('#b-home').click()); await page.waitForTimeout(300); await tap('#h-parents'); return page.evaluate(() => ({ today: (document.querySelector('.today') || {}).innerText || '', btn: (document.querySelector('#p-review') || {}).innerText || '', first: document.querySelector('#panel .body').children[1].className, wipe: !!document.querySelector('.wipe #p-reset') })); };
const shut = () => page.evaluate(() => document.querySelector('#p-close').click());
const base = { lang: 'zh', music: false, voice: false, v: 2 }, today = dayOf(Date.now());
// 回头看的题只会是选隧道、点星星的站（别的玩法这里不会自动答）
const easy = STATIONS.map((st, i) => i).filter((i) => { const st = STATIONS[i]; if (!st.quick || st.big) return false; for (let q = 0; q < 40; q++) if (!['tunnel', 'fish'].includes(st.quick(1 + (q % 3)).kind)) return false; return true; });
const book0 = easy.filter((i) => STATIONS[i].id.startsWith('1B')).slice(0, 8), id = (i) => STATIONS[i].id;
const rec = (first, total, more = {}) => ({ plays: 2, first, total, lvl: 2, best: 2, ...more });

/* ───────── 一、旧存档：没有日子，进度不能丢 ───────── */
{
  const st = {}; book0.forEach((i, k) => { st[id(i)] = rec(12 - k, 12); });
  const old = { ...base, stars: 37, at: id(book0[7] + 1), st, mist: [{ s: id(book0[0]), q: '47 − 9', a: '48', d: Date.now() - 5 * 86400000 }], pet: 'p1', pets: { p1: { st: 1, fed: 3 } } };
  await open(old); const d = await disk(), s = await S();
  const keep = (r) => [r.plays, r.first, r.total, r.lvl, r.best].join();
  check('旧存档打开以后，每一站玩过几次、答对几题、难度、星星都没变', book0.every((i) => keep(d.st[id(i)]) === keep(st[id(i)])) && d.stars === 37 && d.at === old.at && d.mist.length === 1 && d.pet === 'p1', JSON.stringify(d.st[id(book0[0])]));
  check('玩过的站都排上了复习的日子，错得最多的今天就到', book0.every((i) => d.st[id(i)].rv) && d.st[id(book0[7])].rv.due === today && d.st[id(book0[0])].rv.due === today + 1, JSON.stringify(book0.map((i) => d.st[id(i)].rv.due - today)));
  const again = async () => { await page.reload(); await page.waitForTimeout(400); return disk(); };
  check('再打开一次，日子不重排', JSON.stringify((await again()).st) === JSON.stringify(d.st));
  const p = await panel();
  check('家长页最上面先说今天；今天没玩，就写今天还没玩', p.first === 'today' && /今天还没玩/.test(p.today) && !/上一次/.test(p.today), JSON.stringify(p));
  check('家长页有马上能开始的复习，写着到了日子的有几站', /有 5 站到了该复习的日子/.test(p.today) && /现在复习 5 题/.test(p.btn) && p.wipe, JSON.stringify(p));
  await shut();
}

/* ───────── 二、到了日子的站，在下一站开头出来 ───────── */
{
  const mk = (due, more = {}) => ({ first: today - 1, step: 0, due, flag: false, last: null, ...more });
  const st = {}; book0.forEach((i, k) => { st[id(i)] = rec(10, 12, { rv: mk(k === 2 ? today - 3 : k === 4 ? today : today + 9) }); });
  st[id(book0[1])].first = 3;   // 一次答对最少的一站，但还没到日子
  await open({ ...base, unlockAll: true, st });
  const far = book0[7] + 1;   // 后面的一站
  await openWarm(far);
  let s = await now();
  check('开头回头看的，是到日子最久的那一站，不是错得最多的那一站', s.warm && s.src === book0[2], JSON.stringify(s));
  await answer(false); let d = await disk();
  check('一次答对：这一站往后排，三天以后再看', d.st[id(book0[2])].rv.step === 1 && d.st[id(book0[2])].rv.due === today + 3 && d.st[id(book0[2])].first === 11, JSON.stringify(d.st[id(book0[2])]));
  check('今天的记录里记上了：做了一题，回头看了一题', d.day && d.day.d === today && d.day.q === 1 && d.day.f === 1 && d.day.rq === 1 && d.day.rf === 1, JSON.stringify(d.day));
  await openWarm(far); s = await now();
  check('再开一站，轮到下一个到日子的', s.warm && s.src === book0[4], JSON.stringify(s));
  await answer(true); d = await disk();
  check('先答错再答对：明天再来，以后多看两次；错题记在它自己那一站', d.st[id(book0[4])].rv.due === today + 1 && d.st[id(book0[4])].rv.flag === true && d.mist[0].s === id(book0[4]), JSON.stringify([d.st[id(book0[4])].rv, d.mist[0]]));
  await openWarm(far); s = await now();
  const before = JSON.stringify(d.st[id(book0[1])].rv);
  check('没有到日子的了，开头看的是以前一次答对最少的那一站', s.warm && s.src === book0[1], JSON.stringify(s));
  await answer(false); d = await disk();
  check('还没到日子的练习，不改它的日子', JSON.stringify(d.st[id(book0[1])].rv) === before, JSON.stringify(d.st[id(book0[1])].rv));
  // 第一次到站：明天回头看；没亮绿灯的多看两次
  await page.evaluate((i) => { window.__game.startStation(i); const { P } = window.__game.state(); P.first = P.n; window.__game.finishStation(); }, book0[7] + 2); await page.waitForTimeout(300);
  const fresh = STATIONS.findIndex((x, i) => i > book0[7] + 2 && x.quick && !x.big && !st[x.id]);
  await page.evaluate((i) => { window.__game.startStation(i); const { P } = window.__game.state(); P.first = 1; window.__game.finishStation(); }, fresh); await page.waitForTimeout(300);
  d = await disk(); const a = d.st[id(book0[7] + 2)], b = d.st[id(fresh)];
  check('第一次到站：记下今天，明天该回头看；没亮绿灯的记着要多看两次', (!STATIONS[book0[7] + 2].quick || STATIONS[book0[7] + 2].big || (a.rv.first === today && a.rv.due === today + 1 && !a.rv.flag)) && b.rv.due === today + 1 && b.rv.flag === true, JSON.stringify([a.rv, b.rv]));
}

/* ───────── 三、家长页：今天做到了什么，再来一组复习 ───────── */
{
  let p = await panel();
  check('今天玩过了：写做了几题、自己一次答对几题、到了哪几站、复习了几题', /做了 3 题，有 2 题是自己一次答对的/.test(p.today) && /到站的有：/.test(p.today) && /复习了 3 题，2 题一次答对/.test(p.today), p.today);
  check('刚弄混的题列在今天里，复习会先出它', /刚弄混的题/.test(p.today) && /会先出今天弄混的题/.test(p.today), p.today);
  await tap('#p-review', 700); let s = await now(); const mixed = book0[4];
  check('点“现在复习”就开始，第一题是今天弄混的那一站', s.screen === 'play' && s.review && s.src === mixed && s.n === 5, JSON.stringify(s));
  const d0 = await disk(), best0 = Object.fromEntries(Object.entries(d0.st).map(([k, v]) => [k, [v.best, v.lvl, v.plays].join()]));
  const srcs = []; for (let k = 0; k < 5; k++) { const q = await now(); srcs.push(q.src); await answer(k === 1); }
  await page.waitForTimeout(600); s = await now(); const d = await disk();
  check('五题来自五个不同的站，做完到“复习完了”', new Set(srcs).size === 5 && s.screen === 'result' && /复习完了/.test(await page.evaluate(() => document.querySelector('#result').innerText)), JSON.stringify([srcs, s.screen]));
  check('复习不动哪一站的星星、难度和玩过几次，只把每一题记回它自己的站', Object.entries(d.st).every(([k, v]) => best0[k] === [v.best, v.lvl, v.plays].join()) && srcs.every((i) => d.st[id(i)].total === d0.st[id(i)].total + srcs.filter((x) => x === i).length), JSON.stringify(srcs));
  check('“复习完了”这一页没有红绿灯，按钮都有提示', await page.evaluate(() => !document.querySelector('#result .light') && [...document.querySelectorAll('#result button')].every((b) => b.dataset.tip)));
  await page.evaluate(() => document.querySelector('#r-home').click()); await page.waitForTimeout(300);
  // 过了一天
  await page.evaluate(() => window.__game.shiftDay(1)); p = await panel();
  check('过了一天：今天还没玩，上一次玩是昨天；昨天答错明天再来的那一站到日子了', /今天还没玩。上一次玩是昨天/.test(p.today) && /到了该复习的日子/.test(p.today) && !/刚弄混/.test(p.today), p.today);
  await shut(); await page.evaluate(() => window.__game.shiftDay(4)); p = await panel();
  check('过了五天：写上一次玩是 5 天前', /上一次玩是 5 天前/.test(p.today), p.today); await shut();
}

/* ───────── 四、新存档、英文 ───────── */
{
  await open(null); let p = await panel();
  check('一站都没玩过：写还没玩过，不出复习按钮', /还没玩过/.test(p.today) && !p.btn && /玩过一站以后/.test(p.today), JSON.stringify(p)); await shut();
  await open({ ...base, lang: 'en', st: { [id(book0[0])]: rec(3, 6) } }); p = await panel();
  check('英文：Today、Not played today、Review now', /Today/.test(p.today) && /Not played today/.test(p.today) && /Review now \(3\)/.test(p.btn), JSON.stringify(p));
  await tap('#p-review', 700); const s = await now();
  check('只玩过一站：同一站出三题', s.review && s.n === 3 && s.src === book0[0], JSON.stringify(s));
}
console.log(res.join('\n')); console.log(`${touch ? '手指（竖着拿的手机）' : '鼠标'}：${res.length} 项，不对的 ${res.filter((x) => x.startsWith('不对')).length} 项`, 'errors', errors.slice(0, 5));
await browser.close(); server.close();
