// 量站外面那些画面里能点的范围：首页每一段、线路图、家长页、清空进度的确认框、小伙伴的家、到站页、复习完了、六种站间小游戏。
// 站里面的（每种玩法的每一步）一边自动玩一边量：HIT=1 VP=844x390 node tools/play.mjs kids 1 124
// 用法：node tools/hit.mjs [宽x高，默认 844x390] [en]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import chromium from '@sparticuz/chromium'; import { chromium as pw } from 'playwright-core';
import { STATIONS } from '../site/js/levels.js'; import { dayOf } from '../site/js/review.js';
import { watchHits, keepHits, printHits } from './hitwatch.mjs';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..', 'site');
const [vw, vh] = (process.argv[2] || '844x390').split('x').map(Number), lang = process.argv[3] === 'en' ? 'en' : 'zh';
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const server = http.createServer((req, res) => { const f = path.join(root, req.url === '/' ? 'index.html' : req.url.split('?')[0]); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); }).listen(0);
const browser = await pw.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
const page = await (await browser.newContext({ viewport: { width: vw, height: vh }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
const t0 = dayOf(Date.now()), st = {}; STATIONS.forEach((x, k) => { if (k % 3) st[x.id] = { plays: 2, first: 12 - k % 7, total: 12, lvl: 2, best: 1 + k % 3, ...(x.quick && !x.big ? { rv: { first: t0 - 3, step: 0, due: t0 - 1 + k % 3, flag: false, last: null } } : {}) }; });
const save = { v: 2, lang, voice: false, music: false, unlockAll: true, stars: 400, st, pet: '', day: { d: t0, q: 24, f: 19, rq: 4, rf: 3, done: [STATIONS[9].id] }, mist: [{ s: STATIONS[10].id, q: '47 − 9', a: '48', d: Date.now() }] };
await page.addInitScript((s) => { if (!sessionStorage.getItem('set')) { localStorage.setItem('number-train-v1', JSON.stringify(s)); sessionStorage.setItem('set', '1'); } }, save);
await page.goto(`http://localhost:${server.address().port}/`); await page.waitForTimeout(700); await watchHits(page, 120);
const js = (code, wait = 700) => page.evaluate(code).then(() => page.waitForTimeout(wait));
const click = (sel, wait) => js(`(() => { const e = document.querySelector('${sel}'); if (e) e.click(); })()`, wait);
// 首页：一段一段往前翻到头，再翻回来
for (let k = 0; k < 20; k++) await click('#pg-prev, [data-tip="pgPrev"]', 450);
for (let k = 0; k < 20; k++) await click('#pg-next, [data-tip="pgNext"]', 450);
await click('#h-map'); for (const b of await page.$$('#hmap .books button, #hmap [data-book]')) { await b.evaluate((e) => e.click()); await page.waitForTimeout(600); } await click('#m-close');
await click('#h-parents'); await js(`document.querySelector('#panel .body').scrollTop = 400`); await js(`(() => { const b = document.querySelector('#panel .body'); b.scrollTop = b.scrollHeight; })()`);
await click('#p-reset'); await click('#p-keep'); await click('#p-close');
await click('#h-garage', 1800);
const kept = await keepHits(page); await page.reload(); await page.waitForTimeout(700); await watchHits(page, 120);
await js(`(() => { window.__game.startStation(3); const { P } = window.__game.state(); P.ri = P.n; P.first = 2; P.marks = [true, false, true, false, false, false]; window.__game.nextRound(); })()`, 1800);
await js(`(() => { window.__game.startStation(3); const { P } = window.__game.state(); P.ri = P.n; P.first = P.n; P.marks = Array(P.n).fill(true); window.__game.nextRound(); })()`, 1800);
await js(`(() => { window.__game.startReview(); const { P } = window.__game.state(); P.ri = P.n; P.first = 4; P.marks = [true, true, false, true, true]; window.__game.nextRound(); })()`, 1800);
for (const kind of ['whack', 'match', 'slice', 'sling', 'guard', 'stars']) for (const round of [1, 7, 13]) await js(`window.__game.startRide(${round}, '${kind}')`, 4200);
// 坐了人的车：自动玩的孩子很少在车上留这么多人，这里专门摆出来量（两节坐满、第三节三位，“−10”的牌子也在）
await page.evaluate(async () => { const g = window.__game; for (let i = 0; i < 124; i++) { g.startStation(i); const { P } = g.state(); for (let ri = 0; ri < P.st.rounds; ri++) { P.warm = false; P.ri = ri; P.lvl = 2; P.next = null; g.nextRound(); if (g.state().P.r.spec.kind !== 'build') continue; await new Promise((r) => setTimeout(r, 300)); for (let k = 0; k < 2; k++) document.querySelector('.act.ten').click(); for (let k = 0; k < 3; k++) document.querySelector('.act.one').click(); return; } } });
await page.waitForTimeout(2500);
const t = await printHits(page, `${vw}×${vh} ${lang}　站外面的画面　`, kept); console.log('errors', errors.slice(0, 5));
await browser.close(); server.close();
process.exitCode = t.small.length + t.clash.length ? 1 : 0;
