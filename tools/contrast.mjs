// 量字和底色的对比（规范：文字至少 4.5 比 1）。每个画面截一张图，把每一段字的颜色和它底下实际的颜色比一比。
// 底色从截图里数出来（这一段字的方框里占得最多的几种颜色），所以渐变、半透明、压在场景上的字都量得到；变灰、点错以后的样子也量。
// 用法：node tools/contrast.mjs [space|cloud|city|night] [zh|en] [宽x高]　FROM/TO 只量其中几站，MIN=4.5 换一条线
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
import chromium from '@sparticuz/chromium'; import { chromium as pw } from 'playwright-core';
import { STATIONS } from '../site/js/levels.js'; import { dayOf } from '../site/js/review.js';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..', 'site');
const skin = process.argv[2] || 'space', lang = process.argv[3] || 'zh', [vw, vh] = (process.argv[4] || '1280x800').split('x').map(Number), MIN = +(process.env.MIN || 4.5);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const server = http.createServer((req, res) => { const f = path.join(root, req.url === '/' ? 'index.html' : req.url.split('?')[0]); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); }).listen(0);
const browser = await pw.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
const page = await (await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1 })).newPage();
const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
// 一张 PNG 解成一格一格的颜色（8 位的 RGB 或 RGBA，不隔行）
function png(buf) {
  let p = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (p < buf.length) { const n = buf.readUInt32BE(p), ty = buf.toString('latin1', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + n); if (ty === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; } else if (ty === 'IDAT') idat.push(d); p += 12 + n; }
  const bpp = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), st = w * bpp, out = Buffer.alloc(h * st);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)], a = y * (st + 1) + 1, o = y * st;
    for (let x = 0; x < st; x++) {
      const L = x >= bpp ? out[o + x - bpp] : 0, U = y ? out[o - st + x] : 0, UL = y && x >= bpp ? out[o - st + x - bpp] : 0; let v = raw[a + x];
      if (f === 1) v += L; else if (f === 2) v += U; else if (f === 3) v += (L + U) >> 1; else if (f === 4) { const pa = Math.abs(U - UL), pb = Math.abs(L - UL), pc = Math.abs(L + U - 2 * UL); v += pa <= pb && pa <= pc ? L : pb <= pc ? U : UL; }
      out[o + x] = v & 255;
    }
  }
  return { w, h, bpp, px: out };
}
const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
// 页面里：此刻看得见的每一段字，在哪里、什么颜色、多透明
const texts = () => page.evaluate(() => {
  const out = [], W = innerWidth, H = innerHeight, rgb = (s) => { const m = s.match(/[\d.]+/g); return m ? m.map(Number) : null; };
  const seen = (e) => { for (let q = e; q && q.nodeType === 1; q = q.parentNode) { const cs = getComputedStyle(q); if (cs.display === 'none' || cs.visibility === 'hidden' || q.hidden) return 0; } return 1; };
  const alpha = (e) => { let a = 1; for (let q = e; q && q.nodeType === 1; q = q.parentNode) a *= +getComputedStyle(q).opacity; return a; };
  const tag = (e) => { const p = []; for (let q = e, n = 0; q && q.nodeType === 1 && n < 3; q = q.parentNode, n++) p.unshift(q.id ? '#' + q.id : q.getAttribute('class') ? '.' + q.getAttribute('class').trim().split(/\s+/).slice(0, 2).join('.') : q.tagName.toLowerCase()); return p.join(' '); };
  // 字上面压着的要是透明的点击范围（fill-opacity 0）或者不接点击的东西，字还是看得见的，照样量
  const shown = (e, r) => { const top = document.elementFromPoint(Math.max(1, Math.min(W - 1, (r.left + r.right) / 2)), Math.max(1, Math.min(H - 1, (r.top + r.bottom) / 2))); if (!top || e.contains(top) || top.contains(e)) return true; const cs = getComputedStyle(top); if (top instanceof SVGElement) return cs.pointerEvents === 'none' || +cs.fillOpacity === 0 || cs.fill === 'none' || +cs.opacity === 0; return cs.pointerEvents === 'none' && !top.closest('#toast'); };   // 被提示条盖住的那一下不量
  // 滚动的框里滚出去的字看不见：只量框里露着的那一块，露得太少就不量
  const clip = (e, r) => { let [l, t, rr, b] = [r.left, r.top, r.right, r.bottom]; for (let q = e.parentNode; q && q.nodeType === 1; q = q.parentNode) { const cs = getComputedStyle(q); if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue; const c = q.getBoundingClientRect(); l = Math.max(l, c.left); t = Math.max(t, c.top); rr = Math.min(rr, c.right); b = Math.min(b, c.bottom); } return { left: l, top: t, right: rr, bottom: b, part: Math.max(0, rr - l) * Math.max(0, b - t) / Math.max(1, (r.right - r.left) * (r.bottom - r.top)) }; };
  const add = (e, r0, col, a, txt, own = null) => { const r = e instanceof SVGElement ? r0 : clip(e, r0); if ((r.part != null && r.part < 0.9) || !shown(e, r)) return; const x0 = Math.max(0, Math.floor(r.left)), y0 = Math.max(0, Math.floor(r.top)), x1 = Math.min(W, Math.ceil(r.right)), y1 = Math.min(H, Math.ceil(r.bottom)); if (x1 - x0 < 3 || y1 - y0 < 3 || !col) return; out.push({ own, x0, y0, x1, y1, col: col.slice(0, 3), a: a * (col.length > 3 ? col[3] : 1), txt: txt.trim().slice(0, 16), tag: tag(e), sym: /^[★☆?‹›+−×÷=✓←\s]+$/.test(txt), size: Math.round(parseFloat(getComputedStyle(e).fontSize)), off: !!e.closest('[disabled], .no, .off, .locked, .dim') }); };
  for (const e of document.querySelectorAll('#stage *, body > *')) {
    if (e instanceof SVGElement) { if (e.tagName !== 'text' || !e.textContent.trim() || !seen(e)) continue; const cs = getComputedStyle(e); if (cs.fill === 'none') continue; add(e, e.getBoundingClientRect(), rgb(cs.fill), alpha(e) * +cs.fillOpacity, e.textContent); continue; }
    const own = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()); if (!own.length || !seen(e)) continue;
    const cs = getComputedStyle(e), rg = document.createRange();
    if (e.id === 'toast' && alpha(e) < 0.95) continue;   // 提示条淡入淡出的那一下不量
    for (const n of own) { rg.selectNodeContents(n); for (const r of rg.getClientRects()) add(e, r, parseFloat(cs.webkitTextStrokeWidth) > 0 ? rgb(cs.webkitTextStrokeColor) : rgb(cs.color), alpha(e), n.textContent, parseFloat(cs.webkitTextStrokeWidth) > 0 ? rgb(cs.color) : null); }
  }
  return out;
});
const bag = {}; let looked = 0;
async function look(where) {
  await page.evaluate(() => document.documentElement.classList.add('freeze'));   // 量的这一下把动画停住：晃着、抖着的东西，截图和量位置对得上
  let shot = null; for (let q = 0; q < 3 && !shot; q++) shot = await page.screenshot({ type: 'png', timeout: 20000 }).catch(() => null);   // 机器忙的时候站间小游戏的图偶尔截不下来，多试两回
  if (!shot) { console.log('  这一张没截下来：' + where); await page.evaluate(() => document.documentElement.classList.remove('freeze')); return; }
  const list = await texts(), im = png(shot); await page.evaluate(() => document.documentElement.classList.remove('freeze'));
  for (const t of list) {
    // 底色只看紧挨着笔画的那一圈（离笔画 2 到 4 个像素）：字在白圆片上、圆片外面是别的颜色，或者字框里带进了边线，都不算字的底色
    const far0 = (o) => Math.abs(im.px[o] - t.col[0]) + Math.abs(im.px[o + 1] - t.col[1]) + Math.abs(im.px[o + 2] - t.col[2]);
    const bw = t.x1 - t.x0, bh = t.y1 - t.y0, ink0 = new Uint8Array(bw * bh); let inkN = 0;
    for (const lim of [48, 110]) { if (t.a <= 0.95 || inkN > bw * bh * 0.02) break; ink0.fill(0); inkN = 0; for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (far0(((t.y0 + y) * im.w + t.x0 + x) * im.bpp) < lim) { ink0[y * bw + x] = 1; inkN++; } }   // 字很小的时候笔画的颜色被边缘冲淡了，放宽一点再找一遍
    const grow = (src, k) => { const out = new Uint8Array(src.length); for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { let on = 0; for (let dy = -k; dy <= k && !on; dy++) for (let dx = -k; dx <= k; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < bh && xx >= 0 && xx < bw && src[yy * bw + xx]) { on = 1; break; } } out[y * bw + x] = on; } return out; };
    const ring = inkN > bw * bh * 0.02 && bw * bh < 90000 ? (() => { const a1 = grow(ink0, 1), a4 = grow(ink0, 4); return a4.map((v, k) => v && !a1[k] ? 1 : 0); })() : null;
    const bins = new Map(); let n = 0;
    for (let y = t.y0; y < t.y1; y++) for (let x = t.x0; x < t.x1; x++) { if (ring && !ring[(y - t.y0) * bw + (x - t.x0)]) continue; const o = (y * im.w + x) * im.bpp, k = (im.px[o] >> 3 << 10) | (im.px[o + 1] >> 3 << 5) | (im.px[o + 2] >> 3); const b = bins.get(k); if (b) { b[0]++; b[1] += im.px[o]; b[2] += im.px[o + 1]; b[3] += im.px[o + 2]; } else bins.set(k, [1, im.px[o], im.px[o + 1], im.px[o + 2]]); n++; }
    if (!n) continue;
    const cols = [...bins.values()].map((b) => ({ share: b[0] / n, c: [b[1] / b[0], b[2] / b[0], b[3] / b[0]] })).filter((b) => !t.own || Math.abs(b.c[0] - t.own[0]) + Math.abs(b.c[1] - t.own[1]) + Math.abs(b.c[2] - t.own[2]) > 60).sort((a, b) => b.share - a.share);   // 描了边的字（亮着的星星）：量的是边线和外面的底色，字自己的填色不算底色
    if (!cols.length) continue;
    // 底色：方框里占得多、又不是字本身颜色的那几种。字半透明的时候，先和最多的那种底色混一下再比
    const far = (c, d) => Math.abs(c[0] - d[0]) + Math.abs(c[1] - d[1]) + Math.abs(c[2] - d[2]);
    const base = cols.find((b) => far(b.c, t.col) > 60) || cols[0], ink = t.col.map((v, k) => v * t.a + base.c[k] * (1 - t.a));
    const backs = cols.filter((b) => far(b.c, ink) > 60 && b.share >= Math.min(ring ? 0.2 : 0.12, base.share)).slice(0, 4); if (!backs.length) continue;
    const worst = backs.map((b) => ({ r: ratio(ink, b.c), c: b.c })).sort((a, b) => a.r - b.r)[0]; looked++;
    if (worst.r >= (t.sym ? 3 : MIN)) continue;   // 只有星星、问号、箭头、加减号、对勾的算图形，按 3 比 1
    const key = `${t.tag}　字 ${hex(ink)} 底 ${hex(worst.c.map((v) => Math.round(v / 16) * 16).map((v) => Math.min(255, v)))}${t.off ? '（变灰）' : ''}`, o = bag[key];
    if (!o || worst.r < o.r) bag[key] = { r: worst.r, txt: t.txt, where, size: t.size, n: (o ? o.n : 0) + 1 }; else o.n++;
  }
}
const t0 = dayOf(Date.now()), st = {}; STATIONS.slice(0, 20).forEach((x, k) => { if (!x.big) st[x.id] = { plays: 2, first: 12 - k % 7, total: 12, lvl: 2, best: 1 + k % 3, rv: { first: t0 - 3, step: 0, due: t0 - 1 + k % 3, flag: false, last: null } }; });
const save = { v: 2, lang, skin, voice: false, music: false, unlockAll: false, stars: 40, at: STATIONS[20].id, st, day: { d: t0, q: 24, f: 19, rq: 4, rf: 3, done: [STATIONS[9].id] }, mist: [{ s: STATIONS[10].id, q: '47 − 9', a: '48', d: Date.now() }] };
await page.addInitScript((s) => { if (!sessionStorage.getItem('set')) { localStorage.setItem('number-train-v1', JSON.stringify(s)); sessionStorage.setItem('set', '1'); } }, save);
await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = 'html.freeze *, html.freeze *::before, html.freeze *::after { animation-play-state: paused !important; }'; document.head.append(st); }));
await page.goto(`http://localhost:${server.address().port}/`); await page.waitForTimeout(700);
const js = (code, wait = 350) => page.evaluate(code).then(() => page.waitForTimeout(wait));
const from = +(process.env.FROM || 0), to = +(process.env.TO || STATIONS.length);
if (!process.env.FROM) {
  await look('首页'); await js(`document.querySelector('#h-map').click()`); await look('线路图'); await js(`document.querySelector('#m-close').click()`);
  await js(`window.__game.goHome && window.__game.goHome()`).catch(() => {}); await page.reload(); await page.waitForTimeout(600);
  await js(`document.querySelector('#h-parents').click()`); await look('家长页');
  await js(`document.querySelector('#panel .body').scrollTop = 500`); await look('家长页的表');
  await js(`(() => { const b = document.querySelector('#panel .body'); b.scrollTop = b.scrollHeight; })()`); await look('家长页最下面');
  await js(`document.querySelector('#p-reset').click()`); await look('清空进度的确认框'); await js(`document.querySelector('#p-keep').click()`); await js(`document.querySelector('#p-close').click()`);
  await js(`document.querySelector('#h-garage').click()`, 600); await look('小伙伴'); await page.reload(); await page.waitForTimeout(600);
  await js(`(() => { window.__game.startStation(3); const { P } = window.__game.state(); P.ri = P.n; P.first = 2; P.marks = [true, false, true, false, false, false]; window.__game.nextRound(); })()`, 1500); await look('到站页，黄灯');
  await js(`(() => { window.__game.startStation(3); const { P } = window.__game.state(); P.ri = P.n; P.first = P.n; P.marks = Array(P.n).fill(true); window.__game.nextRound(); })()`, 1500); await look('到站页，绿灯');
  await js(`(() => { window.__game.startReview(); const { P } = window.__game.state(); P.ri = P.n; P.first = 4; P.marks = [true, true, false, true, true]; window.__game.nextRound(); })()`, 1500); await look('复习完了');
  await js(`(() => { window.__game.startStation(0); const { P } = window.__game.state(); P.combo = 5; })()`); await js(`document.querySelector('#b-express').disabled = false; window.__game.state().P.combo = 5; window.__game.nextRound()`); await look('蒸汽满了');
  if (!process.env.NORIDE) for (const kind of ['whack', 'match', 'slice', 'sling', 'guard', 'stars']) { await js(`window.__game.startRide(7, '${kind}')`, 3200); await look('站间小游戏 ' + kind); }
  await page.reload(); await page.waitForTimeout(600);
}
const PER = +(process.env.PER || 0), seenKind = {};
for (let i = from; i < to; i++) for (let ri = 0; ri < STATIONS[i].rounds; ri++) {
  await js(`(() => { window.__game.startStation(${i}); const { P } = window.__game.state(); P.warm = false; P.n = P.st.rounds; P.ri = ${ri}; P.lvl = ${2 + (ri % 2)}; P.next = null; window.__game.nextRound(); })()`, 420);
  const kind = await page.evaluate(() => window.__game.state().P.r.spec.kind); if (PER && (seenKind[kind] = (seenKind[kind] || 0) + 1) > PER) continue;   // PER=3：每种玩法只量前三回（换皮肤只换了车站的颜色，不用八十一站再量一遍）
  await look(`第 ${i + 1} 站第 ${ri + 1} 题 ${kind}`);
  // 点一个错的选项：答错以后的提示、变淡的选项也量
  const wrong = await page.evaluate(() => { const { P } = window.__game.state(), sp = P.r.spec; const b = [...document.querySelectorAll('#acts .choice')].find((x) => +x.dataset.v !== sp.ans); if (b) { b.click(); return true; } const g = [...document.querySelectorAll('#world [data-act="tun"], #world [data-act="fish"], #world [data-act="plank"]')].find((x) => sp.opts && sp.opts[+x.dataset.k] !== sp.ans); if (g) { g.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; } return false; });
  if (wrong) { await page.waitForTimeout(420); await look(`第 ${i + 1} 站第 ${ri + 1} 题 ${kind}，答错一次以后`); }
}
const rows = Object.entries(bag).sort((a, b) => a[1].r - b[1].r);
console.log(`${skin} ${lang} ${vw}×${vh}：量了 ${looked} 段字，对比不到 ${MIN} 的有 ${rows.length} 种`);
for (const [k, v] of rows) console.log(`  ${v.r.toFixed(2)}　${k}　“${v.txt}”　${v.size}px　${v.where}${v.n > 1 ? `　等 ${v.n} 处` : ''}`);
console.log('errors', errors.slice(0, 5));
await browser.close(); server.close();
