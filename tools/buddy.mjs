// 点错了能不能退、十位一组的会不会提醒、小伙伴能不能养，用真的鼠标或手指走一遍。
// 用法：node tools/buddy.mjs [touch]　touch 是竖着拿的手机，画面转了四分之一圈
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import chromium from '@sparticuz/chromium'; import { chromium as pw } from 'playwright-core';
import { STATIONS } from '../site/js/levels.js';
const ix = (id) => { const i = STATIONS.findIndex((x) => x.id === id); if (i < 0) throw new Error('没有这一站：' + id); return i; };   // 按 id 找站，前面再补站也不用改这里
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..', 'site'), touch = process.argv[2] === 'touch';
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const server = http.createServer((req, res) => { const f = path.join(root, req.url === '/' ? 'index.html' : req.url.split('?')[0]); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); }).listen(0);
const browser = await pw.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
const ctx = await browser.newContext(touch ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
const res = [], check = (name, ok, more = '') => res.push(`${ok ? '对' : '不对'} ${name}${ok ? '' : ' ' + more}`);
const KEY = 'number-train-v1', open = async (save) => { await page.goto(`http://localhost:${server.address().port}/`); await page.evaluate(([k, s]) => (s ? localStorage.setItem(k, JSON.stringify(s)) : localStorage.removeItem(k)), [KEY, save]); await page.reload(); await page.waitForTimeout(500); };
const at = (sel) => page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
const tap = async (sel) => { const c = await at(sel); if (touch) await page.touchscreen.tap(c.x, c.y); else await page.mouse.click(c.x, c.y); await page.waitForTimeout(160); };
// 从一个地方拖到另一个地方。手机上发真的触摸，不能用鼠标代替
const cdp = touch ? await ctx.newCDPSession(page).catch(() => null) : null;
const drag = async (a, b) => {
  const pts = Array.from({ length: 9 }, (_, k) => ({ x: a.x + (b.x - a.x) * k / 8, y: a.y + (b.y - a.y) * k / 8 }));
  if (touch) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pts[0]] }); for (const p of pts.slice(1)) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p] }); await page.waitForTimeout(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  else { await page.mouse.move(pts[0].x, pts[0].y); await page.mouse.down(); for (const p of pts.slice(1)) { await page.mouse.move(p.x, p.y); await page.waitForTimeout(16); } await page.mouse.up(); }
  await page.waitForTimeout(250);
};
const S = () => page.evaluate(() => window.__game.state().S), r = (k) => page.evaluate((k) => window.__game.state().P.r[k], k), text = () => page.evaluate(() => window.__game.lastText());
// 刚点过一下就换出来的题，头 450 毫秒点了不算（game.js 的 HOLD）：用代码换题之前先停一停
const rest = () => page.waitForTimeout(460);
const go = async (i, kind, lvl = 1) => await rest() || page.evaluate(([i, kind, lvl]) => { for (let q = 0; q < 60; q++) { window.__game.startStation(i); const { P } = window.__game.state(); P.warm = false; P.n = P.st.rounds; P.lvl = lvl; P.ri = q % P.n; window.__game.nextRound(); const s = P.r.spec; if (s.kind === kind && !s.direct) return true; } return false; }, [i, kind, lvl]);
const base = { lang: 'zh', music: false, voice: false };

// 第一站：十位一组的会摇，有小手
await open(base); await go(ix('1B12-1'), 'count', 2); await page.waitForTimeout(800);
check('十位一组的会摇', await page.evaluate(() => { const g = document.querySelector('#world [data-act="pod"] .nudge'); return !!g && getComputedStyle(g).animationName === 'nudge'; }));
check('小手点着它，话里也说了', await page.evaluate(() => !!document.querySelector('#world .tapme')) && /十位坐在一起/.test(await text()), await text());
{ const before = await r('aboard'); await tap('#world [data-act="pod"] rect[fill-opacity]'); check('点一下上十位，小手收起来', await r('aboard') === before + 10 && await page.evaluate(() => !document.querySelector('#world .tapme'))); }
await open({ ...base, podTaps: 9 }); await go(ix('1B12-1'), 'count', 2); await page.waitForTimeout(400); check('点过几次以后，一开始不再出小手', await page.evaluate(() => !document.querySelector('#world .tapme')));
for (let k = 0; k < 9 && await page.evaluate(() => !!document.querySelector('#world [data-act="one"]')); k++) await tap('#world [data-act="one"] rect[fill-opacity]');
check('只剩它们没点，小手再出来', await page.evaluate(() => !!document.querySelector('#world .tapme')) || (await r('phase')) === 'ask');

// 第二站：点下来、拖下来、一次十位、退回、重来
await go(ix('1B12-2'), 'build'); await page.waitForTimeout(800);
const total = () => r('total'), dis = (k) => page.evaluate((k) => document.querySelectorAll('#acts [data-tool]')[k].disabled, k);
check('一步没走，退回和重来是灰的', await dis(0) && await dis(1));
await tap('.act.ten'); await tap('.act.ten'); await tap('.act.one'); await tap('.act.one'); await tap('.act.one'); check('按钮加人', await total() === 23, await total());
await tap('#world [data-act="off"][data-k="22"]'); check('点一位，下来一位', await total() === 22, await total());
{ const a = await at('#world [data-act="off"][data-k="21"]'), rail = await at('#acts .act.ten'); const b = touch ? { x: rail.x + 90, y: a.y } : { x: a.x, y: rail.y - 90 }; await drag(a, b); check('拖到站台上，下来一位', await total() === 21, await total());
  const c = await at('#world [data-act="off"][data-k="20"]'), d = await at('#world [data-act="off"][data-k="3"]'); await drag(c, d); check('拖到车里别处松手，不下车', await total() === 21, await total()); check('拖完不留东西', await page.evaluate(() => document.querySelector('#fx').childElementCount) === 0); }
await tap('#world [data-act="off10"]'); check('−10，下来十位', await total() === 11, await total());
await tap('#acts [data-tool]'); check('退回一步，十位又回来', await total() === 21, await total());
await tap('#acts [data-tool]:nth-of-type(2)'); check('重来，车空了，按钮又灰了', await total() === 0 && await dis(0), await total());
{ const n = (await r('spec')).n; for (let k = 0; k <= Math.floor(n / 10); k++) await tap('.act.ten'); await tap('.act.go'); check('坐多了，教他把人请下来', /请他下来/.test(await text()) && await page.evaluate(() => !!document.querySelector('#world .tapme')), await text());
  await tap('#acts [data-tool]:nth-of-type(2)'); for (let k = 0; k < Math.floor(n / 10); k++) await tap('.act.ten'); for (let k = 0; k < n % 10; k++) await tap('.act.one'); await tap('.act.go'); check('改对了能发车', await r('done')); }
// 第三站、第十五站的退回
await go(ix('1B12-3'), 'hop', 2); await page.waitForTimeout(500); { const a = await r('pos'); await tap('#acts .act.one'); await page.waitForTimeout(150); const b = await r('pos'); await tap('#acts [data-tool]'); check('大步小步能退回', b !== a && await r('pos') === a, `${a} ${b}`); }
if (await go(ix('1B14-2'), 'share')) { await page.waitForTimeout(700); await tap('#world [data-act="car"][data-k="0"] rect[fill-opacity]'); await tap('#world [data-act="car"][data-k="1"] rect[fill-opacity]'); await tap('#acts [data-tool]'); const c = await r('cars'); check('分座位能退回', c[0] === 1 && c[1] === 0, JSON.stringify(c)); await tap('#acts [data-tool]:nth-of-type(2)'); check('分座位能重来', (await r('cars')).every((x) => !x)); }

// 到站页，再到小伙伴的家
await page.evaluate((i) => { window.__game.startStation(i); const { P, S } = window.__game.state(); S.stars += 12; P.first = P.n; P.marks = Array(P.n).fill(true); P.ri = P.n; window.__game.nextRound(); }, 0); await page.waitForTimeout(900);   // 全线第一站：没有复习题，正好六题
check('到站页：下一站是黄色的，有小手', await page.evaluate(() => { const b = document.querySelector('#r-next'); return b.classList.contains('go') && !!b.querySelector('.hand') && document.querySelectorAll('.marks svg').length === 6; }));
await tap('#r-pet'); await page.waitForTimeout(300); const stars0 = (await S()).stars; await tap('.item[data-id="whale"]'); check('挑一颗蛋', (await S()).pet === 'whale');
await tap('#g-feed'); await page.waitForTimeout(900); { const s = await S(); check('喂一次花 5 颗', s.stars === stars0 - 5 && s.pets.whale === 1, JSON.stringify([stars0, s.stars, s.pets])); }
await tap('#g-feed'); await page.waitForTimeout(2300); check('喂两次就孵出来', (await S()).pets.whale === 2 && /孵出来了/.test(await page.evaluate(() => document.querySelector('#g-tell').textContent)));
{ const s0 = await S(); await tap('#g-feed'); await page.waitForTimeout(400); const s1 = await S(); check('星星不够就不扣', s1.stars === s0.stars && /星星不够/.test(await page.evaluate(() => document.querySelector('#g-tell').textContent)), `${s0.stars} ${s1.stars}`); }
await tap('.item[data-id="fox"]'); check('现在的没养大，不能再挑蛋', (await S()).pet === 'whale' && !('fox' in (await S()).pets));
await tap('#g-close'); await page.waitForTimeout(200); check('关上以后回到到站页', await page.evaluate(() => document.querySelector('#garage').hidden && !document.querySelector('#result').hidden));
await tap('#r-home'); await page.waitForTimeout(300); check('首页站着小伙伴，它也在开车', await page.evaluate(() => !!document.querySelector('#world [data-act="buddy"]') && document.querySelectorAll('#world [clip-path="url(#cdm)"] g').length > 0));
await tap('#world [data-act="buddy"] rect[fill-opacity]'); check('点它也能进家', await page.evaluate(() => !document.querySelector('#garage').hidden));
// 一直喂到最后，再挑第二颗；打扮同一个位置只能戴一样；换列车
await open({ ...base, stars: 900, open: 5, pet: 'whale', pets: { whale: 2 } }); await tap('#h-garage'); for (let k = 0; k < 15; k++) { await page.evaluate(() => document.querySelector('#g-feed').click()); await page.waitForTimeout([3, 8, 14].includes(k) ? 2100 : 620); }
{ const s = await S(); check('喂满 17 次长成，一共花 130 颗', s.pets.whale === 17 && s.stars === 900 - 130 && await page.evaluate(() => !document.querySelector('#g-feed')), JSON.stringify([s.pets, s.stars])); }
await tap('.item[data-id="fox"]'); check('长成以后能再挑一颗', (await S()).pet === 'fox'); await tap('.item[data-id="whale"]');
await tap('.tab[data-t="wear"]'); await tap('.item[data-id="cap"]'); await tap('.item[data-id="party"]'); await tap('.item[data-id="bow"]'); { const s = await S(); check('同一个位置只戴一样', JSON.stringify(s.wear) === '["party","bow"]' && s.items.length === 3 && s.stars === 770 - 70, JSON.stringify([s.wear, s.stars])); }
await tap('.item[data-id="bow"]'); check('再点一下就摘下来，不再扣星星', (await S()).wear.length === 1 && (await S()).stars === 700);
await tap('.tab[data-t="train"]'); await tap('.item[data-id="starry"]'); check('换列车', (await S()).train === 'starry' && (await S()).stars === 500); await tap('#g-close');
// 旧存档（没有小伙伴这几项）照样能用；清空进度真的清空
await open({ lang: 'zh', skin: 'city', music: false, voice: false, stars: 88, train: 'coral', owned: ['mint', 'coral'], open: 7, unlockAll: false, st: { 0: { plays: 2, first: 6, total: 6, lvl: 2, best: 3 } }, mist: [] });
{ const s = await S(); check('旧存档接着用', s.stars === 88 && s.train === 'coral' && s.at === '1B13-2' && s.st['1B12-1'].best === 3 && s.open === undefined && s.pet === '' && await page.evaluate(() => document.querySelector('.stn.cur').dataset.i + ' ' + document.querySelectorAll('.stn:not(.lock)').length) === '14 2'); }   // 旧存档没有 v，是按第几站记的：换成按每一站的 id 记。最前面后来补了八站，首页只放原来第 7 站（现在第 15 站）在的那一段，这一段里开了两站
// 开到哪一站要记进存档。以后在中间加了站，原来开着的那一站不能重新锁上：把车站表临时改成在它前面多一站，再打开看
const finish = (i) => page.evaluate((i) => { window.__game.startStation(i); const { P } = window.__game.state(); P.first = P.n; P.marks = Array(P.n).fill(true); P.ri = P.n; window.__game.nextRound(); }, i);
const more = async (on) => { if (!on) return page.unroute('**/js/levels.js*'); await page.route('**/js/levels.js*', (rt) => { const src = fs.readFileSync(path.join(root, 'js', 'levels.js'), 'utf8'), k = src.indexOf("  { id: '1B12-3'"), e = src.indexOf('\n', k) + 1; rt.fulfill({ contentType: 'text/javascript; charset=utf-8', body: src.slice(0, k) + src.slice(k, e).replace('1B12-3', '1B12-99') + src.slice(k) }); }); };
const cur = () => page.evaluate(() => [+document.querySelector('#h-go').dataset.i, document.querySelectorAll('.stn:not(.lock)').length]);
await open({ ...base, v: 2 }); check('一站没玩，不记开到哪', !(await S()).at);
await finish(ix('1B12-2')); check('玩完一站，记下开到了下一站', (await S()).at === '1B12-3', (await S()).at);
await finish(0); check('回头再玩前面的站，不往回记', (await S()).at === '1B12-3', (await S()).at);
await more(true); await page.reload(); await page.waitForTimeout(700); check('中间加了一站，原来开着的站还开着', (await S()).at === '1B12-3' && (await cur())[0] === ix('1B12-3') + 1, JSON.stringify(await cur())); await more(false);
await open({ ...base, v: 2, at: '', st: { '1B12-2': { plays: 1, first: 6, total: 6, lvl: 2, best: 3 } } }); check('以前没记的存档，打开时补上', (await S()).at === '1B12-3' && await page.evaluate(() => JSON.parse(localStorage.getItem('number-train-v1')).at) === '1B12-3');
await finish(STATIONS.length - 1); check('玩完最后一站，记的是最后一站', (await S()).at === STATIONS[STATIONS.length - 1].id, (await S()).at);
// 二年级：听一听答错了还听得到那个数；牌子装得下字；做到一半换语言，题目跟着换；到站页的号是这一册里的第几站
await open({ ...base, v: 2 });
const dialOf = async (src, lvl) => await rest() || page.evaluate(([i, src, lvl]) => { for (let q = 0; q < 60; q++) { window.__game.startStation(i); const { P } = window.__game.state(); P.warm = false; P.n = P.st.rounds; P.lvl = lvl; P.ri = q % P.n; window.__game.nextRound(); if (P.r.spec.src === src) return true; } return false; }, [ix('2A1-2'), src, lvl]);
{ await dialOf('hear', 1); const { hear } = await r('spec'), said = []; for (let k = 0; k < 3; k++) { await tap('#acts .act.go'); said.push(await text()); } check('听一听，答错几次都还念那个数', said.length === 3 && said.every((x) => x.includes(hear)), JSON.stringify([hear, said])); }
{ let worst = -1e9, bad = ''; for (const lang of ['zh', 'en']) { await open({ ...base, v: 2, lang }); for (let k = 0; k < 12; k++) { await dialOf('words', 1 + k % 3); const x = await page.evaluate(() => { const c = window.__game.state().P.r.spec.card, e = [...document.querySelectorAll('#world text')].find((q) => q.textContent === c), b = e.getBBox(), m = [...e.parentNode.children].find((q) => q.tagName === 'rect').getBBox(); return { c, over: Math.round(Math.max(m.x - b.x, b.x + b.width - m.x - m.width)) }; }); if (x.over > worst) { worst = x.over; bad = x.c; } } } check('牌子上的字不出牌子，两头还留着空', worst <= -20, `${bad} 超出 ${worst}`); }
await open({ ...base, v: 2 });
{ const seen = []; for (const src of ['hear', 'words']) { await dialOf(src, 2); await tap('#b-lang'); const sp = await r('spec'); seen.push([sp.kind, sp.hear, sp.card, await text(), await page.evaluate(() => document.querySelector('#acts .act').textContent + document.querySelector('#world').textContent)].join(' ')); await tap('#b-lang'); } check('拨数拨到一半换成英文，数和牌子也换', seen.every((x) => /^dial/.test(x) && !/[\u4e00-\u9fff]/.test(x)), JSON.stringify(seen)); }
{ await go(ix('2A1-4'), 'cmp3', 2); const n = (await r('spec')).show; await tap('#b-lang'); check('比大小做到一半换成英文，百、十、个也换，题目不变', (await r('spec')).show === n && !/[\u4e00-\u9fff]/.test(await page.evaluate(() => document.querySelector('#world').textContent))); await tap('#b-lang'); }
{ const no = async (id) => { await finish(ix(id)); return page.evaluate(() => document.querySelector('#r-next svg text').textContent); }, a = await no('2A1-1'), b = await no('1B10-1'); check('到站页“下一站”的号是这一册里的第几站', a === '2' && b === '2', `${a} ${b}`); }
// 三位数加减法：数字键连点两下，第二下不算；点错了地方，说的话和这道题对得上；替孩子写上一位的那句话听得到
await open({ ...base, v: 2 });
const g3 = async (id, kind, lvl, want = 'true') => { await rest(); const sp = await page.evaluate(([i, kind, lvl, want]) => { const ok = new Function('s', 'return ' + want); for (let q = 0; q < 600; q++) { if (q % 10 === 0) window.__game.startStation(i); const { P } = window.__game.state(); P.warm = false; P.next = null; P.n = P.st.rounds; P.lvl = lvl; P.ri = q % P.n; window.__game.nextRound(); if (P.r.spec.kind === kind && ok(P.r.spec)) return P.r.spec; } return null; }, [ix(id), kind, lvl, want]); await page.waitForTimeout(250); return sp; };
const keyAt = (d) => `#world [data-act="key"][data-k="${d}"]`, press = async (c) => { if (touch) await page.touchscreen.tap(c.x, c.y); else await page.mouse.click(c.x, c.y); };
const twoTaps = async (sel, gap) => { const c = await at(sel); await press(c); await page.waitForTimeout(gap); await press(c); await page.waitForTimeout(60); };
{ const bad = []; for (const id of ['2A3-1', '2A3-5']) for (const gap of [80, 180, 300]) { const sp = await g3(id, 'col', 1, 's.ans > 99'); await twoTaps(keyAt(sp.ans % 10), gap); if (await r('tries') || await r('c') !== 1) bad.push(`${sp.show} 隔 ${gap}`); } check('竖式：按对了连点两下，第二下不算', !bad.length, bad.join('，')); }
{ const sp = await g3('2A3-7', 'colfix', 2), d = Math.floor(sp.ans / 10 ** (2 - sp.k)) % 10; await tap(`#world [data-act="ad"][data-k="${sp.k}"]`); await page.waitForTimeout(400); await twoTaps(keyAt((d + 1) % 10), 180); check('找错：按错了连点两下，只算一次', await r('tries') === 1, await r('tries')); }
{ const sp = await g3('2A3-1', 'col', 3, 's.ans % 100 % 11 === 0'), k = keyAt(sp.ans % 10); await tap(k); await page.waitForTimeout(400); await tap(k); const a = await r('out'); const s2 = await g3('2A3-1', 'col', 3, 's.ans % 100 % 11 !== 0'); await tap(keyAt(s2.ans % 10)); await tap(keyAt(Math.floor(s2.ans / 10) % 10)); const b = await r('out'); check('竖式：两位的数字一样，隔开按都算；不一样的，连着按也都算', a[1] === a[2] && a[1] !== null && b[1] !== null && !(await r('tries')), JSON.stringify([sp.ans, a, s2.ans, b])); }
{ const sp = await g3('2A3-4', 'col', 2); await tap('#world [data-act="cry"][data-k="0"]'); check('竖式：百位的小格子点早了，不算错，说从个位算起', !(await r('tries')) && /从个位算起/.test(await text()), `${sp.show} ${await text()}`); }
{ const sp = await g3('2A3-5', 'col', 2); await tap('#world [data-act="bor"][data-k="0"]'); const a = await text(); await g3('2A3-6', 'col', 2); await tap('#world [data-act="bor"][data-k="1"]'); const b = await text(); check('竖式：个位不够减却点了百位，说该点十位；够减才说不用借', /点一下十位上的数/.test(a) && /够减，不用借/.test(b), `${sp.show} ${a} ${b}`); }
{ const sp = await g3('2A3-7', 'col', 1, 's.ans > 99'); for (let k = 1; k <= 3; k++) await tap(keyAt((sp.ans + k) % 10)); check('竖式：连错三次，“帮你写上了”和下一位借位的话都在', /我帮你写上了/.test(await text()) && /从百位借一个百/.test(await text()), await text()); }
{ const say = '哪一位不够拿，就点它左边的一格，拆开一个。', got = []; for (const [id, k] of [['2A3-5', 2], ['2A3-6', 1]]) { await g3(id, 'regroup', 1); const sel = `#world [data-act="rg"][data-k="${k}"]`; if (await page.evaluate((s) => !!document.querySelector(s), sel)) await tap(sel + ' rect[fill-opacity]'); got.push([await r('tries'), await text()]); } check('方块：点了不够拿的那一格自己，不算错，说点它左边的', got.every(([n, x]) => !n && x === say), JSON.stringify(got)); }
// 家长页：两册排在一张表里，每一册前面写着册名；两册都有“第一大站”，错题前面也写是哪一册
for (const [lang, a, b] of [['zh', '一年级下册', '二年级上册'], ['en', 'Grade 1 · Book B', 'Grade 2 · Book A']]) {
  await open({ ...base, v: 2, lang, mist: [{ s: '2A1-6', q: '305 ? 350', a: '305', d: 2 }, { s: '1B10-4', q: '9 − 4', a: '6', d: 1 }] }); await tap('#h-parents');
  const x = await page.evaluate(() => { const tr = [...document.querySelectorAll('#panel tr')].slice(1), head = tr.map((e, k) => (e.matches('.bk') ? k : -1)).filter((k) => k >= 0); return { rows: tr.length, head: head.map((k) => [k, tr[k].textContent, tr[k + 1].textContent.match(/^\d+/)[0]]), mist: [...document.querySelectorAll('#panel li')].map((e) => e.textContent) }; });
  check(`家长页每一册前面写着册名 ${lang}`, JSON.stringify(x.head) === JSON.stringify([[0, a, '1'], [ix('2A1-1') + 1, b, '1']]) && x.rows === STATIONS.length + 2, JSON.stringify(x));
  check(`家长页的错题写着是哪一册的 ${lang}`, x.mist.length === 2 && x.mist[0].startsWith(b) && x.mist[1].startsWith(a), JSON.stringify(x.mist));
}
await open(null); await page.evaluate(() => window.__game.startStation(0)); await page.waitForTimeout(200); await page.evaluate(() => document.querySelector('#b-home').click()); await tap('#h-parents'); await page.evaluate(() => document.querySelector('#p-reset').click()); { const s = await S(); check('清空进度先问一遍，没确认不清', Object.keys(s.st).length > 0, JSON.stringify(s.st)); }
await page.evaluate(() => document.querySelector('#p-wipe').click()); { const s = await S(); check('清空进度', !Object.keys(s.st).length && !s.at && !s.pet, JSON.stringify(s.st)); }
console.log(touch ? '手指' : '鼠标', '\n   ' + res.join('\n   ')); console.log('errors', errors);
await browser.close(); server.close(); process.exit(errors.length || res.some((x) => x.startsWith('不对')) ? 1 : 0);
