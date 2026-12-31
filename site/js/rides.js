// 站和站之间的小游戏。每种二三十秒，只加星星，不会输。六种轮着来，相邻两段不重样。
import { T, BLOB, BLOB_D, INK, NUM, blob, mini, star, sparkle, ground } from './art.js';

const NS = 'http://www.w3.org/2000/svg';
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const rnd = (a, b) => a + Math.random() * (b - a);
export const ORDER = ['whack', 'match', 'slice', 'sling', 'guard', 'stars'];
// 隔一站玩一局：六种打乱了各出一次，再重新打乱。存在 S.ride 里：n 是每一种玩到第几轮，bag 是这一圈还没出的，last 是刚玩过的，rest 是下一站前面歇一次。
// 以前的存档没有这一项：played 是玩过几站，以前六种照站号轮着来，就当每一种各玩过那么多轮
export const newBag = (played) => ({ n: Object.fromEntries(ORDER.map((k) => [k, Math.floor(played / ORDER.length)])), bag: [], last: '', rest: false });
// 这一站前面玩哪一种、第几轮（越往后越快）；歇一次的时候是 null
export function nextRide(rd, shuffle) {
  if (rd.rest) { rd.rest = false; return null; }
  if (!rd.bag.length) do rd.bag = shuffle(ORDER); while (rd.bag[0] === rd.last);   // 换一圈的时候，不接着出刚玩过的那一种
  const kind = rd.last = rd.bag.shift(); rd.n[kind] = (rd.n[kind] || 0) + 1; rd.rest = true;
  return { kind, lvl: rd.n[kind] };
}
export const KEY = { whack: 'rWhack', match: 'rMatch', slice: 'rSlice', sling: 'rSling', guard: 'rGuard', stars: 'ride' };

const timebar = () => `<rect x="320" y="966" width="960" height="14" rx="7" fill="#fff" opacity=".4"/><rect id="ridebar" x="320" y="966" width="960" height="14" rx="7" fill="#FFC233"/>`;
// 每种游戏共用的一圈：数时间、画时间条、到点收工
function run(env, secs, tick, canEnd = () => true) {
  let t = 0, last = performance.now(), off = false;
  const bar = env.world.querySelector('#ridebar');
  const f = (now) => {
    if (off || !env.alive()) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    tick(dt, t);
    if (bar) bar.setAttribute('width', (Math.max(0, 1 - t / secs) * 960).toFixed(0));
    if (t >= secs && canEnd()) { off = true; env.done(); return; }
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
  return () => { off = true; };
}
// 手指按下、移动、抬起，换算成画面里的坐标
function touch(env, h) {
  const d = (e) => { if (e.target.closest('button')) return; env.wake(); h.down && h.down(env.pt(e), e); };
  const m = (e) => h.move && h.move(env.pt(e), e);
  const u = (e) => h.up && h.up(env.pt(e), e);
  env.stage.addEventListener('pointerdown', d); window.addEventListener('pointermove', m); window.addEventListener('pointerup', u); window.addEventListener('pointercancel', u);
  return () => { env.stage.removeEventListener('pointerdown', d); window.removeEventListener('pointermove', m); window.removeEventListener('pointerup', u); window.removeEventListener('pointercancel', u); };
}
const plus = (x, y, n) => ({ x, y, n, t: 0.7 });
const drawPlus = (l) => l.map((p) => `<text x="${p.x}" y="${(p.y - (0.7 - p.t) * 90).toFixed(0)}" text-anchor="middle" font-family="${NUM}" font-weight="800" font-size="56" fill="${p.n > 0 ? '#FFC233' : '#FF6B6B'}" stroke="#fff" stroke-width="10" paint-order="stroke" opacity="${Math.min(1, p.t * 3).toFixed(2)}">${p.n > 0 ? '+' : '−'}${Math.abs(p.n)}</text>`).join('');
const age = (l, dt) => { for (const p of l) p.t -= dt; return l.filter((p) => p.t > 0); };

/* ───────── 打地鼠：小地鼠一冒头就拍 ───────── */
function moleArt(gold, dizzy, hat) {
  const c = gold ? '#FFC233' : '#B8876B', d = gold ? '#EE9A0A' : '#8F6248', b = gold ? '#FFF0BF' : '#F3D9C4';
  let s = `<circle cx="-56" cy="-66" r="22" fill="${d}"/><circle cx="56" cy="-66" r="22" fill="${d}"/><circle cx="-56" cy="-66" r="10" fill="#FF9DB5"/><circle cx="56" cy="-66" r="10" fill="#FF9DB5"/>`;
  s += `<rect x="-74" y="-84" width="148" height="230" rx="72" fill="${d}"/><rect x="-74" y="-84" width="136" height="230" rx="68" fill="${c}"/><ellipse cx="-4" cy="62" rx="44" ry="54" fill="${b}"/><path d="M-50 -52a60 60 0 0 1 34 -22" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".45"/>`;
  if (dizzy) s += `<path d="M-42 -34l26 20m0 -20l-26 20M16 -34l26 20m0 -20l-26 20" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`;
  else for (const x of [-28, 28]) s += `<circle cx="${x}" cy="-24" r="21" fill="#fff"/><circle cx="${x + 3}" cy="-21" r="12" fill="${INK}"/><circle cx="${x + 8}" cy="-27" r="4.5" fill="#fff"/>`;
  s += `<ellipse cx="0" cy="6" rx="17" ry="12" fill="#FF7A9A"/><rect x="-11" y="18" width="22" height="20" rx="5" fill="#fff" stroke="${d}" stroke-width="3"/><path d="M0 18v20" stroke="${d}" stroke-width="3"/>`;
  if (gold) s += star(0, 78, 26, '#fff');
  if (hat) s += `<path d="M-66 -62a66 60 0 0 1 132 0z" fill="#FF8A4C" stroke="#E0641F" stroke-width="5"/><rect x="-80" y="-70" width="160" height="20" rx="10" fill="#FF8A4C" stroke="#E0641F" stroke-width="5"/><rect x="-10" y="-118" width="20" height="50" rx="8" fill="#FFD9A8"/>`;
  s += `<circle cx="0" cy="-14" r="104" fill="#fff" opacity=".14"/><circle cx="0" cy="-14" r="104" fill="none" stroke="#fff" stroke-width="6" opacity=".75"/><path d="M-78 -64a100 100 0 0 1 52 -42" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".8"/>`;
  return s;
}
export function whack(env) {
  const H = [], L = env.lvl;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) H.push({ x: 400 + c * 400, y: 610 + r * 215, p: 0, up: false, t: 0, hit: false, gold: false });
  const bg = () => ground(440) + H.map((h) => `<ellipse cx="${h.x}" cy="${h.y + 6}" rx="166" ry="58" fill="${T.edge}" opacity=".55"/><ellipse cx="${h.x}" cy="${h.y}" rx="156" ry="52" fill="${T.plat1}" stroke="${T.edge}" stroke-width="5"/><ellipse cx="${h.x}" cy="${h.y}" rx="140" ry="44" fill="${T.dark}"/><ellipse cx="${h.x}" cy="${h.y + 8}" rx="118" ry="30" fill="#000" opacity=".25"/>`).join('');
  env.world.innerHTML = `<g id="ridebg">${bg()}</g>` + H.map((h, i) => `<clipPath id="mh${i}"><path d="M${h.x - 140} ${h.y - 330}H${h.x + 140}V${h.y}A140 44 0 0 1 ${h.x - 140} ${h.y}z"/></clipPath><g clip-path="url(#mh${i})"><g id="mo${i}"></g></g>`).join('') + timebar();
  const M = H.map((h, i) => env.world.querySelector('#mo' + i));
  let spawn = 0.7, pl = [];
  const stop1 = touch(env, { down(p) {
    let best = null;
    for (const h of H) if (h.p > 0.4 && !h.hit && Math.abs(p.x - h.x) < 160 && p.y > h.y - 300 && p.y < h.y + 60) best = h;
    if (!best) return;
    if (best.pal) { best.hit = true; best.t = 0.3; env.add(-1); env.sfx('wrong'); pl.push(plus(best.x, best.y - 250, -1)); return; }
    if (best.hat) { best.hat = false; best.t = Math.max(best.t, 0.9); M[H.indexOf(best)].innerHTML = moleArt(false, false, false); env.sfx('tap'); pl.push({ x: best.x + 150, y: best.y - 250, vx: 1, hat: true, t: 0.5, n: 0 }); return; }
    best.hit = true; best.t = 0.3; M[H.indexOf(best)].innerHTML = moleArt(best.gold, true);
    const n = best.gold ? 3 : 1; env.add(n); env.sfx(best.gold ? 'ten' : 'star'); pl.push(plus(best.x, best.y - 250, n));
  } });
  const stop2 = run(env, 20, (dt, t) => {
    spawn -= dt;
    const free = H.filter((h) => !h.up && h.p < 0.03);
    if (spawn <= 0 && t < 18.6 && free.length > (L > 1 ? 2 : 3)) {
      const h = free[R(0, free.length - 1)]; h.up = true; h.hit = false; h.gold = Math.random() < 0.14; h.hat = L > 1 && !h.gold && Math.random() < (L > 2 ? 0.46 : 0.34);
      // 第七轮起，小乘客也会从洞里探出头来，拍到要扣一颗星
      h.pal = L > 6 && !h.gold && !h.hat && t > 2 && Math.random() < 0.2; h.t = (L > 3 ? 1.32 : L > 2 ? 1.45 : L > 1 ? 1.65 : 1.9) - Math.min(0.6, t * 0.035) + (h.hat ? 0.5 : 0);
      M[H.indexOf(h)].innerHTML = h.pal ? blob(0, -8, 96, R(0, 9)) : moleArt(h.gold, false, h.hat); spawn = Math.max(L > 3 ? 0.3 : L > 2 ? 0.34 : L > 1 ? 0.4 : 0.5, (L > 2 ? 0.68 : L > 1 ? 0.8 : 0.95) - t * 0.025);
    }
    H.forEach((h, i) => {
      if (h.up) { h.t -= dt; if (h.t <= 0) h.up = false; }
      h.p += ((h.up ? 1 : 0) - h.p) * Math.min(1, dt * 11);
      M[i].setAttribute('transform', `translate(${h.x} ${(h.y + 200 - h.p * 282).toFixed(1)})`);
    });
    pl = age(pl, dt); env.fx.innerHTML = drawPlus(pl.filter((p) => !p.hat)) + pl.filter((p) => p.hat).map((p) => `<g transform="translate(${(p.x - p.t * 240).toFixed(0)} ${(p.y - Math.sin(p.t * 6) * 60).toFixed(0)}) rotate(${(p.t * 500).toFixed(0)})"><path d="M-66 0a66 60 0 0 1 132 0z" fill="#FF8A4C" stroke="#E0641F" stroke-width="5"/></g>`).join('');
  });
  return { bg, stop() { stop1(); stop2(); }, debug: () => H.filter((h) => h.p > 0.6 && !h.hit && !h.pal).map((h) => ({ x: h.x, y: h.y - 120 })) };
}

/* ───────── 消消乐：挨着的两个换一换，三个一样的排成一排就消掉 ───────── */
const GEM = [
  () => star(0, 0, 52),
  () => `<circle r="42" fill="#4D9BFF" stroke="#2C74DE" stroke-width="6"/><ellipse rx="60" ry="15" fill="none" stroke="#BFE2FF" stroke-width="8" transform="rotate(-18)"/><path d="M-26 -22a34 34 0 0 1 26 -12" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"/>`,
  () => `<path d="M0 44C-70 2 -50 -50 -20 -44C-8 -42 0 -32 0 -24C0 -32 8 -42 20 -44C50 -50 70 2 0 44z" fill="#FF6B8E" stroke="#E0464F" stroke-width="6" stroke-linejoin="round"/><path d="M-30 -24a16 16 0 0 1 14 -8" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"/>`,
  () => `<path d="M0 -54L48 0L0 54L-48 0z" fill="#2FD3B0" stroke="#14A98B" stroke-width="6" stroke-linejoin="round"/><path d="M0 -54L18 0L0 54L-18 0z" fill="#fff" opacity=".28"/>`,
  () => `<rect x="-42" y="-42" width="84" height="84" rx="20" fill="#A77BFF" stroke="#7F52E4" stroke-width="6"/><path d="M-24 -22h22" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".7"/><circle cx="-14" cy="6" r="6" fill="${INK}"/><circle cx="14" cy="6" r="6" fill="${INK}"/><path d="M-9 20q9 8 18 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
  () => `<path d="M0 -50L52 40H-52z" fill="#FF9E3D" stroke="#E0741A" stroke-width="6" stroke-linejoin="round"/><path d="M-8 -22L-26 12" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".7"/>`,
  // 第七轮起多出来的一种：白云
  () => `<path d="M-34 34a26 26 0 0 1 -6 -51a34 34 0 0 1 64 -10a28 28 0 0 1 22 49a16 16 0 0 1 -12 12z" fill="#fff" stroke="#7FB4E8" stroke-width="6" stroke-linejoin="round"/><circle cx="-12" cy="4" r="6" fill="${INK}"/><circle cx="14" cy="4" r="6" fill="${INK}"/><path d="M-6 17q7 7 14 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
];
export function match(env) {
  const K = env.lvl > 6 ? 6 : env.lvl > 1 ? 5 : 4 /* 图案的种类是 K + 1 */, C = 6, RW = 5, Z = 126, X0 = (1600 - C * Z) / 2, Y0 = 232;
  const bg = () => {
    let s = `<rect x="${X0 - 20}" y="${Y0 - 6}" width="${C * Z + 40}" height="${RW * Z + 40}" rx="40" fill="${T.frame}" opacity=".3"/><rect x="${X0 - 20}" y="${Y0 - 20}" width="${C * Z + 40}" height="${RW * Z + 40}" rx="40" fill="${T.id === 'night' ? '#17174F' : '#fff'}" opacity="${T.id === 'night' ? 0.55 : 0.6}"/><rect x="${X0 - 20}" y="${Y0 - 20}" width="${C * Z + 40}" height="${RW * Z + 40}" rx="40" fill="none" stroke="${T.id === 'night' ? T.inkSoft : T.frame}" stroke-width="6" opacity=".55"/>`;
    for (let r = 0; r < RW; r++) for (let c = 0; c < C; c++) if ((r + c) % 2) s += `<rect x="${X0 + c * Z + 5}" y="${Y0 + r * Z + 5}" width="${Z - 10}" height="${Z - 10}" rx="26" fill="#fff" opacity="${T.id === 'night' ? 0.1 : 0.55}"/>`;
    return s;
  };
  env.world.innerHTML = `<g id="ridebg">${bg()}</g><clipPath id="cbd"><rect x="${X0 - 10}" y="${Y0 - 10}" width="${C * Z + 20}" height="${RW * Z + 20}" rx="30"/></clipPath><g clip-path="url(#cbd)"><g id="gems"></g></g>` + timebar();
  const layer = env.world.querySelector('#gems');
  const pos = (r, c) => `translate(${X0 + c * Z + Z / 2}px, ${Y0 + r * Z + Z / 2}px)`;
  let grid = [], busy = false, sel = null, drag = null, idle = 2.5, chain = 0, hint = [], dead = false, pl = [];
  const after = (ms, fn) => setTimeout(() => { if (!dead && env.alive()) fn(); }, ms);
  const mk = (k, r, c, from) => { const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'gem'); g.innerHTML = `<g>${GEM[k]()}</g>`; g.style.transform = pos(from == null ? r : from, c); layer.appendChild(g); return { k, g }; };
  const kinds = () => {
    const a = [];
    for (let r = 0; r < RW; r++) { a.push([]); for (let c = 0; c < C; c++) { let k; do k = R(0, K); while ((c > 1 && a[r][c - 1] === k && a[r][c - 2] === k) || (r > 1 && a[r - 1][c] === k && a[r - 2][c] === k)); a[r].push(k); } }
    return a;
  };
  const find = (a) => {
    const cells = new Set(); let runs = 0, long = 0;
    const scan = (n, m, at) => { for (let i = 0; i < n; i++) { let s = 0; for (let j = 1; j <= m; j++) if (j === m || at(i, j) !== at(i, s)) { if (j - s >= 3) { runs++; if (j - s > 3) long++; for (let q = s; q < j; q++) cells.add(at(i, q, true)); } s = j; } } };
    scan(RW, C, (i, j, key) => (key ? i + ',' + j : a[i][j])); scan(C, RW, (i, j, key) => (key ? j + ',' + i : a[j][i]));
    return { cells, runs, long };
  };
  const ks = () => grid.map((row) => row.map((x) => x.k));
  const move = (a = ks()) => {
    for (let r = 0; r < RW; r++) for (let c = 0; c < C; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const r2 = r + dr, c2 = c + dc; if (r2 >= RW || c2 >= C) continue;
      [a[r][c], a[r2][c2]] = [a[r2][c2], a[r][c]]; const ok = find(a).runs > 0; [a[r][c], a[r2][c2]] = [a[r2][c2], a[r][c]];
      if (ok) return [[r, c], [r2, c2]];
    }
    return null;
  };
  const fresh = () => { let a; do a = kinds(); while (!move(a)); return a; };
  const a0 = fresh(); for (let r = 0; r < RW; r++) { grid.push([]); for (let c = 0; c < C; c++) grid[r].push(mk(a0[r][c], r, c)); }
  const setSel = (p) => { if (sel) grid[sel[0]][sel[1]].g.classList.remove('sel'); sel = p; if (p) grid[p[0]][p[1]].g.classList.add('sel'); };
  const unhint = () => { hint.forEach((g) => g.classList.remove('hintw')); hint = []; idle = 0; };
  const sw = (a, b) => { const x = grid[a[0]][a[1]], y = grid[b[0]][b[1]]; grid[a[0]][a[1]] = y; grid[b[0]][b[1]] = x; y.g.style.transform = pos(a[0], a[1]); x.g.style.transform = pos(b[0], b[1]); };
  function trySwap(a, b) {
    busy = true; unhint(); setSel(null); sw(a, b); env.sfx('tap');
    after(230, () => { const m = find(ks()); if (!m.runs) { sw(a, b); env.sfx('wrong'); after(230, () => { busy = false; }); } else { chain = 0; clear(m); } });
  }
  function clear(m) {
    chain++; const n = m.runs + m.long + chain - 1; env.add(n); env.sfx(chain > 1 || m.long ? 'ten' : 'star');
    let sx = 0, sy = 0; for (const key of m.cells) { const [r, c] = key.split(',').map(Number); grid[r][c].g.classList.add('gone'); sx += c; sy += r; }
    pl.push(plus(X0 + (sx / m.cells.size + 0.5) * Z, Y0 + (sy / m.cells.size + 0.5) * Z, n));
    after(210, () => {
      for (const key of m.cells) { const [r, c] = key.split(',').map(Number); grid[r][c].g.remove(); grid[r][c] = null; }
      const born = [];
      for (let c = 0; c < C; c++) {
        let w = RW - 1;
        for (let r = RW - 1; r >= 0; r--) if (grid[r][c]) { if (w !== r) { grid[w][c] = grid[r][c]; grid[r][c] = null; grid[w][c].g.style.transform = pos(w, c); } w--; }
        const n2 = w + 1; for (let r = w; r >= 0; r--) { grid[r][c] = mk(R(0, K), r, c, r - n2); born.push([r, c]); }
      }
      void layer.getBoundingClientRect();
      requestAnimationFrame(() => born.forEach(([r, c]) => { if (grid[r][c]) grid[r][c].g.style.transform = pos(r, c); }));
      after(330, () => {
        const m2 = find(ks()); if (m2.runs) return clear(m2);
        if (!move()) { const a = fresh(); for (let r = 0; r < RW; r++) for (let c = 0; c < C; c++) { grid[r][c].k = a[r][c]; grid[r][c].g.innerHTML = `<g>${GEM[a[r][c]]()}</g>`; } }
        busy = false; idle = 0;
      });
    });
  }
  const cell = (p) => { const c = Math.floor((p.x - X0) / Z), r = Math.floor((p.y - Y0) / Z); return r >= 0 && r < RW && c >= 0 && c < C ? [r, c] : null; };
  const stop1 = touch(env, {
    down(p) {
      const q = cell(p); if (!q || busy) return; unhint();
      if (sel && Math.abs(sel[0] - q[0]) + Math.abs(sel[1] - q[1]) === 1) { trySwap(sel, q); return; }
      setSel(q); drag = { q, p };
    },
    move(p) {
      if (!drag || busy) return; const dx = p.x - drag.p.x, dy = p.y - drag.p.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < Z * 0.42) return;
      const q = Math.abs(dx) > Math.abs(dy) ? [drag.q[0], drag.q[1] + Math.sign(dx)] : [drag.q[0] + Math.sign(dy), drag.q[1]]; const a = drag.q; drag = null;
      if (q[0] >= 0 && q[0] < RW && q[1] >= 0 && q[1] < C) trySwap(a, q);
    },
    up() { drag = null; },
  });
  const stop2 = run(env, 32, (dt) => {
    if (!busy && !hint.length) { idle += dt; if (idle > 4) { const m = move(); if (m) { hint = m.map(([r, c]) => grid[r][c].g); hint.forEach((g) => g.classList.add('hintw')); } } }
    pl = age(pl, dt); env.fx.innerHTML = drawPlus(pl);
  }, () => !busy);
  return { bg, stop() { dead = true; stop1(); stop2(); }, debug: () => { if (busy) return null; const m = move(); return m && m.map(([r, c]) => ({ x: X0 + c * Z + Z / 2, y: Y0 + r * Z + Z / 2 })); } };
}

/* ───────── 切果子：果子飞上来，手指划过去切开 ───────── */
const LEAF = `<path d="M0 -60q4 -22 22 -30" fill="none" stroke="#7A5A3A" stroke-width="7" stroke-linecap="round"/><path d="M8 -78q30 -22 50 0q-26 18 -50 0z" fill="#5CCB6B"/>`;
function fruitArt(f) {
  if (f.pal) return `<g transform="translate(${f.x.toFixed(1)} ${f.y.toFixed(1)})">${blob(0, 4, 44, f.c + 5)}<circle r="74" fill="#fff" opacity=".22"/><circle r="74" fill="none" stroke="#fff" stroke-width="6" opacity=".85"/><path d="M-52 -36a62 62 0 0 1 30 -28" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/></g>`;
  const c = f.gold ? '#FFC233' : BLOB[f.c], d = f.gold ? '#EE9A0A' : BLOB_D[f.c];
  return `<g transform="translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) rotate(${f.rot.toFixed(0)}) scale(${f.big ? 1.42 : 1})">${LEAF}<circle r="64" fill="${c}" stroke="${d}" stroke-width="6"/><path d="M46 -42A61 61 0 0 1 -36 50A72 72 0 0 0 46 -42z" fill="${d}" opacity=".45"/><ellipse cx="-24" cy="-26" rx="20" ry="11" fill="#fff" opacity=".6" transform="rotate(-30 -24 -26)"/>${f.gold ? star(0, 6, 30, '#fff') : ''}${f.big && f.hp < 2 ? `<path d="M-8 -60L10 -30L-10 -4L12 26L-4 60" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M-8 -60L10 -30L-10 -4L12 26L-4 60" fill="none" stroke="${d}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</g>`;
}
function halfArt(h) {
  if (h.pal) return `<g transform="translate(${h.x.toFixed(1)} ${h.y.toFixed(1)}) rotate(${h.rot.toFixed(0)})" opacity="${Math.min(1, h.t * 2.5).toFixed(2)}">${blob(0, 4, 44, h.c + 5)}</g>`;
  const c = h.gold ? '#FFC233' : BLOB[h.c], d = h.gold ? '#EE9A0A' : BLOB_D[h.c];
  return `<g transform="translate(${h.x.toFixed(1)} ${h.y.toFixed(1)}) rotate(${h.rot.toFixed(0)}) scale(${h.side} 1)" opacity="${Math.min(1, h.t * 2.5).toFixed(2)}"><path d="M0 -64A64 64 0 0 0 0 64z" fill="${c}" stroke="${d}" stroke-width="6" stroke-linejoin="round"/><path d="M-3 -52A52 52 0 0 0 -3 52z" fill="#FFF6DD"/><circle cx="-20" cy="-12" r="5" fill="${d}"/><circle cx="-26" cy="16" r="5" fill="${d}"/></g>`;
}
export function slice(env) {
  const G = 1050, L = env.lvl; let F = [], Hs = [], trail = [], pl = [], spawn = 0.5, last = null, clock = 0;
  const bg = () => ground(900);
  env.world.innerHTML = `<g id="ridebg">${bg()}</g>` + timebar();
  const cut = (f) => {
    if (f.pal) { f.cut = true; env.add(-1); env.sfx('wrong'); pl.push(plus(f.x, f.y - 80, -1)); Hs.push({ pal: true, x: f.x, y: f.y, vx: f.vx, vy: -300, rot: 0, vr: 500, c: f.c, t: 0.8 }); return; }
    // 第七轮起有大果子：第一下只切出一道口子，要再划一下才切开
    if (f.big && f.hp > 1) { if (f.cool > 0) return; f.hp--; f.cool = 0.3; f.vy = Math.min(f.vy, -380); env.sfx('tap'); return; }
    if (f.cool > 0) return;
    f.cut = true; const n = f.gold ? 3 : f.big ? 2 : 1; env.add(n); env.sfx(f.gold ? 'ten' : 'star'); pl.push(plus(f.x, f.y - 80, n));
    for (const side of [-1, 1]) Hs.push({ x: f.x, y: f.y, vx: f.vx - side * 190, vy: f.vy - 160, rot: f.rot, vr: -side * 220, side: -side, c: f.c, gold: f.gold, t: 0.8 });
  };
  const seg = (a, b, f) => { const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy; let u = L ? ((f.x - a.x) * dx + (f.y - a.y) * dy) / L : 0; u = Math.max(0, Math.min(1, u)); return Math.hypot(f.x - a.x - u * dx, f.y - a.y - u * dy); };
  const sweep = (a, b) => { for (const f of F) if (!f.cut && seg(a, b, f) < (f.big ? 118 : 88)) cut(f); };
  const stop1 = touch(env, {
    down(p) { last = p; trail = [{ ...p, t: clock }]; sweep(p, p); },
    move(p) { if (!last) return; sweep(last, p); last = p; trail.push({ ...p, t: clock }); },
    up() { last = null; },
  });
  const stop2 = run(env, 21, (dt, t) => {
    clock = t; spawn -= dt;
    if (spawn <= 0 && t < 18.5) {
      const n = t > 6 && Math.random() < (L > 1 ? 0.55 : 0.35) ? 2 : 1;
      for (let k = 0; k < n; k++) { const x = rnd(280, 1320); F.push({ x, y: 1070, vx: (800 - x) * rnd(0.15, 0.5), vy: -rnd(1130, 1290), rot: rnd(0, 360), vr: rnd(-120, 120), c: R(0, 4), gold: Math.random() < 0.12, pal: L > 1 && t > 2 && Math.random() < (L > 2 ? 0.28 : 0.2) }); const f = F[F.length - 1]; if (L > 6 && !f.pal && !f.gold && t > 2 && Math.random() < 0.24) { f.big = true; f.hp = 2; } }
      spawn = L > 3 ? rnd(0.44, 0.72) : L > 2 ? rnd(0.5, 0.8) : L > 1 ? rnd(0.6, 0.95) : rnd(0.75, 1.15);
    }
    for (const f of F) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += G * dt; f.rot += f.vr * dt; if (f.cool > 0) f.cool -= dt; }
    F = F.filter((f) => !f.cut && !(f.y > 1100 && f.vy > 0));
    for (const h of Hs) { h.x += h.vx * dt; h.y += h.vy * dt; h.vy += G * dt; h.rot += h.vr * dt; h.t -= dt; }
    Hs = Hs.filter((h) => h.t > 0);
    trail = trail.filter((p) => t - p.t < 0.2); pl = age(pl, dt);
    let s = F.map(fruitArt).join('') + Hs.map(halfArt).join('');
    if (trail.length > 1) s += `<polyline points="${trail.map((p) => p.x.toFixed(0) + ',' + p.y.toFixed(0)).join(' ')}" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>`;
    env.fx.innerHTML = s + drawPlus(pl);
  });
  return { bg, stop() { stop1(); stop2(); }, debug: () => F.filter((f) => !f.pal && f.y > 260 && f.y < 860).map((f) => ({ x: f.x, y: f.y })) };
}

/* ───────── 弹弓打积木：往后拉，松手，把积木打下来 ───────── */
export function sling(env) {
  const GY = 820, AX = 310, AY = 560, B = 100, CX = [1010, 1114, 1218, 1322], G = 1500, RB = 38, L = env.lvl;
  let cols = [], tops = new Set(), ball = null, pull = null, fly = [], pl = [], wait = 0.2, shots = 0, pending = false;
  const bg = () => ground(GY) + `<path d="M${AX} ${GY}V${AY + 90}M${AX} ${AY + 96}L${AX - 44} ${AY + 6}M${AX} ${AY + 96}L${AX + 44} ${AY + 6}" fill="none" stroke="${T.frame}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/><path d="M${AX - 6} ${GY - 10}V${AY + 100}" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".3"/><ellipse cx="${AX}" cy="${GY + 4}" rx="60" ry="10" fill="#1b2163" opacity=".14"/>`;
  env.world.innerHTML = `<g id="ridebg">${bg()}</g>` + timebar();
  const tower = () => {
    cols = CX.map(() => []); tops = new Set();
    CX.forEach((x, i) => { const h = L > 1 ? R(3, 5) : R(2, 4); for (let j = 0; j < h; j++) cols[i].push({ y: GY - B / 2 - j * B - 500 - j * 40, vy: 0, c: R(0, 4), hp: L > 1 && Math.random() < (L > 3 ? 0.55 : L > 2 ? 0.45 : 0.3) ? 2 : 1 }); });
    const a = R(0, 3); tops.add(a); tops.add((a + R(1, 3)) % 4);
  };
  tower();
  const ballArt = (x, y) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="${RB}" fill="#FF6BB5" stroke="#D94C95" stroke-width="6"/><circle cx="-12" cy="-6" r="10" fill="#fff"/><circle cx="14" cy="-6" r="10" fill="#fff"/><circle cx="-9" cy="-5" r="5.5" fill="${INK}"/><circle cx="17" cy="-5" r="5.5" fill="${INK}"/><path d="M-8 14q9 8 18 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M-26 -18a30 30 0 0 1 16 -14" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/></g>`;
  const blockArt = (x, y, c, rot = 0, o = 1, hp = 1) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(0)})" opacity="${o.toFixed(2)}"><rect x="${-B / 2 + 3}" y="${-B / 2 + 3}" width="${B - 6}" height="${B - 6}" rx="20" fill="${hp > 1 ? '#A9AEC9' : BLOB[c]}" stroke="${hp > 1 ? '#7C82A6' : BLOB_D[c]}" stroke-width="6"/>${hp > 1 ? `<circle cx="-22" cy="18" r="9" fill="#7C82A6" opacity=".6"/><circle cx="20" cy="-6" r="12" fill="#7C82A6" opacity=".6"/><circle cx="8" cy="26" r="6" fill="#7C82A6" opacity=".6"/>` : ''}<path d="M${-B / 2 + 6} ${B / 2 - 30}h${B - 12}v8a19 19 0 0 1 -19 19h${-(B - 50)}a19 19 0 0 1 -19 -19z" fill="#1b2163" opacity=".16"/><path d="M${-B / 2 + 22} ${-B / 2 + 24}h28" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".6"/></g>`;
  // 第七轮起，路上有一朵云慢慢上下飘，球碰到它会弹回来
  const cloud = L > 6 ? { x: 690, y: 430 } : null;
  const vel = () => { let dx = AX - pull.x, dy = AY - pull.y; const L = Math.hypot(dx, dy), m = Math.min(L, 240); if (L > 0) { dx = dx / L * m; dy = dy / L * m; } return { dx, dy, vx: dx * 7.4, vy: dy * 7.4, m }; };
  const stop1 = touch(env, {
    down(p) { if (!ball && wait <= 0) pull = p; },
    move(p) { if (pull) pull = p; },
    up() {
      if (!pull) return; const v = vel(); pull = null;
      if (v.m < 40 || v.dx < 20) return;
      ball = { x: AX, y: AY, vx: v.vx, vy: v.vy, b: 0 }; shots++; env.sfx('hop');
    },
  });
  const knock = (i, j) => {
    const b = cols[i][j];
    if (b.hp > 1) { b.hp--; ball.cool = 0.2; ball.vx *= -0.35; ball.vy *= 0.5; ball.x += Math.sign(ball.vx) * 14; env.sfx('tap'); return; }
    cols[i].splice(j, 1);
    fly.push({ x: CX[i], y: b.y, vx: ball.vx * 0.5 + rnd(-90, 90), vy: -rnd(260, 520), rot: 0, vr: rnd(-300, 300), c: b.c, t: 1 });
    ball.vx *= 0.72; ball.vy *= 0.72; env.add(1); env.sfx('board'); pl.push(plus(CX[i], b.y - 60, 1));
    if (tops.has(i)) { tops.delete(i); env.add(3); env.sfx('ten'); pl.push(plus(CX[i], b.y - 190, 3)); }
  };
  const stop2 = run(env, 32, (dt, t) => {
    wait -= dt;
    cols.forEach((col) => col.forEach((b, j) => { const ty = GY - B / 2 - j * B; if (b.y < ty) { b.vy += 2600 * dt; b.y = Math.min(ty, b.y + b.vy * dt); if (b.y === ty) b.vy = 0; } }));
    if (ball) for (let q = 0; q < 2 && ball; q++) {
      const h = dt / 2; ball.x += ball.vx * h; ball.y += ball.vy * h; ball.vy += G * h;
      let hit = ball.cool > 0; if (hit) ball.cool -= h;
      if (cloud && !ball.cl && Math.hypot(ball.x - cloud.x, ball.y - cloud.y) < 54 + RB) { ball.cl = true; ball.vx = -Math.abs(ball.vx) * 0.3; ball.vy *= 0.5; env.sfx('tap'); }
      for (let i = 0; i < 4 && !hit; i++) for (let j = 0; j < cols[i].length; j++) if (Math.abs(ball.x - CX[i]) < B / 2 + RB - 6 && Math.abs(ball.y - cols[i][j].y) < B / 2 + RB - 6) { knock(i, j); hit = true; break; }
      if (ball.y > GY - RB) { ball.y = GY - RB; ball.b++; ball.vy = -Math.abs(ball.vy) * 0.42; ball.vx *= 0.62; if (ball.b > 2 || Math.abs(ball.vx) < 70) ball = null; }
      if (ball && (ball.x > env.view().x1 + 100 || ball.x < env.view().x0 - 100)) ball = null;
      if (!ball) wait = 0.35;
    }
    if (!ball && !pending && cols.every((c) => !c.length) && t < 28) { pending = true; setTimeout(() => { if (env.alive()) { tower(); pending = false; } }, 500); }
    for (const f of fly) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += G * dt; f.rot += f.vr * dt; f.t -= dt; }
    fly = fly.filter((f) => f.t > 0); pl = age(pl, dt);
    let s = '';
    if (cloud) { cloud.y = 430 + Math.sin(t * 0.6) * 110; s += `<g transform="translate(${cloud.x} ${cloud.y.toFixed(1)})"><path d="M-70 26a34 34 0 0 1 4 -66a46 46 0 0 1 86 -8a36 36 0 0 1 44 40a26 26 0 0 1 -10 46H-58a20 20 0 0 1 -12 -12z" fill="#fff" stroke="${T.frame}" stroke-width="6" stroke-linejoin="round"/><circle cx="-18" cy="-2" r="7" fill="${INK}"/><circle cx="18" cy="-2" r="7" fill="${INK}"/><path d="M-10 14q10 8 20 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></g>`; }
    cols.forEach((col, i) => { col.forEach((b) => { s += blockArt(CX[i], b.y, b.c, 0, 1, b.hp); }); if (tops.has(i) && col.length) s += star(CX[i], col[col.length - 1].y - B / 2 - 44, 40); });
    s += fly.map((f) => blockArt(f.x, f.y, f.c, f.rot, Math.min(1, f.t * 2))).join('');
    if (pull) {
      const v = vel(), bx = AX - v.dx, by = AY - v.dy;
      s += `<path d="M${AX - 44} ${AY + 6}L${bx} ${by}L${AX + 44} ${AY + 6}" fill="none" stroke="#FF9E5E" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`;
      if (v.dx >= 20) for (let k = 1; k <= 9; k++) { const tt = k * 0.075; s += `<circle cx="${(AX + v.vx * tt).toFixed(0)}" cy="${(AY + v.vy * tt + 0.5 * G * tt * tt).toFixed(0)}" r="${10 - k * 0.6}" fill="#fff" opacity=".85"/>`; }
      s += ballArt(bx, by);
    } else if (ball) s += ballArt(ball.x, ball.y);
    else {
      s += `<path d="M${AX - 44} ${AY + 6}Q${AX} ${AY + 24} ${AX + 44} ${AY + 6}" fill="none" stroke="#FF9E5E" stroke-width="12" stroke-linecap="round"/>`;
      if (wait <= 0) { s += ballArt(AX, AY); if (!shots) { const k = (t * 0.9) % 1; s += `<g opacity="${(1 - k).toFixed(2)}"><circle cx="${AX - 150 * k}" cy="${AY + 90 * k}" r="26" fill="none" stroke="#fff" stroke-width="8"/></g><path d="M${AX - 30} ${AY + 18}L${AX - 170} ${AY + 102}" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-dasharray="4 20" opacity=".8"/>`; } }
    }
    env.fx.innerHTML = s + drawPlus(pl);
  }, () => !ball && !pull);
  return { bg, stop() { stop1(); stop2(); }, debug: () => (!ball && wait <= 0 ? { from: { x: AX, y: AY }, to: { x: AX - R(150, 215), y: AY + R(40, 150) } } : null) };
}

/* ───────── 守车道：小石头滚过来，请乘客上场，用星星把它打碎 ───────── */
export function guard(env) {
  const LY = [330, 540, 750], X0 = 300, CW = 180, NC = 5, MAX = 3, L = env.lvl;
  // 小石头从窗口右边外面滚进来；窗口越宽路越长，第一块就早一点出发
  const startX = () => Math.max(1690, env.view().x1 + 80);
  let cells = LY.map(() => Array(NC).fill(null)), rocks = [], shots = [], bits = [], pl = [], tokens = MAX, tk = 0, spawn = Math.max(0.3, 1.6 - (startX() - 1690) / 85), placed = 0, bump = 0, uid = 0;
  const first = R(0, 2);
  const bg = () => {
    let s = '';
    LY.forEach((y) => { s += `<rect x="270" y="${y - 92}" width="3400" height="184" rx="46" fill="${T.id === 'night' ? '#fff' : '#fff'}" opacity="${T.id === 'night' ? 0.12 : 0.42}"/>`; for (let c = 0; c < NC; c++) s += `<rect x="${X0 + c * CW + 12}" y="${y - 78}" width="${CW - 24}" height="156" rx="34" fill="none" stroke="${T.id === 'night' ? '#fff' : T.inkSoft}" stroke-width="5" stroke-dasharray="14 16" opacity=".6"/>`; });
    s += `<rect x="30" y="216" width="216" height="648" rx="60" fill="${T.frame}"/><rect x="30" y="216" width="216" height="60" rx="30" fill="${T.led}" opacity=".9"/>`;
    LY.forEach((y) => { s += `<rect x="70" y="${y - 56}" width="136" height="112" rx="34" fill="${T.lit}"/>`; });
    return s;
  };
  env.world.innerHTML = `<g id="ridebg">${bg()}</g><g id="gst"></g><g id="gsh"></g>` + timebar();
  const gst = env.world.querySelector('#gst'), gsh = env.world.querySelector('#gsh');
  gst.innerHTML = LY.map((y, i) => blob(138, y + 8, 40, i + 2)).join('');
  const cx = (c) => X0 + c * CW + CW / 2;
  const leave = (l, c) => { const s = cells[l][c]; if (!s) return; s.g.remove(); cells[l][c] = null; tokens = Math.min(MAX, tokens + 1); };
  const stop1 = touch(env, { down(p) {
    const l = LY.findIndex((y) => Math.abs(p.y - y) < 100), c = Math.floor((p.x - X0) / CW);
    if (l < 0 || c < 0 || c >= NC || cells[l][c] || tokens < 1) return;
    const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'pop'); g.innerHTML = blob(cx(c), LY[l] + 6, 56, uid++, { feet: true }); gsh.appendChild(g);
    cells[l][c] = { g, cd: 0.3 }; tokens--; placed++; env.sfx('board');
  } });
  const smash = (r, pay) => { r.dead = true; for (let k = 0; k < 6; k++) bits.push({ x: r.x, y: LY[r.lane], vx: rnd(-260, 260), vy: rnd(-380, -80), t: 0.6 }); if (pay) { const n = r.big ? 2 : 1; env.add(n); env.sfx('star'); pl.push(plus(r.x, LY[r.lane] - 90, n)); } };
  const stop2 = run(env, 34, (dt, t) => {
    if (tokens < MAX) { tk += dt; if (tk > 2.4) { tk = 0; tokens++; } } else tk = 0;
    spawn -= dt; bump -= dt;
    if (spawn <= 0 && t < 27) { const big = t > (L > 1 ? 5 : 12) && Math.random() < (L > 1 ? 0.45 : 0.35); const small = L > 6 && !big && t > 4 && Math.random() < 0.3; /* 第七轮起有小石子：一下就碎，可是滚得快 */ rocks.push({ lane: rocks.length || placed ? R(0, 2) : first, x: startX(), hp: big ? 5 : small ? 1 : 3, big, small, rot: 0, v: (small ? 1.55 : 1) * (L > 3 ? rnd(112, 136) : L > 2 ? rnd(104, 128) : L > 1 ? rnd(90, 112) : rnd(74, 92)), fl: 0 }); spawn = L > 2 ? Math.max(1.3, 2.4 - t * 0.05) : L > 1 ? Math.max(1.5, 2.7 - t * 0.05) : Math.max(1.9, 3.3 - t * 0.05); }
    cells.forEach((row, l) => row.forEach((s, c) => { if (!s) return; s.cd -= dt; if (s.cd <= 0 && rocks.some((r) => r.lane === l && r.x > cx(c) && r.x < 1640)) { shots.push({ lane: l, x: cx(c) + 50 }); s.cd = 1; env.sfx('tap'); } }));
    for (const s of shots) { s.x += 640 * dt; const r = rocks.find((q) => !q.dead && q.lane === s.lane && Math.abs(q.x - s.x) < (q.big ? 76 : 58)); if (r) { s.dead = true; r.hp--; r.fl = 0.12; if (r.hp <= 0) smash(r, true); } }
    shots = shots.filter((s) => !s.dead && s.x < env.view().x1 + 60);
    for (const r of rocks) {
      if (r.dead) continue; r.x -= r.v * dt; r.rot -= r.v * dt * 1.1; r.fl -= dt;
      const rad = r.big ? 68 : r.small ? 36 : 52;
      for (let c = NC - 1; c >= 0; c--) if (cells[r.lane][c] && r.x - rad < cx(c) + 44 && r.x > cx(c) - 60) { leave(r.lane, c); r.hp -= 2; env.sfx('wrong'); if (r.hp <= 0) smash(r, true); break; }
      if (!r.dead && r.x < 300) { smash(r, false); bump = 0.4; env.sfx('wrong'); }
    }
    rocks = rocks.filter((r) => !r.dead);
    for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 1200 * dt; b.t -= dt; }
    bits = bits.filter((b) => b.t > 0); pl = age(pl, dt);
    gst.setAttribute('transform', bump > 0 ? `translate(${(Math.sin(t * 60) * 8).toFixed(1)} 0)` : '');
    let s = '';
    if (!placed) { const k = (t * 1.2) % 1; s += `<rect x="${X0 + CW + 12}" y="${LY[first] - 78}" width="${CW - 24}" height="156" rx="34" fill="#FFC233" opacity="${(0.25 + 0.4 * Math.abs(Math.sin(t * 4))).toFixed(2)}"/><circle cx="${cx(1)}" cy="${LY[first]}" r="${(30 + k * 40).toFixed(0)}" fill="none" stroke="#fff" stroke-width="8" opacity="${(1 - k).toFixed(2)}"/>`; }
    for (const r of rocks) { const rad = r.big ? 68 : r.small ? 36 : 52; s += `<ellipse cx="${r.x.toFixed(1)}" cy="${LY[r.lane] + 80}" rx="${rad * 0.9}" ry="9" fill="#1b2163" opacity=".16"/><g transform="translate(${r.x.toFixed(1)} ${LY[r.lane] + 78 - rad})"><g transform="rotate(${r.rot.toFixed(0)})"><circle r="${rad}" fill="${r.fl > 0 ? '#fff' : '#9189BD'}" stroke="#6A6296" stroke-width="6"/><circle cx="${-rad * 0.35}" cy="${-rad * 0.3}" r="${rad * 0.22}" fill="#6A6296" opacity=".55"/><circle cx="${rad * 0.38}" cy="${rad * 0.1}" r="${rad * 0.16}" fill="#6A6296" opacity=".55"/><circle cx="${-rad * 0.1}" cy="${rad * 0.48}" r="${rad * 0.13}" fill="#6A6296" opacity=".55"/></g><path d="M${rad * 0.7} ${-rad * 0.66}A${rad * 0.96} ${rad * 0.96} 0 0 1 ${-rad * 0.56} ${rad * 0.78}A${rad * 1.14} ${rad * 1.14} 0 0 0 ${rad * 0.7} ${-rad * 0.66}z" fill="#3B3566" opacity=".3"/><path d="M${-rad * 0.66} ${-rad * 0.42}A${rad * 0.8} ${rad * 0.8} 0 0 1 ${-rad * 0.3} ${-rad * 0.72}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/></g>`; }
    for (const q of shots) s += star(q.x, LY[q.lane], 22);
    for (const b of bits) s += `<circle cx="${b.x.toFixed(0)}" cy="${b.y.toFixed(0)}" r="13" fill="#9189BD" opacity="${Math.min(1, b.t * 3).toFixed(2)}"/>`;
    for (let k = 0; k < MAX; k++) s += k < tokens ? mini(70 + k * 62, 918, 22, k + 1) : `<rect x="${48 + k * 62}" y="897" width="44" height="42" rx="19" fill="#fff" opacity=".45"/>`;
    env.fx.innerHTML = s + drawPlus(pl);
  });
  return { bg, stop() { stop1(); stop2(); }, debug: () => {
    if (tokens < 1) return null; const r = rocks.find((q) => cells[q.lane].every((x) => !x)); const l = r ? r.lane : R(0, 2); const c = cells[l].findIndex((x, i) => !x && i < 3);
    return c < 0 ? null : { x: cx(c), y: LY[l] };
  } };
}
