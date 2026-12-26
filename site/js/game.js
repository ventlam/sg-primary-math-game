import { T, SKIN_IDS, setSkin, TRAINS, NUM, INK, BLOB, BLOB_D, defs, blob, mini, train, engine, carriage, backdrop, rail, platform, station, ground, signBoard, pod, group, star, sparkle } from './art.js';
import { STR, tr, timeText } from './i18n.js';
import * as A from './audio.js';
import { STATIONS, R, options, fmt, setCur, breakup } from './levels.js';
import * as RD from './rides.js';
import { CUTS, parts, apart, outline, cutLines, fig } from './shapes.js';
import { clock, money, moneyRow, moneyW, good, tag, board } from './things.js';

/* ───────── 存档 ───────── */
const KEY = 'number-train-v1';
const DEF = { lang: 'zh', skin: 'space', music: true, voice: true, stars: 0, train: 'mint', owned: ['mint'], open: 1, unlockAll: false, st: {}, mist: [] };
function load() { try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { return JSON.parse(JSON.stringify(DEF)); } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 存不了就只在这一次里记着 */ } }
let S = load();
const t = (k, v) => tr(S.lang, k, v);
const $ = (s) => document.querySelector(s);
const skin = () => TRAINS.find((x) => x.id === S.train) || TRAINS[0];
const el = { stage: $('#stage'), scene: $('#scene'), bg: $('#bg'), night: $('#night'), world: $('#world'), fx: $('#fx'), hud: $('#hud'), dots: $('#dots'), ptext: $('#ptext'), prompt: $('#prompt'), acts: $('#acts'), toast: $('#toast'), steam: $('#steam'), stars: $('#starcount'), home: $('#home'), result: $('#result'), panel: $('#panel'), garage: $('#garage') };
function applySkin() { S.skin = setSkin(S.skin); el.stage.dataset.skin = S.skin; $('#defs').innerHTML = defs(); }
applySkin();
// 整句语音按语言装：先装常用的，再装带数字和算式的；换语言时再装另一种
const voiceLoaded = {};
function loadVoice(lang) {
  if (voiceLoaded[lang]) return; voiceLoaded[lang] = true;
  const files = ['base', 'ride', 'lv', 'c14', 'more', 'num', 'add', 'sub', 'c16', 'c18']; A.expectClips(files.length);
  (async () => { for (const f of files) { try { A.addClips((await import(`../voice/${lang}-${f}.js`)).default); } catch (e) { A.addClips(null); /* 装不上就用设备自带的朗读 */ } } })();
}
loadVoice(S.lang);

let P = null, tok = 0, screen = 'home', lastSay = null, lastText = '', bgCalm = null;
const later = (fn, ms) => { const k = tok; setTimeout(() => { if (k === tok) fn(); }, ms); };
function setBg(calm) { if (bgCalm !== calm) { el.bg.innerHTML = backdrop(calm); bgCalm = calm; } }
function show(name) {
  screen = name;
  el.home.hidden = name !== 'home'; el.hud.hidden = !(name === 'play' || name === 'ride'); el.result.hidden = name !== 'result';
  el.stage.dataset.screen = name;
  if (name !== 'play') { el.acts.innerHTML = ''; }
}
function say(key, vars, quiet) {
  lastSay = [key, vars];
  const text = Array.isArray(key) ? key.map(([k, v]) => t(k, v)).join(S.lang === 'zh' ? '' : ' ') : t(key, vars); lastText = text;
  if (S.lang === 'zh') el.ptext.innerHTML = A.sentences(text).map((x) => `<span>${x}</span>`).join(''); else el.ptext.textContent = text;
  el.prompt.classList.remove('pulse'); void el.prompt.offsetWidth; el.prompt.classList.add('pulse');
  if (S.voice && !quiet) A.speak(text, S.lang);
}
function toast(text) { el.toast.textContent = text; el.toast.classList.remove('on'); void el.toast.offsetWidth; el.toast.classList.add('on'); }
function refreshTop() {
  el.stars.textContent = '★ ' + S.stars;
  $('#b-lang').textContent = t('langBtn'); $('#b-skin').setAttribute('aria-label', t('skinBtn'));
  $('#b-music').classList.toggle('off', !S.music);
  if (P) {
    el.steam.querySelectorAll('i').forEach((n, k) => n.classList.toggle('on', k < P.combo));
    const b = $('#b-express'); b.textContent = t('express'); b.disabled = P.combo < 5; b.classList.toggle('ready', P.combo >= 5);
  }
}

/* ───────── 画列车 ───────── */
function placeTrain(n, o = {}) {
  // 这道题里车厢最多会到几节：过了四节，全程都用小一号的车厢，免得玩到一半车厢忽然变样
  const most = Math.max(o.fitCars || 0, o.cars || 0, Math.ceil(n / 10), 1), small = o.compact ?? most > 4;
  // 小车厢上的乘客小，坐满的车厢顶上都标出 10、20、30……，好十个十个地数（比大小那一题不标）
  const tn = train(skin(), n, { ...o, compact: small, labels: o.labels || (small && !o.plain) });
  const fitW = (o.fitCars ? o.fitCars * tn.pitch + 500 : tn.width);
  const s = Math.min(o.maxScale || 0.78, (o.maxW || 1500) / fitW);
  const railY = o.railY || 600;
  const tx = o.x != null ? o.x : (1600 - fitW * s) / 2;
  return `<g class="trainwrap ${o.cls || ''}"><g transform="translate(${tx} ${railY - 772 * s}) scale(${s})">${tn.svg}${o.extra || ''}</g></g>`;
}
const hit = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="30" fill="#fff" fill-opacity="0"/>`;
function choiceButtons(opts, onPick, lab) {
  el.acts.innerHTML = opts.map((v) => { const x = lab ? lab(v) : v; return `<button class="choice ${String(x).length > 3 ? 'long' : ''}" data-v="${v}">${x}</button>`; }).join('');
  el.acts.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => onPick(+b.dataset.v, b)));
}
function actionButtons(list) {
  el.acts.innerHTML = list.map((b, k) => `<button class="act ${b.cls || ''}" data-k="${k}">${b.big ? `<b>${b.big}</b>` : ''}<span>${b.label}</span></button>`).join('') + (list.note ? `<div class="note">${list.note}</div>` : '');
  el.acts.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { A.initAudio(); list[+b.dataset.k].fn(b); }));
}

/* ───────── 一题的对错 ───────── */
function logMistake(q, a) { S.mist.unshift({ s: P.i, q, a: String(a), d: Date.now() }); S.mist = S.mist.slice(0, 30); save(); }
function miss(wrong) {
  const r = P.r; r.tries++; r.mood = 'oops'; A.sfx('wrong');
  if (wrong !== undefined) logMistake(r.spec.show, wrong);
  later(() => { if (P && P.r === r && !r.done) { r.mood = 'smile'; draw(); } }, 900);
}
function answer(v, btn) {
  const r = P.r; if (r.done) return;
  if (v === r.spec.ans) return win();
  btn.classList.add('no'); btn.disabled = true; miss(v);
  if (r.tries === 1) say('wrong1');
  else if (r.tries === 2) { r.reveal = true; say('wrong2'); }
  else { r.reveal = true; say('wrong3', { n: r.spec.ans }); el.acts.querySelectorAll('button').forEach((b) => { if (+b.dataset.v === r.spec.ans) b.classList.add('hint'); }); }
  draw();
}
function win() {
  const r = P.r; if (r.done) return; r.done = true;
  const first = r.tries === 0, dt = performance.now() - r.t0, rec = S.st[P.i];
  rec.total++;
  if (first) { rec.first++; P.first++; P.combo = Math.min(5, P.combo + 1); S.stars++; } else P.combo = Math.max(0, P.combo - 1);
  if (!r.spec.warm) {
    const fast = { clock: 30000, pay: 40000, adj: 30000, chart: 15000, count: 30000, board: 30000, alight: 30000, three: 30000, build: 25000, hop: 25000, ticket: 30000, order: 25000, pair: 30000, fix: 15000, pad: 20000, eq: 30000, share: 40000, grp: 30000, figs: 15000, paint: 20000, join: 15000 }[r.spec.kind] || 12000;
    if (first && dt < fast) { P.streak++; P.miss = 0; if (P.streak >= 2) { P.lvl = Math.min(3, P.lvl + 1); P.streak = 0; P.scaf = false; } }
    else if (!first) { P.miss++; P.streak = 0; if (P.miss >= 2) { P.lvl = Math.max(1, P.lvl - 1); P.miss = 0; P.scaf = true; } }
    else P.streak = 0;
  }
  save(); A.sfx('right'); r.mood = 'happy'; draw(); const praise = t('right'); toast(praise); if (S.voice) setTimeout(() => A.speak(praise, S.lang), 350); refreshTop();
  el.acts.querySelectorAll('button').forEach((b) => { b.disabled = true; if (+b.dataset.v === r.spec.ans) b.classList.add('yes'); });
  if (P.combo >= 5) later(() => toast(t('expressTip')), 900);
  later(() => { el.world.classList.add('depart'); }, 700);
  later(() => { el.world.classList.remove('depart'); P.ri++; nextRound(); }, 1500);
}

/* ───────── 各种玩法 ───────── */
const WAIT_Y = 750;
function waitingRow(items) { // items: {w, svg(x), act, k, gone}
  const W = items.reduce((a, it) => a + it.w, 0); let x = (1600 - W) / 2, s = '';
  for (const it of items) { const cx = x + it.w / 2; if (!it.gone) s += `<g class="tap" data-act="${it.act}" data-k="${it.k}"><g class="bob" style="animation-delay:${(it.k % 5) * 0.13}s">${it.svg(cx)}</g>${hit(x, WAIT_Y - 110, it.w, 220)}</g>`; x += it.w; }
  return s;
}
const base = () => station(600);
const numCard = (text, y) => `<g transform="translate(800 ${y}) scale(${Math.min(1, 1420 / (text.length * 62 + 180)).toFixed(3)})"><rect x="${-(text.length * 31 + 90)}" y="-82" width="${text.length * 62 + 180}" height="140" rx="60" fill="${T.frame}" stroke="${T.frame}" stroke-width="8" opacity=".4" transform="translate(0 10)"/><rect x="${-(text.length * 31 + 90)}" y="-82" width="${text.length * 62 + 180}" height="140" rx="60" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/><text x="0" y="24" text-anchor="middle" font-family="${NUM}" font-size="104" font-weight="800" fill="#232A7A">${text}</text></g>`;
// 新玩法里答错一次：先说再想一想，第二次起把答案圈出来、念出来
function oops(r, wrong) { miss(wrong === undefined || !r.spec.unit ? wrong : lab(r, wrong)); if (r.tries >= 2) { r.reveal = true; if (r.spec.unit) say('isV', { v: lab(r, r.spec.ans) }); else say('isN', { n: r.spec.ans }); } else say('think'); }
// 带单位的答案（几点、多少钱）怎么写；选项上的字多了就小一点
const lab = (r, v) => (r.spec.unit ? fmt(v, r.spec.unit) : v);
// 字的宽度大概是多少个字高：数字 0.6，汉字 1，冒号和空格 0.3
const labEm = (x) => [...String(x)].reduce((a, ch) => a + (/[0-9$¢?]/.test(ch) ? 0.6 : /[ :]/.test(ch) ? 0.3 : 1), 0);
const labSize = (x, big, maxW = big * 1.3) => Math.round(Math.min(big, maxW / labEm(x)));
// 题目不是算式、是一幅图的时候：一个钟、一块写着时间的牌子、一排钱、两样东西的价钱、带的钱和要买的东西
function picSvg(spec, cx, cy) {
  const p = spec.pic, u = spec.unit;
  if (p.t === 'clock') return clock(cx, cy, 148, p.m);
  if (p.t === 'sign') return board(cx, cy, timeText(S.lang, p.m, p.words));
  const tray = (w) => `<rect x="${cx - w / 2}" y="${cy - 92}" width="${w}" height="184" rx="56" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="${cx - w / 2}" y="${cy - 92}" width="${w}" height="184" rx="56" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>`;
  if (p.t === 'purse') { const w = Math.min(1340, p.items.reduce((a, v) => a + (v > 0 ? 190 : 0), 150)); return tray(Math.max(300, w)) + moneyRow(p.set, p.items, cx, cy, Math.max(300, w) - 90, p.items.length === 1 ? 1.5 : 1.25); }
  if (p.t === 'tags') return tray(1180) + good(p.goods[0], cx - 462, cy - 4, 1.05) + tag(cx - 236, cy - 2, fmt(p.prices[0], u), 0.92) + `<text x="${cx}" y="${cy + 34}" text-anchor="middle" font-family="${NUM}" font-size="100" font-weight="800" fill="#232A7A">+</text>` + good(p.goods[1], cx + 138, cy - 4, 1.05) + tag(cx + 364, cy - 2, fmt(p.prices[1], u), 0.92);
  // 带的钱 → 买的东西和它的价钱
  return tray(1180) + moneyRow(p.set, p.have, cx - 330, cy, 400, 1.05) + `<path d="M${cx - 80} ${cy}H${cx - 10}M${cx - 36} ${cy - 26}L${cx - 8} ${cy}L${cx - 36} ${cy + 26}" fill="none" stroke="#232A7A" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>` + good(p.good, cx + 110, cy - 4, 1.05) + tag(cx + 340, cy - 2, fmt(p.price, u), 0.92);
}
// 新几站里答选择题：答错先说再想一想，第二次起把答案念出来、圈出来
function pickAns(v, btn) {
  const r = P.r; if (r.done) return; if (v === r.spec.ans) return win();
  btn.classList.add('no'); btn.disabled = true; oops(r, v);
  if (r.reveal) el.acts.querySelectorAll('button').forEach((b) => { if (+b.dataset.v === r.spec.ans) b.classList.add('hint'); });
  draw();
}
// 一节小车：cap 个座位，坐了 n 位
const boxW = (cap) => (cap <= 3 ? cap : Math.ceil(cap / 2)) * 46 + 40;
const boxH = (cap) => (cap <= 3 ? 1 : 2) * 52 + 40;
const boxY = (cap, rail0 = 600) => rail0 - 19 - boxH(cap) / 2;
const high = () => station(470);   // 站台上要站很多人的时候，把轨道抬高一点
function box(x, cap, n, base0, o = {}) {
  const per = cap <= 3 ? cap : Math.ceil(cap / 2), w = boxW(cap), h = boxH(cap);
  let s = `<g transform="translate(${x} ${boxY(cap, o.rail)})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="32" fill="${o.hi ? '#FFC233' : o.bad ? '#FF8FB8' : T.frame}" stroke="${o.hi ? '#FFC233' : o.bad ? '#FF8FB8' : T.frame}" stroke-width="${o.hi || o.bad ? 12 : 7}" opacity=".4" transform="translate(0 10)"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="32" fill="url(#gcard)" stroke="${o.hi ? '#FFC233' : o.bad ? '#FF8FB8' : T.frame}" stroke-width="${o.hi || o.bad ? 12 : 7}"/>`;
  for (let i = 0; i < cap; i++) { const cx = -((per - 1) * 46) / 2 + (i % per) * 46, cy = -h / 2 + 46 + Math.floor(i / per) * 52; s += i < n ? mini(cx, cy, 19, base0 + i) : `<circle cx="${cx}" cy="${cy}" r="16" fill="${T.shade}"/>`; }
  s += `<circle cx="${-w / 2 + 30}" cy="${h / 2 + 4}" r="15" fill="${T.dark}"/><circle cx="${w / 2 - 30}" cy="${h / 2 + 4}" r="15" fill="${T.dark}"/>`;
  if (o.num != null) s += `<circle cx="${w / 2 - 6}" cy="${-h / 2 + 2}" r="36" fill="${T.sign}"/><text x="${w / 2 - 6}" y="${-h / 2 + 18}" text-anchor="middle" font-family="${NUM}" font-size="${o.num > 9 ? 38 : 46}" font-weight="800" fill="#fff">${o.num}</text>`;
  return s + `</g>`;
}
// 站台上等车的一群乘客，十个一排；from 之前的已经上车了
function crowd(n, y, from = 0) {
  let s = '';
  for (let i = from; i < n; i++) { const row = Math.floor(i / 10), inRow = Math.min(10, n - row * 10); s += mini(800 - (inRow - 1) * 27 + (i % 10) * 54, y + row * 52, 22, i); }
  return s;
}
const K = {
  count: {
    start(r) { const n = r.spec.n; r.pods = Array(Math.floor(n / 10)).fill(false); r.ones = Array(n % 10).fill(false); r.aboard = 0; r.phase = 'load'; say('countLoad'); el.acts.innerHTML = ''; },
    draw(r) {
      const tens = r.pods.length, ones = r.ones.length;
      const wOne = Math.max(90, Math.min(132, (1510 - tens * 244) / Math.max(1, ones))), rOne = Math.min(52, wOne * 0.44);
      const items = [...r.pods.map((g, k) => ({ w: 244, act: 'pod', k, gone: g, svg: (cx) => pod(cx, WAIT_Y, k * 10, r.spec.badge) })), ...r.ones.map((g, k) => ({ w: wOne, act: 'one', k, gone: g, svg: (cx) => blob(cx, WAIT_Y, rOne, tens * 10 + k, { feet: true }) }))];
      el.world.innerHTML = base() + placeTrain(r.aboard, { fitCars: Math.ceil(r.spec.n / 10), labels: r.spec.labels || r.reveal, mood: r.mood, popFrom: r.popFrom }) + (r.phase === 'load' ? waitingRow(items) : '');
    },
    act(r, a, k) {
      if (r.phase !== 'load') return;
      if (a === 'pod' && !r.pods[k]) { r.pods[k] = true; r.aboard += 10; r.popFrom = 999; A.sfx('ten'); }
      else if (a === 'one' && !r.ones[k]) { r.ones[k] = true; r.aboard += 1; r.popFrom = r.aboard - 1; A.sfx('board'); }
      else return;
      if (r.aboard === r.spec.n) { r.phase = 'ask'; r.t0 = performance.now(); say('countAsk'); choiceButtons(r.spec.opts, answer); }
      draw();
    },
  },
  build: {
    start(r) { r.total = 0; r.hist = []; say('build', { n: r.spec.n }); this.ui(r); },
    ui(r) {
      const add = (d) => () => { if (r.done) return; if (r.total + d > (r.spec.n > 40 ? 100 : 40)) { say(r.spec.n > 40 ? 'buildFull100' : 'buildFull'); return; } r.hist.push(d); r.total += d; r.popFrom = d === 1 ? r.total - 1 : 999; A.sfx(d === 10 ? 'ten' : 'board'); draw(); };
      actionButtons([
        { big: '+10', label: t('add10'), fn: add(10) }, { big: '+1', label: t('add1'), fn: add(1) },
        { label: t('undo'), cls: 'soft', fn: () => { if (r.done || !r.hist.length) return; r.total -= r.hist.pop(); r.popFrom = 999; A.sfx('tap'); draw(); } },
        { label: t('depart'), cls: 'go', fn: () => { if (r.done) return; if (r.total === r.spec.n) return win(); miss(r.total); if (r.tries >= 2) r.reveal = true; say(r.total === 0 ? 'buildNone' : r.total < r.spec.n ? 'buildLess' : 'buildMore', { m: r.total }); draw(); } },
      ]);
    },
    draw(r) { el.world.innerHTML = base() + placeTrain(r.total, { fitCars: Math.max(1, Math.ceil(r.spec.n / 10), Math.ceil(r.total / 10)), labels: r.reveal, mood: r.mood, popFrom: r.popFrom }) + signBoard(150, 800, r.spec.n, 0.95); },
  },
  hop: {
    X: (n, max) => (max > 40 ? 100 + n * 14 : 100 + n * 35),
    start(r) { r.pos = r.spec.a; r.hops = 0; r.hist = []; say(r.spec.tensOnly ? 'hopTens' : 'hop', { a: r.spec.a, b: r.spec.b }); this.ui(r); },
    ui(r) {
      const go = (d) => () => {
        if (r.done || r.busy) return;
        const np = r.pos + d; A.sfx(d === 10 ? 'hop10' : 'hop');
        if (np > r.spec.b) { r.busy = true; this.move(r, Math.min(np, (r.spec.max || 40) + 1)); miss(np); say('hopOver'); later(() => { r.busy = false; this.move(r, r.pos); }, 650); return; }
        r.hist.push(d); r.pos = np; r.hops++; this.move(r, r.pos); this.note(r);
        if (r.pos === r.spec.b) { later(() => win(), 450); return; }
        if (r.spec.fuel && r.hops >= r.spec.fuel) { r.busy = true; miss(r.pos); say('hopOut'); later(() => { r.busy = false; r.pos = r.spec.a; r.hops = 0; r.hist = []; this.move(r, r.pos); this.note(r); }, 900); }
      };
      const list = [{ big: '+10', label: t('hop10'), fn: go(10) }];
      if (!r.spec.tensOnly) list.push({ big: '+1', label: t('hop1'), fn: go(1) });
      list.push({ label: t('undo'), cls: 'soft', fn: () => { if (r.done || r.busy || !r.hist.length) return; r.pos -= r.hist.pop(); r.hops--; A.sfx('tap'); this.move(r, r.pos); this.note(r); } });
      list.note = ' ';
      actionButtons(list); this.note(r);
    },
    note(r) { const n = el.acts.querySelector('.note'); if (n) n.textContent = r.spec.fuel ? t('hopFuel', { k: r.spec.fuel - r.hops }) : ''; },
    move(r, pos) { const g = $('#hoptrain'); if (!g) return; g.style.transform = `translate(${this.X(pos, r.spec.max)}px, 0px)`; $('#hopnum').textContent = Math.min(pos, r.spec.max || 40); },
    line(a, b, mood, max = 40) {
      const X = (n) => this.X(n, max), big = max > 40; let s = rail(640) + ground(664);
      for (let n = 0; n <= max; n++) {
        const ten = n % 10 === 0;
        // 到 100 的线上站太密，小站只画点，不写号码
        s += `<circle cx="${X(n)}" cy="646" r="${ten ? 17 : big ? (n % 5 ? 4.5 : 7) : 9}" fill="#fff" stroke="${ten ? T.sign : T.rail}" stroke-width="${ten ? 7 : big ? 3 : 4}"/>`;
        if (ten || !big) s += `<text x="${X(n)}" y="${ten ? 790 : 706}" text-anchor="middle" font-family="${NUM}" font-size="${ten ? (big ? 50 : 58) : 21}" font-weight="800" fill="${ten ? T.ink : T.inkSoft}">${n}</text>`;
      }
      if (b != null) s += `<path d="M${X(b)} 630V356" stroke="${T.ink}" stroke-width="8" stroke-linecap="round"/>` + signBoard(X(b), 300, b, 0.62) + star(X(b), 196, 30);
      s += `<g id="hoptrain" style="transform:translate(${X(a)}px,0px);transition:transform .38s cubic-bezier(.3,1.4,.5,1)"><g transform="translate(0 ${640 - 772 * 0.2}) scale(0.2)">${engine(skin(), -246, mood)}</g><rect x="-52" y="398" width="104" height="76" rx="38" fill="${T.sign}" stroke="${T.sign}" stroke-width="6" opacity=".4" transform="translate(0 10)"/><rect x="-52" y="398" width="104" height="76" rx="38" fill="url(#gcard)" stroke="${T.sign}" stroke-width="6"/><text id="hopnum" x="0" y="454" text-anchor="middle" font-family="${NUM}" font-size="50" font-weight="800" fill="${T.sign}">${a}</text></g>`;
      return s;
    },
    draw(r) { el.world.innerHTML = this.line(r.pos, r.spec.b, r.mood, r.spec.max); },
  },
  compare: {
    start(r) { say(r.spec.ask === 'more' ? 'cmpMore' : 'cmpLess'); el.acts.innerHTML = ''; },
    draw(r) {
      const { x, y, hidden } = r.spec; let s = '';
      [x, y].forEach((n, k) => {
        const ry = k === 0 ? 470 : 800;
        const cover = `<rect x="-10" y="424" width="710" height="334" rx="80" fill="${T.sign}"/><text x="345" y="668" text-anchor="middle" font-family="${NUM}" font-size="230" font-weight="800" fill="#fff">${n}</text>`;
        s += rail(ry) + `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="pick" data-k="${k}">` + (hidden && !r.reveal ? placeTrain(0, { cars: 1, railY: ry, maxScale: 0.4, x: 90, extra: cover, mood: r.mood }) : placeTrain(n, { railY: ry, maxScale: 0.4, maxW: 1360, fitCars: Math.max(x, y) > 40 ? 10 : 4, x: 90, labels: r.reveal, plain: true, mood: r.mood })) + hit(0, ry - 250, 1600, 290) + `</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || a !== 'pick') return;
      const v = [r.spec.x, r.spec.y][k], other = [r.spec.x, r.spec.y][1 - k];
      if ((r.spec.ask === 'more') === (v > other)) return win();
      r.bad = k; miss(v); if (r.tries >= 2) r.reveal = true; say(r.tries >= 2 ? 'wrong2' : 'wrong1'); draw();
    },
  },
  board: {
    start(r) {
      const { a, b, twins, fillAsk } = r.spec;
      r.aboard = a; r.items = []; let left = b;
      if (twins) { r.items.push({ n: 2, on: false }); left -= 2; }
      for (let k = 0; k < left; k++) r.items.push({ n: 1, on: false });
      r.cars = Math.ceil((a + b) / 10);
      if (fillAsk) { r.phase = 'fill'; const k = 10 - (a % 10); say('fillAsk', { a }); choiceButtons(options(k, [a % 10, k + 1], 1, 9), (v, btn) => { if (v === k) { A.sfx('right'); r.phase = 'load'; r.t0 = performance.now(); el.acts.innerHTML = ''; say('fillGo', { k, b }); draw(); } else { btn.classList.add('no'); btn.disabled = true; miss(v); say('wrong1'); } }); }
      else { r.phase = 'load'; say('board', { a, b }); if (twins) later(() => toast(t('twins')), 400); el.acts.innerHTML = ''; }
    },
    draw(r) {
      const items = r.items.map((it, k) => ({ w: it.n === 2 ? 180 : 126, act: 'on', k, gone: it.on, svg: (cx) => it.n === 2 ? blob(cx - 34, WAIT_Y, 44, 3, { feet: true }) + blob(cx + 34, WAIT_Y, 44, 3, { feet: true }) : blob(cx, WAIT_Y, 52, r.spec.a + k + (r.spec.twins ? 1 : 0), { feet: true }) }));
      el.world.innerHTML = base() + placeTrain(r.aboard, { fitCars: r.cars, cars: Math.max(1, Math.ceil(r.aboard / 10)), labels: r.reveal, mood: r.mood, popFrom: r.popFrom }) + (r.phase === 'ask' ? '' : waitingRow(items));
    },
    act(r, a, k) {
      if (r.phase !== 'load' || a !== 'on' || r.items[k].on) return;
      r.items[k].on = true; r.popFrom = r.aboard; r.aboard += r.items[k].n;
      if (r.aboard % 10 === 0 || (r.items[k].n === 2 && r.aboard % 10 === 1)) { A.sfx('ten'); toast(t('full', { n: Math.floor(r.aboard / 10) * 10 })); } else A.sfx('board');
      if (r.items.every((it) => it.on)) { r.phase = 'ask'; say('boardAsk'); choiceButtons(r.spec.opts, answer); }
      draw();
    },
  },
  alight: {
    start(r) { r.m = 0; r.phase = 'bell'; r.cars = Math.ceil(r.spec.a / 10); say('alight', { a: r.spec.a, b: r.spec.b }); this.ui(r); },
    ui(r) {
      if (r.phase !== 'bell') return;
      actionButtons([
        { label: t('bell'), cls: 'bell', fn: () => { if (r.m >= Math.min(9, r.spec.a)) return; r.m++; A.sfx('bell'); draw(); } },
        { label: t('callBack'), cls: 'soft', fn: () => { if (r.m <= 0) return; r.m--; A.sfx('tap'); draw(); } },
        { label: t('close'), cls: 'go', fn: () => { if (r.m === r.spec.b) { r.phase = 'ask'; r.t0 = performance.now(); say('alightAsk'); choiceButtons(r.spec.opts, answer); draw(); } else { miss(); say(r.m === 0 ? 'alightNone' : 'alightWrong', { b: r.spec.b, m: r.m }); } } },
      ]);
    },
    draw(r) {
      let out = '';
      for (let k = 0; k < r.m; k++) out += `<g class="${k === r.m - 1 ? 'pop' : ''}">${blob(170 + k * 104, 742, 44, r.spec.a - 1 - k, { feet: true })}</g>`;
      el.world.innerHTML = base() + placeTrain(r.spec.a - r.m, { fitCars: r.cars, cars: r.cars, labels: r.reveal, mood: r.mood }) + out;
    },
  },
  fact: {
    start(r) { const { a, b, op, tip } = r.spec; r.cars = Math.ceil(Math.max(a, r.spec.ans) / 10); r.shown = a; say(op === '+' ? 'factAdd' : 'factSub', { a, b }); if (tip) later(() => toast(t('factTip')), 500); choiceButtons(r.spec.opts, answer); },
    draw(r) {
      const { a, b, op } = r.spec, n = r.done ? r.spec.ans : a;
      const card = `<g transform="translate(800 742)"><rect x="-330" y="-82" width="660" height="140" rx="60" fill="${T.frame}" stroke="${T.frame}" stroke-width="8" opacity=".4" transform="translate(0 10)"/><rect x="-330" y="-82" width="660" height="140" rx="60" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/><text x="0" y="24" text-anchor="middle" font-family="${NUM}" font-size="112" font-weight="800" fill="${T.sign}">${a} ${op === '+' ? '+' : '−'} ${b} = ${r.done ? r.spec.ans : '?'}</text></g>`;
      el.world.innerHTML = base() + placeTrain(n, { fitCars: r.cars, cars: Math.max(1, Math.ceil(Math.max(n, 1) / 10)), labels: r.reveal, mood: r.mood, popFrom: r.done && op === '+' ? a : 999 }) + card;
    },
  },
  three: {
    start(r) { r.on = []; r.aboard = 0; r.phase = 'pair'; r.cars = Math.ceil(r.spec.ans / 10); say('three'); el.acts.innerHTML = ''; },
    draw(r) {
      let s = '';
      r.spec.g.forEach((n, k) => { if (!r.on.includes(k)) s += `<g class="tap" data-act="grp" data-k="${k}"><g class="bob" style="animation-delay:${k * 0.2}s">${group(400 + k * 400, 800, n, k * 10 + 3, true)}</g>${hit(260 + k * 400, 680, 280, 250)}</g>`; });
      el.world.innerHTML = base() + placeTrain(r.aboard, { fitCars: r.cars, cars: Math.max(1, Math.ceil(r.aboard / 10)), labels: r.reveal, mood: r.mood, popFrom: r.popFrom }) + (r.phase === 'ask' ? '' : s);
    },
    act(r, a, k) {
      if (a !== 'grp' || r.phase === 'ask' || r.on.includes(k)) return;
      r.on.push(k); r.popFrom = r.aboard; r.aboard += r.spec.g[k]; A.sfx('board');
      if (r.on.length === 2) {
        if (r.aboard % 10 === 0) { A.sfx('ten'); toast(t('threeTen')); S.stars++; refreshTop(); say('threeLast'); }
        else { r.tries++; say('threeNo'); }
      } else if (r.on.length === 3) { r.phase = 'ask'; r.t0 = performance.now(); say('threeAsk'); choiceButtons(r.spec.opts, answer); }
      draw();
    },
  },
  /* 选隧道：算式在上面，三条隧道各挂一个数，把车开进答案那条 */
  tunnel: {
    start(r) { r.out = []; say([r.spec.sayk, ['tunnelGo']]); el.acts.innerHTML = ''; },
    draw(r) {
      let s = ground(600) + (r.spec.pic ? picSvg(r.spec, 800, 372) : numCard(r.spec.card + ' = ' + (r.done ? r.spec.ans : '?'), 400)), front = '';
      r.spec.opts.forEach((v, k) => {
        const x = 290 + k * 510, shut = r.out.includes(k), hintOn = r.reveal && v === r.spec.ans && !r.done;
        s += `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="tun" data-k="${k}"><path d="M${x - 200} 960V770A200 200 0 0 1 ${x + 200} 770V960z" fill="${T.frame}"/><path d="M${x - 160} 960V772A160 160 0 0 1 ${x + 160} 772V960z" fill="${T.dark}" stroke="${T.dim}" stroke-width="8"/><ellipse cx="${x}" cy="960" rx="150" ry="70" fill="${T.led}" opacity=".16"/><path d="M${x - 78} 960L${x - 34} 820M${x + 78} 960L${x + 34} 820" stroke="${T.rail}" stroke-width="8" stroke-linecap="round" opacity=".6"/><path d="M${x - 180} 800V770A180 180 0 0 1 ${x - 96} 618" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".28"/>`;
        if (shut) s += `<path d="M${x - 120} 790L${x + 120} 930M${x + 120} 790L${x - 120} 930" stroke="#FF8FB8" stroke-width="26" stroke-linecap="round"/>`;
        s += `<rect x="${x - 105}" y="${560}" width="210" height="136" rx="46" fill="${hintOn ? '#FFC233' : T.frame}" stroke="${hintOn ? '#FFC233' : T.frame}" stroke-width="${hintOn ? 16 : 8}" opacity=".4" transform="translate(0 10)"/><rect x="${x - 105}" y="${560}" width="210" height="136" rx="46" fill="url(#gcard)" stroke="${hintOn ? '#FFC233' : T.frame}" stroke-width="${hintOn ? 16 : 8}"/><text x="${x}" y="${664 - (104 - labSize(lab(r, v), 104, 176)) * 0.34}" text-anchor="middle" font-family="${NUM}" font-size="${labSize(lab(r, v), 104, 176)}" font-weight="800" fill="${shut ? '#B9BEDD' : T.sign}">${lab(r, v)}</text>${hit(x - 215, 545, 430, 420)}</g>`;
        if (r.done && v === r.spec.ans) front = `<g class="trainwrap"><g class="pop"><g transform="translate(${x - 92} ${952 - 772 * 0.37}) scale(0.37)">${engine(skin(), 0, 'happy')}</g></g></g>`;
      });
      el.world.innerHTML = s + rail(944) + front;
    },
    act(r, a, k) { if (r.done || a !== 'tun' || r.out.includes(k)) return; const v = r.spec.opts[k]; if (v === r.spec.ans) return win(); r.out.push(k); r.bad = k; oops(r, v); draw(); },
  },
  /* 点星星：几颗带数的星在天上晃，点答案那一颗 */
  fish: {
    start(r) { r.out = []; say((r.spec.card || r.spec.pic) && !r.spec.face ? [r.spec.sayk, ['fishGo']] : [r.spec.sayk]); el.acts.innerHTML = ''; },
    draw(r) {
      const o = r.spec.opts, n = o.length; let s = '';
      o.forEach((v, k) => {
        if (r.out.includes(k) || (r.done && v !== r.spec.ans)) return;
        const pic = r.spec.pic, face = r.spec.face, x = 800 + (k - (n - 1) / 2) * (1320 / n), y = face ? (pic ? 400 : 470) + (k % 2 ? 40 : -40) : k % 2 ? (pic ? 500 : 560) : pic ? 300 : 330, c = BLOB[(k * 2 + 1) % 5], d = BLOB_D[(k * 2 + 1) % 5], hintOn = r.reveal && v === r.spec.ans && !r.done;
        // 选项是几个钟或者几个硬币的时候，画的就是钟和硬币，不写数
        const body = face === 'clock' ? clock(0, 0, n > 3 ? 132 : 158, v, { hint: hintOn }) : face === 'money' ? money(r.spec.set, v, 0, 0, 2.7, { hint: hintOn })
          : `${star(0, 0, 150, hintOn ? '#FFC233' : c).replace('stroke="#F59B0B"', `stroke="${hintOn ? '#FF6BB5' : d}"`)}<circle r="74" fill="#fff"/><text y="${34 - (94 - labSize(lab(r, v), 94, 128)) * 0.34}" text-anchor="middle" font-family="${NUM}" font-size="${labSize(lab(r, v), 94, 128)}" font-weight="800" fill="#232A7A">${lab(r, v)}</text>`;
        s += `<g class="tap" data-act="fish" data-k="${k}"><g class="${r.done ? 'pop' : face ? 'bob' : 'sway'}" style="animation-duration:${3.1 + k * 0.6}s;animation-delay:${-k * 0.8}s"><g transform="translate(${x} ${y})">${body}</g>${hit(x - 150, y - 150, 300, 300)}</g></g>`;
      });
      if (r.done) for (let k = 0; k < 6; k++) s += `<g transform="translate(${R(300, 1300)} ${R(260, 560)})"><g class="pop">${star(0, 0, R(22, 40))}</g></g>`;
      el.world.innerHTML = (r.spec.face ? ground(700) : '') + s + (r.spec.pic ? picSvg(r.spec, 800, r.spec.face ? 836 : 800) : r.spec.card ? numCard(r.spec.card + ' = ' + (r.done ? r.spec.ans : '?'), 830) : '');
    },
    act(r, a, k) { if (r.done || a !== 'fish' || r.out.includes(k)) return; const v = r.spec.opts[k]; if (v === r.spec.ans) return win(); r.out.push(k); oops(r, v); draw(); },
  },
  /* 几组一样多：一节一节点着数，再说一共多少 */
  eq: {
    start(r) { const sp = r.spec; r.on = []; r.phase = sp.direct ? 'ask' : 'count'; say(sp.direct ? [['eqTell', sp], ['eqAsk']] : [['eqTell', sp], ['eqTap']]); if (sp.direct) choiceButtons(sp.opts, pickAns); else el.acts.innerHTML = ''; },
    draw(r) {
      const { g, k, ans } = r.spec, w = boxW(k) + 34, x0 = 800 - (g - 1) * w / 2, all = r.done || r.reveal, shown = all ? g : r.on.length;
      let s = base();
      for (let i = 0; i < g; i++) {
        const on = all || r.on.includes(i), num = !on ? null : all ? (i + 1) * k : (r.on.indexOf(i) + 1) * k;
        s += `<g class="tap" data-act="box" data-k="${i}"><g ${on || r.phase !== 'count' ? '' : `class="bob" style="animation-delay:${i * 0.12}s"`}>${box(x0 + i * w, k, k, i * 10, { hi: on && !r.done, num })}</g>${hit(x0 + i * w - w / 2, 430, w, 190)}</g>`;
      }
      const sum = Array(shown).fill(k).join(' + ');
      s += numCard(r.done ? sum + ' = ' + ans : shown === g ? sum + ' = ?' : shown ? sum : '?', 328);
      el.world.innerHTML = s;
    },
    act(r, a, i) {
      if (a !== 'box' || r.phase !== 'count' || r.on.includes(i)) return; r.on.push(i);
      if (r.on.length === r.spec.g) { A.sfx('ten'); r.phase = 'ask'; r.t0 = performance.now(); say('eqAsk'); choiceButtons(r.spec.opts, pickAns); } else A.sfx('board');
      draw();
    },
  },
  /* 平分：乘客一位一位上车，每节车要一样多 */
  share: {
    start(r) { const sp = r.spec; r.cars = Array(sp.g).fill(0); r.left = sp.n; r.phase = sp.direct ? 'ask' : 'deal'; say(sp.direct ? [['shareTell', sp], ['shareAsk']] : [['shareTell', sp], ['shareTap']]); if (sp.direct) choiceButtons(sp.opts, pickAns); else el.acts.innerHTML = ''; },
    draw(r) {
      const { g, n, ans } = r.spec, w = 300, x0 = 800 - (g - 1) * w / 2, show = r.done || (r.spec.direct && r.reveal), low = Math.min(...r.cars);
      let s = high();
      for (let i = 0; i < g; i++) { const c = show ? ans : r.cars[i]; s += `<g class="tap ${r.uneven && c > low ? 'shake' : ''}" data-act="car" data-k="${i}">${box(x0 + i * w, 10, c, i * 10, { rail: 470, bad: r.uneven && c > low, hi: show && !r.done, num: show ? c : null })}${hit(x0 + i * w - 146, 300, 292, 190)}</g>`; }
      if (!show) s += crowd(n, 590, n - r.left);
      el.world.innerHTML = s;
    },
    act(r, a, i) {
      if (a !== 'car' || r.phase !== 'deal') return;
      if (r.left > 0) { if (r.cars[i] >= 10) return; r.cars[i]++; r.left--; A.sfx('board'); }
      else { if (!r.cars[i]) return; r.cars[i]--; r.left++; A.sfx('tap'); }
      r.uneven = false;
      if (r.left === 0) {
        if (r.cars.every((c) => c === r.cars[0])) { r.phase = 'ask'; r.t0 = performance.now(); A.sfx('ten'); say('shareAsk'); choiceButtons(r.spec.opts, pickAns); }
        else { r.uneven = true; A.sfx('wrong'); say('shareNo'); }
      }
      draw();
    },
  },
  /* 分组：每节小车坐一样多的人，叫车来把乘客接走，再数用了几节 */
  grp: {
    start(r) { const sp = r.spec; r.cars = 0; r.phase = sp.direct ? 'ask' : 'call'; say(sp.direct ? [['grpTell', sp], ['grpAsk']] : [['grpTell', sp], ['grpTap']]); if (sp.direct) choiceButtons(sp.opts, pickAns); else K.grp.ui(r); },
    ui(r) { el.acts.innerHTML = `<button class="act go" id="b-call"><span>${t('grpCall')}</span></button>`; $('#b-call').onclick = () => K.grp.call(r); },
    call(r) { if (r.phase !== 'call' || r.done) return; r.cars++; A.sfx('board'); if (r.cars === r.spec.ans) { r.phase = 'ask'; r.t0 = performance.now(); say('grpAsk'); choiceButtons(r.spec.opts, pickAns); } draw(); },
    draw(r) {
      const { n, k, ans } = r.spec, cars = r.done || (r.spec.direct && r.reveal) ? ans : r.cars, w = boxW(k) + 30, x0 = 800 - (Math.max(cars, 1) - 1) * w / 2;
      let s = high();
      for (let i = 0; i < cars; i++) s += `<g class="${i === cars - 1 && !r.done && r.phase === 'call' ? 'pop' : ''}">${box(x0 + i * w, k, k, i * 10, { rail: 470, hi: r.done || r.reveal })}</g>`;
      if (!cars) s += `<g opacity=".6">${box(800, k, 0, 0, { rail: 470 })}</g>`;
      el.world.innerHTML = s + crowd(n, 590, cars * k);
    },
  },
  /* 挑图形：哪一个切得一样大，哪一个涂了一半 */
  figs: {
    start(r) { r.out = []; say(r.spec.ask); el.acts.innerHTML = ''; },
    draw(r) {
      const it = r.spec.items, n = it.length, w = 1440 / n; let s = ground(680);
      it.forEach((f, i) => {
        const x = 80 + i * w + w / 2, shut = r.out.includes(i), hi = (r.reveal || r.done) && f.ok;
        s += `<ellipse cx="${x}" cy="700" rx="130" ry="18" fill="${T.frame}" opacity=".14"/><g class="tap ${r.bad === i ? 'shake' : ''}" data-act="fig" data-k="${i}"${shut ? ' opacity=".35"' : ''}><g ${shut || r.done ? '' : `class="bob" style="animation-delay:${i * 0.2}s"`}><g transform="translate(${x} 460) scale(${n > 3 ? 1.08 : 1.3})">${fig(f.shape, f.cut, { shade: f.shade, c: f.c % 5, hi })}</g></g>${hit(x - w / 2 + 8, 270, w - 16, 400)}</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, i) {
      if (r.done || a !== 'fig' || r.out.includes(i)) return; const f = r.spec.items[i]; if (f.ok) return win();
      r.out.push(i); r.bad = i; miss(); if (r.tries >= 2) { r.reveal = true; say('figSee'); } else say(f.why || 'think'); draw();
    },
  },
  /* 自己涂：点一块涂一块，涂够了按好了 */
  paint: {
    start(r) { r.on = []; const sp = r.spec; say(sp.tell ? [[sp.tell], [sp.ask]] : sp.ask); K.paint.ui(r); },
    ui(r) { el.acts.innerHTML = `<button class="act go" id="b-ok"><span>${t('okBtn')}</span></button>`; $('#b-ok').onclick = () => K.paint.check(r); },
    check(r) { if (r.done) return; A.initAudio(); if (r.on.length === r.spec.need) return win(); miss(); if (r.tries >= 2) { r.reveal = true; r.on = []; } say(r.spec.no); draw(); },
    draw(r) {
      const sp = r.spec, ps = parts(sp.shape, sp.cut);
      let s = ground(760) + `<g transform="translate(800 470) scale(1.75)">` + outline(sp.shape);
      ps.forEach((d, i) => { const on = r.on.includes(i), hint = r.reveal && !r.done && i < sp.need && !on; s += `<g class="tap" data-act="part" data-k="${i}"><path d="${d}" fill="${on ? BLOB[2] : hint ? '#FFE9A8' : '#fff'}"/></g>`; });
      el.world.innerHTML = s + cutLines(sp.shape, sp.cut) + outline(sp.shape, 'none', r.done) + `</g>`;
    },
    act(r, a, i) { if (r.done || a !== 'part') return; const k = r.on.indexOf(i); if (k >= 0) r.on.splice(k, 1); else r.on.push(i); A.sfx('tap'); draw(); },
  },
  /* 拼一整个：几块散开的拼起来 */
  join: {
    start(r) { say(r.spec.ask); choiceButtons(r.spec.opts, pickAns); },
    draw(r) {
      const sp = r.spec, ps = parts(sp.shape, sp.cut), off = apart(sp.cut), gap = r.done ? 0 : 22;
      let s = ground(700) + `<g transform="translate(520 440) scale(1.45)">` + ps.map((d, i) => `<path d="${d}" transform="translate(${off[i][0] * gap} ${off[i][1] * gap})" fill="${BLOB[(i * 2 + 1) % 5]}" stroke="${T.frame}" stroke-width="6" stroke-linejoin="round"/>`).join('') + `</g>`;
      s += `<path d="M770 440h150m-44 -44l44 44l-44 44" fill="none" stroke="${T.ink}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(1120 440) scale(1.45)">${outline(sp.shape, BLOB[1], r.done)}</g>`;
      el.world.innerHTML = s;
    },
  },
  /* 自己按答案：最难的一档不给选项，用数字键把答案按出来 */
  pad: {
    start(r) { r.val = ''; say([r.spec.sayk, ['padGo']]); el.acts.innerHTML = ''; },
    draw(r) {
      const shown = r.done ? r.spec.ans : r.val || '?';
      let s = ground(470) + (r.spec.pic ? `<g transform="translate(590 334) scale(${r.spec.pic.t === 'purse' ? Math.min(1, 1040 / (150 + 190 * r.spec.pic.items.length)).toFixed(3) : 0.86})">${picSvg(r.spec, 0, 0)}</g>` + `<g transform="translate(1362 334)"><rect x="-150" y="-82" width="300" height="140" rx="60" fill="${T.frame}" opacity=".4" transform="translate(0 10)"/><rect x="-150" y="-82" width="300" height="140" rx="60" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/><text y="22" text-anchor="middle" font-family="${NUM}" font-size="${labSize(lab(r, shown), 104, 250)}" font-weight="800" fill="#232A7A">${shown === '?' ? '?' : lab(r, shown)}</text></g>` : numCard(r.spec.card + ' = ' + shown, 334));
      if (r.reveal && !r.done) s += r.spec.pic ? `<g class="pop"><rect x="1210" y="420" width="260" height="110" rx="50" fill="#FFC233"/><text x="1340" y="${502 - (84 - labSize(lab(r, r.spec.ans), 84, 220)) * 0.34}" text-anchor="middle" font-family="${NUM}" font-size="${labSize(lab(r, r.spec.ans), 84, 220)}" font-weight="800" fill="#232A7A">${lab(r, r.spec.ans)}</text></g>` : `<g class="pop"><rect x="1270" y="252" width="200" height="140" rx="60" fill="#FFC233"/><text x="1370" y="358" text-anchor="middle" font-family="${NUM}" font-size="100" font-weight="800" fill="#232A7A">${r.spec.ans}</text></g>`;
      const key = (x, y, w, label, k, fill, ink) => `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="key" data-k="${k}"><rect x="${x}" y="${y + 12}" width="${w}" height="150" rx="46" fill="${T.frame}" opacity=".35"/><rect x="${x}" y="${y}" width="${w}" height="150" rx="46" fill="${fill}" stroke="${T.edge}" stroke-width="5"/><text x="${x + w / 2}" y="${y + 108}" text-anchor="middle" font-family="${NUM}" font-size="96" font-weight="800" fill="${ink}">${label}</text>${hit(x - 8, y - 8, w + 16, 176)}</g>`;
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].forEach((d, i) => { s += key(250 + (i % 5) * 180, 560 + Math.floor(i / 5) * 190, 160, d, d, '#fff', '#232A7A'); });
      s += key(1170, 560, 200, '←', -1, '#EEF0FF', '#232A7A') + (r.done ? '' : key(1170, 750, 200, '✓', -2, r.val ? '#2FD3B0' : '#DADFF5', '#fff'));
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || a !== 'key') return; A.sfx('tap');
      if (k === -1) r.val = r.val.slice(0, -1);
      else if (k === -2) { if (!r.val) return; const v = +r.val; if (v === r.spec.ans) return win(); r.val = ''; r.bad = -2; oops(r, v); }
      else if (r.val.length < 2) r.val = (r.val === '0' ? '' : r.val) + k;
      draw();
    },
  },
  /* 修铁轨：一串数缺了一块，从三块木板里挑对的补上 */
  fix: {
    start(r) { r.out = []; say([['fixTell'], ['fixAsk']]); el.acts.innerHTML = ''; },
    draw(r) {
      const q = r.spec.seq, n = q.length, w = 1240 / n; let s = ground(690) + rail(452);
      s += `<g class="trainwrap"><g transform="translate(16 ${452 - 772 * 0.26}) scale(0.26)">${engine(skin(), 0, r.mood)}</g></g>`;
      q.forEach((v, k) => {
        const x = 180 + k * w + w / 2;
        if (k !== r.spec.gap || r.done) s += `<g class="${k === r.spec.gap ? 'pop' : ''}"><rect x="${x - w / 2 + 12}" y="496" width="${w - 24}" height="150" rx="34" fill="${k === r.spec.gap ? '#E8C76A' : T.frame}" opacity=".4"/><rect x="${x - w / 2 + 12}" y="486" width="${w - 24}" height="150" rx="34" fill="${k === r.spec.gap ? '#FFE9A8' : 'url(#gcard)'}" stroke="${k === r.spec.gap ? '#E8C76A' : T.frame}" stroke-width="8"/><text x="${x}" y="598" text-anchor="middle" font-family="${NUM}" font-size="96" font-weight="800" fill="#232A7A">${v}</text></g>`;
        else s += `<rect x="${x - w / 2 + 12}" y="486" width="${w - 24}" height="150" rx="34" fill="#fff" fill-opacity=".25" stroke="${T.ink}" stroke-width="8" stroke-dasharray="26 18"/><text x="${x}" y="598" text-anchor="middle" font-family="${NUM}" font-size="96" font-weight="800" fill="${T.ink}">?</text>`;
      });
      if (!r.done) r.spec.opts.forEach((v, k) => {
        if (r.out.includes(k)) return;
        const x = 400 + k * 400, hintOn = r.reveal && v === r.spec.ans;
        s += `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="plank" data-k="${k}"><g class="bob" style="animation-delay:${k * 0.2}s"><rect x="${x - 130}" y="752" width="260" height="150" rx="34" fill="#FFE9A8" stroke="${hintOn ? '#FF6BB5' : '#E8C76A'}" stroke-width="${hintOn ? 16 : 8}"/><text x="${x}" y="864" text-anchor="middle" font-family="${NUM}" font-size="96" font-weight="800" fill="#232A7A">${v}</text></g>${hit(x - 170, 730, 340, 200)}</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) { if (r.done || a !== 'plank' || r.out.includes(k)) return; const v = r.spec.opts[k]; if (v === r.spec.ans) return win(); r.out.push(k); r.bad = k; oops(r, v); draw(); },
  },
  /* 拨钟：牌子上写着开车的时间，一小时、半小时、五分钟地往前拨，拨对了再发车 */
  clock: {
    start(r) { r.now = r.spec.start; r.hist = []; r.phase = 'move'; say('clkSet'); this.ui(r); },
    ui(r) {
      if (r.phase !== 'move') return;
      const go = (d) => () => { if (r.done) return; r.hist.push(r.now); r.now = ((r.now + d - 60) % 720) + 60; A.sfx(d === 60 ? 'ten' : 'board'); draw(); };
      const list = [{ big: '+1', label: t('clkHour'), fn: go(60) }];
      if (r.spec.type !== 'hour') list.push({ big: '+30', label: t('clkMin'), fn: go(30) });
      if (r.spec.type === 'five') list.push({ big: '+5', label: t('clkMin'), fn: go(5) });
      list.push({ label: t('undo'), cls: 'soft', fn: () => { if (r.done || !r.hist.length) return; r.now = r.hist.pop(); A.sfx('tap'); draw(); } }, { label: t('depart'), cls: 'go', fn: () => {
        if (r.done) return;
        if (r.now === r.spec.ans) return win();
        miss(fmt(r.now, 'time')); if (r.tries >= 2) r.reveal = true;
        // 错到第三次，替孩子拨好，改成问钟上是几点，免得卡在这里
        if (r.tries >= 3) { r.now = r.spec.ans; r.phase = 'ask'; r.t0 = performance.now(); say([['clkHelp'], ['clkAsk']]); choiceButtons(r.spec.opts, pickAns, (v) => fmt(v, 'time')); draw(); return; }
        say('clkNo'); draw();
      } });
      actionButtons(list);
    },
    draw(r) {
      const cx = 500, cy = 392, rr = 186, a = r.spec.ans;
      // 答错两次以后，在钟的边上点出两根针该指的地方：深蓝的点给短针，粉红的点给长针
      const dot = (deg, c) => { const q = (deg - 90) * Math.PI / 180; return `<circle class="tw" cx="${(cx + Math.cos(q) * rr * 1.08).toFixed(1)}" cy="${(cy + Math.sin(q) * rr * 1.08).toFixed(1)}" r="17" fill="${c}" stroke="#fff" stroke-width="5"/>`; };
      const tip = r.reveal && r.phase === 'move' && !r.done ? dot(((a / 60) % 12) * 30, '#232A7A') + dot((a % 60) * 6, '#FF5AAB') : '';
      const ok = r.done || r.phase === 'ask';
      el.world.innerHTML = station(600) + `<rect x="${cx - 16}" y="${cy + rr - 6}" width="32" height="${600 - cy - rr + 6}" fill="${T.frame}"/><rect x="${cx - 60}" y="586" width="120" height="16" rx="8" fill="${T.frame}"/>` + clock(cx, cy, rr, r.now, { hint: ok }) + tip
        + `<rect x="1120" y="470" width="20" height="130" fill="${T.frame}"/>` + board(1130, 380, timeText(S.lang, a, r.spec.words && r.phase === 'move'), 1.02)
        + [0, 1, 2].map((k) => `<g class="bob" style="animation-delay:${k * 0.2}s">${blob(1290 + k * 92, 596, 40, k + 3, { feet: true, mood: r.mood })}</g>`).join('');
    },
  },
  /* 付钱：看价钱，点钱包里的钱放到台子上，放得不多也不少再按付钱 */
  pay: {
    start(r) { r.put = []; r.phase = 'move'; say('paySet'); this.ui(r); },
    ui(r) {
      if (r.phase !== 'move') return;
      actionButtons([
        { label: t('payBack'), cls: 'soft', fn: () => { if (r.done || !r.put.length) return; r.put.pop(); r.pop = -1; A.sfx('tap'); draw(); } },
        { label: t('payGo'), cls: 'go', fn: () => {
          if (r.done) return; const sum = r.put.reduce((x, y) => x + y, 0);
          if (sum === r.spec.ans) return win();
          miss(fmt(sum, r.spec.unit)); if (r.tries >= 2) r.reveal = true;
          // 错到第三次，替孩子放好，改成问一共放了多少钱
          if (r.tries >= 3) { r.put = breakup(r.spec.ans, r.spec.den); r.pop = -1; r.phase = 'ask'; r.t0 = performance.now(); say([['payHelp'], ['payAsk']]); choiceButtons(r.spec.opts, pickAns, (v) => fmt(v, r.spec.unit)); draw(); return; }
          say(sum < r.spec.ans ? 'payLess' : 'payMore'); draw();
        } },
      ]);
    },
    draw(r) {
      const { set, den, unit, ans } = r.spec, sum = r.put.reduce((x, y) => x + y, 0), move = r.phase === 'move' && !r.done;
      // 左边是售货机：上面挂着要买的东西和价钱牌，下面的小屏幕显示已经放了多少（最难一档不显示，要自己数）
      const showSum = !r.spec.blind || r.reveal || !move, even = sum === ans;
      let s = station(470) + `<g><rect x="150" y="196" width="420" height="274" rx="44" fill="${T.frame}" opacity=".4" transform="translate(0 10)"/><rect x="150" y="186" width="420" height="284" rx="44" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/><rect x="186" y="366" width="348" height="80" rx="26" fill="${T.dark}"/><rect x="196" y="374" width="328" height="64" rx="20" fill="${T.sign}" stroke="${even ? '#3CCB7F' : T.led}" stroke-width="${even ? 8 : 4}"/><text x="360" y="425" text-anchor="middle" font-family="${NUM}" font-size="52" font-weight="800" fill="#fff">${showSum ? fmt(sum, unit) : '?'}</text></g>`
        + good(r.spec.good, 226, 272, 0.78) + tag(438, 278, fmt(ans, unit), 0.78, { hint: r.done });
      // 右边是台子，放上去的钱一个一个排着
      s += `<rect x="640" y="206" width="850" height="250" rx="50" fill="#fff" fill-opacity=".34" stroke="${T.frame}" stroke-width="6" stroke-dasharray="20 16"/>`;
      r.put.forEach((v, k) => { const x = 720 + (k % 6) * 138, y = 276 + Math.floor(k / 6) * 112; s += `<g class="${k === r.pop ? 'pop' : ''}">${money(set, v, x, y, 0.8)}</g>`; });
      // 下面是钱包里的钱，每种面值一个，点一下就放一个上去
      if (move) { const w = 1300 / den.length; den.forEach((v, k) => { const x = 150 + k * w + w / 2; s += `<g class="tap" data-act="coin" data-k="${k}"><g class="bob" style="animation-delay:${k * 0.16}s">${money(set, v, x, 648, Math.min(1.9, (w - 26) / moneyW(set, v)))}</g>${hit(x - Math.min(w, 300) / 2 + 6, 530, Math.min(w, 300) - 12, 236)}</g>`; }); }
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || r.phase !== 'move' || a !== 'coin') return;
      if (r.put.length >= 12) { say('payFull'); return; }
      r.put.push(r.spec.den[k]); r.pop = r.put.length - 1; A.sfx('board'); draw();
    },
  },
  /* 照牌子加减：车上本来有 a 位，牌子上写着再上（或者下）几位。自己十位十位、一位一位地安排，再说现在有多少 */
  adj: {
    start(r) { r.total = r.spec.a; r.hist = []; r.phase = 'move'; say(r.spec.op === '+' ? 'adjAdd' : 'adjSub', { a: r.spec.a }); this.ui(r); },
    ui(r) {
      if (r.phase !== 'move') return;
      const sg = r.spec.op === '+' ? 1 : -1, sym = sg > 0 ? '+' : '−';
      const go = (d) => () => {
        if (r.done) return; const nt = r.total + sg * d;
        if (nt > 100 || nt < 0) { say(sg > 0 ? 'buildFull100' : 'adjEmpty'); return; }
        r.hist.push(d); r.total = nt; r.popFrom = sg > 0 ? (d === 1 ? nt - 1 : nt - 10) : 999; A.sfx(d === 10 ? 'ten' : sg > 0 ? 'board' : 'bell'); draw();
      };
      actionButtons([
        { big: sym + '10', label: t(sg > 0 ? 'on10' : 'off10'), fn: go(10) }, { big: sym + '1', label: t(sg > 0 ? 'on1' : 'off1'), fn: go(1) },
        { label: t('undo'), cls: 'soft', fn: () => { if (r.done || !r.hist.length) return; r.total -= sg * r.hist.pop(); r.popFrom = 999; A.sfx('tap'); draw(); } },
        { label: t('depart'), cls: 'go', fn: () => {
          if (r.done) return;
          if (r.total === r.spec.ans) { A.sfx('right'); r.phase = 'ask'; r.t0 = performance.now(); say(sg > 0 ? 'boardAsk' : 'alightAsk'); choiceButtons(r.spec.opts, answer); draw(); return; }
          miss(r.total); if (r.tries >= 2) r.reveal = true;
          // 错到第三次，替孩子安排好，直接问现在有多少位，免得卡在这里
          if (r.tries >= 3) { r.total = r.spec.ans; r.popFrom = 999; r.phase = 'ask'; r.t0 = performance.now(); say([['adjHelp'], [sg > 0 ? 'boardAsk' : 'alightAsk']]); choiceButtons(r.spec.opts, answer); draw(); return; }
          say('adjNo', { m: r.total }); draw();
        } },
      ]);
    },
    draw(r) {
      const { a, b, op } = r.spec, sym = op === '+' ? '+' : '−', moved = Math.abs(r.total - a);
      const card = `<g transform="translate(${r.phase === 'move' ? 590 : 800} 716)"><rect x="-250" y="-82" width="500" height="140" rx="60" fill="${T.frame}" stroke="${T.frame}" stroke-width="8" opacity=".4" transform="translate(0 10)"/><rect x="-250" y="-82" width="500" height="140" rx="60" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/><text x="0" y="24" text-anchor="middle" font-family="${NUM}" font-size="112" font-weight="800" fill="${T.sign}">${a} ${sym} ${b}</text></g>`;
      // 已经上（下）了几位：最难一档不显示，要自己看着车厢记
      const chip = r.phase === 'move' && (!r.spec.blind || r.reveal) ? `<g transform="translate(1050 716)"><rect x="-150" y="-70" width="300" height="118" rx="52" fill="#E8C76A" opacity=".5" transform="translate(0 9)"/><rect x="-150" y="-70" width="300" height="118" rx="52" fill="#FFE9A8" stroke="${moved === b ? '#3CCB7F' : '#E8C76A'}" stroke-width="${moved === b ? 12 : 8}"/><text x="0" y="22" text-anchor="middle" font-family="${NUM}" font-size="92" font-weight="800" fill="#232A7A">${sym} ${moved}</text></g>` : '';
      el.world.innerHTML = station(520) + placeTrain(r.total, { railY: 520, compact: true, fitCars: Math.min(10, Math.ceil(Math.max(a, r.spec.ans) / 10) + 1), cars: Math.max(1, Math.ceil(r.total / 10)), labels: true, mood: r.mood, popFrom: r.popFrom }) + card + chip;
    },
  },
  /* 座位表：一百以内的号码十个一行排着，有一格不见了。往右多 1，往下多 10 */
  chart: {
    start(r) { r.out = []; say([['chartTell'], ['chartAsk']]); el.acts.innerHTML = ''; },
    draw(r) {
      const { r0, row, col, hide, ans, opts } = r.spec, W = 118, H = 86, X0 = 800 - 5 * W, Y0 = 212; let s = ground(690);
      s += `<rect x="${X0 - 26}" y="${Y0 - 14}" width="${10 * W + 52}" height="${5 * H + 44}" rx="46" fill="${T.frame}" opacity=".35" transform="translate(0 12)"/><rect x="${X0 - 26}" y="${Y0 - 22}" width="${10 * W + 52}" height="${5 * H + 44}" rx="46" fill="${T.sign}"/>`;
      for (let i = 0; i < 50; i++) {
        const rr = Math.floor(i / 10), cc = i % 10, n = r0 * 10 + i + 1, x = X0 + cc * W + 6, y = Y0 + rr * H + 6, me = rr === row && cc === col, near = r.reveal && rr === row && Math.abs(cc - col) === 1 || r.reveal && cc === col && Math.abs(rr - row) === 1;
        if (me && !r.done) s += `<rect x="${x}" y="${y}" width="${W - 12}" height="${H - 12}" rx="22" fill="#FFE9A8" stroke="#FF6BB5" stroke-width="8" stroke-dasharray="20 12"/><text x="${x + W / 2 - 6}" y="${y + 57}" text-anchor="middle" font-family="${NUM}" font-size="54" font-weight="800" fill="#FF6BB5">?</text>`;
        else if (me) s += `<g class="pop"><rect x="${x}" y="${y}" width="${W - 12}" height="${H - 12}" rx="22" fill="#FFE9A8" stroke="#E8C76A" stroke-width="6"/><text x="${x + W / 2 - 6}" y="${y + 57}" text-anchor="middle" font-family="${NUM}" font-size="54" font-weight="800" fill="#232A7A">${n}</text></g>`;
        else if (hide.includes(i) && !near) s += `<rect x="${x}" y="${y}" width="${W - 12}" height="${H - 12}" rx="22" fill="#fff" opacity=".22"/>`;
        else s += `<rect x="${x}" y="${y}" width="${W - 12}" height="${H - 12}" rx="22" fill="url(#gcard)"/><text x="${x + W / 2 - 6}" y="${y + 57}" text-anchor="middle" font-family="${NUM}" font-size="${n > 99 ? 46 : 54}" font-weight="800" fill="#232A7A">${n}</text>`;
      }
      if (!r.done) opts.forEach((v, k) => {
        if (r.out.includes(k)) return;
        const x = 400 + k * 400, hintOn = r.reveal && v === ans;
        s += `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="plank" data-k="${k}"><g class="bob" style="animation-delay:${k * 0.2}s"><rect x="${x - 130}" y="760" width="260" height="140" rx="34" fill="#E8C76A" opacity=".5" transform="translate(0 10)"/><rect x="${x - 130}" y="760" width="260" height="140" rx="34" fill="#FFE9A8" stroke="${hintOn ? '#FF6BB5' : '#E8C76A'}" stroke-width="${hintOn ? 16 : 8}"/><text x="${x}" y="866" text-anchor="middle" font-family="${NUM}" font-size="96" font-weight="800" fill="#232A7A">${v}</text></g>${hit(x - 170, 736, 340, 190)}</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) { if (r.done || a !== 'plank' || r.out.includes(k)) return; const v = r.spec.opts[k]; if (v === r.spec.ans) return win(); r.out.push(k); r.bad = k; oops(r, v); draw(); },
  },
  /* 排大小：几个数，从小到大（或从大到小）一个一个点，点对的排到上面去 */
  order: {
    start(r) { r.got = []; say([[r.spec.desc ? 'orderDown' : 'orderUp']]); el.acts.innerHTML = ''; },
    draw(r) {
      const nums = r.spec.nums, n = nums.length, w = 320, x0 = 800 - (n * w) / 2; let s = ground(640) + rail(500);
      const [ra, rb] = r.spec.desc ? [30, 12] : [12, 30];
      s += `<g fill="${T.ink}" stroke="${T.ink}"><circle cx="${x0 + 40}" cy="566" r="${ra}"/><path d="M${x0 + 100} 566H${x0 + n * w - 110}" stroke-width="8" stroke-linecap="round" stroke-dasharray="4 22"/><path d="M${x0 + n * w - 120} 546l26 20-26 20" fill="none" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${x0 + n * w - 40}" cy="566" r="${rb}"/></g>`;
      for (let k = 0; k < n; k++) {
        const x = x0 + k * w + w / 2, v = r.got[k];
        if (v != null) s += `<g class="${k === r.got.length - 1 ? 'pop' : ''}"><rect x="${x - 135}" y="330" width="270" height="160" rx="46" fill="${T.frame}" stroke="${T.frame}" stroke-width="8" opacity=".4" transform="translate(0 10)"/><rect x="${x - 135}" y="330" width="270" height="160" rx="46" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/><text x="${x}" y="448" text-anchor="middle" font-family="${NUM}" font-size="108" font-weight="800" fill="#232A7A">${v}</text></g>`;
        else s += `<rect x="${x - 135}" y="330" width="270" height="160" rx="46" fill="#fff" fill-opacity=".25" stroke="${T.ink}" stroke-width="7" stroke-dasharray="24 18"/>`;
      }
      nums.forEach((v, k) => {
        if (r.got.includes(v)) return;
        const x = x0 + k * w + w / 2, c = BLOB[(k * 2) % 5];
        s += `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="ord" data-k="${k}"><g class="bob" style="animation-delay:${k * 0.17}s"><rect x="${x - 125}" y="712" width="250" height="170" rx="50" fill="${c}" stroke="${c}" stroke-width="14" opacity=".4" transform="translate(0 10)"/><rect x="${x - 125}" y="712" width="250" height="170" rx="50" fill="url(#gcard)" stroke="${c}" stroke-width="14"/><text x="${x}" y="836" text-anchor="middle" font-family="${NUM}" font-size="112" font-weight="800" fill="#232A7A">${v}</text></g>${hit(x - 155, 690, 310, 220)}</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || a !== 'ord') return; const v = r.spec.nums[k]; if (r.got.includes(v)) return;
      const left = r.spec.nums.filter((x) => !r.got.includes(x)), want = r.spec.desc ? Math.max(...left) : Math.min(...left);
      if (v === want) { r.got.push(v); r.bad = null; A.sfx('board'); if (r.got.length === r.spec.nums.length) return win(); return draw(); }
      r.bad = k; miss(v); say(r.spec.desc ? 'orderDownNo' : 'orderUpNo'); draw();
    },
  },
  /* 检票：车要开到 n 号站，票上算出来是 n 的乘客才上车，把他们都点上去 */
  ticket: {
    start(r) { r.on = []; r.out = []; r.need = r.spec.tix.filter((x) => x.ok).length; say([['toN', { n: r.spec.n }], ['ticketAsk']]); el.acts.innerHTML = ''; },
    draw(r) {
      const tix = r.spec.tix, n = tix.length, w = 1500 / n;
      let s = base() + placeTrain(r.on.length, { fitCars: 1, cars: 1, mood: r.mood, popFrom: r.on.length - 1, x: 150 }) + signBoard(1360, 400, r.spec.n, 1.05);
      tix.forEach((tk, k) => {
        if (r.on.includes(k)) return;
        const x = 50 + k * w + w / 2, shut = r.out.includes(k), hintOn = r.reveal && tk.ok;
        s += `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="tick" data-k="${k}"${shut ? ' opacity=".4"' : ''}><g class="bob" style="animation-delay:${k * 0.15}s">${blob(x, 880, 44, k + 2, { feet: true })}<rect x="${x - 132}" y="702" width="264" height="104" rx="30" fill="${hintOn ? '#FFC233' : T.frame}" stroke="${hintOn ? '#FFC233' : T.frame}" stroke-width="${hintOn ? 14 : 7}" opacity=".4" transform="translate(0 10)"/><rect x="${x - 132}" y="702" width="264" height="104" rx="30" fill="url(#gcard)" stroke="${hintOn ? '#FFC233' : T.frame}" stroke-width="${hintOn ? 14 : 7}"/><text x="${x}" y="776" text-anchor="middle" font-family="${NUM}" font-size="${tk.label.length > 7 ? 50 : 60}" font-weight="800" fill="#232A7A">${tk.label}</text></g>${hit(x - w / 2 + 6, 690, w - 12, 250)}</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || a !== 'tick' || r.on.includes(k) || r.out.includes(k)) return; const tk = r.spec.tix[k];
      if (tk.ok) { r.on.push(k); r.bad = null; A.sfx('board'); if (r.on.length === r.need) return win(); return draw(); }
      r.out.push(k); r.bad = k; miss(tk.label.replace(/ /g, '')); if (r.tries >= 2) r.reveal = true; say('ticketNo'); draw();
    },
  },
  /* 凑十：点两个能凑成十的数，凑成一对就多一节坐满的车厢 */
  pair: {
    start(r) { r.sel = null; r.gone = []; r.made = 0; say([['pairTell'], ['pairAsk']]); el.acts.innerHTML = ''; },
    draw(r) {
      const nums = r.spec.nums, n = nums.length, cols = n / 2, w = 1400 / cols;
      let s = rail(372) + ground(410) + placeTrain(r.made * 10, { railY: 372, maxScale: 0.3, fitCars: cols, cars: Math.max(1, r.made), mood: r.mood, popFrom: (r.made - 1) * 10 });
      let hint = null; if (r.reveal && !r.done) { const i = nums.findIndex((v, k) => !r.gone.includes(k)); const j = nums.findIndex((v, k) => k !== i && !r.gone.includes(k) && v + nums[i] === r.spec.sum); hint = [i, j]; }
      nums.forEach((v, k) => {
        if (r.gone.includes(k)) return;
        const x = 100 + (k % cols) * w + w / 2, y = k < cols ? 560 : 800, sel = r.sel === k, c = BLOB[k % 5], hintOn = hint && hint.includes(k);
        s += `<g class="tap ${r.bad && r.bad.includes(k) ? 'shake' : ''}" data-act="pair" data-k="${k}"><g class="bob" style="animation-delay:${k * 0.11}s"><circle cx="${x}" cy="${y}" r="98" fill="${sel ? '#FFE9A8' : '#fff'}" stroke="${sel ? '#FFB300' : hintOn ? '#FF6BB5' : c}" stroke-width="${sel || hintOn ? 18 : 13}"/><text x="${x}" y="${y + 40}" text-anchor="middle" font-family="${NUM}" font-size="116" font-weight="800" fill="#232A7A">${v}</text></g>${hit(x - 115, y - 112, 230, 224)}</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || a !== 'pair' || r.gone.includes(k)) return; const nums = r.spec.nums;
      if (r.sel === null || r.sel === k) { r.sel = r.sel === k ? null : k; r.bad = null; A.sfx('tap'); return draw(); }
      const i = r.sel; r.sel = null;
      if (nums[i] + nums[k] === r.spec.sum) { r.gone.push(i, k); r.made++; r.bad = null; A.sfx('ten'); if (r.gone.length === nums.length) return win(); toast(t('threeTen')); return draw(); }
      r.bad = [i, k]; miss(nums[i] + '+' + nums[k]); if (r.tries >= 2) r.reveal = true; say('pairNo'); draw();
    },
  },
  ask: {
    start(r) { const [k, v] = r.spec.prompt; say(k, v); choiceButtons(r.spec.opts, answer); },
    draw(r) {
      const sc = r.spec.scene; let s = '';
      if (sc.type === 'train') s = base() + placeTrain(sc.n, { labels: r.reveal, mood: r.mood });
      else if (sc.type === 'pods') {
        const items = [...Array(sc.t).fill(0).map((_, k) => ({ w: 250, svg: (cx) => pod(cx, 525, k * 10, r.reveal) })), ...Array(sc.u).fill(0).map((_, k) => ({ w: 100, svg: (cx) => blob(cx, 548, 44, sc.t * 10 + k, { feet: true }) }))];
        const W = items.reduce((a, it) => a + it.w, 0); let x = (1600 - W) / 2;
        s = platform(596); for (const it of items) { s += it.svg(x + it.w / 2); x += it.w; }
      } else if (sc.type === 'line') s = K.hop.line(sc.a, null, r.mood);
      else if (sc.type === 'groups') { s = base() + placeTrain(r.done ? r.spec.ans : 0, { fitCars: Math.ceil(r.spec.ans / 10), cars: r.done ? Math.ceil(r.spec.ans / 10) : 1, mood: r.mood, popFrom: 0 }); if (!r.done) sc.g.forEach((n, k) => { s += group(400 + k * 400, 725, n, k * 10 + 3, true); }); }
      el.world.innerHTML = s;
    },
  },
};
function draw() { if (P && P.r) K[P.r.spec.kind].draw(P.r); }

/* ───────── 一站 ───────── */
function weakest(i) {
  let best = -1, low = 2;
  for (let j = 0; j < i; j++) { if (!STATIONS[j].quick || STATIONS[j].big) continue; const rec = S.st[j]; const acc = rec && rec.total ? rec.first / rec.total : 0.99; if (acc < low) { low = acc; best = j; } }
  return best < 0 ? 0 : best;
}
function startStation(i) {
  A.initAudio(); A.setMusic(S.music);
  // 新的一站从课本这一章的范围（第二档）起；上一站玩下来在哪一档，就接着那一档
  const prev = i > 0 && S.st[i - 1] && S.st[i - 1].total ? S.st[i - 1].lvl || 1 : 2;
  const st = STATIONS[i]; const rec = S.st[i] || (S.st[i] = { plays: 0, first: 0, total: 0, lvl: prev, best: 0 });
  rec.plays++; save();
  const warm = i >= 2 && !st.big;
  P = { i, st, ri: 0, n: st.rounds + (warm ? 1 : 0), warm, lvl: rec.lvl || 1, streak: 0, miss: 0, first: 0, combo: 0, scaf: false };
  tok++; show('play'); setBg(true); nextRound();
}
function nextRound() {
  tok++; el.world.classList.remove('depart'); setCur(S.lang);
  if (P.ri >= P.n) return finishStation();
  let spec;
  if (P.warm && P.ri === 0) { const j = weakest(P.i); spec = STATIONS[j].quick((S.st[j] && S.st[j].lvl) || 1); spec.warm = true; }
  else spec = P.st.gen(P.lvl, P.ri - (P.warm ? 1 : 0), P.scaf);
  P.r = { spec, tries: 0, t0: performance.now(), mood: 'smile' };
  el.dots.innerHTML = Array(P.n).fill(0).map((_, k) => `<i class="${k < P.ri ? 'done' : k === P.ri ? 'now' : ''}"></i>`).join('');
  el.acts.innerHTML = ''; refreshTop();
  K[spec.kind].start(P.r); draw();
  if (spec.warm) toast(t('review'));
  el.world.classList.remove('arrive'); void el.world.getBoundingClientRect(); el.world.classList.add('arrive'); later(() => el.world.classList.remove('arrive'), 600);
}
function finishStation() {
  tok++;
  const rec = S.st[P.i]; rec.lvl = P.lvl;
  const q = P.n, stars = P.first >= q - 1 ? 3 : P.first >= Math.ceil(q / 2) ? 2 : 1, green = P.first >= Math.ceil(q * 2 / 3);
  rec.best = Math.max(rec.best || 0, stars);
  S.open = Math.max(S.open, Math.min(STATIONS.length, P.i + 2)); save();
  A.sfx('win'); A.hush();
  const last = P.i === STATIONS.length - 1;
  let s = `<div class="card"><h2>${t('resTitle')}</h2><div class="bigstars">${[0, 1, 2].map((k) => `<svg viewBox="0 0 100 100">${star(50, 52, 44, k < stars ? '#FFC233' : '#DADFF5')}</svg>`).join('')}</div>`;
  s += `<p>${t('resStars', { a: P.first, b: q })}</p><p class="msg">${last && green ? t('done') : green ? t('resGreen') : t('resAgain')}</p><div class="row">`;
  if (!last) s += `<button class="act ${green ? 'go' : 'soft'}" id="r-next"><span>${t('next')}</span></button>`;
  s += `<button class="act ${green ? 'soft' : 'go'}" id="r-again"><span>${t('again')}</span></button><button class="act soft" id="r-home"><span>${t('back')}</span></button></div></div>`;
  el.result.innerHTML = s; show('result');
  const i = P.i;
  if (!last) $('#r-next').onclick = () => startRide(i + 1);
  $('#r-again').onclick = () => startStation(i);
  $('#r-home').onclick = goHome;
}

/* ───────── 特快：天暗成星空，列车发光冲过去 ───────── */
function express() {
  if (!P || P.combo < 5 || el.stage.classList.contains('express')) return;
  P.combo = 0; S.stars += 5; save(); refreshTop(); A.sfx('express');
  const vw = view();
  let s = `<rect x="-1400" y="-3000" width="4400" height="4000" fill="#141A5C" opacity=".86"/>`;
  for (let k = 0; k < 40; k++) s += sparkle(R(Math.round(vw.x0) + 20, Math.round(vw.x1) - 20), R(Math.round(Math.max(vw.y0, -400)) + 20, 620), 0.3 + Math.random() * 0.7);
  el.night.innerHTML = s;
  let f = '';
  for (let k = 0; k < 14; k++) f += `<rect class="streak" style="animation-delay:${(k * 0.11).toFixed(2)}s" x="${Math.round(vw.x1) + 100}" y="${R(180, 640)}" width="${R(160, 420)}" height="${R(6, 14)}" rx="7" fill="${k % 3 ? '#7FF4FF' : '#FFF6C9'}"/>`;
  for (let k = 0; k < 12; k++) f += `<g transform="translate(800 600)"><g class="burst" style="animation-delay:${(0.2 + k * 0.12).toFixed(2)}s;--dx:${R(-500, 500)}px;--dy:${R(-520, -180)}px">${star(0, 0, R(20, 40))}</g></g>`;
  el.fx.innerHTML = f;
  el.stage.classList.add('express'); toast('+5 ★');
  setTimeout(() => { el.stage.classList.remove('express'); el.fx.innerHTML = ''; el.night.innerHTML = ''; }, 3400);
}

/* ───────── 站和站之间：六种小游戏轮着来，走过一轮再来就难一点 ───────── */
let ride = null, rideCtl = null;
// 画面铺满窗口：设计稿是 1600×1000，贴着窗口的下边居中放；窗口更宽，两边多看到一截，窗口更高，上面多看到一截天。
// view() 说的是窗口里现在看得见画面的哪一块（用画面里的坐标）
function view() {
  const w = el.stage.clientWidth || 1600, h = el.stage.clientHeight || 1000, u = Math.min(w / 1600, h / 1000);
  const x0 = -(w / u - 1600) / 2;
  return { x0, x1: 1600 - x0, y0: 1000 - h / u, u };
}
function pt(e) {
  const r = el.stage.getBoundingClientRect(), m = getComputedStyle(el.stage).transform.split(','), v = view();
  const turned = m.length > 4 && Math.abs(parseFloat(m[1])) > 0.5;   // 竖着拿的手机，画面转了四分之一圈
  const lx = turned ? e.clientY - r.top : e.clientX - r.left, ly = turned ? r.right - e.clientX : e.clientY - r.top;
  return { x: v.x0 + lx / v.u, y: v.y0 + ly / v.u };
}
function stopRide() { if (rideCtl) { rideCtl.stop(); rideCtl = null; } ride = null; }
function startRide(nextI, force) {
  stopRide();
  const kind = force || RD.ORDER[(nextI - 1) % RD.ORDER.length], lvl = 1 + Math.floor((nextI - 1) / RD.ORDER.length);
  if (kind === 'stars') return starRide(nextI, lvl);
  tok++; const my = tok; el.world.classList.remove('depart', 'arrive'); show('ride'); setBg(true); P = null; refreshTop(); el.dots.innerHTML = ''; el.steam.style.visibility = 'hidden'; el.fx.innerHTML = '';
  // 第二轮起、第七轮起各多一个小花样，开头多说一句
  const more = lvl > 6 ? RD.KEY[kind] + '3' : lvl > 1 && STR.zh[RD.KEY[kind] + '2'] ? RD.KEY[kind] + '2' : null;
  say(more ? [[RD.KEY[kind]], [more]] : RD.KEY[kind]);
  let got = 0;
  rideCtl = RD[kind]({
    world: el.world, fx: el.fx, stage: el.stage, pt, view, lvl, alive: () => my === tok, sfx: A.sfx, wake: A.initAudio,
    add: (n) => { got = Math.max(0, got + n); el.stars.textContent = '★ ' + (S.stars + got); },
    done: () => { stopRide(); S.stars += got; save(); el.fx.innerHTML = ''; say('rideDone'); el.steam.style.visibility = ''; later(() => startStation(nextI), 1700); },
  });
  rideCtl.kind = kind;
}
function starRide(nextI, lvl) {
  const sp = lvl > 3 ? 880 : lvl > 2 ? 820 : lvl > 1 ? 700 : 560;
  tok++; const my = tok; el.world.classList.remove('depart', 'arrive'); show('ride'); setBg(false); P = null; refreshTop(); el.dots.innerHTML = ''; el.steam.style.visibility = 'hidden';
  say(lvl > 6 ? [['ride'], ['ride3']] : 'ride');
  ride = { y: 0, up: false, t: 0, last: performance.now(), got: 0, stars: [], spawn: 0.5 };
  const tn = train(skin(), 10, {});
  el.world.innerHTML = `<g id="riderail">${rail(800)}</g><g id="ticks"></g><g id="rt"><g transform="translate(120 ${800 - 772 * 0.3}) scale(0.3)">${tn.svg}</g></g>`;
  const rt = $('#rt'), ticks = $('#ticks');
  const loop = (now) => {
    if (my !== tok) return;
    const dt = Math.min(0.05, (now - ride.last) / 1000); ride.last = now; ride.t += dt;
    ride.y += ((ride.up ? 1 : 0) - ride.y) * Math.min(1, dt * 7);
    rt.setAttribute('transform', `translate(0 ${(-ride.y * 330).toFixed(1)})`);
    ride.spawn -= dt;
    if (ride.spawn <= 0 && ride.t < 12) { ride.spawn = (0.42 + Math.random() * 0.35) * 560 / sp; ride.stars.push({ x: view().x1 + 100, lane: Math.random() < 0.5 ? 0 : 1, big: Math.random() < 0.15, rock: lvl > 6 && ride.t > 1.5 && Math.random() < 0.22 }); }
    let s = '', off = (ride.t * sp) % 160, tk = ''; const vw = view();
    for (let k = Math.floor(vw.x0 / 160); k < vw.x1 / 160 + 1; k++) tk += `<rect x="${k * 160 - off}" y="822" width="70" height="8" rx="4" fill="#fff" opacity=".8"/>`;
    ticks.innerHTML = tk;
    for (const st of ride.stars) {
      st.x -= sp * dt;
      const sy = st.lane ? 340 : 670;
      // 第七轮起，星星中间混着小石头，撞上要扣一颗星
      if (!st.hit && st.x > 330 && st.x < 560 && Math.abs(ride.y - st.lane) < 0.38) { st.hit = true; if (st.rock) { ride.got = Math.max(0, ride.got - 1); A.sfx('wrong'); } else { ride.got += st.big ? 3 : 1; A.sfx('star'); } el.stars.textContent = '★ ' + (S.stars + ride.got); }
      if (!st.hit) s += st.rock ? `<g transform="translate(${st.x.toFixed(1)} ${sy})"><circle r="44" fill="#9189BD" stroke="#6A6296" stroke-width="6"/><circle cx="-14" cy="-12" r="10" fill="#6A6296" opacity=".55"/><circle cx="16" cy="6" r="8" fill="#6A6296" opacity=".55"/><circle cx="-6" cy="20" r="6" fill="#6A6296" opacity=".55"/><path d="M-30 -20a34 34 0 0 1 20 -18" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/></g>` : star(st.x, sy, st.big ? 54 : 36);
    }
    ride.stars = ride.stars.filter((st) => st.x > vw.x0 - 80 && !st.hit);
    el.fx.innerHTML = s;
    if (ride.t > 14) { S.stars += ride.got; save(); el.fx.innerHTML = ''; say('rideDone', { k: ride.got }); el.steam.style.visibility = ''; ride = null; later(() => startStation(nextI), 1700); return; }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
const rideUp = (v) => { if (ride) { ride.up = v; if (v) A.initAudio(); } };
el.stage.addEventListener('pointerdown', (e) => { if (screen === 'ride' && !e.target.closest('button')) rideUp(true); });
window.addEventListener('pointerup', () => rideUp(false));
window.addEventListener('pointercancel', () => rideUp(false));
window.addEventListener('keydown', (e) => { if (e.code === 'Space' && screen === 'ride') { rideUp(true); e.preventDefault(); } });
window.addEventListener('keyup', (e) => { if (e.code === 'Space') rideUp(false); });

/* ───────── 车站首页、车库、家长页 ───────── */
// 首页一页放两排站牌：第一页是第一到第四段，第二页是第五、六段，第三页是第七、八段
const PAGES = [[[1, 2], [3, 4]], [[5], [6]], [[7, 8]]];
function goHome(pg) {
  tok++; P = null; stopRide(); A.hush(); el.world.classList.remove('depart', 'arrive'); show('home'); setBg(false); el.fx.innerHTML = ''; el.steam.style.visibility = '';
  el.world.innerHTML = station(600) + `<g class="hover">${placeTrain(7, { maxScale: 0.62, x: 330, mood: 'smile' })}</g>` + [0, 1, 2].map((k) => `<g class="bob" style="animation-delay:${k * 0.25}s">${blob(90 + k * 96, 596, 40, 7 + k, { feet: true })}</g>`).join('');
  const open = S.unlockAll ? STATIONS.length : S.open;
  const cur = Math.min(open, STATIONS.length) - 1;
  const names = STR[S.lang].names;
  // 没说翻到哪一页，就打开下一个要去的站在的那一页
  const page = typeof pg === 'number' ? pg : Math.max(0, PAGES.findIndex((rows) => rows.flat().includes(STATIONS[cur].unit)));
  const btn = (i) => { const rec = S.st[i], lock = i >= open; return `<button class="stn ${lock ? 'lock' : ''} ${STATIONS[i].big ? 'big' : ''} ${i === cur ? 'cur' : ''}" data-i="${i}" title="${names[i]}"><b>${i + 1}</b><span>${[0, 1, 2].map((k) => `<i class="${rec && rec.best > k ? 'on' : ''}">★</i>`).join('')}</span></button>`; };
  el.home.innerHTML = `<h1>${t('title')}</h1>
    <button id="h-go" class="act go huge"><span>${t('goTo', { name: names[cur] })}</span></button>
    <div class="map">${PAGES[page].map((row) => `<div class="maprow">${row.map((u) => `<div class="unit"><em>${t('unit' + u)}</em><div>${STATIONS.map((st, i) => (st.unit === u ? btn(i) : '')).join('')}</div></div>`).join('')}</div>`).join('')}</div>
    <button class="pg prev" aria-label="${t('pgPrev')}" ${page === 0 ? 'disabled' : ''}>‹</button><button class="pg next" aria-label="${t('pgNext')}" ${page === PAGES.length - 1 ? 'disabled' : ''}>›</button><div class="pgdots">${PAGES.map((_, k) => `<i class="${k === page ? 'on' : ''}"></i>`).join('')}</div>
    <div class="homebtns"><button id="h-garage" class="act soft"><span>${t('garage')}</span></button><button id="h-parents" class="act soft small"><span>${t('parents')}</span></button></div>`;
  $('#h-go').onclick = () => startStation(cur);
  el.home.querySelectorAll('.stn').forEach((b) => b.onclick = () => { const i = +b.dataset.i; if (i >= open) { toast(t('locked')); return; } $('#h-go').querySelector('span').textContent = t('goTo', { name: names[i] }); $('#h-go').onclick = () => startStation(i); el.home.querySelectorAll('.stn').forEach((x) => x.classList.toggle('cur', x === b)); A.initAudio(); A.sfx('tap'); });
  el.home.querySelector('.pg.prev').onclick = () => { A.sfx('tap'); goHome(page - 1); }; el.home.querySelector('.pg.next').onclick = () => { A.sfx('tap'); goHome(page + 1); };
  $('#h-garage').onclick = openGarage; $('#h-parents').onclick = openPanel;
  refreshTop();
}
function openGarage() {
  const cards = TRAINS.map((x) => { const own = S.owned.includes(x.id), use = S.train === x.id; return `<div class="gcard ${use ? 'use' : ''}"><svg viewBox="830 290 540 500">${engine(x, 850, 'happy')}</svg><button class="act ${use ? 'soft' : 'go'}" data-id="${x.id}" ${use ? 'disabled' : ''}><span>${use ? t('garageUsing') : own ? t('garageUse') : t('garageBuy', { n: x.cost })}</span></button></div>`; }).join('');
  el.garage.innerHTML = `<div class="card wide"><h2>${t('garageTitle')}</h2><p>★ ${S.stars}</p><div class="grow">${cards}</div><div class="row"><button class="act soft" id="g-close"><span>${t('pClose')}</span></button></div></div>`;
  el.garage.hidden = false;
  el.garage.querySelectorAll('.gcard button').forEach((b) => b.onclick = () => { const x = TRAINS.find((q) => q.id === b.dataset.id); if (!S.owned.includes(x.id)) { if (S.stars < x.cost) { toast(t('garageNeed')); return; } S.stars -= x.cost; S.owned.push(x.id); } S.train = x.id; save(); A.initAudio(); A.sfx('ten'); openGarage(); goHome(); el.garage.hidden = false; });
  $('#g-close').onclick = () => { el.garage.hidden = true; };
}
function openPanel() {
  const names = STR[S.lang].names;
  const rows = STATIONS.map((st, i) => { const r = S.st[i]; return `<tr><td>${i + 1}　${names[i]}</td>` + (r && r.total ? `<td>${t('times', { n: r.plays })}</td><td>${r.first} / ${r.total}</td><td>${STR[S.lang].lvl[r.lvl || 1]}</td>` : `<td colspan="3" class="dim">${t('pNone')}</td>`) + `</tr>`; }).join('');
  const mist = S.mist.length ? S.mist.slice(0, 12).map((m) => `<li>${names[m.s]}：${m.q}　→　${m.a}</li>`).join('') : `<li class="dim">${t('pMistNone')}</li>`;
  const tog = (id, label, on) => `<button class="tog" id="${id}">${label}：<b>${on ? t('on') : t('off')}</b></button>`;
  el.panel.innerHTML = `<div class="card wide scroll"><h2>${t('pTitle')}</h2><p class="small">${t('pIntro')}</p>
    <div class="togs">${tog('p-say', t('pSay'), S.voice)}${tog('p-music', t('pMusic'), S.music)}${tog('p-unlock', t('pUnlock'), S.unlockAll)}<button class="tog" id="p-reset">${t('pReset')}</button></div>
    <table><tr><th>${t('pSt')}</th><th>${t('pPlays')}</th><th>${t('pFirst')}</th><th>${t('pLvl')}</th></tr>${rows}</table>
    <h3>${t('pMist')}</h3><ul>${mist}</ul><div class="row"><button class="act soft" id="p-close"><span>${t('pClose')}</span></button></div></div>`;
  el.panel.hidden = false;
  $('#p-say').onclick = () => { S.voice = !S.voice; if (!S.voice) A.hush(); save(); openPanel(); };
  $('#p-music').onclick = () => { S.music = !S.music; A.initAudio(); A.setMusic(S.music); save(); refreshTop(); openPanel(); };
  $('#p-unlock').onclick = () => { S.unlockAll = !S.unlockAll; save(); openPanel(); };
  $('#p-reset').onclick = () => { const keep = { lang: S.lang, music: S.music, voice: S.voice }; S = Object.assign(JSON.parse(JSON.stringify(DEF)), keep); save(); openPanel(); toast(t('pResetOk')); };
  $('#p-close').onclick = () => { el.panel.hidden = true; if (screen === 'home') goHome(); };
}

/* ───────── 顶上的按钮 ───────── */
el.scene.addEventListener('click', (e) => {
  if (screen !== 'play' || !P || !P.r) return;
  const g = e.target.closest('[data-act]'); if (!g) return;
  A.initAudio(); const k = K[P.r.spec.kind]; if (k.act) k.act(P.r, g.dataset.act, +g.dataset.k);
});
$('#b-home').onclick = goHome;
$('#b-say').onclick = () => { A.initAudio(); if (lastSay) A.speak(lastText, S.lang); };
$('#b-express').onclick = express;
$('#b-lang').onclick = () => {
  S.lang = S.lang === 'zh' ? 'en' : 'zh'; save(); loadVoice(S.lang); document.documentElement.lang = S.lang === 'zh' ? 'zh-CN' : 'en';
  if (screen === 'home') goHome();
  else if (screen === 'play' && P && P.r && (P.r.spec.set || (P.r.spec.pic && P.r.spec.pic.set)) && !P.r.done) nextRound();
  else if (screen === 'play' && P && P.r) { if (lastSay) say(lastSay[0], lastSay[1], true); const k = K[P.r.spec.kind]; if (k.ui && !P.r.done && P.r.phase !== 'ask') k.ui(P.r); refreshTop(); }
  else if (lastSay) say(lastSay[0], lastSay[1], true);
  refreshTop();
};
$('#b-skin').onclick = () => {
  S.skin = SKIN_IDS[(SKIN_IDS.indexOf(S.skin) + 1) % SKIN_IDS.length]; save(); applySkin();
  const calm = bgCalm; bgCalm = null; setBg(calm);
  if (screen === 'home') goHome();
  else if (screen === 'play' && P && P.r) draw();
  else if (screen === 'ride') { const o = $('#riderail'); if (o) o.innerHTML = rail(800); const b = $('#ridebg'); if (b && rideCtl) b.innerHTML = rideCtl.bg(); }
  toast(STR[S.lang].skins[S.skin]);
};
$('#b-music').onclick = () => { S.music = !S.music; save(); A.initAudio(); A.setMusic(S.music); refreshTop(); };
document.documentElement.lang = S.lang === 'zh' ? 'zh-CN' : 'en';
goHome();
window.__game = { nextRound, startStation, state: () => ({ P, S, screen }), express, startRide, ride: () => rideCtl && { kind: rideCtl.kind, d: rideCtl.debug() }, voiceMissing: A.missing, clipCount: A.clipCount, lastText: () => lastText };
