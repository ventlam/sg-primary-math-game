// 高分屏（像素比 2）的大窗口里，带动画的东西画出来和不带动画时是不是一样清楚。
// 做法：同一个东西，动画停在某一帧截一张，去掉动画、摆在同一个位置再截一张，逐个像素比。
// 用法：node tools/dpr.mjs [2560x1190] [像素比]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import chromium from '@sparticuz/chromium'; import { chromium as pw } from 'playwright-core';
const here = path.dirname(new URL(import.meta.url).pathname), root = path.join(here, '..', 'site');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const server = http.createServer((req, res) => { const f = path.join(root, req.url === '/' ? 'index.html' : req.url.split('?')[0]); if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); }).listen(0);
const [w, h] = (process.argv[2] || '2560x1190').split('x').map(Number), dpr = +(process.argv[3] || 2);
const dir = path.join(here, '..', 'shots', 'dpr'); fs.mkdirSync(dir, { recursive: true });
const browser = await pw.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: true });
const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr })).newPage();
const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`http://localhost:${server.address().port}/`); await page.waitForTimeout(600);
await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('number-train-v1') || '{}'); s.unlockAll = true; s.music = false; s.voice = false; localStorage.setItem('number-train-v1', JSON.stringify(s)); }); await page.reload(); await page.waitForTimeout(600);
// 两张图逐个像素比：返回不一样的像素占多少、最大差多少
const diff = async (a, b) => page.evaluate(async ([a, b]) => {
  const load = (s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + s; });
  const [A, B] = await Promise.all([load(a), load(b)]); const c = document.createElement('canvas'); c.width = A.width; c.height = A.height; const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(A, 0, 0); const da = x.getImageData(0, 0, c.width, c.height).data; x.drawImage(B, 0, 0); const db = x.getImageData(0, 0, c.width, c.height).data;
  let n = 0, max = 0; for (let i = 0; i < da.length; i += 4) { const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2])); if (d > 8) n++; if (d > max) max = d; }
  return { px: c.width * c.height, differ: n, max };
}, [a, b]);
const clipOf = async (sel) => page.evaluate((sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return { x: Math.max(0, Math.floor(r.left) - 30), y: Math.max(0, Math.floor(r.top) - 30), width: Math.ceil(r.width) + 60, height: Math.ceil(r.height) + 60 }; }, sel);
const snap = async (clip, name) => { const b = await page.screenshot({ clip }); fs.writeFileSync(path.join(dir, name + '.png'), b); return b.toString('base64'); };
const out = {};
out.stage = await page.evaluate(() => { const r = (e) => { const b = document.querySelector(e).getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; }; return { stage: r('#stage'), scene: r('#scene'), dpr: devicePixelRatio }; });
// 场景里的东西：进一站，往画面里放一个测试用的乘客，分别套上各种动画
await page.evaluate(() => window.__game.startStation(0)); await page.waitForTimeout(1500);
// 别的会动的东西（云、星星、眨眼）先停住，免得混进来
await page.evaluate(() => { const st = document.createElement('style'); st.id = 'hold'; st.textContent = '#scene *:not(#dpri) { animation: none !important; }'; document.head.appendChild(st); });
const art = `(await import('/js/art.js'))`;
const svgCases = [
  ['对照 两张都不带动画', '', ''],
  ['pop 停在最后一帧', 'class="pop"', ''],
  ['bob 停在半路', 'class="bob" style="animation-play-state:paused;animation-delay:-.45s"', null],
  ['hover 停在半路', 'class="hover" style="animation-play-state:paused;animation-delay:-1.4s"', null],
  ['shake 放完', 'class="shake"', ''],
];
for (const [name, attr, plain] of svgCases) {
  await page.evaluate(async (attr) => { const m = await import('/js/art.js'); document.querySelector('#dprt')?.remove(); document.querySelector('#world').insertAdjacentHTML('beforeend', `<g id="dprt"><g id="dpri" ${attr}>${m.blob(800, 330, 110, 3, {})}<text x="800" y="520" text-anchor="middle" font-size="64" font-weight="800" fill="#1B2A6B">37 + 5</text></g></g>`); }, attr);
  await page.waitForTimeout(900);
  const clip = await clipOf('#dprt'); clip.x -= 20; clip.y -= 40; clip.width += 40; clip.height += 80;
  const a = await snap(clip, 'svg-' + name.split(' ')[0] + '-anim');
  // 去掉动画，摆到动画此刻的位置
  await page.evaluate(() => { const e = document.querySelector('#dpri'); const t = getComputedStyle(e).transform; e.removeAttribute('class'); e.setAttribute('style', `animation:none;transform:${t}`); });
  await page.waitForTimeout(200);
  const b = await snap(clip, 'svg-' + name.split(' ')[0] + '-still');
  out[name] = await diff(a, b);
}
await page.evaluate(() => { document.querySelector('#dprt')?.remove(); document.querySelector('#hold').remove(); });
// 列车进站放完以后，和去掉进站动画比
{
  await page.evaluate(() => window.__game.startStation(0)); await page.waitForTimeout(1600);
  const clip = await clipOf('.trainwrap');
  const a = await snap(clip, 'train-anim');
  await page.evaluate(() => { const st = document.createElement('style'); st.id = 'noanim'; st.textContent = '#scene *, #scene { animation: none !important; }'; document.head.appendChild(st); }); await page.waitForTimeout(200);
  const b = await snap(clip, 'train-still');
  await page.evaluate(() => document.querySelector('#noanim').remove());
  out['列车进站放完（车上的乘客在轻轻晃，会有一点位置差）'] = await diff(a, b);
}
// 页面上的字：题目条刚弹过、回头看看的小黄条正亮着
{
  await page.evaluate(() => { const p = document.querySelector('#prompt'); p.classList.remove('pulse'); void p.offsetWidth; p.classList.add('pulse'); }); await page.waitForTimeout(800);
  const clip = await clipOf('#prompt'); const a = await snap(clip, 'prompt-anim');
  await page.evaluate(() => document.querySelector('#prompt').classList.remove('pulse')); await page.waitForTimeout(150);
  out['题目条弹完'] = await diff(a, await snap(clip, 'prompt-still'));
}
{
  await page.evaluate(() => { const t = document.querySelector('#toast'); t.textContent = '回头看看'; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); t.style.animationPlayState = 'paused'; t.style.animationDelay = '-.8s'; }); await page.waitForTimeout(300);
  const clip = await clipOf('#toast'); const a = await snap(clip, 'toast-anim');
  await page.evaluate(() => { const t = document.querySelector('#toast'); const tr = getComputedStyle(t).transform; t.classList.remove('on'); t.style.cssText = `animation:none;opacity:1;transform:${tr}`; }); await page.waitForTimeout(150);
  out['小黄条亮着'] = await diff(a, await snap(clip, 'toast-still'));
  await page.evaluate(() => { document.querySelector('#toast').style.cssText = ''; });
}
// 首页：出发按钮、站牌
{
  await page.evaluate(() => document.querySelector('#b-home').click()); await page.waitForTimeout(900);
  await snap({ x: 0, y: 0, width: w, height: h }, 'home-full');
  out.home = await page.evaluate(() => { const r = (e) => { const b = document.querySelector(e)?.getBoundingClientRect(); return b && [b.left, b.top, b.width, b.height].map((v) => +v.toFixed(2)); }; return { home: r('#home'), go: r('#h-go'), title: r('#home h1') }; });
}
console.log(JSON.stringify(out, null, 1)); console.log('errors', errors);
await browser.close(); server.close();
