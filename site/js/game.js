import { T, SKIN_IDS, setSkin, TRAINS, NUM, INK, BLOB, BLOB_D, defs, blob, mini, train, engine, carriage, PITCH, PITCH_C, backdrop, rail, platform, station, ground, signBoard, pod, group, star, sparkle } from './art.js';
import { STR, tr, timeText, toText, fracWords } from './i18n.js';
import * as A from './audio.js';
import { STATIONS, V1_IDS, BOOKS, bookOf, partNo, R, shuffle, options, fmt, setCur, breakup, cardEq, apText, shpNo } from './levels.js';
import * as RD from './rides.js';
import { PETS, WEAR, TOP, petOf, grown, petDefs, petArt, eggArt, wearIcon, roomArt } from './pets.js';
import { CUTS, parts, apart, outline, cutLines, fig } from './shapes.js';
import { SH2, baseOf } from './geo.js';
import { clock, money, moneyRow, moneyW, good, tag, board } from './things.js';
import * as RV from './review.js';

/* ───────── 存档 ───────── */
const KEY = 'number-train-v1';
const DEF = { lang: 'zh', skin: 'space', music: true, voice: true, v: 2, stars: 0, train: 'mint', owned: ['mint'], at: '', ats: [], last: '', unlockAll: false, st: {}, mist: [], pet: '', pets: {}, items: [], wear: [], podTaps: 0 };
const fresh = () => JSON.parse(JSON.stringify(DEF));   // 每次都给一份新的，不然玩的时候会把 DEF 里的空进度写脏
// 进度按每一站自己的 id 记（见 levels.js），不按“第几站”记：以后在前面、中间加站，存档不用动。
// 最早的存档（没有 v）是按第几站记的：照 V1_IDS 把每一站的成绩、错题本、开到了哪一站换成 id。一站都没玩过的旧存档当作新的。
function migrate(o) {
  if (!o || o.v >= 2) return o;
  const st = {}; for (const k in o.st || {}) if (V1_IDS[k]) st[V1_IDS[k]] = o.st[k];
  o.at = Object.keys(st).length || (o.open || 1) > 1 ? V1_IDS[Math.min(o.open || 1, V1_IDS.length) - 1] : '';
  o.st = st; o.mist = (o.mist || []).filter((m) => V1_IDS[m.s]).map((m) => ({ ...m, s: V1_IDS[m.s] })); delete o.open; o.v = 2;
  return o;
}
function load() { try { return Object.assign(fresh(), migrate(JSON.parse(localStorage.getItem(KEY))) || {}); } catch (e) { return fresh(); } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 存不了就只在这一次里记着 */ } }
let S = load();
// 今天是第几天。dayShift 只给检查用：往后拨几天，看到了日子的站会不会出来
let dayShift = 0; const today = () => RV.dayOf(Date.now()) + dayShift;
// 旧存档没有记日子：玩过的站从今天起排复习，原来的进度一样不动
const adoptOld = () => RV.adopt(STATIONS.filter((x) => x.quick && !x.big && S.st[x.id]).map((x) => S.st[x.id]), today());
if (adoptOld()) save();
// 今天的记录：做了几题、自己一次答对几题、回头看了几题、到了哪几站。换了一天就从头记
const dayLog = () => { const d = today(); if (!S.day || S.day.d !== d) S.day = { d, q: 0, f: 0, rq: 0, rf: 0, done: [] }; return S.day; };
const t = (k, v) => tr(S.lang, k, v);
const IDX = Object.fromEntries(STATIONS.map((x, i) => [x.id, i])), sid = (i) => STATIONS[i].id, recOf = (i) => S.st[sid(i)];
// 开到了第几站：存档里记着的那一站（at），或者玩过的最后一站的下一站，两个里靠后的那个。它前面的站都开着
// 每一册各自往前开：这一册的第一站一直开着，玩过一站，下一站就开。所以二年级不用先玩完一年级
const BK = STATIONS.map((x) => bookOf(x.unit)), FIRST = BK.map((b) => BK.indexOf(b)), LASTI = BK.map((b) => BK.lastIndexOf(b));
const openTo = (b) => { const a = BK.indexOf(b), z = BK.lastIndexOf(b); let m = a; for (const id of [S.at, ...(S.ats || [])]) if (IDX[id] != null && BK[IDX[id]] === b) m = Math.max(m, IDX[id]); for (let i = a; i <= z; i++) if (S.st[sid(i)] && S.st[sid(i)].best) m = Math.max(m, Math.min(z, i + 1)); return m; };
const isOpen = (i) => S.unlockAll || i <= openTo(BK[i]);
const curOf = (b) => (S.unlockAll ? BK.lastIndexOf(b) : openTo(b));   // 这一册里下一个要去的站
// 上一次玩的是哪一册。早先的存档没有记上一次玩的站：看玩过的最靠前的一站在哪一册。一年级上册是后来加在最前面的，玩过一年级下册的孩子回来，看到的还是一年级下册
const curBook = () => { if (IDX[S.last] != null) return BK[IDX[S.last]]; const i = STATIONS.findIndex((x) => S.st[x.id]); return i < 0 ? 0 : BK[i]; };
const numIn = (i) => i - FIRST[i] + 1;   // 这一册里的第几站
// 每一册开到了哪一站都记进存档（ats）。只靠成绩往后推一站不够：以后在中间加了站，原来开着的那一站会重新锁上。
// at 是上次玩的那一册开到的站，以前的存档只有它。打开游戏时也记一次，补上以前没记的存档；一站都没玩过的那一册不记
function markOpen() { const ms = BOOKS.map((_, b) => { const n = openTo(b); return n > BK.indexOf(b) ? sid(n) : ''; }); S.ats = ms.filter(Boolean); S.at = ms[curBook()] || S.ats[0] || ''; }
{ const was = JSON.stringify([S.at, S.ats]); markOpen(); if (JSON.stringify([S.at, S.ats]) !== was) save(); }
const SAY_HI = 109, numTip = (v) => (+v > SAY_HI ? TIP('fig') : dot(v));   // 大过 109 的数没有录音：停在上面只问“是这一个吗”
const $ = (s) => document.querySelector(s);
// 正在养的小伙伴：{ id, st 第几级, at 这一级喂了几次, need 一共要几次, cost 一次几颗星 }。孵出来以后由它来开车
const myPet = () => (S.pet ? { id: S.pet, ...grown(S.pets[S.pet]) } : null);
const withDriver = (tr) => { const p = myPet(); return p && p.st ? { ...tr, driver: petArt(p.id, p.st, { head: true, wear: S.wear }) } : tr; };
const skin = () => withDriver(TRAINS.find((x) => x.id === S.train) || TRAINS[0]);
const petPic = (o) => { const p = myPet(); return p ? petArt(p.id, p.st, { at: p.at, wear: S.wear, ...o }) : eggArt(); };
const boxOf = (p) => (p && p.st ? '-170 -205 340 330' : '-118 -128 236 256');   // 蛋小一些，画框也收小一些
const petSvg = (o) => `<svg class="pet" viewBox="${boxOf(myPet())}">${petPic(o)}</svg>`;
// 现在能不能为它做点什么：还没有小伙伴，可以去挑蛋；有了，星星够喂一次
const petWants = () => { const p = myPet(); return !p || (p.st < TOP && S.stars >= p.cost); };
const el = { stage: $('#stage'), scene: $('#scene'), bg: $('#bg'), night: $('#night'), world: $('#world'), fx: $('#fx'), hud: $('#hud'), dots: $('#dots'), ptext: $('#ptext'), prompt: $('#prompt'), acts: $('#acts'), toast: $('#toast'), steam: $('#steam'), stars: $('#starcount'), home: $('#home'), result: $('#result'), panel: $('#panel'), garage: $('#garage'), hmap: $('#hmap') };
function applySkin() { S.skin = setSkin(S.skin); el.stage.dataset.skin = S.skin; $('#defs').innerHTML = defs() + petDefs(); }
applySkin();
// 读题的声音开着，就先取录音的目录；在哪一站里，就在后台把这一站和下一站要用的录音装好
function wantVoice() { if (S.voice) P && !P.review ? A.fill(S.lang, P.i) : A.ready(S.lang); }
let P = null, tok = 0, screen = 'home', lastSay = null, lastText = '', bgCalm = null;
const later = (fn, ms) => { const k = tok; setTimeout(() => { if (k === tok) fn(); }, ms); };
function setBg(calm) { if (bgCalm !== calm) { el.bg.innerHTML = backdrop(calm); bgCalm = calm; } }
function show(name) {
  screen = name;
  el.home.hidden = name !== 'home'; el.hud.hidden = !(name === 'play' || name === 'ride'); el.result.hidden = name !== 'result';
  el.stage.dataset.screen = name;
  if (name !== 'play') { el.acts.innerHTML = ''; }
}
// 把一句话写到上面的题目条里，不出声
function promptText(key, vars) {
  lastSay = [key, vars];
  const text = Array.isArray(key) ? key.map(([k, v]) => t(k, v)).join(S.lang === 'zh' ? '' : ' ') : t(key, vars); lastText = text;
  if (S.lang === 'zh') el.ptext.innerHTML = A.sentences(text).map((x) => `<span>${x}</span>`).join(''); else el.ptext.textContent = text;
  clearTimeout(backT); backT = setTimeout(backToAsk, Math.max(2500, 1500 + text.length * (S.lang === 'zh' ? 200 : 70)));
  return text;
}
// 提示（“再想一想”）只写一会儿：够看完一遍、声音也念完了，就换回这一题问的那一句，不出声。有的题只写在这一句里，一直留着提示，孩子就不知道问的是什么了
let backT = 0;
function backToAsk(waited = 0) {
  const r = screen === 'play' && P && P.r; if (!r || r.done || !r.ask || lastSay === r.ask) return;
  if (A.talking() && waited < 40) { backT = setTimeout(backToAsk, 300, waited + 1); return; }   // 最多再等 12 秒：有的浏览器念完了也一直说自己在念
  reAsk(r);
}
function say(key, vars, quiet) {
  clearTimeout(tipT); const text = promptText(key, vars);
  el.prompt.classList.remove('pulse'); void el.prompt.offsetWidth; el.prompt.classList.add('pulse');
  if (S.voice && !quiet) A.speak(text, S.lang);
}
// 这一题现在问的是哪一句（P.r.ask）：开头的那一句，换到下一步时的那一句。别的都算提示。
// 提示说完就换回问的那一句（backToAsk），小喇叭念的也一直是问的那一句。
// 答对的那一刻，上面要是还留着提示（“再数一数”），马上换回来，声音也停，免得和下面的“就是这样”一起出现
function ask(key, vars) { say(key, vars); if (P && P.r) P.r.ask = lastSay; }
let relang = false;   // 正在换语言：按钮重画一遍，问的还是原来那一句
function reAsk(r) { if (r.ask && lastSay !== r.ask) { promptText(r.ask[0], r.ask[1]); r.ask = lastSay; } }
function calmPrompt(r) { A.hush(); reAsk(r); }
// 还没做完，刚做对了一步：上面要是还留着提示，就撤掉。没有提示的时候不去打断正在念的题
const unhint = (r) => { if (r.ask && lastSay !== r.ask) calmPrompt(r); };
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
  // 小车厢上的乘客小，坐满的车厢顶上都标出 10、20、30……，好十个十个地数（比大小那一题不标）
  const at = trainAt(n, o), tn = train(skin(), n, { ...o, glow: fullGlow(n, o.glow), compact: at.small, labels: o.labels || (at.small && !o.plain) });
  return `<g class="trainwrap ${o.cls || ''}"><g transform="translate(${at.x} ${at.y}) scale(${at.s})">${tn.svg}${o.extra || ''}</g></g>`;
}
// 排成一队等着上车：车门在最前面（右边），k 从前面数起，从 0 开始。o.tap 能点；o.star 头上有星星的那一位；o.ring 圈出来的那一位；o.nums 从哪一头数、数到第几位（写在脚下）
function queueRow(n, o = {}) {
  const w = Math.min(160, 1280 / n), rad = Math.min(50, w * 0.36), xR = 800 + ((n - 1) * w) / 2 - 80, X = (k) => xR - k * w, y = 590;
  let s = rail(640) + ground(664);
  // 车门：在队伍的最前面，门上一个往里走的箭头
  const dx = xR + w / 2 + 110; s += `<rect x="${dx - 70}" y="420" width="140" height="222" rx="36" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="${dx - 70}" y="420" width="140" height="222" rx="36" fill="${T.sign}" stroke="${T.frame}" stroke-width="8"/><path d="M${dx - 26} 500l34 32l-34 32M${dx + 2} 500l34 32l-34 32" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += cardAt(t('frontL'), X(0), 438, 0.42) + cardAt(t('backL'), X(n - 1), 438, 0.42);
  for (let k = n - 1; k >= 0; k--) {
    const x = X(k), body = `<g class="${o.tap ? 'bob' : ''}" style="animation-delay:${(k % 5) * 0.13}s">${o.ring === k ? `<circle cx="${x}" cy="${y - 6}" r="${rad + 16}" fill="none" stroke="#FFC233" stroke-width="10"/>` : ''}${blob(x, y, rad, k + (o.seed || 0), { feet: true })}${o.star === k ? star(x, y - rad - 52, 30) : ''}</g>`;
    const num = o.nums && (o.nums.from === 'f' ? k : n - 1 - k) < o.nums.upto ? `<circle cx="${x}" cy="724" r="34" fill="${T.sign}"/>${txt(x, 740, (o.nums.from === 'f' ? k : n - 1 - k) + 1, 44, '#fff')}` : '';
    s += (o.tap ? `<g class="tap ${o.bad === k ? 'shake' : ''}" data-act="psn" data-k="${k}">${body}${hit(x - w / 2, 480, w, 190)}</g>` : body) + num;
  }
  return s;
}
// 拼图形用的小块和要拼成的图形。小块画在 (0,0) 周围；图形的两部分各是哪一种小块
const PCS = { sq: 'M-60 -60h120v120h-120z', rtri: 'M-60 60L60 60L-60 -60z', rtri2: 'M60 60L-60 60L60 -60z', tall: 'M-36 -72h72v144h-72z', roof: 'M-72 44L0 -44L72 44z', semi: 'M-72 32A72 72 0 0 1 72 32z', circle: 'M-62 0A62 62 0 1 0 62 0A62 62 0 1 0 -62 0z' };
const MADE = {
  rect: { d: 'M-130 -65h260v130h-260z', parts: ['M-130 -65h130v130h-130z', 'M0 -65h130v130h-130z'] },
  sq: { d: 'M-92 -92h184v184h-184z', parts: ['M-92 -92L-92 92L92 92z', 'M-92 -92L92 -92L92 92z'] },
  sq2: { d: 'M-92 -92h184v184h-184z', parts: ['M-92 -92h92v184h-92z', 'M0 -92h92v184h-92z'] },
  house: { d: 'M-80 100V-24L0 -112L80 -24V100z', parts: ['M-80 -24h160v124h-160z', 'M-80 -24L0 -112L80 -24z'] },
  tri: { d: 'M-140 78L0 -78L140 78z', parts: ['M-140 78L0 -78L0 78z', 'M0 -78L140 78L0 78z'] },
  circle: { d: 'M-96 0A96 96 0 1 0 96 0A96 96 0 1 0 -96 0z', parts: ['M-96 0A96 96 0 0 1 96 0z', 'M-96 0A96 96 0 0 0 96 0z'] },
};
// 招牌动作：第十位坐下，这一节车厢的窗一起亮一下就收住。r 是这一题（要亮的玩法画车的时候传 glow: r）。
// 只亮 GLOW_MS 毫秒，不挡着下一位上车：这中间再画一遍，接着刚才的地方亮完，不从头来。一次上十位、跨过一节也算。
// 设备开了“减弱动态效果”就不闪：窗亮着停一小会儿，到时候再画一遍收掉
const GLOW_MS = 800, stillMotion = () => !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function fullGlow(n, r) {
  if (!r) return null;
  const was = r.gn == null ? n : r.gn, now = performance.now(); r.gn = n;
  if (n > was && Math.floor(n / 10) > Math.floor(was / 10)) { r.gAt = now; r.gCars = [Math.floor(was / 10), Math.floor(n / 10) - 1]; if (stillMotion()) later(() => { if (P && P.r === r) draw(); }, GLOW_MS + 40); }
  else if (n < was) r.gCars = null;
  return r.gCars && now - r.gAt < GLOW_MS ? { cars: r.gCars, ms: Math.round(now - r.gAt) } : null;
}
// 列车画在哪：左上角、放大几倍、多宽
function trainAt(n, o = {}) {
  const cars = Math.max(1, o.cars || Math.ceil(n / 10)), small = o.compact ?? Math.max(o.fitCars || 0, cars) > 4, pitch = small ? PITCH_C : PITCH, fitW = (o.fitCars || cars) * pitch + 500;
  const s = Math.min(o.maxScale || 0.78, (o.maxW || 1500) / fitW);
  return { s, x: o.x != null ? o.x : (1600 - fitW * s) / 2, y: (o.railY || 600) - 772 * s, w: (cars * pitch + 500) * s, small, pitch };
}
// 第 i 位乘客的座位，用列车里的坐标：左上角和大小。小一号的车厢里一节坐两列、每列五位
const seatXY = (i, small) => (small ? { x: Math.floor(i / 10) * PITCH_C + 67 + Math.floor((i % 10) / 5) * 108, y: 450.5 + (i % 5) * 47, w: 54, h: 47 } : { x: Math.floor(i / 10) * PITCH + 35 + (i % 5) * 128, y: 462 + (i % 10 < 5 ? 0 : 124), w: 108, h: 108 });
// 一只小手，点在 (x, y) 上，告诉孩子点这里
const HAND = `<path d="M26 34V12a6 6 0 0 1 12 0v16l12 3a8 8 0 0 1 6 9l-2 12a10 10 0 0 1-10 8H32a10 10 0 0 1-8-4L12 42a5.5 5.5 0 0 1 8-7.5z" fill="#fff" stroke="#232A7A" stroke-width="4" stroke-linejoin="round"/>`;
const handAt = (x, y, z = 1.6) => `<g transform="translate(${x - 32 * z} ${y - 6 * z}) scale(${z})" pointer-events="none"><g class="tapme">${HAND}</g></g>`;
// 给小手留余地（docs/design-spec.md）：画面跟着窗口缩，手机横着拿时一个画面单位只有 0.39 像素。
// tapU(px) 是屏幕上的 px 像素合画面里多少单位；spread 给一排东西定间隔：原来隔 pitch，屏幕小就隔开一点，隔到够点（常按的 56 像素）为止，但不排出窗口
const tapU = (px = 56) => px / view().u, roomW = () => { const v = view(); return v.x1 - v.x0 - 120; };
const spread = (pitch, n, px = 56) => Math.max(pitch, Math.min(tapU(px), roomW() / n));
const hit = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="30" fill="#fff" fill-opacity="0"/>`;
// 孩子常常连点两下：前一下做完了动手的一步，后一下就落在刚出来的答案上。所以刚开始问的这一小会儿（毫秒），点了不算
const HOLD = 450;
// 一题要是刚点了一下才出来的（“再开一次”“现在复习”“再来一组”，或者小游戏玩完手还在点），连点的第二下会落在题上，记成答错。
// 所以记着上一回点是什么时候：这样出来的一题，刚出来的这一小会儿，点画面里的东西、点下面的按钮都不算
let lastTap = -1e9;
window.addEventListener('click', () => { lastTap = performance.now(); }, true);
el.stage.addEventListener('click', (e) => { if (screen === 'play' && P && P.r && performance.now() - P.r.born < HOLD && e.target.closest('#world, #acts')) e.stopPropagation(); }, true);
function choiceButtons(opts, onPick, lab, wide) {
  const t0 = performance.now();
  // 选项一出来，就是换到了问答这一步：记下现在问的这一句。游戏替孩子做完一步时念的是两句（“我来帮你……”加下一步），只记后一句
  if (P && P.r && lastSay && !relang) { const k = lastSay[0]; P.r.ask = Array.isArray(k) && k.length > 1 && /Help$/.test(k[0][0]) ? [[k[k.length - 1]], undefined] : lastSay; }
  el.acts.innerHTML = opts.map((v) => { const x = lab ? lab(v) : v, n = String(x).length; return `<button class="choice ${/</.test(x) ? 'fr' : wide || n > 5 ? 'long wide' : n > 3 ? 'long' : ''}" data-v="${v}">${x}</button>`; }).join('');   // 字多的（几元几角）按钮宽一些；分数上下摞着写
  el.acts.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { if (performance.now() - t0 >= HOLD) onPick(+b.dataset.v, b); }));
}
const ICO = (d) => `<svg class="ico" viewBox="0 0 24 24"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const I_UNDO = ICO('M9 4.5 4 9.5l5 5M4.5 9.5H14a5 5 0 0 1 0 10h-4'), I_REDO = ICO('M19.5 12.5a7.5 7.5 0 1 1-2.3-5.9M19.8 2.8v4.6h-4.6'), I_GO = ICO('M4 12h15M13 5.5 19.5 12 13 18.5'), I_HOME = ICO('M3 11.5 12 4l9 7.5M6 10v9.5h12V10');
const I_TEN = `<svg class="pic" viewBox="-124 -72 248 158">${pod(0, 0, 0)}</svg>`, I_ONE = `<svg class="pic" viewBox="-66 -84 132 146">${blob(0, 0, 50, 1, { feet: true })}</svg>`;
// 接上下面那排按钮。“好了”“发车”连点两下，第二下不算：没弄对的时候，不然一次就记成错两次，提示也跟着早出来。中间按过别的按钮就算新的一次
function wire(list) {
  let last = -1, t0 = 0;
  el.acts.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    const k = +b.dataset.k, now = performance.now(); if (list[k].cls === 'go' && last === k && now - t0 < HOLD) return;
    last = k; t0 = now; A.initAudio(); list[k].fn(b);
  }));
}
// 分成两块的按钮：左边往上加，右边退回、重来、出发。left 是给左下角的站牌让出来的地方；没有站牌的画面，按钮上面还有东西，做矮一点
function zoneButtons(add, tools, left) {
  const list = [...add, ...tools], btn = (b, k) => `<button class="act ${b.cls || ''}" data-k="${k}" data-tip="${b.tip}" ${b.tool ? 'data-tool disabled' : ''} aria-label="${b.label}">${b.icon || ''}${b.big ? `<b>${b.big}</b>` : ''}${b.big && b.icon ? '' : `<span>${b.label}</span>`}</button>`;
  el.acts.innerHTML = (left ? '<i class="room"></i>' : '') + (add.length ? `<div class="zone add ${left ? '' : 'slim'}">${add.map((b, k) => btn(b, k)).join('')}</div>` : '') + `<div class="zone ${left ? '' : 'slim'}">${tools.map((b, k) => btn(b, add.length + k)).join('')}</div>`;
  wire(list);
}
// 退回一次、全部重来：一步都没走的时候按钮是灰的
const undoTools = (undo, redo) => [{ label: t('undo'), tip: 'undo', icon: I_UNDO, cls: 'soft', tool: true, fn: undo }, { label: t('redo'), tip: 'redo', icon: I_REDO, cls: 'soft', tool: true, fn: redo }];
const syncTools = (r) => el.acts.querySelectorAll('[data-tool]').forEach((b) => { b.disabled = r.done || !r.hist.length; });
function actionButtons(list) {
  el.acts.innerHTML = list.map((b, k) => `<button class="act ${b.cls || ''}" data-k="${k}" data-tip="${b.tip}">${b.big ? `<b>${b.big}</b>` : ''}<span>${b.label}</span></button>`).join('') + (list.note ? `<div class="note">${list.note}</div>` : '');
  wire(list);
}

/* ───────── 一题的对错 ───────── */
function logMistake(q, a) { S.mist.unshift({ s: sid(P.r.src != null ? P.r.src : P.i), q, a: String(a), d: Date.now() }); S.mist = S.mist.slice(0, 30); save(); }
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
  else if (r.tries === 2) { r.reveal = true; say(r.spec.tiny ? 'wrong2s' : 'wrong2'); }   // 10 以内的题没有整节车厢可以跟着数
  else { r.reveal = true; say('wrong3', { n: r.spec.ans }); el.acts.querySelectorAll('button').forEach((b) => { if (+b.dataset.v === r.spec.ans) b.classList.add('hint'); }); }
  draw();
}
function win() {
  const r = P.r; if (r.done) return; r.done = true; P.marks.push(r.tries === 0);
  calmPrompt(r);
  const first = r.tries === 0, dt = performance.now() - r.t0, rec = recOf(r.src != null ? r.src : P.i), log = dayLog();   // 回头看的一题，记回它自己的那一站
  rec.total++; log.q++; if (first) log.f++;
  if (r.src != null) { log.rq++; if (first) log.rf++; RV.attempt(recOf(r.src).rv, today(), first); }   // 回头看的一题：到了日子的，答对往后排，答错明天再来
  if (first) { rec.first++; P.first++; P.combo = Math.min(5, P.combo + 1); S.stars++; } else P.combo = Math.max(0, P.combo - 1);
  if (!r.spec.warm) {
    const fast = { ruler: 25000, sense: 15000, scale: 25000, bal: 40000, heavy: 15000, col: 45000, colfix: 25000, regroup: 40000, dial: 25000, split: 22000, cmp3: 16000, zoom: 25000, bond: 25000, bar: 25000, len: 16000, rope: 20000, units: 20000, match: 20000, graph: 20000, clock: 30000, pay: 40000, adj: 30000, chart: 15000, count: 30000, parts: 30000, make: 25000, nth: 16000, board: 30000, alight: 30000, three: 30000, build: 25000, hop: 25000, ticket: 30000, fam: 30000, arr: 30000, sent: 30000, near: 30000, sym: 15000, purses: 16000, spend: 40000, cutbar: 30000, hook: 30000, mend: 40000, fpick: 15000, span: 40000, tank: 30000, pour: 30000, order: 25000, pair: 30000, fix: 15000, pad: 20000, eq: 30000, share: 40000, grp: 30000, figs: 15000, paint: 20000, join: 15000, gr2: 45000, sides: 30000, shp: 30000, nxt: 30000 }[r.spec.kind] || 12000;
    if (first && dt < fast) { P.streak++; P.miss = 0; if (P.streak >= 2) { P.lvl = Math.min(3, P.lvl + 1); P.streak = 0; P.scaf = false; } }
    else if (!first) { P.miss++; P.streak = 0; if (P.miss >= 2) { P.lvl = Math.max(1, P.lvl - 1); P.miss = 0; P.scaf = true; } }
    else P.streak = 0;
  }
  save(); ahead(); A.sfx('right'); r.mood = 'happy'; draw(); const praise = t('right'); toast(praise); if (S.voice) setTimeout(() => A.speak(praise, S.lang), 350); refreshTop();
  el.acts.querySelectorAll('button').forEach((b) => { b.disabled = true; if (+b.dataset.v === r.spec.ans) b.classList.add('yes'); });
  if (P.combo >= 5) later(() => toast(t('expressTip')), 900);
  later(() => { el.world.classList.add('depart'); }, 700);
  later(() => { el.world.classList.remove('depart'); P.ri++; nextRound(); }, 1500);
}

/* ───────── 二年级：竖式 ───────── */
const dg3 = (n) => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
// 加法：有没有一个一进到第 j 位上来（0 百位，1 十位）。减法：第 j 位有没有借出去一个
const cin3 = (a, b, j) => (j < 2 && dg3(a)[j + 1] + dg3(b)[j + 1] + cin3(a, b, j + 1) >= 10 ? 1 : 0);
const lent3 = (a, b, j) => { const da = dg3(a), db = dg3(b), bu = da[2] < db[2]; return j === 1 ? bu : da[1] - bu < db[1]; };
// 数字键连点两下，第二下不算：前一下写好一位，就走到下一位了，第二下会落在下一位上
const twice = (r, k) => { const now = performance.now(); if (r.lk === k && now - r.lt < HOLD) return true; r.lk = k; r.lt = now; return false; };
// 一排数字键
const digitRow = (r, y) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, i) => { const p = spread(124, 10), x = 800 - 5 * p + (p - 112) / 2 + i * p, hint = r.hintKey === d; return `<g class="tap ${r.badKey === d ? 'shake' : ''}" data-act="key" data-k="${d}"><rect x="${x}" y="${y + 10}" width="112" height="120" rx="38" fill="${T.frame}" opacity=".35"/><rect x="${x}" y="${y}" width="112" height="120" rx="38" fill="#fff" stroke="${hint ? '#FFC233' : T.edge}" stroke-width="${hint ? 12 : 5}"/>${txt(x + 56, y + 90, d, 88)}${hit(x - (p - 112) / 2, y - 6, p, Math.max(142, Math.min(tapU(), 994 - y)))}</g>`; }).join('');
// 竖式的牌子。算的时候（col）：正在算的一位有底色，借过的数划掉、新的写在上头，进上来的一写在上头。找错的时候（colfix）：答案的三个数字能点
function colSvg(r) {
  const sp = r.spec, X = [700, 860, 1020], lab = STR[S.lang].places, sub = sp.op === '-', da = dg3(sp.a), db = dg3(sp.b), lead = sp.b < 10 ? 2 : sp.b < 100 ? 1 : 0, fixm = sp.kind === 'colfix';
  let s = `<rect x="450" y="172" width="700" height="524" rx="60" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="450" y="172" width="700" height="524" rx="60" fill="#fff" stroke="${T.frame}" stroke-width="8"/>`;
  X.forEach((x, k) => {
    const c = HTO_C[k], cur = !r.done && r.c === k;
    if (cur) s += `<rect x="${x - 76}" y="242" width="152" height="444" rx="38" fill="${c[0]}" opacity=".22"/>`;
    s += `<rect x="${x - 54}" y="188" width="108" height="44" rx="22" fill="${c[0]}" stroke="${c[1]}" stroke-width="4"/>${txt(x, 221, lab[k], S.lang === 'zh' ? 30 : 24)}`;
    const moved = !fixm && r.top[k] !== da[k], canBor = sub && !fixm && !r.done && sp.help !== 'auto' && k < 2 && r.out[k + 1] == null;
    const topd = txt(x, 410, da[k], 108) + (moved ? `<path d="M${x - 42} 396L${x + 42} 344" stroke="#FF6BB5" stroke-width="9" stroke-linecap="round"/>${txt(x, 306, r.top[k], 54, '#B81456')}` : '');
    s += canBor ? `<g class="tap" data-act="bor" data-k="${k}">${topd}${hit(x - 74, 246, 148, 178)}</g>` : topd;
    if (!sub && !fixm && k < 2) s += r.cry[k] ? txt(x, 306, 1, 54, '#B81456') : (sp.help === 'tap' && !r.done ? `<g class="tap ${r.badCry === k ? 'shake' : ''}" data-act="cry" data-k="${k}"><rect class="${r.pend === k ? 'nudge' : ''}" x="${x - 28}" y="254" width="56" height="56" rx="16" fill="#FFF6D8" stroke="#E39A0B" stroke-width="5" stroke-dasharray="10 8"/>${hit(x - 60, 240, 120, 80)}</g>` : '');
    if (k >= lead) s += txt(x, 520, db[k], 108);
    const v = fixm ? (r.done ? r.exp[k] : r.phase === 'fix' && k === sp.k ? null : sp.shown[k]) : r.out[k];
    const ring = fixm && r.reveal && r.phase === 'find' && k === sp.k, ok = fixm && r.tried.includes(k);
    const cell = `<rect x="${x - 64}" y="556" width="128" height="122" rx="28" fill="${ok ? '#E9FBF5' : '#fff'}" stroke="${ring ? '#FFC233' : cur ? c[1] : ok ? '#2FD3B0' : T.frame}" stroke-width="${ring ? 12 : cur ? 9 : 5}"/>` + (v != null ? txt(x, 654, v, 100, fixm && r.done && k === sp.k ? '#149C80' : '#232A7A') : cur ? txt(x, 650, '?', 80, '#B36B00') : '');
    s += fixm && r.phase === 'find' && !r.done && !ok ? `<g class="tap" data-act="ad" data-k="${k}">${cell}${hit(x - 76, 546, 152, 142)}</g>` : cell;
  });
  return s + txt(556, 514, sub ? '−' : '+', 100) + `<path d="M500 540H1104" stroke="#232A7A" stroke-width="8" stroke-linecap="round"/>`;
}
/* ───────── 各种玩法 ───────── */
const WAIT_Y = 750;
function waitingRow(items, hand) { // items: {w, svg(x), act, k, gone, nudge 摇一摇}；hand 为真时，小手点在第一个会摇的上面
  // 屏幕小的时候站得开一点，每一位（一队）占的地方够点；排不下就按比例少让一点
  const W0 = items.reduce((a, it) => a + it.w, 0), need = tapU(), W1 = items.reduce((a, it) => a + Math.max(it.w, need), 0), f = W1 > W0 ? Math.max(0, Math.min(1, (roomW() - W0) / (W1 - W0))) : 0;
  const ws = items.map((it) => it.w + (Math.max(it.w, need) - it.w) * f), W = ws.reduce((a, w) => a + w, 0); let x = (1600 - W) / 2, s = '', tip = '';
  for (const [q, it0] of items.entries()) {
    const it = { ...it0, w: ws[q] }, cx = x + it.w / 2;
    if (!it.gone) s += `<g class="tap" data-act="${it.act}" data-k="${it.k}"><g class="${it.nudge ? 'nudge' : 'bob'}" style="animation-delay:${(it.k % 5) * (it.nudge ? 0.22 : 0.13)}s">${it.nudge ? `<rect class="glow" x="${cx - 120}" y="${WAIT_Y - 70}" width="240" height="152" rx="48" fill="none" stroke="#FFC233" stroke-width="12"/>` : ''}${it.svg(cx)}</g>${hit(x, WAIT_Y - 130, it.w, 190)}</g>`;   // 能点的范围到脚底为止，不伸到下面的答案按钮底下
    if (!it.gone && it.nudge && hand && !tip) tip = handAt(cx + 30, WAIT_Y + 34, 2);
    x += it.w;
  }
  return s + tip;
}
const base = () => station(600);
// 牌子多宽：一个字算 62；有汉字的，汉字算 104、空格算 30
const cardW = (text) => (/[\u2e80-\uffef]/.test(text) ? [...text].reduce((a, ch) => a + (ch === ' ' ? 30 : ch >= '\u2e80' ? 104 : 62), 0) : text.length * 62) + 180;
const numCard = (text, y, w = cardW(text)) => `<g transform="translate(800 ${y}) scale(${Math.min(1, 1420 / w).toFixed(3)})"><rect x="${-w / 2}" y="-82" width="${w}" height="140" rx="60" fill="${T.frame}" stroke="${T.frame}" stroke-width="8" opacity=".4" transform="translate(0 10)"/><rect x="${-w / 2}" y="-82" width="${w}" height="140" rx="60" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/><text x="0" y="24" text-anchor="middle" font-family="${NUM}" font-size="104" font-weight="800" fill="#232A7A">${text}</text></g>`;
// 牌子不摆在正中间的时候：中心挪到 (x, y)，缩到 k
const cardAt = (text, x, y, k) => `<g transform="translate(${x - 800 * k} ${y - y * k}) scale(${k})">${numCard(text, y)}</g>`;
// 写着一件事的牌子（几句话，一句一行），点一下再念一遍。靠左，和上面的题目条对齐：右上角是特快的进度灯，不去挡它。h 是它的高
const taleH = (st) => st.length * 48 + 30;
const taleCard = (st) => { const h = taleH(st); return `<g class="tap" data-act="tale"><rect x="160" y="168" width="1100" height="${h}" rx="40" fill="${T.frame}" opacity=".35"/><rect x="160" y="158" width="1100" height="${h}" rx="40" fill="#fff" stroke="${T.frame}" stroke-width="7"/>`
  + st.map(([key, v], q) => `<text x="210" y="${158 + 15 + q * 48 + 37}" font-family="${NUM}" font-size="38" font-weight="800" fill="#232A7A">${t(key, v)}</text>`).join('')
  + `<circle cx="1200" cy="${158 + h / 2}" r="34" fill="#EEF0FF"/><path d="M${1200 - 17} ${158 + h / 2 - 7}h9l11 -9v32l-11 -9h-9z" fill="#3D47A8"/><path d="M${1200 + 10} ${158 + h / 2 - 9}q8 9 0 18" fill="none" stroke="#3D47A8" stroke-width="4" stroke-linecap="round"/>${hit(156, 154, 1108, h + 8)}</g>`; };
// 新玩法里答错一次：先说再想一想，第二次起把答案圈出来、念出来
function oops(r, wrong) { miss(wrong === undefined ? wrong : r.spec.yn ? t(wrong ? 'ynYes' : 'ynNo') : r.spec.frac ? fracTxt(wrong) : r.spec.unit ? lab(r, wrong) : wrong); if (r.tries >= 2) { r.reveal = true; if (r.spec.big) say('seeAns'); else if (r.spec.unit === 'so') say('soIs' + r.spec.ans); /* 立体图形的名字：英文要带上 a */ else if (r.spec.unit) say('isV', { v: lab(r, r.spec.ans) }); else say('isN', { n: r.spec.ans }); } else say('think'); }
// 带单位的答案（几点、多少钱）怎么写；选项上的字多了就小一点
const lab = (r, v) => (r.spec.unit === 'ap' ? apText(S.lang, v) : r.spec.unit ? fmt(v, r.spec.unit) : v);   /* 带上午下午的时间跟着语言写 */
// 售货机上面挂着的：一样东西和它的价钱；两样都买的，两样东西、两个价钱
const shelf = (sp, text, o) => (sp.tags ? sp.tags.map(([g, v], q) => good(g, 214, 242 + q * 84, 0.5) + tag(410, 240 + q * 84, fmt(v, sp.unit), 0.6)).join('') : good(sp.good, 226, 272, 0.78) + tag(text.length > 4 ? 424 : 438, 278, text, text.length > 4 ? 0.64 : 0.78, o));   // 字多的价钱牌小一些，不伸到外面
// 分数记成一个数：分子乘 100 加分母，305 就是五分之三
const fracTxt = (v) => Math.floor(v / 100) + '/' + (v % 100);
const fracH = (v) => `<span class="frac"><i>${Math.floor(v / 100)}</i><i>${v % 100}</i></span>`;
const frN = (v) => Math.floor(v / 100), frD = (v) => v % 100, f1 = (n) => +n.toFixed(1), frVal = (v) => frN(v) / frD(v);
// 分数上下摞着写；x、y 是中间那条横线的位置
const fracT = (x, y, v, size = 90, fill = '#232A7A') => { const n = String(frN(v)), d = String(frD(v)), w = size * (0.62 * Math.max(n.length, d.length) + 0.34); return `<g font-family="${NUM}" font-weight="800" fill="${fill}" text-anchor="middle"><text x="${x}" y="${f1(y - size * 0.2)}" font-size="${size}">${n}</text><path d="M${f1(x - w / 2)} ${y}H${f1(x + w / 2)}" stroke="${fill}" stroke-width="${f1(size * 0.1)}" stroke-linecap="round"/><text x="${x}" y="${f1(y + size * 0.9)}" font-size="${size}">${d}</text></g>`; };
// 写着一个分数的牌子
const fracCard = (x, y, v, z = 1, o = {}) => `<g transform="translate(${x} ${y}) scale(${z})"><rect x="-96" y="-124" width="192" height="248" rx="50" fill="${o.hi ? '#FFC233' : T.frame}" opacity=".4" transform="translate(0 10)"/><rect x="-96" y="-124" width="192" height="248" rx="50" fill="url(#gcard)" stroke="${o.hi ? '#FFC233' : o.c || T.frame}" stroke-width="${o.hi ? 16 : 9}"/>${fracT(0, 2, v, 94)}</g>`;
// 一份一份有多宽：分得一样大的每份一样；分得不一样大的一份宽一份窄
const shares = (d, uneven) => { const wt = Array.from({ length: d }, (_, i) => (uneven ? (i % 2 ? 0.5 : 1.5) : 1)), tot = wt.reduce((a, b) => a + b, 0); return wt.map((q) => q / tot); };
// 一条纸分成 d 份。on：涂了颜色的那几份（一个数就是从左边起涂几份）；o.second：涂了第二种颜色的；o.hint：提示该涂的；o.act：每一份都能点
function strip(x, y, w, h, d, on, o = {}) {
  const idx = Array.isArray(on) ? on : Array.from({ length: on }, (_, i) => i), sh = shares(d, o.uneven); let s = '', lines = '', cx = x;
  sh.forEach((q, i) => {
    const cw = w * q, fill = idx.includes(i) ? o.col || BLOB[2] : o.second && o.second.includes(i) ? BLOB[0] : o.hint && o.hint.includes(i) ? '#FFE9A8' : '#fff', cell = `<rect x="${f1(cx)}" y="${y}" width="${f1(cw)}" height="${h}" fill="${fill}"/>`;
    s += o.act && !(o.second && idx.includes(i)) ? `<g class="tap" data-act="${o.act}" data-k="${i}">${cell}</g>` : cell;   // 本来就涂好的那几份不能点
    if (i) lines += `M${f1(cx)} ${y}V${y + h}`; cx += cw;
  });
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${T.frame}" opacity=".35" transform="translate(0 9)"/>${s}<path d="${lines}" stroke="${T.frame}" stroke-width="5" pointer-events="none"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="none" pointer-events="none" stroke="${o.hi ? '#FFC233' : T.frame}" stroke-width="${o.hi ? 14 : 8}"/></g>`;
}
// 一个圆饼分成 d 份
function pie(cx, cy, rad, d, on, o = {}) {
  const idx = Array.isArray(on) ? on : Array.from({ length: on }, (_, i) => i), sh = shares(d, o.uneven); let s = '', a = -Math.PI / 2;
  const pt = (t) => `${f1(cx + rad * Math.cos(t))} ${f1(cy + rad * Math.sin(t))}`;
  sh.forEach((q, i) => { const b = a + q * Math.PI * 2; s += `<path d="M${cx} ${cy}L${pt(a)}A${rad} ${rad} 0 ${q > 0.5 ? 1 : 0} 1 ${pt(b)}z" fill="${idx.includes(i) ? o.col || BLOB[2] : '#fff'}" stroke="${T.frame}" stroke-width="5" stroke-linejoin="round"/>`; a = b; });
  return `<g><circle cx="${cx}" cy="${cy + 9}" r="${rad}" fill="${T.frame}" opacity=".35"/>${s}<circle cx="${cx}" cy="${cy}" r="${rad}" fill="none" stroke="${o.hi ? '#FFC233' : T.frame}" stroke-width="${o.hi ? 14 : 8}"/></g>`;
}
// 字的宽度大概是多少个字高：数字 0.6，汉字 1，冒号和空格 0.3
const labEm = (x) => [...String(x)].reduce((a, ch) => a + (/[0-9$¢?]/.test(ch) ? 0.6 : /[ :]/.test(ch) ? 0.3 : 1), 0);
const labSize = (x, big, maxW = big * 1.3) => Math.round(Math.min(big, maxW / labEm(x)));
/* ───────── 二年级：三位数的方块图、线段图 ───────── */
const HTO_C = [['#6FA0FF', '#2F5FC4'], ['#3FDDB9', '#149C80'], ['#FFC04D', '#D98200']], K9 = [1, 2, 3, 4, 5, 6, 7, 8, 9];
// 一个三位数画成方块：一大块是一百，一条是十，一小块是一。画在 (cx, cy) 正中；返回画和它的宽、高
function hto(n, cx, cy, z = 1) {
  const h = Math.floor(n / 100), tn = Math.floor(n / 10) % 10, u = n % 10, rows = h > 5 ? 2 : 1;
  const wH = h ? Math.min(h, 5) * 114 - 10 : 0, wT = tn ? tn * 32 - 10 : 0, wU = u ? (u > 5 ? 50 : 22) : 0;
  const W = wH + wT + wU + 50 * Math.max(0, (h > 0) + (tn > 0) + (u > 0) - 1), H = Math.max(rows * 114 - 10, u > 4 ? 126 : 104);
  let x = -W / 2, s = '';
  for (let j = 0; j < h; j++) {
    const bx = x + (j % 5) * 114, by = H / 2 - 104 - (rows - 1 - Math.floor(j / 5)) * 114;
    s += `<rect x="${bx}" y="${by}" width="104" height="104" rx="14" fill="${HTO_C[0][0]}" stroke="${HTO_C[0][1]}" stroke-width="5"/><path d="${K9.map((k) => `M${bx + 6} ${(by + k * 10.4).toFixed(1)}H${bx + 98}M${(bx + k * 10.4).toFixed(1)} ${by + 6}V${by + 98}`).join('')}" stroke="${HTO_C[0][1]}" stroke-width="2" opacity=".45"/>`;
  }
  if (h) x += wH + 50;
  for (let j = 0; j < tn; j++) { const bx = x + j * 32, by = H / 2 - 104; s += `<rect x="${bx}" y="${by}" width="22" height="104" rx="7" fill="${HTO_C[1][0]}" stroke="${HTO_C[1][1]}" stroke-width="4"/><path d="${K9.map((k) => `M${bx + 4} ${(by + k * 10.4).toFixed(1)}H${bx + 18}`).join('')}" stroke="${HTO_C[1][1]}" stroke-width="2" opacity=".55"/>`; }
  if (tn) x += wT + 50;
  for (let j = 0; j < u; j++) s += `<rect x="${x + Math.floor(j / 5) * 28}" y="${H / 2 - 22 - (j % 5) * 26}" width="22" height="22" rx="6" fill="${HTO_C[2][0]}" stroke="${HTO_C[2][1]}" stroke-width="4"/>`;
  return { svg: `<g transform="translate(${cx} ${cy}) scale(${z})">${s}</g>`, W: W * z, H: H * z };
}
const txt = (x, y, v, fs, fill = '#232A7A') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${NUM}" font-size="${fs}" font-weight="800" fill="${fill}">${v}</text>`;
// 线段图上的一段：知道的写数，不知道的画成虚线框、写问号
const seg = (x, y, w, h, v, ci) => (v == null
  ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="#FFF6D8" stroke="#E39A0B" stroke-width="5" stroke-dasharray="12 9"/>${txt(x + w / 2, y + h / 2 + 18, '?', 52, '#B36B00')}`
  : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${BLOB[ci]}" stroke="${BLOB_D[ci]}" stroke-width="5"/>${txt(x + w / 2, y + h / 2 + 18, v, Math.min(52, Math.round(w / (String(v).length * 0.68))), '#141A5C')}`);
// pw：一条分成红、蓝两段，上面的括号是一整条。cmpb：红的长、蓝的短，蓝的后面虚线框是差的那一截
function barModel(p, cx, cy) {
  if (p.t === 'pw') {
    const A2 = p.a, B2 = p.b == null ? p.w - p.a : p.b, x0 = cx - 440, wa = Math.round(Math.max(240, Math.min(640, 880 * A2 / (A2 + B2))));
    return `<path d="M${x0 + 4} ${cy - 6}V${cy - 24}H${x0 + 876}V${cy - 6}" fill="none" stroke="#232A7A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`
      + (p.w == null ? `<rect x="${cx - 60}" y="${cy - 84}" width="120" height="56" rx="16" fill="#FFF6D8" stroke="#E39A0B" stroke-width="5" stroke-dasharray="12 9"/>${txt(cx, cy - 38, '?', 50, '#B36B00')}` : `<rect x="${cx - 70}" y="${cy - 82}" width="140" height="52" rx="16" fill="#fff"/>${txt(cx, cy - 38, p.w, 54)}`)
      + seg(x0, cy + 2, wa, 68, p.a, 0) + seg(x0 + wa, cy + 2, 880 - wa, 68, p.b, 3);
  }
  const big = p.big == null ? p.small + p.diff : p.big, small = p.small == null ? p.big - p.diff : p.small, x0 = cx - 500, Lb = 660, Ls = Math.round(Math.max(240, Math.min(520, Lb * small / big)));
  return seg(x0, cy - 70, Lb, 58, p.big, 0) + seg(x0, cy + 12, Ls, 58, p.small, 3)
    + (p.diff == null ? seg(x0 + Ls + 6, cy + 12, Lb - Ls - 6, 58, null, 0) : `<rect x="${x0 + Ls + 6}" y="${cy + 12}" width="${Lb - Ls - 6}" height="58" rx="16" fill="#fff" stroke="#232A7A" stroke-width="4" stroke-dasharray="10 8"/>${txt(x0 + (Ls + Lb) / 2 + 3, cy + 59, p.diff, Math.min(50, Math.round((Lb - Ls - 20) / (String(p.diff).length * 0.68))))}`);
}
/* ───────── 二年级上册第 4、5 章的画：尺子、包裹、砝码、秤、天平 ───────── */
const uw = (u) => t({ cm: 'uCm', m: 'uM', g: 'uG', kg: 'uKg', L: 'uL', am: 'uAm', pm: 'uPm', lt: 'uLt', gt: 'uGt' }[u]);
// 一把尺子：0 刻度在 x0，一厘米宽 U，一共 n 厘米；hi 是要圈出来的那个数
const rulerSvg = (x0, y, U, n, hi) => {
  let s = `<rect x="${x0 - 26}" y="${y + 7}" width="${n * U + 136}" height="84" rx="14" fill="#B8791A" opacity=".4"/><rect x="${x0 - 26}" y="${y}" width="${n * U + 136}" height="84" rx="14" fill="#FFE9A8" stroke="#D99A1C" stroke-width="5"/>`;
  for (let i = 0; i <= n; i++) s += `<path d="M${x0 + i * U} ${y + 3}v26" stroke="#7A5200" stroke-width="5" stroke-linecap="round"/>${i < n ? `<path d="M${x0 + i * U + U / 2} ${y + 3}v13" stroke="#7A5200" stroke-width="3" stroke-linecap="round"/>` : ''}${hi === i ? `<circle cx="${x0 + i * U}" cy="${y + 56}" r="${Math.round(U * 0.42)}" fill="#fff" stroke="#FF5AAB" stroke-width="6"/>` : ''}<text x="${x0 + i * U}" y="${y + 68}" text-anchor="middle" font-family="${NUM}" font-size="${Math.round(U * 0.56)}" font-weight="800" fill="#5B3D00">${i}</text>`;
  return s + `<text x="${x0 + n * U + 70}" y="${y + 66}" text-anchor="middle" font-family="${NUM}" font-size="${Math.round(U * 0.46)}" font-weight="800" fill="#7A5200">${uw('cm')}</text>`;
};
// 包裹：ci 是颜色，底边的中点在 (x, y)。dim 是点错了的，hi 是圈出来的
const parcel = (x, y, ci, z = 1, o = {}) => `<g transform="translate(${x} ${y}) scale(${z})"${o.dim ? ' opacity=".38"' : ''}>${o.hi ? `<rect x="-68" y="-124" width="136" height="136" rx="30" fill="#FFF6D8" stroke="#FF5AAB" stroke-width="9"/>` : ''}<rect x="-52" y="-84" width="104" height="90" rx="14" fill="${BLOB_D[ci]}" opacity=".4"/><rect x="-52" y="-90" width="104" height="90" rx="14" fill="${BLOB[ci]}" stroke="${BLOB_D[ci]}" stroke-width="5"/><path d="M0 -88V-2M-50 -46H50" stroke="#fff" stroke-width="13" opacity=".8"/><path d="M0 -90C-24 -118 -42 -96 0 -90C42 -96 24 -118 0 -90z" fill="#fff" stroke="${BLOB_D[ci]}" stroke-width="4" stroke-linejoin="round"/></g>`;
// 一卷绳子
const coil = (x, y, ci, z = 1) => `<g transform="translate(${x} ${y}) scale(${z})">${[0, -22, -44].map((d) => `<ellipse cy="${d - 14}" rx="60" ry="17" fill="${BLOB[ci]}" stroke="${BLOB_D[ci]}" stroke-width="5"/>`).join('')}<ellipse cy="-58" rx="30" ry="7" fill="${BLOB_D[ci]}" opacity=".5"/><path d="M58 -8C84 -4 92 -22 80 -34" fill="none" stroke="${BLOB_D[ci]}" stroke-width="9" stroke-linecap="round"/></g>`;
// 砝码：大、中、小三种个头，上面写着多重
const WCOL = [['#C9B5FF', '#7F52E4'], ['#9BEBD8', '#14A98B'], ['#FFD3A1', '#D8621A']];
const rankOf = (u, v) => (u === 'g' ? [100, 50, 10] : [10, 5, 1]).indexOf(v);
const weightSvg = (x, y, v, k, pop) => { const w = [72, 62, 52][k], h = [62, 54, 46][k], [c, d] = WCOL[k]; return `<g${pop ? ' class="pop"' : ''}><g transform="translate(${x} ${y})"><rect x="-11" y="${-h - 13}" width="22" height="16" rx="7" fill="${d}"/><path d="M${-w / 2 + 9} ${-h}H${w / 2 - 9}L${w / 2} 0H${-w / 2}z" fill="${c}" stroke="${d}" stroke-width="5" stroke-linejoin="round"/><text y="${-h / 2 + 10}" text-anchor="middle" font-family="${NUM}" font-size="${[27, 25, 23][k]}" font-weight="800" fill="#232A7A">${v}</text></g></g>`; };
// 一台秤：指针转一圈是 max。half 画 50 克的小格。上面放一个包裹（ci），或者一堆沙子（sand，0 到 1）。hint 是该指到哪里
function scaleSvg(cx, cy, p, z = 1, o = {}) {
  const fy = 48, R0 = 122, g = p.u === 'g', n = g ? 10 : p.max, fs = g ? 28 : p.max === 20 ? 30 : 32, text = (i) => (g ? (i % 2 ? '' : i * 100) : p.max === 20 ? (i % 2 ? '' : i) : i), at = (f, r) => [(Math.sin(f * 2 * Math.PI) * r).toFixed(1), (fy - Math.cos(f * 2 * Math.PI) * r).toFixed(1)];
  let s = `<rect x="-160" y="-92" width="320" height="264" rx="44" fill="${T.frame}" opacity=".4" transform="translate(0 10)"/><rect x="-160" y="-92" width="320" height="264" rx="44" fill="#8FD3FF" stroke="#2C8FD0" stroke-width="6"/><rect x="-26" y="-100" width="52" height="10" fill="#2C8FD0"/><rect x="-140" y="-114" width="280" height="18" rx="9" fill="#EAF6FF" stroke="#2C8FD0" stroke-width="5"/><circle cy="${fy}" r="${R0}" fill="#fff" stroke="#2C8FD0" stroke-width="6"/>`;
  let nums = '';
  for (let i = 0; i < n; i++) {
    const [x1, y1] = at(i / n, R0 - 6), [x2, y2] = at(i / n, R0 - 24), [tx, ty] = at(i / n, R0 - (g ? 57 : 54)), lb = text(i);
    s += `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#232A7A" stroke-width="${lb === '' ? 4 : 6}" stroke-linecap="round"/>`;
    if (lb !== '') nums += `<text x="${tx}" y="${(+ty + fs * 0.36).toFixed(1)}" text-anchor="middle" font-family="${NUM}" font-size="${fs}" font-weight="800" fill="#232A7A" stroke="#fff" stroke-width="10" stroke-linejoin="round" paint-order="stroke">${lb}</text>`;
    if (p.half) { const [a1, b1] = at((i + 0.5) / n, R0 - 6), [a2, b2] = at((i + 0.5) / n, R0 - 16); s += `<path d="M${a1} ${b1}L${a2} ${b2}" stroke="#232A7A" stroke-width="3" stroke-linecap="round" opacity=".7"/>`; }
  }
  if (o.hint != null) { const [hx, hy] = at(o.hint / p.max, R0 - 15); s += `<circle class="tw" cx="${hx}" cy="${hy}" r="14" fill="#FF5AAB" stroke="#fff" stroke-width="4"/>`; }
  // 指针从数字底下过去（数字带一圈白边），箭头伸到刻度上：指着哪个数，那个数都看得清
  s += `<g transform="translate(0 ${fy}) rotate(${(p.v / p.max * 360).toFixed(1)})"><path d="M-5 16L-4 ${-(R0 - 30)}H-11L0 ${-(R0 - 9)}L11 ${-(R0 - 30)}H4L5 16z" fill="#FF5A5A" stroke="#D83A3A" stroke-width="2" stroke-linejoin="round"/></g><circle cy="${fy}" r="10" fill="#232A7A"/>` + nums
    + `<text y="${fy + 40}" text-anchor="middle" font-family="${NUM}" font-size="${g ? 26 : 22}" font-weight="800" fill="#1B6FAE" stroke="#fff" stroke-width="6" stroke-linejoin="round" paint-order="stroke">${uw(p.u)}</text>`;   // 单位写在指针上面、垫一圈白边：指针转到下半圈也盖不住它
  if (p.sand != null) { if (p.sand > 0) { const w = 40 + 70 * p.sand, h = 14 + 36 * p.sand; s += `<path d="M${-w} -114Q${-w * 0.5} ${-114 - h * 1.5} 0 ${-114 - h}Q${w * 0.5} ${-114 - h * 1.5} ${w} -114z" fill="#F2C879" stroke="#C99A3A" stroke-width="5" stroke-linejoin="round"/>`; } }
  else s += parcel(0, -114, p.ci || 0, 0.62);
  return `<g transform="translate(${cx} ${cy}) scale(${z})">${s}</g>`;
}
// 天平：支点在 (cx, py)，横梁半长 L，th 是右边比左边低几度；盘子挂在两头下面 S 远，宽 PW。返回画和两个盘面的中点
function balance(cx, py, L, th, PW, S, baseY) {
  const a = th * Math.PI / 180, dx = Math.round(L * Math.cos(a)), dy = Math.round(L * Math.sin(a)), lx = cx - dx, ly = py - dy, rx = cx + dx, ry = py + dy;
  const pan = (x, y) => `<path d="M${x} ${y}L${x - PW / 2 + 12} ${y + S}M${x} ${y}L${x + PW / 2 - 12} ${y + S}" stroke="#6C74B8" stroke-width="5" stroke-linecap="round"/><rect x="${x - PW / 2}" y="${y + S + 6}" width="${PW}" height="16" rx="8" fill="#232A7A" opacity=".25"/><rect x="${x - PW / 2}" y="${y + S}" width="${PW}" height="16" rx="8" fill="#EAF6FF" stroke="#6C74B8" stroke-width="5"/>`;
  const svg = `<path d="M${cx - 80} ${baseY}H${cx + 80}L${cx + 50} ${baseY - 30}H${cx - 50}z" fill="#6C74B8"/><rect x="${cx - 11}" y="${py}" width="22" height="${baseY - py - 24}" rx="8" fill="#6C74B8"/>` + pan(lx, ly) + pan(rx, ry) + `<path d="M${lx} ${ly}L${rx} ${ry}" stroke="#232A7A" stroke-width="14" stroke-linecap="round"/><circle cx="${cx}" cy="${py}" r="17" fill="#FFC233" stroke="#232A7A" stroke-width="6"/>`;
  return { svg, L: [lx, ly + S], R: [rx, ry + S] };
}
// 选单位的题里的东西：书、车票、气球、皮球、书包用小卖部里现成的，别的在这里画
const THING = {
  pencil: `<g transform="rotate(-24)"><rect x="-86" y="-13" width="130" height="26" rx="4" fill="#FFC233" stroke="#D99A1C" stroke-width="5"/><path d="M44 -13L84 0L44 13z" fill="#FFE2B8" stroke="#D99A1C" stroke-width="5" stroke-linejoin="round"/><path d="M70 -5L84 0L70 5z" fill="#232A7A"/><rect x="-100" y="-13" width="20" height="26" rx="6" fill="#FF8FB8" stroke="#E0569A" stroke-width="5"/></g>`,
  door: `<rect x="-46" y="-100" width="92" height="170" rx="10" fill="#C98A4B" stroke="#8A5A22" stroke-width="6"/><rect x="-30" y="-84" width="60" height="62" rx="6" fill="#E0A868"/><rect x="-30" y="-10" width="60" height="64" rx="6" fill="#E0A868"/><circle cx="28" cy="-12" r="7" fill="#FFE08A" stroke="#8A5A22" stroke-width="3"/>`,
  car: `<rect x="-110" y="-52" width="220" height="92" rx="22" fill="#7FD6FF" stroke="#2C8FD0" stroke-width="6"/><rect x="-90" y="-36" width="46" height="36" rx="8" fill="#fff"/><rect x="-23" y="-36" width="46" height="36" rx="8" fill="#fff"/><rect x="44" y="-36" width="46" height="36" rx="8" fill="#fff"/><path d="M-107 16H107" stroke="#FF6BB5" stroke-width="8"/><path d="M-110 4H-128M110 4H128" stroke="#2C8FD0" stroke-width="9" stroke-linecap="round"/>${[-78, -44, 44, 78].map((q) => `<circle cx="${q}" cy="50" r="13" fill="#232A7A"/><circle cx="${q}" cy="50" r="5" fill="#fff"/>`).join('')}<path d="M-140 65H140" stroke="#8088C0" stroke-width="6" stroke-linecap="round"/>`,
  tree: `<rect x="-13" y="-10" width="26" height="80" rx="8" fill="#B8792F" stroke="#8A5A22" stroke-width="5"/><circle cy="-46" r="62" fill="#5FD08A" stroke="#2E9E5B" stroke-width="6"/><circle cx="-22" cy="-62" r="14" fill="#fff" opacity=".35"/>`,
  apple: `<path d="M0 -40C-60 -70 -84 30 -34 62C-14 74 -6 62 0 62C6 62 14 74 34 62C84 30 60 -70 0 -40z" fill="#FF6B6B" stroke="#D83A3A" stroke-width="6" stroke-linejoin="round"/><path d="M0 -40C0 -58 6 -66 14 -72" fill="none" stroke="#8A5A22" stroke-width="6" stroke-linecap="round"/><path d="M12 -62C30 -80 50 -70 50 -58C36 -50 22 -52 12 -62z" fill="#5FD08A" stroke="#2E9E5B" stroke-width="4"/><path d="M-40 -14C-36 -30 -26 -38 -14 -40" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".6"/>`,
  melon: `<ellipse rx="96" ry="70" fill="#4FC07A" stroke="#2E8E55" stroke-width="6"/><path d="M-60 -54C-76 -20 -76 20 -60 54M-22 -68C-34 -24 -34 24 -22 68M22 -68C34 -24 34 24 22 68M60 -54C76 -20 76 20 60 54" fill="none" stroke="#2E8E55" stroke-width="9" stroke-linecap="round"/><path d="M-70 -30C-62 -46 -48 -54 -34 -58" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".5"/>`,
  rice: `<path d="M-60 70C-78 20 -70 -30 -30 -44L-40 -66C-20 -76 20 -76 40 -66L30 -44C70 -30 78 20 60 70z" fill="#F4E3BE" stroke="#C9A566" stroke-width="6" stroke-linejoin="round"/><path d="M-32 -46H32" stroke="#C0563A" stroke-width="9" stroke-linecap="round"/><ellipse cx="-12" cy="18" rx="7" ry="13" fill="#fff" stroke="#C9A566" stroke-width="3" transform="rotate(-20 -12 18)"/><ellipse cx="12" cy="24" rx="7" ry="13" fill="#fff" stroke="#C9A566" stroke-width="3" transform="rotate(24 12 24)"/>`,
};
const THING_AS = { bfast: 'apple', school: 'bag', read: 'book', ballp: 'ballw', home: 'ticket', balloonp: 'balloon' };   /* 上午下午的题借现成的画 */
const thing = (it0, x, y) => { const it = THING_AS[it0] || it0, g = { book: 4, ticket: 6, balloon: 5, ballw: 3, bag: 1 }[it]; return g != null ? good(g, x, y, 1.9) : `<g transform="translate(${x} ${y}) scale(1.9)"><ellipse cy="74" rx="70" ry="10" fill="#232A7A" opacity=".12"/>${THING[it === 'pencilw' ? 'pencil' : it]}</g>`; };
const I_STICK = `<svg class="pic" viewBox="-44 -44 88 88"><rect x="-40" y="-13" width="80" height="26" rx="8" fill="#FFE9A8" stroke="#D99A1C" stroke-width="6"/></svg>`;
/* ───────── 二年级下册第 12、13 章的画：装水的东西、杯子、量杯、水箱、两行字的牌子 ───────── */
const t12 = (m) => ((m - 60 + 7200) % 720) + 60;   // 钟面上只有 1:00 到 12:55
const WATER = '#5CC2FF', WATER_D = '#2C8FD0';
// 装水的东西：底边的中点在 (x, y)。fill 是还剩多少水（0 到 1），ci 是颜色（0 红，3 蓝）
const VESSEL = {
  jug: ['M-60 0Q-76 -92 -50 -152L-56 -178H52L46 -152Q76 -92 60 0z', 178, '<path d="M60 -134Q112 -126 106 -74Q102 -44 66 -42" fill="none" stroke="C" stroke-width="13" stroke-linecap="round"/>'],
  bottle: ['M-48 0V-112Q-48 -142 -23 -158V-200H23V-158Q48 -142 48 -112V0z', 200, ''],
  pot: ['M-96 0Q-108 -62 -90 -112H90Q108 -62 96 0z', 112, '<path d="M-96 -84H-122M96 -84H122" stroke="C" stroke-width="13" stroke-linecap="round"/>'],
  vase: ['M-42 0Q-96 -72 -42 -142Q-30 -162 -46 -188H46Q30 -162 42 -142Q96 -72 42 0z', 188, ''],
  bucket: ['M-74 0L-94 -156H94L74 0z', 156, '<path d="M-90 -156Q0 -262 90 -156" fill="none" stroke="C" stroke-width="10" stroke-linecap="round"/>'],
};
let vesselN = 0;
function vessel(type, x, y, z, fill, ci, o = {}) {
  const [d, h, extra] = VESSEL[type], id = 'vs' + (vesselN++ % 400), c = BLOB[ci], dk = BLOB_D[ci], top = -h * Math.max(0, Math.min(1, fill)) * 0.9;
  return `<g transform="translate(${x} ${y}) scale(${z})"${o.dim ? ' opacity=".4"' : ''}>${o.hi ? `<rect x="-128" y="${-h - 34}" width="256" height="${h + 62}" rx="40" fill="#FFF6D8" stroke="#FF5AAB" stroke-width="9"/>` : ''}<ellipse cy="8" rx="82" ry="12" fill="#232A7A" opacity=".12"/>${extra.replace(/C/g, dk)}<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="#fff"/><path d="${d}" fill="${c}" opacity=".22"/>${fill > 0 ? `<g clip-path="url(#${id})"><rect x="-130" y="${top.toFixed(1)}" width="260" height="${(-top + 4).toFixed(1)}" fill="${WATER}"/><rect x="-130" y="${top.toFixed(1)}" width="260" height="9" fill="#fff" opacity=".45"/></g>` : ''}<path d="${d}" fill="none" stroke="${dk}" stroke-width="8" stroke-linejoin="round"/></g>`;
}
// 一个杯子：倒满了是蓝的。底边的中点在 (x, y)
const cupSvg = (x, y, full, z = 1, pop) => `<g${pop ? ' class="pop"' : ''}><g transform="translate(${x} ${y}) scale(${z})"><path d="M-23 -58L-17 0H17L23 -58z" fill="#fff" fill-opacity=".8"/>${full ? `<path d="M-21.6 -46L-17 0H17L21.6 -46z" fill="${WATER}"/>` : ''}<path d="M-23 -58L-17 0H17L23 -58z" fill="none" stroke="#232A7A" stroke-width="5" stroke-linejoin="round"/></g></g>`;
// 一个 1 升的量杯
const beakerSvg = (x, y, full, z = 1, pop) => `<g${pop ? ' class="pop"' : ''}><g transform="translate(${x} ${y}) scale(${z})"><path d="M-34 -100V0H34V-100" fill="#fff" fill-opacity=".8"/>${full ? `<rect x="-32" y="-84" width="64" height="84" fill="${WATER}"/>` : ''}<path d="M-42 -104L-34 -100V0H34V-100L42 -104" fill="none" stroke="#232A7A" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><path d="M-34 -84H-14M-34 -56H-22M-34 -28H-22" stroke="#232A7A" stroke-width="4" stroke-linecap="round"/><text x="8" y="-34" text-anchor="middle" font-family="${NUM}" font-size="30" font-weight="800" fill="#232A7A">1</text></g></g>`;
// 水箱：底边的中点在 (cx, by)，高 400，一格 1 升。p.max 是装满是几升（10 升的每格写数，20 升的隔 5 写一个），p.v 是现在的水有几升。o.hint 是该到哪里，o.hi 把水面的数写出来
function tankSvg(cx, by, p, z = 1, o = {}) {
  const H = o.H || 400, W = o.W || 250, u = H / p.max, y = (n) => -n * u, step = p.max > 10 || p.sparse ? 5 : u < 34 ? 2 : 1, fs = 36;   /* 写数的格子：20 升的隔 5 写一个；10 升的每格都写，图里的水箱矮，隔一格写一个；p.sparse（第三档的图）只写 0、5、10 */
  let s = `<g transform="translate(${cx} ${by}) scale(${z})"><rect x="${-W / 2 - 14}" y="${-H - 30}" width="${W + 28}" height="${H + 44}" rx="30" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="${-W / 2 - 14}" y="${-H - 30}" width="${W + 28}" height="${H + 44}" rx="30" fill="#fff" stroke="${T.frame}" stroke-width="8"/>`;
  if (p.v > 0) s += `<rect x="${-W / 2}" y="${y(p.v).toFixed(1)}" width="${W}" height="${(p.v * u).toFixed(1)}" rx="6" fill="${WATER}"/><rect x="${-W / 2}" y="${y(p.v).toFixed(1)}" width="${W}" height="8" fill="#fff" opacity=".5"/>`;
  for (let n = 0; n <= p.max; n++) { const big = n % step === 0; s += `<path d="M${-W / 2} ${y(n).toFixed(1)}h${big ? 46 : 24}" stroke="#232A7A" stroke-width="${big ? 5 : 3}" stroke-linecap="round"/>` + (big ? `<text x="${-W / 2 - 30}" y="${(y(n) + 13).toFixed(1)}" text-anchor="end" font-family="${NUM}" font-size="${fs}" font-weight="800" fill="#232A7A" stroke="#fff" stroke-width="7" stroke-linejoin="round" paint-order="stroke">${n}</text>` : ''); }
  if (o.hint != null) s += `<path d="M${-W / 2} ${y(o.hint).toFixed(1)}H${W / 2}" stroke="#FF5AAB" stroke-width="7" stroke-dasharray="16 12" stroke-linecap="round"/><path d="M${W / 2 + 54} ${y(o.hint).toFixed(1)}l-34 -20v40z" fill="#FF5AAB"/>`;
  if (o.hi && p.v > 0) s += `<g transform="translate(${W / 2 + 70} ${y(p.v).toFixed(1)})"><rect x="-50" y="-36" width="100" height="72" rx="24" fill="#FFF6D8" stroke="#E39A0B" stroke-width="6"/><text y="20" text-anchor="middle" font-family="${NUM}" font-size="54" font-weight="800" fill="#232A7A">${p.v}</text></g>`;
  return s + `<text x="${W / 2 - 16}" y="${-H + 16}" text-anchor="end" font-family="${NUM}" font-size="34" font-weight="800" fill="${T.frame}">${uw('L')}</text></g>`;
}
// 带上午下午的时间写成两行：中文“上午”在上、钟点在下；英文钟点在上、a.m. 在下。钟点写大一些
const apT = (x, y, v, big) => { const s = apText(S.lang, v), i = s.indexOf(' '), zh = S.lang === 'zh', tm = zh ? s.slice(i + 1) : s.slice(0, i), per = zh ? s.slice(0, i) : s.slice(i + 1); return zh ? txt(x, y - big * 0.36, per, Math.round(big * 0.56)) + txt(x, y + big * 0.66, tm, big) : txt(x, y + big * 0.12, tm, big) + txt(x, y + big * 0.8, per, Math.round(big * 0.56)); };
// 两行字的牌子（开车和到站的时间）
function sign2(x, y, a, b) {
  const em = (s) => [...String(s)].reduce((q, ch) => q + (/[0-9a-z.+−→']/i.test(ch) ? 0.6 : /[ :]/.test(ch) ? 0.3 : 1), 0), n = Math.max(em(a), em(b)), fs = Math.min(84, Math.round(560 / n)), w = Math.max(420, n * fs + 110);
  return `<g transform="translate(${x} ${y})"><rect x="${-w / 2 - 6}" y="-136" width="${w + 12}" height="284" rx="48" fill="${T.led}" opacity=".45"/><rect x="${-w / 2}" y="-118" width="${w}" height="272" rx="44" fill="${T.dark}" opacity=".5"/><rect x="${-w / 2}" y="-130" width="${w}" height="272" rx="44" fill="${T.sign}" stroke="${T.led}" stroke-width="6"/><path d="M${-w / 2 + 34} -106H${w / 2 - 120}" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".28"/><text y="-22" text-anchor="middle" font-family="${NUM}" font-size="${fs}" font-weight="800" fill="#fff">${a}</text><text y="${78}" text-anchor="middle" font-family="${NUM}" font-size="${fs}" font-weight="800" fill="#FFE08A">${b}</text></g>`;
}
// 钟外面的一圈：从 a0 度起，顺着（dir 是 1）或者倒着（-1）走了 n 格，一格 30 度（五分钟，或者一小时）。nums 把每一格是多少写出来
function ringArc(cx, cy, R0, a0, n, dir, per, nums) {
  if (n <= 0) return ''; const sw = Math.min(n * 30, 359.9), pt = (deg, q = R0) => { const g = (deg - 90) * Math.PI / 180; return [(cx + Math.cos(g) * q).toFixed(1), (cy + Math.sin(g) * q).toFixed(1)]; };
  const [x1, y1] = pt(a0), [x2, y2] = pt(a0 + dir * sw);
  let s = `<path d="M${x1} ${y1}A${R0} ${R0} 0 ${sw > 180 ? 1 : 0} ${dir > 0 ? 1 : 0} ${x2} ${y2}" fill="none" stroke="#FFC233" stroke-width="30" stroke-linecap="round"/><circle cx="${x1}" cy="${y1}" r="9" fill="#232A7A"/>`;
  for (let k = 1; k <= Math.min(n, 12); k++) { const [x, y] = pt(a0 + dir * k * 30); s += nums ? `<circle cx="${x}" cy="${y}" r="29" fill="#fff" stroke="#E39A0B" stroke-width="4"/><text x="${x}" y="${+y + 12}" text-anchor="middle" font-family="${NUM}" font-size="${k * per > 9 ? 33 : 38}" font-weight="800" fill="#232A7A">${k * per}</text>` : `<circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="#232A7A" stroke-width="4"/>`; }
  return s;
}
// 比 1 升多还是少的题里的东西：一杯水、一勺汤、一小瓶牛奶、一桶水、一浴缸水、一鱼缸水
Object.assign(THING, {
  cupw: `<path d="M-46 -70L-34 60H34L46 -70z" fill="#fff" fill-opacity=".85"/><path d="M-42 -30L-34 60H34L42 -30z" fill="${WATER}"/><path d="M-46 -70L-34 60H34L46 -70z" fill="none" stroke="#232A7A" stroke-width="6" stroke-linejoin="round"/>`,
  spoon: `<path d="M20 -6L96 -62" stroke="#9AA3D8" stroke-width="16" stroke-linecap="round"/><ellipse cx="-24" cy="14" rx="56" ry="36" fill="#E8ECFF" stroke="#7C86C8" stroke-width="6" transform="rotate(-18 -24 14)"/><ellipse cx="-24" cy="16" rx="40" ry="22" fill="#FFC77A" transform="rotate(-18 -24 16)"/>`,
  milk: `<path d="M-30 64V-20Q-30 -44 -14 -54V-78H14V-54Q30 -44 30 -20V64z" fill="#fff" stroke="#232A7A" stroke-width="6" stroke-linejoin="round"/><rect x="-18" y="-94" width="36" height="20" rx="6" fill="#4D9BFF" stroke="#2C74DE" stroke-width="4"/><rect x="-27" y="-4" width="54" height="40" fill="#BFE3FF"/><path d="M-30 -4H30M-30 36H30" stroke="#232A7A" stroke-width="4"/>`,
  bucket: `<path d="M-70 -50Q0 -150 70 -50" fill="none" stroke="#7C86C8" stroke-width="9" stroke-linecap="round"/><path d="M-78 -50L-60 66H60L78 -50z" fill="#7FD6FF" stroke="${WATER_D}" stroke-width="6" stroke-linejoin="round"/><ellipse cy="-50" rx="78" ry="16" fill="${WATER}" stroke="${WATER_D}" stroke-width="6"/>`,
  tub: `<path d="M-110 -20H110V10Q110 56 60 56H-60Q-110 56 -110 10z" fill="#fff" stroke="#7C86C8" stroke-width="7" stroke-linejoin="round"/><path d="M-102 -13H102V0H-102z" fill="${WATER}"/><path d="M-70 56V70M70 56V70" stroke="#7C86C8" stroke-width="12" stroke-linecap="round"/><path d="M84 -20V-62Q84 -84 62 -84" fill="none" stroke="#7C86C8" stroke-width="9" stroke-linecap="round"/><circle cx="-40" cy="-34" r="12" fill="#fff" stroke="#9AD4FF" stroke-width="4"/><circle cx="-14" cy="-46" r="9" fill="#fff" stroke="#9AD4FF" stroke-width="4"/>`,
  fishtank: `<rect x="-100" y="-66" width="200" height="130" rx="12" fill="#BFE9FF" stroke="${WATER_D}" stroke-width="7"/><rect x="-96" y="-62" width="192" height="14" fill="#fff" opacity=".8"/><path d="M-30 6C-10 -18 26 -18 44 6C26 30 -10 30 -30 6zM-30 6L-58 -14V26z" fill="#FF9F43" stroke="#D8621A" stroke-width="4" stroke-linejoin="round"/><circle cx="24" cy="0" r="5" fill="#232A7A"/><path d="M-72 60V30M-60 60V40" stroke="#2E9E5B" stroke-width="8" stroke-linecap="round"/>`,
});
/* ───────── 图表和图形的画法 ───────── */
// 象形图里的一个笑脸：代表几位乘客
const token = (x, y, ci, z = 1) => `<g transform="translate(${x} ${y}) scale(${z})"><circle r="28" fill="${BLOB[ci]}" stroke="${BLOB_D[ci]}" stroke-width="5"/><circle cx="-9" cy="-6" r="4.5" fill="#232A7A"/><circle cx="9" cy="-6" r="4.5" fill="#232A7A"/><path d="M-11 7Q0 18 11 7" fill="none" stroke="#232A7A" stroke-width="4.5" stroke-linecap="round"/></g>`;
// 图表左边的牌子：最上面一行写着一个笑脸代表几位；下面是一张表（每样东西后面一个数），或者一张横着排的象形图
function gr2Side(sp) {
  const K = sp.c.length, key = sp.style === 'pic' || sp.src === 'pic', rows = sp.src ? K : 0, n = rows + (key ? 1 : 0), H = n * 84 + 44, top = 478 - H / 2;
  let s = `<rect x="150" y="${top}" width="450" height="${H}" rx="46" fill="${T.frame}" opacity=".3" transform="translate(0 10)"/><rect x="150" y="${top}" width="450" height="${H}" rx="46" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>`, y = top + 64;
  if (key) { s += token(290, y, 1, 1.05) + `<text x="345" y="${y + 22}" font-family="${NUM}" font-size="62" font-weight="800" fill="#232A7A">= ${sp.per}</text>` + (rows ? `<path d="M186 ${y + 46}H564" stroke="${T.frame}" stroke-width="5" stroke-linecap="round" opacity=".5"/>` : ''); y += 92; }
  for (let k = 0; k < rows; k++, y += 84) {
    if (sp.src === 'pic') { s += icon(sp.ico[k], 212, y, 0.72); for (let q = 0; q < sp.st[k]; q++) s += token(292 + q * 58, y, (k * 2 + 1) % 5, 0.78); }
    else s += icon(sp.ico[k], 270, y, 0.86) + txt(450, y + 24, sp.c[k], 68);
  }
  return s;
}
// 立体图形和长得像它们的东西。it 是 0 到 5（正方体、长方体、圆柱、圆锥、球、棱锥），或者一样东西的名字
function solidArt(it, ci) {
  const b = baseOf(it), c = BLOB[ci], d = BLOB_D[ci], st = `stroke="${d}" stroke-width="5" stroke-linejoin="round"`, lite = `fill="#fff" opacity=".4"`, dark = `fill="#1B2260" opacity=".2"`, wh = `fill="#fff" opacity=".88"`;
  let s = '';
  if (b === 0) {
    s = `<g transform="translate(-10 0)"><path d="M-70 -40H50V80H-70z" fill="${c}" ${st}/><path d="M-70 -40L-30 -80H90L50 -40z" fill="${c}" ${st}/><path d="M-70 -40L-30 -80H90L50 -40z" ${lite}/><path d="M50 -40L90 -80V40L50 80z" fill="${c}" ${st}/><path d="M50 -40L90 -80V40L50 80z" ${dark}/>`;
    if (it === 'dice') s += `<circle cx="-45" cy="-15" r="10" ${wh}/><circle cx="-10" cy="20" r="10" ${wh}/><circle cx="25" cy="55" r="10" ${wh}/><ellipse cx="10" cy="-60" rx="12" ry="6" fill="#232A7A" opacity=".55"/><ellipse cx="70" cy="-28" rx="6" ry="9" ${wh}/><ellipse cx="70" cy="22" rx="6" ry="9" ${wh}/>`;
    if (it === 'gift') s += `<path d="M-22 -40H2V80H-22z" ${wh}/><path d="M-70 8H50V32H-70z" ${wh}/><path d="M-22 -40L18 -80H42L2 -40z" ${wh}/><path d="M10 -84q-26 -22 -34 -2q10 12 34 2zM10 -84q26 -22 34 -2q-10 12 -34 2z" fill="#fff" ${st}/>`;
    s += '</g>';
  } else if (b === 1) {
    s = `<path d="M-100 -25H60V65H-100z" fill="${c}" ${st}/><path d="M-100 -25L-60 -65H100L60 -25z" fill="${c}" ${st}/><path d="M-100 -25L-60 -65H100L60 -25z" ${lite}/><path d="M60 -25L100 -65V25L60 65z" fill="${c}" ${st}/><path d="M60 -25L100 -65V25L60 65z" ${dark}/>`;
    if (it === 'box') s += `<rect x="-80" y="-4" width="96" height="46" rx="8" ${wh}/><path d="M-66 12H2M-66 26H-20" stroke="${d}" stroke-width="6" stroke-linecap="round"/>`;
    if (it === 'case') s += `<path d="M-6 -66v-16h52v16" fill="none" stroke="${d}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M-72 -25V65M32 -25V65" stroke="#fff" stroke-width="10" opacity=".85"/>`;
  } else if (b === 2) {
    s = `<path d="M-58 -58V58A58 20 0 0 0 58 58V-58z" fill="${c}" ${st}/><ellipse cy="-58" rx="58" ry="20" fill="${c}" ${st}/><ellipse cy="-58" rx="58" ry="20" ${lite}/><path d="M22 -40V76A58 20 0 0 0 58 58V-58A58 20 0 0 1 22 -40z" ${dark}/>`;
    if (it === 'can') s += `<path d="M-58 -22V30A58 20 0 0 0 58 30V-22A58 20 0 0 1 -58 -22z" ${wh}/><circle cx="-6" cy="14" r="13" fill="${c}"/>`;
    if (it === 'drum') s += `<path d="M-58 -44L-30 62L0 -36L30 62L58 -44" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round" opacity=".9"/>`;
  } else if (b === 3) {
    s = `<path d="M0 -88L62 60A62 20 0 0 1 -62 60z" fill="${c}" ${st}/><path d="M0 -88L62 60A62 20 0 0 1 14 79z" ${dark}/>`;
    if (it === 'hat') s += `<circle cx="-10" cy="-18" r="9" ${wh}/><circle cx="12" cy="24" r="9" ${wh}/><circle cx="-26" cy="40" r="9" ${wh}/><circle cy="-90" r="14" fill="#fff" ${st}/>`;
    if (it === 'cone2') s += `<path d="M-21 -38H21L30 -16H-30z" ${wh}/><path d="M-44 18H44L53 40H-53z" ${wh}/>`;
  } else if (b === 4) {
    s = `<circle r="78" fill="${c}" ${st}/><path d="M55 -55A78 78 0 0 1 -55 55A92 92 0 0 0 55 -55z" ${dark}/><ellipse cx="-28" cy="-34" rx="22" ry="13" transform="rotate(-35 -28 -34)" ${lite}/>`;
    if (it === 'toy') s += `<path d="M0 -78Q44 0 0 78M0 -78Q-44 0 0 78M-78 0Q0 30 78 0" fill="none" stroke="#fff" stroke-width="7" opacity=".85"/>`;
    if (it === 'globe') s += `<ellipse cx="-20" cy="10" rx="20" ry="13" ${dark}/><ellipse cx="30" cy="-28" rx="13" ry="9" ${dark}/><ellipse cx="18" cy="44" rx="11" ry="7" ${dark}/>`;
  } else {
    s = `<path d="M0 -86L-84 52L30 80z" fill="${c}" ${st}/><path d="M0 -86L30 80L88 40z" fill="${c}" ${st}/><path d="M0 -86L30 80L88 40z" ${dark}/>`;
    if (it === 'tent') s += `<path d="M-34 64L-20 6L6 74z" fill="#1B2260" opacity=".45"/>`;
  }
  return s;
}
// 题目不是算式、是一幅图的时候：一个钟、一块写着时间的牌子、一排钱、两样东西的价钱、带的钱和要买的东西
function picSvg(spec, cx, cy) {
  const p = spec.pic, u = spec.unit;
  if (p.t === 'gr2') {   // 一张小的条形图：三条，左边写着数，亮起来的是要看的
    const CH = 54, CW = 150, x0 = cx - 180, by = cy + 84, shown = P && P.r && (P.r.done || P.r.reveal);
    let g = `<rect x="${cx - 330}" y="${cy - 160}" width="660" height="320" rx="56" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="${cx - 330}" y="${cy - 160}" width="660" height="320" rx="56" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>`;
    p.c.forEach((v, k) => { const x = x0 + k * CW + CW / 2, h = v / p.per * CH, ci = (k * 2 + 1) % 5; g += (p.hl.includes(k) ? `<rect x="${x - CW / 2 + 8}" y="${cy - 148}" width="${CW - 16}" height="296" rx="26" fill="#FFEFB8" stroke="#FFC233" stroke-width="7"/>` : '') + `<rect x="${x - 44}" y="${by - h}" width="88" height="${h}" rx="9" fill="${BLOB[ci]}" stroke="${BLOB_D[ci]}" stroke-width="5"/>` + (shown && p.hl.includes(k) ? txt(x, by - h - 8, v, 36) : '') + icon(p.ico[k], x, by + 36, 0.5); });
    for (let q = 0; q <= 4; q++) g += `<path d="M${x0 - 6} ${by - q * CH}H${x0 + 3 * CW + 6}" stroke="${T.frame}" stroke-width="${q ? 3 : 7}" opacity="${q ? 0.45 : 1}" stroke-linecap="round"/><text x="${x0 - 20}" y="${by - q * CH + 14}" text-anchor="end" font-family="${NUM}" font-size="40" font-weight="800" fill="#232A7A">${q * p.per}</text>`;
    return g;
  }
  if (p.t === 'sh' || p.t === 'so') return `<rect x="${cx - 220}" y="${cy - 156}" width="440" height="312" rx="56" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="${cx - 220}" y="${cy - 156}" width="440" height="312" rx="56" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/><g transform="translate(${cx} ${cy})">` + (p.t === 'so' ? `<g transform="scale(1.5)">${solidArt(p.it, p.ci)}</g>` : `<g transform="rotate(${p.rot}) scale(1.25)"><path d="${SH2[p.sh].d}" fill="${BLOB[p.ci]}" stroke="${BLOB_D[p.ci]}" stroke-width="7" stroke-linejoin="round"/></g>`) + `</g>`;
  if (p.t === 'shs' || p.t === 'sos') {   // 一排图形（一排东西），数一数里面有几个是要找的
    const n = p.items.length, PT = 1120 / n;
    return `<rect x="${cx - 600}" y="${cy - 112}" width="1200" height="224" rx="56" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="${cx - 600}" y="${cy - 112}" width="1200" height="224" rx="56" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>` + p.items.map((it, i) => `<g transform="translate(${cx + (i - (n - 1) / 2) * PT} ${cy})">` + (p.t === 'sos' ? `<g transform="scale(0.86)">${solidArt(it.so, it.ci)}</g>` : `<g transform="rotate(${it.rot}) scale(0.74)"><path d="${SH2[it.sh].d}" fill="${BLOB[it.ci]}" stroke="${BLOB_D[it.ci]}" stroke-width="8" stroke-linejoin="round"/></g>`) + `</g>`).join('');
  }
  if (p.t === 'clock') return clock(cx, cy, 148, p.m);
  if (p.t === 'sign') return board(cx, cy, timeText(S.lang, p.m, p.words));
  const card = (w) => `<rect x="${cx - w / 2}" y="${cy - 92}" width="${w}" height="184" rx="56" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="${cx - w / 2}" y="${cy - 92}" width="${w}" height="184" rx="56" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>`;
  if (p.t === 'ruler' || p.t === 'rcmp') {   // 尺子上的彩带：一条（第三档不从 0 起），或者红蓝两条比长短
    const U = 62, x0 = cx - 15 * U / 2 - 42, rib = (from, len, y, ci, k) => `<g transform="translate(0 ${y}) scale(1 ${k}) translate(0 ${-y})">${ribbon(x0 + from * U, y, len * U, ci)}</g>`;
    return card(1180) + (p.t === 'rcmp' ? rib(0, p.a, cy - 68, 0, 0.5) + rib(0, p.b, cy - 30, 3, 0.5) : rib(p.from, p.len, cy - 46, 0, 0.72)) + rulerSvg(x0, cy - 6, U, 15, null);
  }
  if (p.t === 'est') {   // 上面一条是 10 厘米（一根 1 米），下面的东西大约是它的几倍；答完了把它一段一段画出来
    const W = p.u === 'cm' ? 190 : 140, x0 = cx - 520, w = Math.round(p.k * W), yb = cy + 42, shown = P && P.r && (P.r.done || P.r.reveal);
    let e = card(1180) + `<rect x="${x0}" y="${cy - 76}" width="${W}" height="38" rx="8" fill="#FFE9A8" stroke="#D99A1C" stroke-width="5"/><text x="${x0 + W + 24}" y="${cy - 42}" font-family="${NUM}" font-size="42" font-weight="800" fill="#232A7A">${(p.u === 'cm' ? 10 : 1) + ' ' + uw(p.u)}</text>`
      + (p.u === 'cm' ? `<g transform="translate(0 ${yb}) scale(1 0.8) translate(0 ${-yb})">${ribbon(x0, yb, w, 0)}</g>` : plank(x0, yb, w));
    if (shown) for (let i = 0; i * W <= w + 1; i++) e += `<path d="M${x0 + i * W} ${yb - 40}V${yb + 40}" stroke="#232A7A" stroke-width="5" stroke-dasharray="9 9" stroke-linecap="round"/>`;
    return e;
  }
  if (p.t === 'scale') return scaleSvg(cx, cy - 10, p, 0.94);
  if (p.t === 'clk2') return clock(cx - 250, cy, 138, p.a) + `<path d="M${cx - 64} ${cy}H${cx + 46}M${cx + 16} ${cy - 30}L${cx + 50} ${cy}L${cx + 16} ${cy + 30}" fill="none" stroke="#232A7A" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>` + clock(cx + 250, cy, 138, p.b);   // 两个钟：开车、到站
  if (p.t === 'end') return clock(cx - 300, cy, 138, p.m) + board(cx + 190, cy - 10, '+ ' + p.d + ' ' + t(p.hour ? 'uHr' : 'uMin'), 0.86);   // 现在的时间，再过多久
  if (p.t === 'ap2') return card(1260) + txt(cx, cy + 28, apText(S.lang, p.a) + ' → ' + apText(S.lang, p.b), 72);   // 上午几点到下午几点
  if (p.t === 'tank') return tankSvg(cx + 10, cy + 152, p, 1, { H: 240, W: 420, hi: P && P.r && P.r.done });   /* 图里的水箱矮一些、宽一些，数字照样大 */
  if (p.t === 'cups') {   // 两样东西的水都倒进了杯子：上面一排是红的，下面一排是蓝的
    const row = (n, y, k) => vessel(p.cs[k], cx - 480, y + 56, 0.56, 0, k ? 3 : 0) + Array.from({ length: n }, (_, i) => cupSvg(cx - 350 + i * 96, y + 40, true, 1.3)).join('');
    return `<rect x="${cx - 590}" y="${cy - 160}" width="1180" height="320" rx="56" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="${cx - 590}" y="${cy - 160}" width="1180" height="320" rx="56" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>` + row(p.a, cy - 78, 0) + row(p.b, cy + 78, 1);
  }
  if (p.t === 'two') {   // 两样东西各挂一块牌子：米是两卷绳子，克和千克是两个包裹；红的长、重
    const X = [cx - 290, cx + 300];
    return card(1180) + [p.a, p.b].map((v, i) => (p.u === 'L' ? vessel('bucket', X[i] - 170, cy + 66, i ? 0.62 : 0.76, 0.8, i ? 3 : 0) : p.u === 'm' ? coil(X[i] - 170, cy + 52, i ? 3 : 0, i ? 0.8 : 1) : parcel(X[i] - 170, cy + 50, i ? 3 : 0, i ? 0.82 : 1)) + tag(X[i] + 30, cy, v + ' ' + uw(p.u), 0.9)).join('');
  }
  if (p.t === 'bar') { const U = Math.min(84, Math.floor(1000 / p.n)), w = p.n * U, x0 = cx - w / 2; return card(Math.max(420, w + 150)) + `<g transform="translate(0 ${cy - 46}) scale(1 0.62) translate(0 ${-(cy - 46)})">${ribbon(x0, cy - 46, w, 0)}</g>` + blocks(x0, cy - 18, p.n, U); }
  if (p.t === 'hto') { const m = hto(p.n, 0, 0), z = Math.min(1.2, 150 / m.H, 1000 / m.W); return card(Math.max(360, m.W * z + 120)) + hto(p.n, cx, cy, z).svg; }
  if (p.t === 'digit') { const ds = String(p.n), x0 = cx - (ds.length - 1) * 54; return card(500) + [...ds].map((c, i) => (i === p.at ? `<circle cx="${x0 + i * 108}" cy="${cy}" r="60" fill="#FFF6D8" stroke="#FF6BB5" stroke-width="8"/>` : '') + txt(x0 + i * 108, cy + 42, c, 120)).join(''); }
  if (p.t === 'pw' || p.t === 'cmpb') return card(1180) + barModel(p, cx, cy);
  if (p.t === 'arr') {   // 排成 r 排 c 列的乘客，一排一个颜色
    const px = Math.min(92, 500 / p.c), py = Math.min(92, 410 / p.r, px * 1.4), rad = Math.min(px, py) * 0.4, w = 570, h = 470;   // 一张高的牌子，摆在画面左边
    let a = `<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="56" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="56" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>`;
    for (let i = 0; i < p.r; i++) for (let j = 0; j < p.c; j++) a += mini(cx - (p.c - 1) * px / 2 + j * px, cy - (p.r - 1) * py / 2 + i * py, rad, i);
    return a;
  }
  if (p.t === 'model') {   // 上面一条是红队，下面一条是蓝队，一格一位；短的那条后面，虚线框出差的那一截
    const u = 38, x0 = cx - 500, lo = Math.min(p.red, p.blue), hi = Math.max(p.red, p.blue), yq = p.red < p.blue ? cy - 40 : cy + 40;
    const bar = (n, y, ci) => `<rect x="${x0}" y="${y - 26}" width="${n * u}" height="52" rx="16" fill="${BLOB[ci]}" stroke="${BLOB_D[ci]}" stroke-width="5"/><text x="${x0 + hi * u + 34}" y="${y + 22}" font-family="${NUM}" font-size="62" font-weight="800" fill="#232A7A">${n}</text>`;
    return card(1180) + bar(p.red, cy - 40, 0) + bar(p.blue, cy + 40, 3) + `<rect x="${x0 + lo * u + 5}" y="${yq - 24}" width="${(hi - lo) * u - 8}" height="48" rx="14" fill="#FFF6D8" stroke="#E39A0B" stroke-width="5" stroke-dasharray="12 9"/><text x="${x0 + (lo + hi) / 2 * u}" y="${yq + 17}" text-anchor="middle" font-family="${NUM}" font-size="46" font-weight="800" fill="#B36B00">?</text>`;
  }
  const tray = (w) => `<rect x="${cx - w / 2}" y="${cy - 92}" width="${w}" height="184" rx="56" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="${cx - w / 2}" y="${cy - 92}" width="${w}" height="184" rx="56" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>`;
  if (p.t === 'purse') { const w = Math.min(1340, p.items.reduce((a, v) => a + (v > 0 ? 190 : 0), 150)); return tray(Math.max(300, w)) + moneyRow(p.set, p.items, cx, cy, Math.max(300, w) - 90, p.items.length === 1 ? 1.5 : 1.25); }
  if (p.t === 'tags') return tray(1180) + good(p.goods[0], cx - 462, cy - 4, 1.05) + tag(cx - 236, cy - 2, fmt(p.prices[0], u), 0.92) + (p.vs ? '' : `<text x="${cx}" y="${cy + 34}" text-anchor="middle" font-family="${NUM}" font-size="100" font-weight="800" fill="#232A7A">+</text>`) + good(p.goods[1], cx + 138, cy - 4, 1.05) + tag(cx + 364, cy - 2, fmt(p.prices[1], u), 0.92);
  // 带的钱 → 买的东西和它的价钱
  // 钱多的时候（五个以上）摆成两排，牌子高一些，箭头和东西往右挪
  if (p.have.length > 4) {
    const half = Math.ceil(p.have.length / 2), big = `<rect x="${cx - 640}" y="${cy - 150}" width="1280" height="300" rx="56" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="${cx - 640}" y="${cy - 150}" width="1280" height="300" rx="56" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>`;
    return big + moneyRow(p.set, p.have.slice(0, half), cx - 300, cy - 68, 600, 1.1) + moneyRow(p.set, p.have.slice(half), cx - 300, cy + 68, 600, 1.1) + `<path d="M${cx + 50} ${cy}H${cx + 120}M${cx + 94} ${cy - 26}L${cx + 122} ${cy}L${cx + 94} ${cy + 26}" fill="none" stroke="#232A7A" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>` + good(p.good, cx + 230, cy - 4, 1.05) + tag(cx + 440, cy - 2, fmt(p.price, u), 0.92);
  }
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
  for (let i = 0; i < cap; i++) { const cx = -((per - 1) * 46) / 2 + (i % per) * 46, cy = -h / 2 + 46 + Math.floor(i / per) * 52; s += i < n ? mini(cx, cy, 19, o.who && o.who[i] != null ? o.who[i] : base0 + i) : `<circle cx="${cx}" cy="${cy}" r="16" fill="${T.shade}"/>`; }
  s += `<circle cx="${-w / 2 + 30}" cy="${h / 2 + 4}" r="15" fill="${T.dark}"/><circle cx="${w / 2 - 30}" cy="${h / 2 + 4}" r="15" fill="${T.dark}"/>`;
  if (o.num != null) s += `<circle cx="${w / 2 - 6}" cy="${-h / 2 + 2}" r="36" fill="${T.sign}"/><text x="${w / 2 - 6}" y="${-h / 2 + 18}" text-anchor="middle" font-family="${NUM}" font-size="${o.num > 9 ? 38 : 46}" font-weight="800" fill="#fff">${o.num}</text>`;
  return s + `</g>`;
}
// 站台上等车的一群乘客，十个一排；from 之前的已经上车了
// 站台上等着的一群人。from 是数：前面这么多位已经走了；是一个集合：里面记着的那几位走了
function crowd(n, y, from = 0) {
  let s = ''; const gone = typeof from === 'number' ? null : from;
  for (let i = gone ? 0 : from; i < n; i++) { if (gone && gone.has(i)) continue; const row = Math.floor(i / 10), inRow = Math.min(10, n - row * 10); s += mini(800 - (inRow - 1) * 27 + (i % 10) * 54, y + row * 52, 22, i); }
  return s;
}
/* ───────── 第 10、11 章用到的画法：彩带、木板、方块、两队乘客、图表里的小图 ───────── */
const ribbon = (x, y, w, i, o = {}) => { const c = BLOB[i % 5], d = BLOB_D[i % 5], h = 64; return `<rect x="${x}" y="${y - h / 2 + 9}" width="${w}" height="${h}" rx="${h / 2}" fill="${d}" opacity=".4"/><rect x="${x}" y="${y - h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="${c}" stroke="${o.hi ? '#FFC233' : d}" stroke-width="${o.hi ? 13 : 5}"/><rect x="${x + 24}" y="${y - h / 2 + 10}" width="${Math.max(0, w - 48)}" height="12" rx="6" fill="#fff" opacity=".42"/>`; };
const plank = (x, y, w, hi) => `<rect x="${x}" y="${y - 28 + 8}" width="${w}" height="56" rx="12" fill="#9A6327" opacity=".4"/><rect x="${x}" y="${y - 28}" width="${w}" height="56" rx="12" fill="#F2B36B" stroke="${hi ? '#FFC233' : '#B8792F'}" stroke-width="${hi ? 13 : 5}"/><path d="M${x + 16} ${y - 9}H${x + w - 16}M${x + 16} ${y + 10}H${x + w - 16}" stroke="#D99A4E" stroke-width="5" stroke-linecap="round"/>`;
// 一排一样大的方块，从左边起一块接一块
const blocks = (x0, y, n, U, o = {}) => { let s = ''; for (let j = 0; j < n; j++) s += `<g${o.pop === j ? ' class="pop"' : ''}><rect x="${x0 + j * U + 3}" y="${y + 7}" width="${U - 6}" height="${U - 6}" rx="${U * 0.16}" fill="#2C8FD0" opacity=".4"/><rect x="${x0 + j * U + 3}" y="${y}" width="${U - 6}" height="${U - 6}" rx="${U * 0.16}" fill="${o.hi && j >= o.hi ? '#FFE08A' : '#9EDBFF'}" stroke="${o.hi && j >= o.hi ? '#E39A0B' : '#2C8FD0'}" stroke-width="5"/><rect x="${x0 + j * U + U * 0.2}" y="${y + U * 0.12}" width="${U * 0.6 - 6}" height="${U * 0.12}" rx="${U * 0.06}" fill="#fff" opacity=".5"/>${o.tag ? `<text x="${x0 + j * U + U / 2}" y="${y + U * 0.7}" text-anchor="middle" font-family="${NUM}" font-size="${Math.round(U * 0.5)}" font-weight="800" fill="#232A7A">${j + 1}</text>` : ''}</g>`; return s; };
const I_BLOCK = `<svg class="pic" viewBox="-44 -44 88 88"><rect x="-32" y="-32" width="64" height="64" rx="12" fill="#9EDBFF" stroke="#2C8FD0" stroke-width="6"/></svg>`;
const I_RED = `<svg class="pic" viewBox="-66 -84 132 146">${blob(0, 0, 50, 0, { feet: true })}</svg>`, I_BLUE = `<svg class="pic" viewBox="-66 -84 132 146">${blob(0, 0, 50, 4, { feet: true })}</svg>`;
// 红队在上，蓝队在下，一位对一位排着。r 里记着拉了手的、后来请来的
function teamRows(sp, r) {
  const big = Math.max(sp.red, sp.blue), small = Math.min(sp.red, sp.blue), add = r.add || 0, wide = Math.max(big, small + add), pitch = Math.min(spread(125, wide + 0.6), 150, Math.max(1280, roomW()) / wide), x0 = 800 - (wide - 1) * pitch / 2, R0 = Math.min(46, pitch * 0.4), yR = 392, yB = 588;
  const links = r.links || [], ask = r.phase !== 'move', nums = ask && (sp.tag || r.reveal), first = Array.from({ length: small }, (_, j) => j).find((j) => !links.includes(j));
  let s = ground(446), top = '';
  const one = (j, y, i, o = {}) => `<g${o.cls ? ` class="${o.cls}"` : ''}>${o.ring ? `<circle cx="${x0 + j * pitch}" cy="${y}" r="${R0 + 12}" fill="#FFEFB8" stroke="#FFC233" stroke-width="6" stroke-dasharray="${o.dash ? '12 10' : '0'}"/>` : ''}${blob(x0 + j * pitch, y, R0, i, { feet: true })}${o.n ? `<text x="${x0 + j * pitch}" y="${y - R0 - 22}" text-anchor="middle" font-family="${NUM}" font-size="46" font-weight="800" fill="#232A7A">${o.n}</text>` : ''}</g>`;
  [[sp.red, yR, 0], [sp.blue, yB, 4]].forEach(([n, y, i]) => {
    const isSmall = n === small;
    for (let j = 0; j < n + (isSmall ? add : 0); j++) {
      const extra = j >= small, came = isSmall && j >= n;   // extra：没有伴的；came：后来请来的
      s += one(j, y, i, { ring: came || (extra && ask && sp.mode !== 'fill' && (sp.mode === 'pair' || r.reveal || r.done)), dash: came, n: nums && (sp.mode === 'fill' ? came : extra) ? j - small + 1 : 0, cls: came && r.pop && j === n + add - 1 ? 'pop' : '' });
    }
  });
  if (sp.mode === 'pair') for (let j = 0; j < small; j++) {
    const x = x0 + j * pitch;
    if (links.includes(j)) top += `<path d="M${x} ${yR + R0 * 1.1}V${yB - R0 * 1.05}" stroke="#FFC233" stroke-width="12" stroke-linecap="round"/><circle cx="${x}" cy="${(yR + yB) / 2 + 4}" r="13" fill="#FF8FB8"/>`;
    else if (!ask) top += `<g class="tap" data-act="link" data-k="${j}">${hit(x - pitch / 2, yR - R0 - 16, pitch, yB - yR + 2 * R0 + 40)}</g>` + (j === first && !links.length ? handAt(x, (yR + yB) / 2) : '');
  }
  if (ask) top += numCard(big + ' − ' + small + ' = ' + (r.done ? sp.ans : '?'), 742).replace('scale(', 'scale(0.82) scale(');
  return s + top;
}
const GRAPH_ASK = { n: 'graphN', more: 'graphMore', most: 'graphMost', least: 'graphLeast' };
const ICONS = [
  () => star(0, 0, 36),
  () => `<path d="M14 -33A35 35 0 1 0 14 33A24 24 0 1 1 14 -33z" fill="#8FC2FF" stroke="#2C74DE" stroke-width="5" stroke-linejoin="round"/>`,
  () => `<circle r="24" fill="#2FD3B0" stroke="#14A98B" stroke-width="5"/><ellipse rx="40" ry="10" transform="rotate(-18)" fill="none" stroke="#A77BFF" stroke-width="7"/><path d="M-23.5 -5A24 24 0 0 1 23.5 -5z" fill="#2FD3B0"/>`,
  () => `<path d="M0 -36C17 -22 19 4 13 20H-13C-19 4 -17 -22 0 -36z" fill="#FF6B6B" stroke="#E0464F" stroke-width="5" stroke-linejoin="round"/><circle cy="-8" r="8" fill="#fff" stroke="#E0464F" stroke-width="3"/><path d="M-13 12L-26 30L-9 22zM13 12L26 30L9 22z" fill="#E0464F"/><path d="M-6 22L0 36L6 22z" fill="#FFC233"/>`,
];
const icon = (k, x, y, z = 1) => `<g transform="translate(${x} ${y}) scale(${z})">${ICONS[k]()}</g>`;
const K = {
  /* 拼图形：上面是一个图形的轮廓，下面四块。点两块，正好是能拼成它的那两块就拼上去。 */
  make: {
    intro: (sp) => [['makeAsk']],
    start(r) { r.sel = null; r.bad = null; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    good(sp, i, j) { const a = [sp.pcs[i].sh, sp.pcs[j].sh].sort().join(), b = sp.want.slice().sort().join(); return a === b; },
    draw(r) {
      const sp = r.spec, m = MADE[sp.to], done = r.done; let s = ground(880);
      // 要拼成的图形：没拼好是虚线的轮廓，拼好了两块各涂上自己的颜色
      s += `<g transform="translate(800 384) scale(1.2)"><path d="${m.d}" fill="#fff" fill-opacity=".55" stroke="${T.frame}" stroke-width="7" stroke-dasharray="${done ? 'none' : '20 14'}" stroke-linejoin="round"/>` + (done ? m.parts.map((d, q) => `<path class="pop" d="${d}" fill="${BLOB[sp.pcs[r.pair[q]].ci]}" stroke="${BLOB_D[sp.pcs[r.pair[q]].ci]}" stroke-width="6" stroke-linejoin="round"/>`).join('') : '') + `</g>`;
      const hint = r.reveal && !done ? (() => { for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (this.good(sp, i, j)) return [i, j]; return []; })() : [];
      sp.pcs.forEach((pc, k) => {
        const x = 800 + (k - 1.5) * 330, y = 664, sel = r.sel === k, used = done && r.pair.includes(k), hintOn = hint.includes(k), live = !done;
        s += `<g class="${live ? 'tap' : ''} ${r.bad && r.bad.includes(k) ? 'shake' : ''}"${live ? ` data-act="pc" data-k="${k}"` : ''}><rect x="${x - 138}" y="${y - 118}" width="276" height="236" rx="44" fill="${sel ? '#FFE9A8' : hintOn ? '#FFF6D8' : used ? '#E4E7F5' : '#fff'}" stroke="${sel ? '#FFB300' : hintOn ? '#FFC233' : '#D3DAF6'}" stroke-width="${sel || hintOn ? 13 : 5}"/>`
          + (used ? '' : `<g transform="translate(${x} ${y}) scale(1.25)"><path d="${PCS[pc.sh]}" fill="${BLOB[pc.ci]}" stroke="${BLOB_D[pc.ci]}" stroke-width="6" stroke-linejoin="round"/></g>`) + (live ? hit(x - 138, y - 118, 276, 236) : '') + `</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || a !== 'pc' || twice(r, k)) return; const sp = r.spec;   // 连点两下同一块：第二下不算，不然刚选上又放下了
      if (r.sel === null || r.sel === k) { r.sel = r.sel === k ? null : k; r.bad = null; A.sfx('tap'); return draw(); }
      const i = r.sel; r.sel = null;
      if (this.good(sp, i, k)) { r.pair = sp.pcs[i].sh === sp.want[0] ? [i, k] : [k, i]; r.bad = null; return win(); }
      r.bad = [i, k]; miss(sp.pcs[i].sh + '+' + sp.pcs[k].sh); if (r.tries >= 2) r.reveal = true; say(r.tries >= 2 ? 'makeSee' : 'makeNo'); draw();
    },
  },
  /* 第几个：乘客排成一队，车门在最前面。点出从前面（后面）数第 k 位。 */
  nth: {
    intro: (sp) => [[(sp.from === 'f' ? 'nthF' : 'nthB') + sp.k]],
    want: (sp) => (sp.from === 'f' ? sp.k - 1 : sp.n - sp.k),
    start(r) { r.bad = null; r.seed = R(0, 4); say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) { const sp = r.spec; el.world.innerHTML = queueRow(sp.n, { tap: !r.done, bad: r.bad, seed: r.seed, ring: r.done || r.reveal ? this.want(sp) : -1, nums: r.done || r.reveal ? { from: sp.from, upto: sp.k } : null }); },
    act(r, a, k) {
      if (r.done || a !== 'psn' || twice(r, k)) return; const sp = r.spec;   // 连点两下同一位：只记一次错
      if (k === this.want(sp)) { r.bad = null; return win(); }
      r.bad = k; miss((sp.from === 'f' ? k : sp.n - 1 - k) + 1); if (r.tries >= 2) r.reveal = true; say(r.tries >= 2 ? 'nthSee' : 'nthNo'); draw();
    },
  },
  /* 数的分与合：n 位乘客站成一排，要分坐红车和蓝车。点一位乘客，从头到这一位坐红车，后面的坐蓝车；
     上面是一张分合图：整个是 n，红的一份写着要坐几位，蓝的一份是问号。分对了按“好了”，再说蓝车坐了几位。 */
  parts: {
    intro: (sp) => [['partsTell', { n: sp.n }], ['partsSet', { a: sp.a }], ['partsTap']],
    start(r) { r.cut = 0; r.phase = 'split'; say(this.intro(r.spec)); this.ui(r); },
    toAsk(r, helped) { r.phase = 'ask'; r.t0 = performance.now(); r.cut = r.spec.a; if (helped) say([['adjHelp'], ['partsAsk']]); else { A.sfx('ten'); ask('partsAsk'); } choiceButtons(r.spec.opts, answer); draw(); },
    ui(r) {
      if (r.phase !== 'split') return;
      actionButtons([{ label: t('okBtn'), tip: 'okDone', cls: 'go', fn: () => {
        if (r.done || r.phase !== 'split') return;
        if (r.cut === r.spec.a) return this.toAsk(r);
        miss(r.cut); if (r.tries >= 3) return this.toAsk(r, true);
        if (r.tries >= 2) r.reveal = true;
        say('partsNo', { a: r.spec.a }); draw();
      } }]);
    },
    draw(r) {
      const { n, a } = r.spec, cut = r.cut, w = Math.min(156, 1500 / n), rad = Math.min(50, w * 0.36), gap = cut > 0 && cut < n ? 40 : 0, x0 = 800 - (n * w) / 2 + w / 2;
      const X = (k) => x0 + k * w + (gap ? (k < cut ? -gap : gap) : 0), RED = '#FF6B6B', BLUE = '#4D9BFF', show = r.spec.live || r.reveal || r.done;
      const car = (from, to, col, fill, count) => {
        const xa = X(from) - w / 2 + 8, xb = X(to - 1) + w / 2 - 8, mid = (xa + xb) / 2;
        return `<rect x="${xa}" y="486" width="${xb - xa}" height="144" rx="44" fill="${col}" opacity=".35" transform="translate(0 10)"/><rect x="${xa}" y="486" width="${xb - xa}" height="144" rx="44" fill="${fill}" stroke="${col}" stroke-width="10"/><circle cx="${xa + 40}" cy="634" r="17" fill="${T.dark}"/><circle cx="${xb - 40}" cy="634" r="17" fill="${T.dark}"/>` + (show ? `<circle cx="${mid}" cy="724" r="42" fill="${col}"/>${txt(mid, 743, count, 54, '#fff')}` : '');   // 坐了几位写在车底下
      };
      let s = rail(640) + ground(664);
      if (cut > 0) s += car(0, cut, RED, '#FFE3E3', cut);
      if (cut > 0 && cut < n) s += car(cut, n, BLUE, '#DCEBFF', n - cut);
      for (let k = 0; k < n; k++) {
        const x = X(k), y = cut > 0 ? 570 : 590, hint = r.reveal && r.phase === 'split' && k === a - 1;
        const body = `<g class="${r.phase === 'split' ? 'bob' : ''}" style="animation-delay:${(k % 5) * 0.13}s">${hint ? `<circle cx="${x}" cy="${y - 6}" r="${rad + 16}" fill="none" stroke="#FFC233" stroke-width="10"/>` : ''}${blob(x, y, rad, k, { feet: cut === 0 })}</g>`;
        s += r.phase === 'split' ? `<g class="tap" data-act="psg" data-k="${k}">${body}${hit(x - w / 2, 470, w, 190)}</g>` : body;
      }
      // 分合图：整个在上面，两份在下面
      const ring = (x, y, rr, v, col, fs) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="${col}" opacity=".3" transform="translate(0 8)"/><circle cx="${x}" cy="${y}" r="${rr}" fill="#fff" stroke="${col}" stroke-width="10"/>${txt(x, y + fs * 0.36, v, fs, T.ink)}`;
      s += `<path d="M800 236L664 372M800 236L936 372" stroke="${T.frame}" stroke-width="10" stroke-linecap="round"/>` + ring(800, 222, 64, n, T.frame, 84) + ring(660, 382, 62, a, RED, 80) + `<g class="${r.phase === 'ask' && !r.done ? 'nudge' : ''}">${ring(940, 382, 62, r.done ? r.spec.ans : '?', BLUE, 80)}</g>`;
      el.world.innerHTML = s;
    },
    act(r, a, k) { if (r.done || r.phase !== 'split' || a !== 'psg') return; r.cut = k + 1; A.sfx('board'); draw(); },
  },
  count: {
    // r.who：照上车的先后记下是站台上的哪几位。座位只管坐在哪里，坐下来的还是原来那一位
    intro: (sp) => [['countLoad']],
    start(r) { const n = r.spec.n, loose = r.spec.loose; r.pods = Array(loose ? 0 : Math.floor(n / 10)).fill(false); r.ones = Array(loose ? n : n % 10).fill(false); /* loose：一年级上册，十位也一位一位上车 */ r.aboard = 0; r.who = []; r.phase = 'load'; el.acts.innerHTML = '';
      // 十位一组的最容易没人点：会一直摇。头几次小手直接点在上面，还念一句；后来只在等了一会儿没点、或者只剩它们的时候再提醒
      r.hand = r.pods.length > 0 && S.podTaps < 3; say(r.hand ? [['countLoad'], ['tenTip']] : 'countLoad');
      if (r.pods.length) later(() => { if (P && P.r === r) this.remind(r); }, r.hand ? 12000 : 7000);
    },
    remind(r) { if (r.phase !== 'load' || r.pods.some(Boolean)) return; r.hand = true; say('tenTip'); draw(); },
    draw(r) {
      const tens = r.pods.length, ones = r.ones.length;
      const wOne = Math.max(90, Math.min(132, (1510 - tens * 244) / Math.max(1, ones))), rOne = Math.min(52, wOne * 0.44);
      const items = [...r.pods.map((g, k) => ({ w: 244, act: 'pod', k, gone: g, nudge: true, svg: (cx) => pod(cx, WAIT_Y, k * 10, r.spec.badge) })), ...r.ones.map((g, k) => ({ w: wOne, act: 'one', k, gone: g, svg: (cx) => blob(cx, WAIT_Y, rOne, tens * 10 + k, { feet: true }) }))];
      el.world.innerHTML = base() + placeTrain(r.aboard, { fitCars: Math.ceil(r.spec.n / 10), labels: r.spec.labels || r.reveal, mood: r.mood, popFrom: r.popFrom, who: r.who, glow: r }) + (r.phase === 'load' ? waitingRow(items, r.hand) : '');
    },
    act(r, a, k) {
      if (r.phase !== 'load') return;
      if (a === 'pod' && !r.pods[k]) { r.pods[k] = true; r.hand = false; S.podTaps++; r.aboard += 10; for (let j = 0; j < 10; j++) r.who.push(k * 10 + j); r.popFrom = 999; A.sfx('ten'); }
      else if (a === 'one' && !r.ones[k]) { r.ones[k] = true; r.aboard += 1; r.who.push(r.pods.length * 10 + k); r.popFrom = r.aboard - 1; A.sfx(r.aboard % 10 === 0 ? 'ten' : 'board'); }
      else return;
      if (r.aboard === r.spec.n) { r.phase = 'ask'; r.t0 = performance.now(); say('countAsk'); choiceButtons(r.spec.opts, answer); }
      else if (a === 'one' && r.ones.every(Boolean) && !r.pods.some(Boolean)) return this.remind(r);
      draw();
    },
  },
  build: {
    intro: (sp) => [['build', { n: sp.n }]],
    // r.who：车上从第一个座位起坐的是谁。请哪一位下车，走的就是哪一位，后面的往前坐；r.wh 记着每一步之前车上是谁，退回一步用
    start(r) { r.total = 0; r.hist = []; r.who = []; r.wh = []; r.nid = 0; say(this.intro(r.spec)); this.ui(r); },
    ui(r) {
      const add = (d) => () => { if (r.done) return; if (r.total + d > (r.spec.n > 40 ? 100 : 40)) { say(r.spec.n > 40 ? 'buildFull100' : 'buildFull'); return; } r.hist.push(d); r.wh.push(r.who.slice()); for (let j = 0; j < d; j++) r.who.push(r.nid++); r.total += d; r.popFrom = d === 1 ? r.total - 1 : 999; A.sfx(d === 10 ? 'ten' : 'board'); draw(); };
      zoneButtons([{ big: '+10', label: t('add10'), tip: 'ten', icon: I_TEN, cls: 'ten', fn: add(10) }, { big: '+1', label: t('add1'), tip: 'one', icon: I_ONE, cls: 'one', fn: add(1) }], [
        ...undoTools(() => { if (r.done || !r.hist.length) return; r.total -= r.hist.pop(); r.who = r.wh.pop(); r.popFrom = 999; A.sfx('tap'); draw(); }, () => { if (r.done) return; r.total = 0; r.hist = []; r.who = []; r.wh = []; r.nid = 0; r.hand = false; A.sfx('tap'); draw(); }),
        { label: t('depart'), tip: 'depart', icon: I_GO, cls: 'go', fn: () => {
          if (r.done) return; if (r.total === r.spec.n) return win();
          miss(r.total); if (r.tries >= 2) r.reveal = true; const more = r.total > r.spec.n; r.hand = more;   // 多了：教他把人请下来
          say(more ? [['buildMore', { m: r.total }], ['buildOff']] : r.total === 0 ? 'buildNone' : 'buildLess', { m: r.total }); draw();
        } },
      ], true);
      syncTools(r);
    },
    opt: (r) => ({ fitCars: Math.max(1, Math.ceil(r.spec.n / 10), Math.ceil(r.total / 10)), labels: r.reveal, mood: r.mood, popFrom: r.popFrom, who: r.who }),   // 画车的时候另加 glow；量位置（trainAt）用不着
    // 车上的每一位都能点下来、拖下来；坐满的车厢上有个“−10”，一次下来十位
    draw(r) {
      let x = '';
      if (!r.done) {
        const at = trainAt(r.total, this.opt(r)), sm = at.small, pad = sm ? 0 : 8, big = Math.max(1, tapU() / at.s), need = tapU(48) / at.s, tiny = !sm && 108 + pad * 2 < need, sp = tiny ? Math.ceil((need - 108) / 2) + 2 : pad;   // tiny：手机上一个座位不到 48 像素。sp：每个座位的点击范围往外放到 48 像素，和旁边的座位叠着一点；“−10”的牌子跟着往上挪一点，不和上面一排座位抢
        // 小一号的车厢里座位太小，点不准：没坐满的那一节整节都能点，点一下请最后上车的那一位下来。
        if (sm) { if (r.total % 10) x += `<rect class="tap" data-act="off" data-k="${r.total - 1}" x="${Math.floor(r.total / 10) * PITCH_C}" y="430" width="296" height="322" rx="62" fill="${T.dim}" fill-opacity="0"/>`; }
        // 大车厢里一位一位点：点谁谁下车。手机上一个座位不到 48 像素（tiny），还是一位一位点，点偏了是旁边那位下车，人数一样；
        // data-tapgroup 告诉量点击范围的工具：这一车的座位合起来算一处
        else for (let i = 0; i < r.total; i++) { const q = seatXY(i); x += `<rect class="tap" data-act="off" data-k="${i}"${tiny ? ' data-tapgroup="seats"' : ''} x="${q.x - sp}" y="${q.y - sp}" width="${q.w + sp * 2}" height="${q.h + sp * 2}" rx="40" fill="${T.dim}" fill-opacity="0"/>`; }
        // 小一号的车厢顶上已经标着 10、20……，“−10”就挂在最后一节坐满的车厢下面
        const full = Math.floor(r.total / 10); if (full) x += `<g class="tap" data-act="off10" data-k="${full - 1}" transform="translate(${sm ? (full - 1) * PITCH_C + 148 : full * PITCH - 140} ${sm ? 848 : 398 - (tiny ? sp - 6 : 0)})${sm ? ' scale(1.5)' : ''}"><rect x="-86" y="-50" width="172" height="96" rx="48" fill="#fff" stroke="${T.frame}" stroke-width="8"/><text x="0" y="22" text-anchor="middle" font-family="${NUM}" font-size="66" font-weight="800" fill="${T.sign}">−10</text>${hit(-Math.max(110, big / (sm ? 3 : 2)), sm ? -Math.max(80, big / 3) - 2 : 54 - Math.max(150, big), Math.max(220, big / (sm ? 1.5 : 1)), Math.max(150, big / (sm ? 1.5 : 1)))}</g>`;   // 大车厢上的牌子：点击范围只往上放，不压到下面的座位
        if (r.hand && r.total) { const q = seatXY(r.total - 1, sm), z = 1.7 / at.s; x += handAt(q.x + q.w * 0.65, q.y + q.h * 0.6, z); }
      }
      el.world.innerHTML = base() + placeTrain(r.total, { ...this.opt(r), extra: x, glow: r }) + signBoard(150, 800, r.spec.n, 0.95); syncTools(r);
    },
    // 请 n 位下来，从画面里的 at 那个位置走下站台
    off(r, n, at, i) {
      if (r.done || r.total < n) return;
      r.hist.push(-n); r.wh.push(r.who.slice()); const gone = r.who.splice(i, n); r.total -= n; r.popFrom = 999; r.hand = false; A.sfx('hop'); draw();
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('transform', `translate(${at.x} ${at.y})`); g.setAttribute('pointer-events', 'none');
      g.innerHTML = `<g class="walkoff">${n === 10 ? pod(0, 0, 0, false, gone) : blob(0, 0, 44, gone[0], { feet: true })}</g>`; el.fx.appendChild(g); setTimeout(() => g.remove(), 800);
    },
    act(r, a, k) {
      const at = trainAt(r.total, this.opt(r)), q = seatXY(k, at.small);
      if (a === 'off') this.off(r, 1, { x: at.x + (q.x + q.w / 2) * at.s, y: at.y + (q.y + q.h / 2) * at.s }, k);
      else if (a === 'off10') this.off(r, 10, { x: at.x + (k * at.pitch + (at.small ? 148 : 345)) * at.s, y: at.y + 590 * at.s }, k * 10);
    },
    // 拖到列车外面松手才算下车，拖回车里不算
    drop(r, p, i) { const at = trainAt(r.total, this.opt(r)); if (p.y > 612 || p.y < at.y + 420 * at.s || p.x < at.x || p.x > at.x + at.w) this.off(r, 1, p, i); },
  },
  hop: {
    X: (n, max) => (max > 40 ? 100 + n * 14 : max <= 10 ? 100 + n * 140 : max <= 20 ? 100 + n * 70 : 100 + n * 35),   // 0 到 10 的线路：站离得远，号码写得大
    // far：开到 100 号站，到了再问一共开了多少站（凑成一百）。direct 不动手，直接问
    // steps：接着数、往回数。牌子上写 6 + 3，一站一站开 3 站，停在哪一站就是得数；开完按“好了”
    intro: (sp) => (sp.steps ? [[sp.op === '+' ? 'hopFwd' : 'hopBack', { a: sp.a, k: sp.k }]] : sp.far && sp.max <= 10 ? [['hop', { a: sp.a, b: sp.b }]] : sp.far ? [[sp.direct ? 'hopFarQ' : 'hopFar']] : [[sp.tensOnly ? 'hopTens' : 'hop', { a: sp.a, b: sp.b }]]),
    start(r) { r.pos = r.spec.a; r.hops = 0; r.hist = []; say(this.intro(r.spec)); if (r.spec.direct) { r.phase = 'ask'; choiceButtons(r.spec.opts, pickAns); } else this.ui(r); },
    ui(r) {
      if (r.phase === 'ask') return;
      const sp = r.spec, arc = (w, d) => `<svg class="pic" viewBox="0 0 110 60"><path d="M${55 - w} 48Q55 ${48 - w * 1.5} ${55 + w} 48" fill="none" stroke="#2FB8D3" stroke-width="8" stroke-linecap="round" stroke-dasharray="${d}"/><circle cx="${55 - w}" cy="50" r="8" fill="#232A7A"/><circle cx="${55 + w}" cy="50" r="8" fill="#FFC233" stroke="#232A7A" stroke-width="3"/></svg>`;
      const back = () => { r.pos = sp.a; r.hops = 0; r.hist = []; this.move(r, r.pos); this.note(r); };
      if (sp.steps) {
        const d = sp.op === '+' ? 1 : -1;
        const step = () => { if (r.done || r.busy) return; const np = r.pos + d; if (np < 0 || np > sp.max) { A.sfx('wrong'); return; } r.hist.push(d); r.pos = np; r.hops++; A.sfx('hop'); this.move(r, r.pos); this.note(r); };   // 开到线路尽头再按：只是开不动，不算错
        zoneButtons([{ big: d > 0 ? '+1' : '−1', label: t(d > 0 ? 'hop1' : 'hopBackL'), tip: d > 0 ? 'hop1' : 'hopBack1', icon: arc(17, '1 0'), cls: 'one', fn: step }], [
          ...undoTools(() => { if (r.done || r.busy || !r.hist.length) return; r.pos -= r.hist.pop(); r.hops--; A.sfx('tap'); this.move(r, r.pos); this.note(r); }, () => { if (r.done || r.busy) return; A.sfx('tap'); back(); }),
          { label: t('okBtn'), tip: 'okDone', icon: I_GO, cls: 'go', fn: () => {
            if (r.done || r.busy) return;
            if (r.pos === sp.b) return win();
            miss(r.pos); say('hopStepsNo'); if (r.tries >= 2) r.reveal = true;   // 错了两次：把该停的那一站的站牌立起来
            r.busy = true; later(() => { r.busy = false; back(); draw(); }, 650);
          } },
        ]);
        this.note(r); return;
      }
      const go = (d) => () => {
        if (r.done || r.busy) return;
        const np = r.pos + d; A.sfx(d === 10 ? 'hop10' : 'hop');
        if (np > r.spec.b) { r.busy = true; this.move(r, Math.min(np, (r.spec.max || 40) + 1)); miss(np); say('hopOver'); later(() => { r.busy = false; this.move(r, r.pos); }, 650); return; }
        r.hist.push(d); r.pos = np; r.hops++; this.move(r, r.pos); this.note(r);
        if (r.pos === r.spec.b) { r.busy = true; later(() => { if (!r.spec.far) return win(); r.busy = false; r.phase = 'ask'; r.t0 = performance.now(); ask('hopFarAsk'); choiceButtons(r.spec.opts, pickAns); draw(); }, 450); return; }   // 到站了，等车停稳再算答对：这中间再点大步小步、退回、重来都不算
        if (r.spec.fuel && r.hops >= r.spec.fuel) { r.busy = true; miss(r.pos); say('hopOut'); later(() => { r.busy = false; r.pos = r.spec.a; r.hops = 0; r.hist = []; this.move(r, r.pos); this.note(r); }, 900); }
      };
      const list = sp.onesOnly ? [] : [{ big: '+10', label: t('hop10'), tip: 'hop10', icon: arc(44, '1 0'), cls: 'one', fn: go(10) }];   // onesOnly：0 到 10 的线路，只有小步
      if (!r.spec.tensOnly) list.push({ big: '+1', label: t('hop1'), tip: 'hop1', icon: arc(17, '1 0'), cls: 'one', fn: go(1) });
      zoneButtons(list, undoTools(() => { if (r.done || r.busy || !r.hist.length) return; r.pos -= r.hist.pop(); r.hops--; A.sfx('tap'); this.move(r, r.pos); this.note(r); }, () => { if (r.done || r.busy) return; r.pos = r.spec.a; r.hops = 0; r.hist = []; A.sfx('tap'); this.move(r, r.pos); this.note(r); }));
      el.acts.insertAdjacentHTML('beforeend', '<div class="note side"></div>'); this.note(r);
    },
    note(r) { syncTools(r); const n = el.acts.querySelector('.note'); if (n) n.textContent = r.spec.fuel ? t('hopFuel', { k: r.spec.fuel - r.hops }) : ''; const g = $('#hoptally'); if (g) g.innerHTML = this.tally(r, 300, 0.6); const g2 = $('#hoparcs'); if (g2) g2.innerHTML = this.arcs(r); },
    // 0 到 10 的线路：开过的每一站，在号码下面画一道小弧
    arcs(r) { const sp = r.spec; let s = '', p = sp.a; for (const d of r.hist) { const x1 = this.X(p, sp.max), x2 = this.X(p + d, sp.max); s += `<path d="M${x1} 742Q${(x1 + x2) / 2} 806 ${x2} 742" fill="none" stroke="#2FB8D3" stroke-width="9" stroke-linecap="round"/>`; p += d; } return s; },
    // 凑成一百：走了几个小步、几个大步
    tally(r, y, z) { if (r.spec.max <= 20) return ''; const ones = r.hist.filter((d) => d === 1).length, tens = r.hist.length - ones; return r.hist.length ? cardAt(`+1 × ${ones}`, 560, y, z) + cardAt(`+10 × ${tens}`, 1000, y, z) : ''; },
    move(r, pos) { const g = $('#hoptrain'); if (!g) return; g.style.transform = `translate(${this.X(pos, r.spec.max)}px, 0px)`; $('#hopnum').textContent = Math.min(pos, r.spec.max || 40); },
    line(a, b, mood, max = 40) {
      const X = (n) => this.X(n, max), big = max > 40, small = max <= 20, fs = max <= 10 ? 50 : 36; let s = rail(640) + ground(664);   // 0 到 10、0 到 20 的线路：每一站都写号码
      for (let n = 0; n <= max; n++) {
        const ten = n % 10 === 0;
        // 到 100 的线上站太密，小站只画点，不写号码
        s += `<circle cx="${X(n)}" cy="646" r="${ten ? 17 : big ? (n % 5 ? 4.5 : 7) : small ? 13 : 9}" fill="#fff" stroke="${ten ? T.sign : T.rail}" stroke-width="${ten ? 7 : big ? 3 : small ? 6 : 4}"/>`;
        if (ten || !big) s += `<text x="${X(n)}" y="${small ? 722 : ten ? 790 : 706}" text-anchor="middle" font-family="${NUM}" font-size="${small ? (ten && max > 10 ? 44 : fs) : ten ? (big ? 50 : 58) : 21}" font-weight="800" fill="${ten || small ? T.ink : T.inkSoft}">${n}</text>`;
      }
      if (b != null) s += `<path d="M${X(b)} 630V356" stroke="${T.ink}" stroke-width="8" stroke-linecap="round"/>` + signBoard(X(b), 300, b, 0.62) + star(X(b), 196, 30);
      s += `<g id="hoptrain" style="transform:translate(${X(a)}px,0px);transition:transform .38s cubic-bezier(.3,1.4,.5,1)"><g transform="translate(0 ${640 - 772 * 0.2}) scale(0.2)">${engine(skin(), -246, mood)}</g><rect x="-52" y="398" width="104" height="76" rx="38" fill="${T.sign}" stroke="${T.sign}" stroke-width="6" opacity=".4" transform="translate(0 10)"/><rect x="-52" y="398" width="104" height="76" rx="38" fill="url(#gcard)" stroke="${T.sign}" stroke-width="6"/><text id="hopnum" x="0" y="454" text-anchor="middle" font-family="${NUM}" font-size="50" font-weight="800" fill="${T.sign}">${a}</text></g>`;
      return s;
    },
    draw(r) {
      const sp = r.spec, arcs = sp.max <= 20 ? `<g id="hoparcs">${this.arcs(r)}</g>` : '';
      if (sp.steps) { el.world.innerHTML = this.line(r.pos, r.reveal || r.done ? sp.b : null, r.mood, sp.max) + arcs + cardAt(`${sp.a} ${sp.op === '+' ? '+' : '−'} ${sp.k} = ${r.done ? sp.b : '?'}`, 800, 214, 0.8); return; }
      if (!sp.far) { el.world.innerHTML = this.line(r.pos, sp.b, r.mood, sp.max) + arcs; return; }
      // 凑成一百：走了几个小步、几个大步记在上面；到站以后线路往上挪，下面写出算式
      if (r.phase !== 'ask') { el.world.innerHTML = this.line(r.pos, sp.b, r.mood, sp.max) + arcs + `<g id="hoptally">${this.tally(r, 300, 0.6)}</g>`; return; }
      el.world.innerHTML = `<g transform="translate(0 -196)">${this.line(r.pos, null, r.mood, sp.max)}${arcs}</g>` + this.tally(r, 300, 0.5) + numCard(cardEq(`${sp.a} + ? = ${sp.b}`, r.done ? sp.ans : '?'), 694);
    },
  },
  compare: {
    intro: (sp) => [[sp.ask === 'more' ? 'cmpMore' : 'cmpLess']],
    start(r) { say(this.intro(r.spec)); el.acts.innerHTML = ''; },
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
      r.bad = k; miss(v); if (r.tries >= 2) r.reveal = true; say(r.tries >= 2 ? (r.spec.tiny ? 'wrong2s' : 'wrong2') : 'wrong1'); draw();
    },
  },
  board: {
    intro: (sp) => [[sp.fillAsk ? 'fillAsk' : 'board', { a: sp.a, b: sp.b }]],
    start(r) {
      const { a, b, twins, fillAsk } = r.spec;
      r.aboard = a; r.who = Array.from({ length: a }, (_, j) => j); r.items = []; let left = b;
      if (twins) { r.items.push({ n: 2, on: false }); left -= 2; }
      for (let k = 0; k < left; k++) r.items.push({ n: 1, on: false });
      r.cars = Math.ceil((a + b) / 10);
      if (fillAsk) { r.phase = 'fill'; const k = 10 - (a % 10); say(this.intro(r.spec)); choiceButtons(options(k, [a % 10, k + 1], 1, 9), (v, btn) => { if (v === k) { A.sfx('right'); r.phase = 'load'; r.t0 = performance.now(); el.acts.innerHTML = ''; ask('fillGo', { k, b }); draw(); } else { btn.classList.add('no'); btn.disabled = true; miss(v); say('wrong1'); } }); }
      else { r.phase = 'load'; say(this.intro(r.spec)); if (twins) later(() => toast(t('twins')), 400); el.acts.innerHTML = ''; }
    },
    draw(r) {
      const items = r.items.map((it, k) => ({ w: it.n === 2 ? 180 : 126, act: 'on', k, gone: it.on, svg: (cx) => it.n === 2 ? blob(cx - 34, WAIT_Y, 44, 3, { feet: true }) + blob(cx + 34, WAIT_Y, 44, 3, { feet: true }) : blob(cx, WAIT_Y, 52, r.spec.a + k + (r.spec.twins ? 1 : 0), { feet: true }) }));
      el.world.innerHTML = base() + placeTrain(r.aboard, { fitCars: r.cars, cars: Math.max(1, Math.ceil(r.aboard / 10)), labels: r.reveal, mood: r.mood, popFrom: r.popFrom, who: r.who, glow: r }) + (r.phase === 'ask' ? '' : waitingRow(items));
    },
    act(r, a, k) {
      if (r.phase !== 'load' || a !== 'on' || r.items[k].on) return;
      r.items[k].on = true; r.popFrom = r.aboard; r.aboard += r.items[k].n;
      if (r.items[k].n === 2) r.who.push(3, 3); else r.who.push(r.spec.a + k + (r.spec.twins ? 1 : 0));   // 和站台上画的是同一位
      if (r.aboard % 10 === 0 || (r.items[k].n === 2 && r.aboard % 10 === 1)) { A.sfx('ten'); toast(t('full', { n: Math.floor(r.aboard / 10) * 10 })); } else A.sfx('board');
      if (r.items.every((it) => it.on)) { r.phase = 'ask'; say('boardAsk'); choiceButtons(r.spec.opts, answer); }
      draw();
    },
  },
  alight: {
    intro: (sp) => [[sp.fromTen ? 'alightTen' : 'alight', { a: sp.a, b: sp.b }]],   // fromTen：从坐满的那一节下车（从十里减）
    start(r) { r.m = 0; r.phase = 'bell'; r.cars = Math.ceil(r.spec.a / 10); say(this.intro(r.spec)); this.ui(r); },
    ui(r) {
      if (r.phase !== 'bell') return;
      actionButtons([
        { label: t('bell'), tip: 'bell', cls: 'bell', fn: () => { if (r.m >= Math.min(9, r.spec.a)) return; r.m++; A.sfx('bell'); draw(); } },
        { label: t('callBack'), tip: 'callBack', cls: 'soft', fn: () => { if (r.m <= 0) return; r.m--; A.sfx('tap'); draw(); } },
        { label: t('close'), tip: 'doors', cls: 'go', fn: () => { if (r.m === r.spec.b) { r.phase = 'ask'; r.t0 = performance.now(); say('alightAsk'); choiceButtons(r.spec.opts, answer); draw(); } else { miss(); say(r.m === 0 ? 'alightNone' : 'alightWrong', { b: r.spec.b, m: r.m }); } } },
      ]);
    },
    draw(r) {
      let out = '';
      for (let k = 0; k < r.m; k++) out += `<g class="${k === r.m - 1 ? 'pop' : ''}">${blob(170 + k * 104, 742, 44, (r.spec.fromTen ? 10 : r.spec.a) - 1 - k, { feet: true })}</g>`;
      el.world.innerHTML = base() + placeTrain(r.spec.a - r.m, { fitCars: r.cars, cars: r.cars, labels: r.reveal && !r.spec.fromTen, mood: r.mood, fills: r.spec.fromTen ? [10 - r.m, r.spec.a - 10] : null }) + out;
    },
  },
  fact: {
    intro: (sp) => [[sp.op === '+' ? 'factAdd' : 'factSub', { a: sp.a, b: sp.b }]],
    start(r) { const { a, b, op, tip } = r.spec; r.cars = Math.ceil(Math.max(a, r.spec.ans) / 10); r.shown = a; say(this.intro(r.spec)); if (tip) later(() => toast(t('factTip')), 500); choiceButtons(r.spec.opts, answer); },
    draw(r) {
      const { a, b, op } = r.spec, n = r.done ? r.spec.ans : a;
      const card = `<g transform="translate(800 742)"><rect x="-330" y="-82" width="660" height="140" rx="60" fill="${T.frame}" stroke="${T.frame}" stroke-width="8" opacity=".4" transform="translate(0 10)"/><rect x="-330" y="-82" width="660" height="140" rx="60" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/><text x="0" y="24" text-anchor="middle" font-family="${NUM}" font-size="112" font-weight="800" fill="${T.sign}">${a} ${op === '+' ? '+' : '−'} ${b} = ${r.done ? r.spec.ans : '?'}</text></g>`;
      el.world.innerHTML = base() + placeTrain(n, { fitCars: r.cars, cars: Math.max(1, Math.ceil(Math.max(n, 1) / 10)), labels: r.reveal, mood: r.mood, popFrom: r.done && op === '+' ? a : 999 }) + card;
    },
  },
  three: {
    intro: (sp) => [[sp.g.length === 2 ? 'twoGroups' : 'three']],   // 两队：合起来一共几位
    start(r) { r.on = []; r.aboard = 0; r.phase = 'pair'; r.cars = Math.ceil(r.spec.ans / 10); say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      let s = '';
      const x0 = r.spec.g.length === 2 ? 560 : 400, dx = r.spec.g.length === 2 ? 480 : 400;
      r.spec.g.forEach((n, k) => { if (!r.on.includes(k)) s += `<g class="tap" data-act="grp" data-k="${k}"><g class="bob" style="animation-delay:${k * 0.2}s">${group(x0 + k * dx, 800, n, k * 10 + 3, true)}</g>${hit(x0 - 140 + k * dx, 680, 280, 250)}</g>`; });
      const who = r.on.flatMap((k) => Array.from({ length: r.spec.g[k] }, (_, j) => k * 10 + 3 + j));
      el.world.innerHTML = base() + placeTrain(r.aboard, { fitCars: r.cars, cars: Math.max(1, Math.ceil(r.aboard / 10)), labels: r.reveal, mood: r.mood, popFrom: r.popFrom, who, glow: r }) + (r.phase === 'ask' ? '' : s);
    },
    act(r, a, k) {
      if (a !== 'grp' || r.phase === 'ask' || r.on.includes(k)) return;
      r.on.push(k); r.popFrom = r.aboard; r.aboard += r.spec.g[k]; A.sfx('board');
      const all = r.spec.g.length;
      if (r.on.length === all) { r.phase = 'ask'; r.t0 = performance.now(); say(all === 2 ? 'boardAsk' : 'threeAsk'); choiceButtons(r.spec.opts, answer); }
      else if (all === 3 && r.on.length === 2) {
        if (r.aboard % 10 === 0) { A.sfx('ten'); toast(t('threeTen')); S.stars++; refreshTop(); ask('threeLast'); }
        else { r.tries++; ask('threeNo'); }
      }
      draw();
    },
  },
  /* 选隧道：算式在上面，三条隧道各挂一个数，把车开进答案那条 */
  tunnel: {
    intro: (sp) => [sp.sayk, ['tunnelGo']],
    start(r) { r.out = []; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      let s = ground(600) + (r.spec.pic ? picSvg(r.spec, 800, 372) : numCard(cardEq(r.spec.card, r.done ? lab(r, r.spec.ans) : '?'), r.spec.pre ? 424 : 400)) + (r.spec.pre ? cardAt(r.spec.pre, 800, 300, 0.56) : ''), front = '';   // pre：上面一张小牌子，写着已经知道的那一道
      r.spec.opts.forEach((v, k) => {
        const x = 290 + k * 510, shut = r.out.includes(k), hintOn = r.reveal && v === r.spec.ans && !r.done;
        s += `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="tun" data-k="${k}"><path d="M${x - 200} 960V770A200 200 0 0 1 ${x + 200} 770V960z" fill="${T.frame}"/><path d="M${x - 160} 960V772A160 160 0 0 1 ${x + 160} 772V960z" fill="${T.dark}" stroke="${T.dim}" stroke-width="8"/><ellipse cx="${x}" cy="960" rx="150" ry="70" fill="${T.led}" opacity=".16"/><path d="M${x - 78} 960L${x - 34} 820M${x + 78} 960L${x + 34} 820" stroke="${T.rail}" stroke-width="8" stroke-linecap="round" opacity=".6"/><path d="M${x - 180} 800V770A180 180 0 0 1 ${x - 96} 618" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".28"/>`;
        if (shut) s += `<path d="M${x - 120} 790L${x + 120} 930M${x + 120} 790L${x - 120} 930" stroke="#FF8FB8" stroke-width="26" stroke-linecap="round"/>`;
        const sw = r.spec.wide ? 190 : 105;   // 写钱数的牌子宽一些
        s += `<rect x="${x - sw}" y="${560}" width="${sw * 2}" height="136" rx="46" fill="${hintOn ? '#FFC233' : T.frame}" stroke="${hintOn ? '#FFC233' : T.frame}" stroke-width="${hintOn ? 16 : 8}" opacity=".4" transform="translate(0 10)"/><rect x="${x - sw}" y="${560}" width="${sw * 2}" height="136" rx="46" fill="url(#gcard)" stroke="${hintOn ? '#FFC233' : T.frame}" stroke-width="${hintOn ? 16 : 8}"/><text x="${x}" y="${664 - (104 - labSize(lab(r, v), 104, sw * 2 - 34)) * 0.34}" text-anchor="middle" font-family="${NUM}" font-size="${labSize(lab(r, v), 104, sw * 2 - 34)}" font-weight="800" fill="${shut ? '#5F67A3' : T.sign}">${lab(r, v)}</text>${hit(x - 215, 545, 430, 420)}</g>`;
        if (r.done && v === r.spec.ans) front = `<g class="trainwrap"><g class="pop"><g transform="translate(${x - 92} ${952 - 772 * 0.37}) scale(0.37)">${engine(skin(), 0, 'happy')}</g></g></g>`;
      });
      el.world.innerHTML = s + rail(944) + front;
    },
    act(r, a, k) { if (r.done || a !== 'tun' || r.out.includes(k)) return; const v = r.spec.opts[k]; if (v === r.spec.ans) return win(); r.out.push(k); r.bad = k; oops(r, v); draw(); },
  },
  /* 点星星：几颗带数的星在天上晃，点答案那一颗 */
  fish: {
    intro: (sp) => ((sp.card || sp.pic) && !sp.face ? [sp.sayk, ['fishGo']] : [sp.sayk]),
    start(r) { r.out = []; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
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
      el.world.innerHTML = (r.spec.face ? ground(700) : '') + s + (r.spec.pic ? picSvg(r.spec, 800, r.spec.face ? 836 : 800) : r.spec.card ? numCard(cardEq(r.spec.card, r.done ? r.spec.ans : '?'), 830) : '');
    },
    act(r, a, k) { if (r.done || a !== 'fish' || r.out.includes(k)) return; const v = r.spec.opts[k]; if (v === r.spec.ans) return win(); r.out.push(k); oops(r, v); draw(); },
  },
  /* 几组一样多：一节一节点着数，再说一共多少 */
  eq: {
    intro: (sp) => [['eqTell', sp], [sp.direct ? 'eqAsk' : 'eqTap']],
    start(r) { const sp = r.spec; r.on = []; r.phase = sp.direct ? 'ask' : 'count'; say(this.intro(r.spec)); if (sp.direct) choiceButtons(sp.opts, pickAns); else el.acts.innerHTML = ''; },
    draw(r) {
      const { g, k, ans, mul } = r.spec, w = boxW(k) + 34, x0 = 800 - (g - 1) * w / 2, all = r.done || r.reveal, shown = all ? g : r.on.length, f = Math.min(1, 1480 / (g * w));
      let s = base(), cars = '';
      for (let i = 0; i < g; i++) {
        const on = all || r.on.includes(i), num = !on ? null : all ? (i + 1) * k : (r.on.indexOf(i) + 1) * k;
        cars += `<g class="tap" data-act="box" data-k="${i}"><g ${on || r.phase !== 'count' ? '' : `class="bob" style="animation-delay:${i * 0.12}s"`}>${box(x0 + i * w, k, k, i * 10, { hi: on && !r.done, num })}</g>${hit(x0 + i * w - w / 2, 430, w, 190)}</g>`;
      }
      s += f < 1 ? `<g transform="translate(800 600) scale(${f.toFixed(3)}) translate(-800 -600)">${cars}</g>` : cars;   // 一排放不下（六节十个座的车）就整排缩一点
      // 第二册：数完了，几个几写成乘法（3 × 5）；直接问的题一上来就是乘法算式
      const sum = Array(shown).fill(k).join(' + '), whole = mul && (shown === g || r.phase === 'ask') ? `${g} × ${k}` : sum;
      s += numCard(r.done ? whole + ' = ' + ans : shown === g || (mul && r.phase === 'ask') ? whole + ' = ?' : shown ? sum : '?', 328);
      el.world.innerHTML = s;
    },
    act(r, a, i) {
      if (a !== 'box' || r.phase !== 'count' || r.on.includes(i)) return; r.on.push(i);
      if (r.on.length === r.spec.g) { A.sfx('ten'); r.phase = 'ask'; r.t0 = performance.now(); say(r.spec.mul ? [['mulSay', r.spec], ['eqAsk']] : 'eqAsk'); choiceButtons(r.spec.opts, pickAns); } else A.sfx('board');
      draw();
    },
  },
  /* 平分：乘客一位一位上车，每节车要一样多 */
  share: {
    // r.seat：每节车上坐的是站台上的哪几位
    intro: (sp) => [['shareTell', sp], [sp.direct ? 'shareAsk' : 'shareTap']],
    start(r) { const sp = r.spec; r.cars = Array(sp.g).fill(0); r.seat = Array.from({ length: sp.g }, () => []); r.left = sp.n; r.phase = sp.direct ? 'ask' : 'deal'; r.hist = []; say(this.intro(r.spec)); if (sp.direct) choiceButtons(sp.opts, pickAns); else this.ui(r); },
    ui(r) {
      if (r.phase !== 'deal') return;
      const back = (all) => () => { if (r.phase !== 'deal') return; do { const h = r.hist.pop(); if (!h) break; r.cars[h.i] -= h.d; r.left += h.d; if (h.d > 0) r.seat[h.i].pop(); else r.seat[h.i].push(h.id); } while (all); r.uneven = false; A.sfx('tap'); draw(); };
      zoneButtons([], undoTools(back(false), back(true))); syncTools(r);
    },
    draw(r) {
      const { g, n, ans } = r.spec, w = 300, x0 = 800 - (g - 1) * w / 2, show = r.done || (r.spec.direct && r.reveal), low = Math.min(...r.cars);
      let s = high();
      // 分过的，车上坐的就是分上去的那几位；没动手分（直接问的题），就照站台上的顺序一节一节坐
      for (let i = 0; i < g; i++) { const c = show ? ans : r.cars[i], who = r.seat[i].length === c ? r.seat[i] : Array.from({ length: c }, (_, j) => i * ans + j); s += `<g class="tap ${r.uneven && c > low ? 'shake' : ''}" data-act="car" data-k="${i}">${box(x0 + i * w, 10, c, i * 10, { rail: 470, bad: r.uneven && c > low, hi: show && !r.done, num: show ? c : null, who })}${hit(x0 + i * w - 146, 300, 292, 190)}</g>`; }
      // 第二册：分好了写成除法（12 ÷ 3）。直接问的题，牌子放左边，等车的乘客挪到右边
      const dir = r.spec.direct, eqn = `${n} ÷ ${g} = ${r.done ? ans : '?'}`;
      if (!show) s += r.spec.sign && dir ? `<g transform="translate(380 0)">${crowd(n, 590, 0)}</g>` : crowd(n, 590, new Set(r.seat.flat()));
      if (r.spec.sign && (dir || r.phase === 'ask' || r.done)) s += dir ? cardAt(eqn, 420, 616, 0.8) : numCard(eqn, 650);
      el.world.innerHTML = s; if (r.phase === 'deal') syncTools(r);
    },
    act(r, a, i) {
      if (a !== 'car' || r.phase !== 'deal') return;
      if (r.left > 0) { if (r.cars[i] >= 10) return; const on = new Set(r.seat.flat()); let id = 0; while (on.has(id)) id++; r.seat[i].push(id); r.cars[i]++; r.left--; r.hist.push({ i, d: 1, id }); A.sfx('board'); }   // 上车的是站台上排在最前面的那一位
      else { if (!r.cars[i]) return; const id = r.seat[i].pop(); r.cars[i]--; r.left++; r.hist.push({ i, d: -1, id }); A.sfx('tap'); }
      r.uneven = false;
      if (r.left === 0) {
        if (r.cars.every((c) => c === r.cars[0])) { r.phase = 'ask'; r.t0 = performance.now(); A.sfx('ten'); say(r.spec.sign ? [['divSay', { n: r.spec.n, d: r.spec.g }], ['shareAsk']] : 'shareAsk'); choiceButtons(r.spec.opts, pickAns); }
        else { r.uneven = true; A.sfx('wrong'); say('shareNo'); }
      }
      draw();
    },
  },
  /* 分组：每节小车坐一样多的人，叫车来把乘客接走，再数用了几节 */
  grp: {
    intro: (sp) => [['grpTell', sp], [sp.direct ? 'grpAsk' : 'grpTap']],
    start(r) { const sp = r.spec; r.cars = 0; r.phase = sp.direct ? 'ask' : 'call'; say(this.intro(r.spec)); if (sp.direct) choiceButtons(sp.opts, pickAns); else K.grp.ui(r); },
    ui(r) { el.acts.innerHTML = `<button class="act go" id="b-call" data-tip="call"><span>${t('grpCall')}</span></button>`; $('#b-call').onclick = () => K.grp.call(r); },
    call(r) { if (r.phase !== 'call' || r.done) return; r.cars++; A.sfx('board'); if (r.cars === r.spec.ans) { r.phase = 'ask'; r.t0 = performance.now(); say(r.spec.sign ? [['divSay', { n: r.spec.n, d: r.spec.k }], ['grpAsk']] : 'grpAsk'); choiceButtons(r.spec.opts, pickAns); } draw(); },
    draw(r) {
      const { n, k, ans } = r.spec, cars = r.done || (r.spec.direct && r.reveal) ? ans : r.cars, w = boxW(k) + 30, x0 = 800 - (Math.max(cars, 1) - 1) * w / 2;
      let s = high(), row = '';
      for (let i = 0; i < cars; i++) row += `<g class="${i === cars - 1 && !r.done && r.phase === 'call' ? 'pop' : ''}">${box(x0 + i * w, k, k, i * k, { rail: 470, hi: r.done || r.reveal })}</g>`;
      if (!cars) row += `<g opacity=".6">${box(800, k, 0, 0, { rail: 470 })}</g>`;
      const f = Math.min(1, 1480 / (ans * w));   // 要的车多（十节两个座的），整排缩一点；照最后的节数缩，叫车的时候大小不变
      s += f < 1 ? `<g transform="translate(800 470) scale(${f.toFixed(3)}) translate(-800 -470)">${row}</g>` : row;
      // 第二册：接完了写成除法（12 ÷ 3）。直接问的题，牌子放左边，等车的乘客挪到右边
      const dir = r.spec.direct && r.spec.sign, eqn = `${n} ÷ ${k} = ${r.done ? ans : '?'}`;
      if (r.spec.sign && (dir || r.phase === 'ask' || r.done)) s += dir ? cardAt(eqn, 420, 668, 0.8) : numCard(eqn, 650);
      el.world.innerHTML = s + (dir ? `<g transform="translate(380 0)">${crowd(n, 590, cars * k)}</g>` : crowd(n, 590, cars * k));
    },
  },
  /* 挑图形：哪一个切得一样大，哪一个涂了一半 */
  figs: {
    intro: (sp) => [[sp.ask]],
    start(r) { r.out = []; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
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
    intro: (sp) => (sp.tell ? [[sp.tell], [sp.ask]] : [[sp.ask]]),
    start(r) { r.on = []; const sp = r.spec; say(this.intro(r.spec)); K.paint.ui(r); },
    ui(r) { el.acts.innerHTML = `<button class="act go" id="b-ok" data-tip="ok"><span>${t('okBtn')}</span></button>`; $('#b-ok').onclick = () => K.paint.check(r); },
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
    intro: (sp) => [[sp.ask]],
    start(r) { say(this.intro(r.spec)); choiceButtons(r.spec.opts, pickAns); },
    draw(r) {
      const sp = r.spec, ps = parts(sp.shape, sp.cut), off = apart(sp.cut), gap = r.done ? 0 : 22;
      let s = ground(700) + `<g transform="translate(520 440) scale(1.45)">` + ps.map((d, i) => `<path d="${d}" transform="translate(${off[i][0] * gap} ${off[i][1] * gap})" fill="${BLOB[(i * 2 + 1) % 5]}" stroke="${T.frame}" stroke-width="6" stroke-linejoin="round"/>`).join('') + `</g>`;
      s += `<path d="M770 440h150m-44 -44l44 44l-44 44" fill="none" stroke="${T.ink}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(1120 440) scale(1.45)">${outline(sp.shape, BLOB[1], r.done)}</g>`;
      el.world.innerHTML = s;
    },
  },
  /* 挪尺子：尺子歪了，挪到 0 对准彩带的左头，再读彩带有几厘米 */
  ruler: {
    intro: () => [['rulerTell']],
    start(r) { r.off = r.spec.off; r.hist = []; r.phase = 'move'; say(this.intro(r.spec)); this.ui(r); },
    ui(r) {
      if (r.phase !== 'move') return;
      const go = (d) => () => { if (r.done) return; const o = r.off + d; if (o < -4 || o > 3) { A.sfx('wrong'); return; } r.hist.push(r.off); r.off = o; A.sfx('board'); draw(); };
      zoneButtons([{ big: '◀', label: t('rulerL'), tip: 'rulerL', cls: 'one', fn: go(-1) }, { big: '▶', label: t('rulerR'), tip: 'rulerR', cls: 'one', fn: go(1) }], [
        ...undoTools(() => { if (r.done || !r.hist.length) return; r.off = r.hist.pop(); A.sfx('tap'); draw(); }, () => { if (r.done) return; r.off = r.spec.off; r.hist = []; A.sfx('tap'); draw(); }),
        { label: t('okBtn'), tip: 'okDone', icon: I_GO, cls: 'go', fn: () => {
          if (r.done) return;
          if (r.off === 0) { A.sfx('right'); return this.toAsk(r); }
          miss(r.spec.len - r.off); if (r.tries >= 2) r.reveal = true;
          // 错到第三次，替孩子对好，直接问有几厘米
          if (r.tries >= 3) { r.off = 0; return this.toAsk(r, true); }
          say('rulerNo'); draw();
        } },
      ]);
      syncTools(r);
    },
    toAsk(r, helped) { r.phase = 'ask'; r.t0 = performance.now(); say(helped ? [['rulerHelp'], ['rulerAsk']] : 'rulerAsk'); choiceButtons(r.spec.opts, pickAns); draw(); },
    draw(r) {
      const U = 60, RX = 350, y = 300, len = r.spec.len, ok = r.phase === 'ask' || r.done, hint = r.reveal && !ok;
      // 彩带左头有一条虚线；对好以后右头也画一条，指着尺子上的数
      el.world.innerHTML = ground(560) + ribbon(RX, y, len * U, 0) + rulerSvg(RX + r.off * U, y + 48, U, 15, ok && r.reveal ? len : hint ? 0 : null)
        + `<path d="M${RX} ${y - 62}V${y + 150}${ok ? `M${RX + len * U} ${y - 62}V${y + 150}` : ''}" stroke="${hint ? '#FF5AAB' : '#232A7A'}" stroke-width="${hint ? 7 : 5}" stroke-dasharray="12 12" stroke-linecap="round" opacity=".8"/>`
        + [0, 1, 2].map((k) => `<g class="bob" style="animation-delay:${k * 0.2}s">${blob(1250 + k * 92, 556, 40, k + 2, { feet: true, mood: r.mood })}</g>`).join('');
      if (r.phase === 'move') syncTools(r);
    },
  },
  /* 选单位：一样东西配一个数，厘米还是米、克还是千克 */
  sense: {
    intro: (sp) => [['sense_' + sp.it]],
    start(r) { r.out = []; say(this.intro(r.spec)); this.ui(r); },
    ui(r) {
      const sp = r.spec;
      choiceButtons(sp.us.map((_, k) => k), (k, btn) => {
        if (r.done) return; if (sp.us[k] === sp.u) return win();
        btn.classList.add('no'); btn.disabled = true; r.out.push(k); miss(sp.us[k]); r.reveal = true; say('senseIs_' + sp.u);
        el.acts.querySelectorAll('button').forEach((b) => { if (sp.us[+b.dataset.v] === sp.u) b.classList.add('hint'); }); draw();
      }, (k) => uw(sp.us[k]));
      el.acts.querySelectorAll('button').forEach((b) => { if (r.out.includes(+b.dataset.v)) { b.classList.add('no'); b.disabled = true; } else if (r.reveal && sp.us[+b.dataset.v] === sp.u) b.classList.add('hint'); });
    },
    draw(r) {
      const sp = r.spec;
      // 比 1 升多还是少：旁边摆一个 1 升的量杯比着看。上午还是下午：答对了把“上午 7:30”写全
      if (sp.cap) el.world.innerHTML = ground(560) + thing(sp.it, 600, 380) + beakerSvg(1010, 470, true, 1.7) + txt(1010, 250, '1 ' + uw('L'), 60) + numCard(r.done ? uw(sp.u) : '?', 660);
      else el.world.innerHTML = ground(560) + thing(sp.it, 800, 380) + numCard(sp.full != null ? (r.done ? apText(S.lang, sp.full) : sp.num + ' ?') : sp.num + ' ' + (r.done ? uw(sp.u) : '?'), 660);
    },
  },
  /* 往秤上加：加到牌子上写的那么重 */
  scale: {
    intro: () => [['fillTell']],
    start(r) { r.cur = 0; r.hist = []; r.phase = 'move'; say(this.intro(r.spec)); this.ui(r); },
    ui(r) {
      if (r.phase !== 'move') return; const sp = r.spec;
      const go = (d) => () => { if (r.done) return; if (r.cur + d >= sp.max) { A.sfx('wrong'); if (r.cur > sp.v) say('sandMore'); return; } r.hist.push(r.cur); r.cur += d; A.sfx('board'); draw(); };
      zoneButtons(sp.adds.map((d) => ({ big: '+' + d, label: uw(sp.u), tip: 'add' + d + sp.u, cls: 'one', fn: go(d) })), [
        ...undoTools(() => { if (r.done || !r.hist.length) return; r.cur = r.hist.pop(); A.sfx('tap'); draw(); }, () => { if (r.done) return; r.cur = 0; r.hist = []; A.sfx('tap'); draw(); }),
        { label: t('okBtn'), tip: 'okDone', icon: I_GO, cls: 'go', fn: () => {
          if (r.done) return;
          if (r.cur === sp.v) return win();
          miss(r.cur); if (r.tries >= 2) r.reveal = true;
          // 错到第三次，替孩子加好，改成问秤上有多重，免得卡在这里
          if (r.tries >= 3) { r.cur = sp.v; r.phase = 'ask'; r.t0 = performance.now(); say([['fillHelp'], [sp.u === 'g' ? 'scaleG' : 'scaleKg']]); choiceButtons(sp.opts, pickAns); draw(); return; }
          say(r.cur < sp.v ? 'sandLess' : 'sandMore'); draw();
        } },
      ]);
      syncTools(r);
    },
    draw(r) {
      const sp = r.spec;
      el.world.innerHTML = station(600) + scaleSvg(520, 376, { ...sp, v: r.cur, sand: r.cur / sp.max }, 1.3, { hint: r.reveal && r.phase === 'move' && !r.done ? sp.v : null })
        + `<rect x="1120" y="470" width="20" height="130" fill="${T.frame}"/>` + board(1130, 380, sp.v + ' ' + uw(sp.u), 1.02)
        + [0, 1].map((k) => `<g class="bob" style="animation-delay:${k * 0.2}s">${blob(1330 + k * 92, 596, 40, k + 3, { feet: true, mood: r.mood })}</g>`).join('');
      if (r.phase === 'move') syncTools(r);
    },
  },
  /* 天平：左边一个包裹，往右边放砝码，放到两边一样平，再算包裹有多重 */
  bal: {
    intro: () => [['balTell']],
    start(r) { r.on = []; r.hist = r.on; r.phase = 'move'; say(this.intro(r.spec)); this.ui(r); },
    sum: (r) => r.on.reduce((a, b) => a + b, 0),
    ui(r) {
      if (r.phase !== 'move') return; const sp = r.spec;
      const put = (w) => () => { if (r.done) return; if (this.sum(r) > sp.v) { A.sfx('wrong'); say('balMore'); return; } if (r.on.length >= 12) { A.sfx('wrong'); say('balBig'); return; } r.on.push(w); r.pop = r.on.length - 1; A.sfx('board'); draw(); };
      zoneButtons(sp.ws.map((w) => ({ big: '+' + w, label: uw(sp.u), tip: 'w' + w + sp.u, cls: 'one', fn: put(w) })), [
        ...undoTools(() => { if (r.done || !r.on.length) return; r.on.pop(); r.pop = -1; A.sfx('tap'); draw(); }, () => { if (r.done) return; r.on.length = 0; r.pop = -1; A.sfx('tap'); draw(); }),
        { label: t('okBtn'), tip: 'okDone', icon: I_GO, cls: 'go', fn: () => {
          if (r.done) return; const sum = this.sum(r);
          if (sum === sp.v) { A.sfx('right'); return this.toAsk(r); }
          miss(sum); if (r.tries >= 2) r.reveal = true;
          // 错到第三次，替孩子放好（先放大的），直接问包裹有多重
          if (r.tries >= 3) { r.on.length = 0; let left = sp.v; for (const w of sp.ws) while (left >= w) { r.on.push(w); left -= w; } r.pop = -1; return this.toAsk(r, true); }
          say(sum < sp.v ? 'balLess' : 'balMore'); draw();
        } },
      ]);
      syncTools(r);
    },
    toAsk(r, helped) { const q = r.spec.u === 'g' ? 'balG' : 'balKg'; r.phase = 'ask'; r.pop = -1; r.t0 = performance.now(); say(helped ? [['balHelp'], [q]] : q); choiceButtons(r.spec.opts, pickAns); draw(); },
    draw(r) {
      const sp = r.spec, sum = this.sum(r), th = sum === sp.v ? 0 : Math.sign(sum - sp.v) * Math.max(3, Math.min(9, Math.abs(sum - sp.v) / sp.v * 25)), b = balance(800, 290, 400, th, 440, 180, 640);
      let s = ground(640) + b.svg + parcel(b.L[0], b.L[1], sp.ci, 1.35);
      r.on.forEach((v, i) => { const row = Math.floor(i / 6), k = Math.min(6, r.on.length - row * 6); s += weightSvg(b.R[0] + ((i % 6) - (k - 1) / 2) * 70, b.R[1] - row * 72, v, rankOf(sp.u, v), r.pop === i); });
      el.world.innerHTML = s; if (r.phase === 'move') syncTools(r);
    },
  },
  /* 比轻重：看天平哪边低，点重的（轻的）那个包裹；两架天平的时候要连起来想 */
  heavy: {
    intro: (sp) => (sp.pairs.length === 1 ? [['heavyTell'], [sp.most ? 'heavyTap' : 'lightTap']] : [[sp.most ? 'heaviest' : 'lightest']]),
    start(r) { r.out = []; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      const sp = r.spec, one = sp.pairs.length === 1; let s = ground(640);
      sp.pairs.forEach(([a, c], i) => {
        const b = balance(one ? 800 : 420 + i * 760, one ? 300 : 320, one ? 300 : 230, sp.w[c] > sp.w[a] ? 9 : -9, one ? 250 : 210, 170, 640);
        s += b.svg + [[a, b.L], [c, b.R]].map(([k, at]) => `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="hv" data-k="${k}">${parcel(at[0], at[1], sp.cs[k], one ? 1.5 : 1.25, { dim: r.out.includes(k), hi: (r.reveal || r.done) && k === sp.key })}${hit(at[0] - 105, at[1] - 195, 210, 215)}</g>`).join('');
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || a !== 'hv' || twice(r, k)) return; if (k === r.spec.key) return win(); if (r.out.includes(k)) return;
      r.out.push(k); r.bad = k; miss(k + 1); if (r.tries >= 2) { r.reveal = true; say('seeAns'); } else say('think'); draw();
    },
  },
  /* 自己按答案：最难的一档不给选项，用数字键把答案按出来 */
  pad: {
    intro: (sp) => [sp.sayk, ['padGo']],
    start(r) { r.val = ''; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      const shown = r.done ? r.spec.ans : r.val || '?';
      let s = ground(470) + (r.spec.pic ? `<g transform="translate(590 334) scale(${r.spec.pic.t === 'purse' ? Math.min(1, 1040 / (150 + 190 * r.spec.pic.items.length)).toFixed(3) : 0.86})">${picSvg(r.spec, 0, 0)}</g>` + `<g transform="translate(1362 334)"><rect x="-150" y="-82" width="300" height="140" rx="60" fill="${T.frame}" opacity=".4" transform="translate(0 10)"/><rect x="-150" y="-82" width="300" height="140" rx="60" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/><text y="22" text-anchor="middle" font-family="${NUM}" font-size="${labSize(lab(r, shown), 104, 250)}" font-weight="800" fill="#232A7A">${shown === '?' ? '?' : lab(r, shown)}</text></g>` : numCard(cardEq(r.spec.card, shown), 334));
      if (r.reveal && !r.done) s += r.spec.pic ? `<g class="pop"><rect x="1210" y="420" width="260" height="110" rx="50" fill="#FFC233"/><text x="1340" y="${502 - (84 - labSize(lab(r, r.spec.ans), 84, 220)) * 0.34}" text-anchor="middle" font-family="${NUM}" font-size="${labSize(lab(r, r.spec.ans), 84, 220)}" font-weight="800" fill="#232A7A">${lab(r, r.spec.ans)}</text></g>` : `<g class="pop"><rect x="1270" y="252" width="200" height="140" rx="60" fill="#FFC233"/><text x="1370" y="358" text-anchor="middle" font-family="${NUM}" font-size="100" font-weight="800" fill="#232A7A">${r.spec.ans}</text></g>`;
      const key = (x, y, w, label, k, fill, ink) => `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="key" data-k="${k}"><rect x="${x}" y="${y + 12}" width="${w}" height="150" rx="46" fill="${T.frame}" opacity=".35"/><rect x="${x}" y="${y}" width="${w}" height="150" rx="46" fill="${fill}" stroke="${T.edge}" stroke-width="5"/><text x="${x + w / 2}" y="${y + 108}" text-anchor="middle" font-family="${NUM}" font-size="96" font-weight="800" fill="${ink}">${label}</text>${hit(x - 8, y - 8, w + 16, 176)}</g>`;
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].forEach((d, i) => { s += key(250 + (i % 5) * 180, 560 + Math.floor(i / 5) * 190, 160, d, d, '#fff', '#232A7A'); });
      s += key(1170, 560, 200, '←', -1, '#EEF0FF', '#232A7A') + (r.done ? '' : key(1170, 750, 200, '✓', -2, r.val ? '#2FD3B0' : '#E4E7F5', r.val ? '#141A5C' : '#5A629F'));
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || a !== 'key') return; A.sfx('tap');
      if (k === -1) r.val = r.val.slice(0, -1);
      else if (k === -2) { if (!r.val) return; const v = +r.val; if (v === r.spec.ans) return win(); r.val = ''; r.bad = -2; oops(r, v); }
      else if (r.val.length < (r.spec.wide ? 3 : 2)) r.val = (r.val === '0' ? '' : r.val) + k;
      draw();
    },
  },
  /* 修铁轨：一串数缺了一块，从三块木板里挑对的补上 */
  fix: {
    intro: (sp) => [['fixTell'], ['fixAsk']],
    start(r) { r.out = []; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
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
    intro: (sp) => [['clkSet']],
    start(r) { r.now = r.spec.start; r.hist = []; r.phase = 'move'; say(this.intro(r.spec)); this.ui(r); },
    ui(r) {
      if (r.phase !== 'move') return;
      const go = (d) => () => { if (r.done) return; r.hist.push(r.now); r.now = ((r.now + d - 60) % 720) + 60; A.sfx(d === 60 ? 'ten' : 'board'); draw(); };
      const list = [{ big: '+1', label: t('clkHour'), tip: 'clk60', fn: go(60) }];
      if (r.spec.type !== 'hour') list.push({ big: '+30', label: t('clkMin'), tip: 'clk30', fn: go(30) });
      if (r.spec.type === 'five') list.push({ big: '+5', label: t('clkMin'), tip: 'clk5', fn: go(5) });
      zoneButtons(list, [...undoTools(() => { if (r.done || !r.hist.length) return; r.now = r.hist.pop(); A.sfx('tap'); draw(); }, () => { if (r.done) return; r.now = r.spec.start; r.hist = []; A.sfx('tap'); draw(); }), { label: t('depart'), tip: 'depart', icon: I_GO, cls: 'go', fn: () => {
        if (r.done) return;
        if (r.now === r.spec.ans) return win();
        miss(fmt(r.now, 'time')); if (r.tries >= 2) r.reveal = true;
        // 错到第三次，替孩子拨好，改成问钟上是几点，免得卡在这里
        if (r.tries >= 3) { r.now = r.spec.ans; r.phase = 'ask'; r.t0 = performance.now(); say([['clkHelp'], ['clkAsk']]); choiceButtons(r.spec.opts, pickAns, (v) => fmt(v, 'time')); draw(); return; }
        say('clkNo'); draw();
      } }]);
      syncTools(r);
    },
    draw(r) {
      const cx = 500, cy = 392, rr = 186, a = r.spec.ans;
      // 答错两次以后，在钟的边上点出两根针该指的地方：深蓝的点给短针，粉红的点给长针
      const dot = (deg, c) => { const q = (deg - 90) * Math.PI / 180; return `<circle class="tw" cx="${(cx + Math.cos(q) * rr * 1.08).toFixed(1)}" cy="${(cy + Math.sin(q) * rr * 1.08).toFixed(1)}" r="17" fill="${c}" stroke="#fff" stroke-width="5"/>`; };
      const tip = r.reveal && r.phase === 'move' && !r.done ? dot(((a / 60) % 12) * 30, '#232A7A') + dot((a % 60) * 6, '#FF5AAB') : '';
      const ok = r.done || r.phase === 'ask';
      el.world.innerHTML = station(600) + `<rect x="${cx - 16}" y="${cy + rr - 6}" width="32" height="${600 - cy - rr + 6}" fill="${T.frame}"/><rect x="${cx - 60}" y="586" width="120" height="16" rx="8" fill="${T.frame}"/>` + clock(cx, cy, rr, r.now, { hint: ok }) + tip
        + `<rect x="1120" y="470" width="20" height="130" fill="${T.frame}"/>` + board(1130, 380, r.spec.to && r.phase === 'move' ? toText(S.lang, a) : timeText(S.lang, a, r.spec.words && r.phase === 'move'), 1.02)
        + [0, 1, 2].map((k) => `<g class="bob" style="animation-delay:${k * 0.2}s">${blob(1290 + k * 92, 596, 40, k + 3, { feet: true, mood: r.mood })}</g>`).join('');
      if (r.phase === 'move') syncTools(r);
    },
  },
  /* 付钱：看价钱，点钱包里的钱放到台子上，放得不多也不少再按付钱 */
  pay: {
    intro: (sp) => [[sp.top ? 'topSet_' + sp.unit : sp.chg ? 'chgSet' : sp.tags ? 'pay2Set' : 'paySet']],
    base: (sp) => (sp.laid || []).reduce((x, y) => x + y, 0),   // 台子上本来就有的钱
    goal: (sp) => (sp.top ? sp.goal : sp.ans),
    start(r) { r.put = []; r.phase = 'move'; say(this.intro(r.spec)); this.ui(r); },
    ui(r) {
      if (r.phase !== 'move') return;
      actionButtons([
        { label: t('payBack'), tip: 'payBack', cls: 'soft', fn: () => { if (r.done || !r.put.length) return; r.put.pop(); r.pop = -1; A.sfx('tap'); draw(); } },
        { label: t(r.spec.top || r.spec.chg ? 'okBtn' : 'payGo'), tip: 'payGo', cls: 'go', fn: () => {
          if (r.done) return; const sp = r.spec, goal = K.pay.goal(sp), sum = K.pay.base(sp) + r.put.reduce((x, y) => x + y, 0);
          if (sum === goal) return win();
          miss(fmt(sum, sp.unit)); if (r.tries >= 2) r.reveal = true;
          // 错到第三次，替孩子放好，改成问一共放了多少钱（凑整的问后来添了多少，找钱的问一共找了多少）
          if (r.tries >= 3) { r.put = breakup(sp.ans, sp.den); r.pop = -1; r.phase = 'ask'; r.t0 = performance.now(); say([['payHelp'], [sp.top ? 'topAsk' : sp.chg ? 'chgAsk' : 'payAsk']]); choiceButtons(sp.opts, pickAns, (v) => fmt(v, sp.unit)); draw(); return; }
          say(sum < goal ? 'payLess' : 'payMore'); draw();
        } },
      ]);
    },
    draw(r) {
      const sp = r.spec, { set, den, unit } = sp, pre = sp.laid || [], goal = this.goal(sp), sum = this.base(sp) + r.put.reduce((x, y) => x + y, 0), move = r.phase === 'move' && !r.done;
      const shown = sp.chg ? sp.price + sum : sum, even = sum === goal;   // 找钱的时候，屏幕上是从价钱往上数：价钱加上已经找的
      // 左边是售货机：上面挂着要买的东西和价钱牌，下面的小屏幕显示已经放了多少（最难一档不显示，要自己数）
      const showSum = !sp.blind || r.reveal || !move;
      let s = station(470) + `<g><rect x="150" y="196" width="420" height="274" rx="44" fill="${T.frame}" opacity=".4" transform="translate(0 10)"/><rect x="150" y="186" width="420" height="284" rx="44" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/><rect x="186" y="366" width="348" height="80" rx="26" fill="${T.dark}"/><rect x="196" y="374" width="328" height="64" rx="20" fill="${T.sign}" stroke="${even ? '#3CCB7F' : T.led}" stroke-width="${even ? 8 : 4}"/><text x="360" y="425" text-anchor="middle" font-family="${NUM}" font-size="${labSize(fmt(shown, unit), 52, 290)}" font-weight="800" fill="#fff">${showSum ? fmt(shown, unit) : '?'}</text></g>`
        + shelf(sp, sp.price1 || fmt(sp.chg ? sp.price : goal, unit), { hint: r.done });
      const X0 = sp.chg ? 900 : 720, per = sp.chg ? 5 : 6;
      // 右边是台子，放上去的钱一个一个排着
      s += `<rect x="640" y="206" width="850" height="250" rx="50" fill="#fff" fill-opacity=".34" stroke="${T.frame}" stroke-width="6" stroke-dasharray="20 16"/>`;
      // 找钱：台子左边站着客人，手里是他给的那张钱
      if (sp.chg) s += blob(716, 372, 46, 7, { feet: true }) + money(set, sp.paid, 722, 268, 0.62) + `<path d="M806 234V430" stroke="${T.frame}" stroke-width="5" stroke-dasharray="10 12" stroke-linecap="round"/>`;
      // 台子上本来就有的钱，下面垫一块浅色的板（不把钱调淡：调淡了上面的字看不清）
      if (pre.length) { const st = 138 * (per === 5 ? 0.86 : 1), n1 = Math.min(pre.length, per); s += `<rect x="${f1(X0 - 66)}" y="218" width="${f1((n1 - 1) * st + 132)}" height="${pre.length > per ? 228 : 116}" rx="30" fill="${T.frame}" opacity=".16"/>`; }
      [...pre, ...r.put].forEach((v, k) => { const x = X0 + (k % per) * 138 * (per === 5 ? 0.86 : 1), y = 276 + Math.floor(k / per) * 112, mine = k >= pre.length; s += `<g class="${mine && k - pre.length === r.pop ? 'pop' : ''}">${money(set, v, x, y, 0.8)}</g>`; });
      // 下面是钱包里的钱，每种面值一个，点一下就放一个上去
      if (move) { const w = 1300 / den.length; den.forEach((v, k) => { const x = 150 + k * w + w / 2; s += `<g class="tap" data-act="coin" data-k="${k}"><g class="bob" style="animation-delay:${k * 0.16}s">${money(set, v, x, 648, Math.min(1.9, (w - 26) / moneyW(set, v)))}</g>${hit(x - Math.min(w, 300) / 2 + 6, 530, Math.min(w, 300) - 12, 236)}</g>`; }); }
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || r.phase !== 'move' || a !== 'coin') return;
      if (r.put.length + (r.spec.laid || []).length >= (r.spec.chg ? 10 : 12)) { say('payFull'); return; }
      r.put.push(r.spec.den[k]); r.pop = r.put.length - 1; A.sfx('board'); draw();
    },
  },
  /* 照牌子加减：车上本来有 a 位，牌子上写着再上（或者下）几位。自己十位十位、一位一位地安排，再说现在有多少 */
  adj: {
    intro: (sp) => [[sp.op === '+' ? 'adjAdd' : 'adjSub', { a: sp.a }]],
    start(r) { r.total = r.spec.a; r.hist = []; r.phase = 'move'; say(this.intro(r.spec)); this.ui(r); },
    ui(r) {
      if (r.phase !== 'move') return;
      const sg = r.spec.op === '+' ? 1 : -1, sym = sg > 0 ? '+' : '−';
      const go = (d) => () => {
        if (r.done) return; const nt = r.total + sg * d;
        if (nt > 100 || nt < 0) { say(sg > 0 ? 'buildFull100' : 'adjEmpty'); return; }
        r.hist.push(d); r.total = nt; r.popFrom = sg > 0 ? (d === 1 ? nt - 1 : nt - 10) : 999; A.sfx(d === 10 ? 'ten' : sg > 0 ? 'board' : 'bell'); draw();
      };
      // 和“安排乘客”那一站一样分成两块：左边上车、下车，右边退回、重来、发车
      zoneButtons([{ big: sym + '10', label: t(sg > 0 ? 'on10' : 'off10'), tip: sg > 0 ? 'adjOn10' : 'adjOff10', icon: I_TEN, cls: 'ten', fn: go(10) }, { big: sym + '1', label: t(sg > 0 ? 'on1' : 'off1'), tip: sg > 0 ? 'adjOn1' : 'adjOff1', icon: I_ONE, cls: 'one', fn: go(1) }], [
        ...undoTools(() => { if (r.done || !r.hist.length) return; r.total -= sg * r.hist.pop(); r.popFrom = 999; A.sfx('tap'); draw(); }, () => { if (r.done) return; r.total = r.spec.a; r.hist = []; r.popFrom = 999; A.sfx('tap'); draw(); }),
        { label: t('depart'), tip: 'depart', icon: I_GO, cls: 'go', fn: () => {
          if (r.done) return;
          if (r.total === r.spec.ans) { A.sfx('right'); r.phase = 'ask'; r.t0 = performance.now(); say(sg > 0 ? 'boardAsk' : 'alightAsk'); choiceButtons(r.spec.opts, answer); draw(); return; }
          miss(r.total); if (r.tries >= 2) r.reveal = true;
          // 错到第三次，替孩子安排好，直接问现在有多少位，免得卡在这里
          if (r.tries >= 3) { r.total = r.spec.ans; r.popFrom = 999; r.phase = 'ask'; r.t0 = performance.now(); say([['adjHelp'], [sg > 0 ? 'boardAsk' : 'alightAsk']]); choiceButtons(r.spec.opts, answer); draw(); return; }
          say('adjNo', { m: r.total }); draw();
        } },
      ]);
      syncTools(r);
    },
    draw(r) {
      const { a, b, op } = r.spec, sym = op === '+' ? '+' : '−', moved = Math.abs(r.total - a);
      const card = `<g transform="translate(${r.phase === 'move' ? 590 : 800} 716)"><rect x="-250" y="-82" width="500" height="140" rx="60" fill="${T.frame}" stroke="${T.frame}" stroke-width="8" opacity=".4" transform="translate(0 10)"/><rect x="-250" y="-82" width="500" height="140" rx="60" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/><text x="0" y="24" text-anchor="middle" font-family="${NUM}" font-size="112" font-weight="800" fill="${T.sign}">${a} ${sym} ${b}</text></g>`;
      // 已经上（下）了几位：最难一档不显示，要自己看着车厢记
      const chip = r.phase === 'move' && (!r.spec.blind || r.reveal) ? `<g transform="translate(1050 716)"><rect x="-150" y="-70" width="300" height="118" rx="52" fill="#E8C76A" opacity=".5" transform="translate(0 9)"/><rect x="-150" y="-70" width="300" height="118" rx="52" fill="#FFE9A8" stroke="${moved === b ? '#3CCB7F' : '#E8C76A'}" stroke-width="${moved === b ? 12 : 8}"/><text x="0" y="22" text-anchor="middle" font-family="${NUM}" font-size="92" font-weight="800" fill="#232A7A">${sym} ${moved}</text></g>` : '';
      el.world.innerHTML = station(520) + placeTrain(r.total, { railY: 520, compact: true, fitCars: Math.min(10, Math.ceil(Math.max(a, r.spec.ans) / 10) + 1), cars: Math.max(1, Math.ceil(r.total / 10)), labels: true, mood: r.mood, popFrom: r.popFrom, glow: r }) + card + chip;
      if (r.phase === 'move') syncTools(r);
    },
  },
  /* 座位表：一百以内的号码十个一行排着，有一格不见了。往右多 1，往下多 10 */
  chart: {
    intro: (sp) => [['chartTell'], ['chartAsk']],
    start(r) { r.out = []; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      const { r0, row, col, hide, ans, opts } = r.spec, W = 118, H = 86, X0 = 800 - 5 * W, Y0 = 212; let s = ground(690);
      s += `<rect x="${X0 - 26}" y="${Y0 - 14}" width="${10 * W + 52}" height="${5 * H + 44}" rx="46" fill="${T.frame}" opacity=".35" transform="translate(0 12)"/><rect x="${X0 - 26}" y="${Y0 - 22}" width="${10 * W + 52}" height="${5 * H + 44}" rx="46" fill="${T.sign}"/>`;
      for (let i = 0; i < 50; i++) {
        const rr = Math.floor(i / 10), cc = i % 10, n = r0 * 10 + i + 1, x = X0 + cc * W + 6, y = Y0 + rr * H + 6, me = rr === row && cc === col, near = r.reveal && rr === row && Math.abs(cc - col) === 1 || r.reveal && cc === col && Math.abs(rr - row) === 1;
        if (me && !r.done) s += `<rect x="${x}" y="${y}" width="${W - 12}" height="${H - 12}" rx="22" fill="#FFE9A8" stroke="#FF6BB5" stroke-width="8" stroke-dasharray="20 12"/><text x="${x + W / 2 - 6}" y="${y + 57}" text-anchor="middle" font-family="${NUM}" font-size="54" font-weight="800" fill="#B01560">?</text>`;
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
    intro: (sp) => [[sp.day ? 'orderDay' : sp.desc ? 'orderDown' : 'orderUp']],
    start(r) { r.got = []; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      const nums = r.spec.nums, n = nums.length, w = 320, x0 = 800 - (n * w) / 2; let s = ground(640) + rail(500);
      const [ra, rb] = r.spec.desc ? [30, 12] : [12, 30];
      s += `<g fill="${T.ink}" stroke="${T.ink}"><circle cx="${x0 + 40}" cy="566" r="${ra}"/><path d="M${x0 + 100} 566H${x0 + n * w - 110}" stroke-width="8" stroke-linecap="round" stroke-dasharray="4 22"/><path d="M${x0 + n * w - 120} 546l26 20-26 20" fill="none" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${x0 + n * w - 40}" cy="566" r="${rb}"/></g>`;
      for (let k = 0; k < n; k++) {
        const x = x0 + k * w + w / 2, v = r.got[k];
        if (v != null) s += `<g class="${k === r.got.length - 1 ? 'pop' : ''}"><rect x="${x - 135}" y="330" width="270" height="160" rx="46" fill="${T.frame}" stroke="${T.frame}" stroke-width="8" opacity=".4" transform="translate(0 10)"/><rect x="${x - 135}" y="330" width="270" height="160" rx="46" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>${r.spec.frac ? fracT(x, 410, v, 62) : r.spec.unit === 'ap' ? apT(x, 410, v, 72) : `<text x="${x}" y="${448 - (108 - labSize(lab(r, v), 108, 236)) * 0.34}" text-anchor="middle" font-family="${NUM}" font-size="${labSize(lab(r, v), 108, 236)}" font-weight="800" fill="#232A7A">${lab(r, v)}</text>`}</g>`;
        else s += `<rect x="${x - 135}" y="330" width="270" height="160" rx="46" fill="#fff" fill-opacity=".25" stroke="${T.ink}" stroke-width="7" stroke-dasharray="24 18"/>`;
      }
      nums.forEach((v, k) => {
        if (r.got.includes(v)) return;
        const x = x0 + k * w + w / 2, c = BLOB[(k * 2) % 5];
        s += `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="ord" data-k="${k}"><g class="bob" style="animation-delay:${k * 0.17}s"><rect x="${x - 125}" y="712" width="250" height="170" rx="50" fill="${c}" stroke="${c}" stroke-width="14" opacity=".4" transform="translate(0 10)"/><rect x="${x - 125}" y="712" width="250" height="170" rx="50" fill="url(#gcard)" stroke="${c}" stroke-width="14"/>${r.spec.frac ? fracT(x, 797, v, 66) : r.spec.unit === 'ap' ? apT(x, 797, v, 74) : `<text x="${x}" y="${836 - (112 - labSize(lab(r, v), 112, 216)) * 0.34}" text-anchor="middle" font-family="${NUM}" font-size="${labSize(lab(r, v), 112, 216)}" font-weight="800" fill="#232A7A">${lab(r, v)}</text>`}</g>${hit(x - 155, 690, 310, 220)}</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || a !== 'ord') return; const v = r.spec.nums[k]; if (r.got.includes(v)) return;
      const val = (x) => (r.spec.frac ? frVal(x) : x), left = r.spec.nums.filter((x) => !r.got.includes(x)), wv = r.spec.desc ? Math.max(...left.map(val)) : Math.min(...left.map(val)), want = left.find((x) => val(x) === wv);   // 分数按大小排，不是按记它的那个数排
      if (v === want) { r.got.push(v); r.bad = null; A.sfx('board'); if (r.got.length === r.spec.nums.length) return win(); return draw(); }
      r.bad = k; miss(r.spec.frac ? fracTxt(v) : lab(r, v)); say(r.spec.day ? 'orderDayNo' : r.spec.desc ? 'orderDownNo' : 'orderUpNo'); draw();
    },
  },
  /* 检票：车要开到 n 号站，票上算出来是 n 的乘客才上车，把他们都点上去 */
  ticket: {
    intro: (sp) => (sp.plain ? [['ticketAsk']] : [['toN', { n: sp.n }], ['ticketAsk']]),   // plain：牌子上的数不念（三位数太多，没有一句一句录）
    start(r) { r.on = []; r.out = []; r.need = r.spec.tix.filter((x) => x.ok).length; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      const tix = r.spec.tix, n = tix.length, w = 1500 / n;
      let s = base() + placeTrain(r.on.length, { fitCars: 1, cars: 1, mood: r.mood, popFrom: r.on.length - 1, x: 150, who: r.on.map((k) => k + 2), glow: r }) + signBoard(1360, 400, r.spec.n, 1.05);
      tix.forEach((tk, k) => {
        if (r.on.includes(k)) return;
        const x = 50 + k * w + w / 2, shut = r.out.includes(k), hintOn = r.reveal && tk.ok;
        s += `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="tick" data-k="${k}"${shut ? ' opacity=".4"' : ''}><g class="bob" style="animation-delay:${k * 0.15}s">${blob(x, 880, 44, k + 2, { feet: true })}<rect x="${x - 132}" y="702" width="264" height="104" rx="30" fill="${hintOn ? '#FFC233' : T.frame}" stroke="${hintOn ? '#FFC233' : T.frame}" stroke-width="${hintOn ? 14 : 7}" opacity=".4" transform="translate(0 10)"/><rect x="${x - 132}" y="702" width="264" height="104" rx="30" fill="url(#gcard)" stroke="${hintOn ? '#FFC233' : T.frame}" stroke-width="${hintOn ? 14 : 7}"/><text x="${x}" y="776" text-anchor="middle" font-family="${NUM}" font-size="${tk.label.length > 8 ? 42 : tk.label.length > 7 ? 46 : 60}" font-weight="800" fill="#232A7A">${tk.label}</text></g>${hit(x - w / 2 + 6, 690, w - 12, 250)}</g>`;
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
    ok: (sp, a, b) => (sp.frac ? frD(a) === frD(b) && frN(a) + frN(b) === frD(a) : a + b === sp.sum),   // 两个分数：分母一样，分子加起来正好是分母
    intro: (sp) => (sp.frac ? [['pairFAsk']] : sp.unit ? [['pairMAsk_' + sp.unit]] : sp.sum === 100 ? [['pair100Ask']] : sp.sum < 10 ? [['pairNAsk', { n: sp.sum }]] : [['pairTell'], ['pairAsk']]),   // 凑成 6、7、8、9：坐不满一节车厢，凑成一对就写一道算式
    start(r) { r.sel = null; r.gone = []; r.made = 0; r.sums = []; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      const nums = r.spec.nums, n = nums.length, cols = n / 2, w = 1400 / cols;
      const fq = !!r.spec.frac, hund = r.spec.sum === 100 || fq || (!r.spec.unit && r.spec.sum < 10);   // 凑成一百、凑成一整个：上面不摆车厢，凑成一对就写出一道算式
      const L = (v) => lab(r, v), money = !!r.spec.unit;   // 凑成十元（一美元）：牌子上写的是钱数，字多，用方的牌子
      const fsum = ([a, b], q) => { const x = 800 + (q - (r.sums.length - 1) / 2) * 352, y = 332; return `<g><rect x="${x - 168}" y="${y - 76}" width="336" height="152" rx="40" fill="url(#gcard)" stroke="${T.frame}" stroke-width="6"/>${fracT(x - 120, y, a, 44)}${txt(x - 64, y + 16, '+', 44)}${fracT(x - 8, y, b, 44)}${txt(x + 60, y + 16, '=', 44)}${txt(x + 120, y + 20, '1', 62)}</g>`; };
      let s = fq ? ground(410) + r.sums.map(fsum).join('') : hund ? ground(410) + r.sums.map(([a, b], q) => cardAt(`${L(a)} + ${L(b)} = ${L(r.spec.sum)}`, 800 + ((q % 2) - 0.5) * (money ? 720 : 560), 296 + Math.floor(q / 2) * 84, money ? 0.42 : 0.5)).join('') : rail(372) + ground(410) + placeTrain(r.made * 10, { railY: 372, maxScale: 0.3, fitCars: cols, cars: Math.max(1, r.made), mood: r.mood, popFrom: (r.made - 1) * 10 });
      let hint = null; if (r.reveal && !r.done) { const i = nums.findIndex((v, k) => !r.gone.includes(k)); const j = nums.findIndex((v, k) => k !== i && !r.gone.includes(k) && this.ok(r.spec, v, nums[i])); hint = [i, j]; }
      nums.forEach((v, k) => {
        if (r.gone.includes(k)) return;
        const x = 100 + (k % cols) * w + w / 2, y = k < cols ? 560 : 800, sel = r.sel === k, c = BLOB[k % 5], hintOn = hint && hint.includes(k);
        const hw = Math.min(170, w / 2 - 16), fs = labSize(L(v), 88, hw * 2 - 44);
        s += `<g class="tap ${r.bad && r.bad.includes(k) ? 'shake' : ''}" data-act="pair" data-k="${k}"><g class="bob" style="animation-delay:${k * 0.11}s">` + (money ? `<rect x="${x - hw}" y="${y - 84}" width="${hw * 2}" height="168" rx="52" fill="${sel ? '#FFE9A8' : '#fff'}" stroke="${sel ? '#FFB300' : hintOn ? '#FF6BB5' : c}" stroke-width="${sel || hintOn ? 18 : 13}"/><text x="${x}" y="${y + fs * 0.35}" text-anchor="middle" font-family="${NUM}" font-size="${fs}" font-weight="800" fill="#232A7A">${L(v)}</text>`
          : `<circle cx="${x}" cy="${y}" r="${fq ? 106 : 98}" fill="${sel ? '#FFE9A8' : '#fff'}" stroke="${sel ? '#FFB300' : hintOn ? '#FF6BB5' : c}" stroke-width="${sel || hintOn ? 18 : 13}"/>` + (fq ? fracT(x, y + 2, v, 70) : `<text x="${x}" y="${y + 40}" text-anchor="middle" font-family="${NUM}" font-size="116" font-weight="800" fill="#232A7A">${v}</text>`)) + `</g>${hit(x - (money ? hw + 8 : 115), y - 112, money ? hw * 2 + 16 : 230, 224)}</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || a !== 'pair' || r.gone.includes(k)) return; const nums = r.spec.nums, fq = !!r.spec.frac;
      if (r.sel === null || r.sel === k) { r.sel = r.sel === k ? null : k; r.bad = null; A.sfx('tap'); return draw(); }
      const i = r.sel; r.sel = null;
      if (this.ok(r.spec, nums[i], nums[k])) { r.gone.push(i, k); r.made++; r.sums.push([nums[i], nums[k]]); r.bad = null; A.sfx('ten'); if (r.gone.length === nums.length) return win(); toast(fq ? t('pairFOk') : r.spec.unit ? fmt(r.spec.sum, r.spec.unit) + (S.lang === 'zh' ? '！' : '!') : r.spec.sum < 10 ? `${nums[i]} + ${nums[k]} = ${r.spec.sum}` : t(r.spec.sum === 100 ? 'pair100Ok' : 'threeTen')); return draw(); }
      r.bad = [i, k]; miss(fq ? fracTxt(nums[i]) + '+' + fracTxt(nums[k]) : lab(r, nums[i]) + '+' + lab(r, nums[k])); if (r.tries >= 2) r.reveal = true; if (!fq && !r.spec.unit && r.spec.sum < 10) say('pairNNo', { n: r.spec.sum }); else say(fq ? 'pairFNo' : r.spec.unit ? 'pairMNo_' + r.spec.unit : r.spec.sum === 100 ? 'pair100No' : 'pairNo'); draw();
    },
  },
  /* ───────── 第 10 章：长度 ───────── */
  /* 比长短：点最长（最短）的那条；从短到长一条一条点；挑一块正好补上缺口的木板 */
  len: {
    intro: (sp) => (sp.mode === 'gap' ? [['fixTell'], ['gapAsk']] : sp.mode === 'order' ? [[sp.desc ? 'ordLenDown' : 'ordLen']] : [[(sp.ask === 'long' ? 'lenLong' : 'lenShort') + (sp.L.length === 2 ? '2' : '')]]),
    start(r) {
      const sp = r.spec; r.off = sp.off.slice(); r.out = []; r.seq = []; say(this.intro(sp)); el.acts.innerHTML = ''; this.ui(r);
    },
    // 一头没对齐的时候，给一个“排整齐”的按钮：课本上比长短，就是先把一头对齐
    ui(r) {
      if (r.spec.mode !== 'pick' || r.spec.off.every((v) => !v)) return;
      actionButtons([{ label: t('lineUp'), tip: 'lineUp', cls: 'soft', fn: (b) => { if (r.done || r.lined) return; r.lined = true; r.off = r.off.map(() => 0); b.disabled = true; A.sfx('tap'); say('lenLined'); draw(); } }]);
      if (r.lined) el.acts.querySelector('button').disabled = true;
    },
    want(r) { // 现在该点哪一条
      const sp = r.spec, L = sp.L;
      if (sp.mode === 'gap') return L.indexOf(sp.G);
      if (sp.mode === 'pick') return L.indexOf(sp.ask === 'long' ? Math.max(...L) : Math.min(...L));
      const left = L.filter((_, k) => !r.seq.includes(k)); return left.length ? L.indexOf(sp.desc ? Math.max(...left) : Math.min(...left)) : -1;
    },
    draw(r) {
      const sp = r.spec, L = sp.L, n = L.length, want = this.want(r), hint = (k) => r.reveal && !r.done && k === want; let s = '';
      const tapG = (k, inner, hitRect) => `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="rib" data-k="${k}"${r.out.includes(k) ? ' opacity=".35"' : ''}>${inner}${hitRect}</g>`;
      if (sp.mode === 'gap') {
        const gx = 800 - sp.G / 2, deck = (x, w) => `<rect x="${x}" y="300" width="${w}" height="56" rx="14" fill="${T.frame}" opacity=".4" transform="translate(0 9)"/><rect x="${x}" y="300" width="${w}" height="56" rx="14" fill="url(#gcard)" stroke="${T.frame}" stroke-width="7"/>`;
        s = ground(sp.up ? 900 : 440) + deck(-1400, gx + 1400) + deck(gx + sp.G, 3000 - gx - sp.G) + `<rect x="${gx + 5}" y="305" width="${sp.G - 10}" height="46" rx="10" fill="none" stroke="${T.frame}" stroke-width="5" stroke-dasharray="16 12" opacity=".7"/>`;
        s += `<g transform="translate(${gx - 250} ${300 - 772 * 0.3}) scale(0.3)">${engine(skin(), 0, r.mood)}</g>`;
        L.forEach((w, k) => {
          if (r.done && k === want) { s += `<g class="pop">${plank(gx, 328, w)}</g>`; return; }
          if (sp.up) { const x = 420 + k * 380; s += tapG(k, `<g transform="translate(${x} 900) rotate(-90)">${plank(0, 0, w, hint(k))}</g>`, hit(x - 130, 880 - w, 260, w + 40)); }
          else { const gp = L.length <= 3 ? Math.min(Math.max(125, tapU() + 2), 152) : 125, y = 520 + k * gp, x = 230 + sp.off[k]; s += tapG(k, plank(x, y, w, hint(k)), hit(150, y - gp / 2 + 1, 1300, gp - 2)); }
        });
        el.world.innerHTML = s; return;
      }
      const rp = Math.min(Math.max(130, tapU() + 2), 152), ys = n === 2 ? [430, 610] : n === 3 ? [350, 510, 670] : [0, 1, 2, 3].map((k) => 505 + (k - 1.5) * rp), X0 = 220;   // 四条彩带：屏幕小就上下隔开一点
      s = `<rect x="110" y="${ys[0] - 96}" width="1380" height="${ys[n - 1] - ys[0] + 192}" rx="60" fill="${T.frame}" opacity=".3" transform="translate(0 10)"/><rect x="110" y="${ys[0] - 96}" width="1380" height="${ys[n - 1] - ys[0] + 192}" rx="60" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>`;
      if (r.off.every((v) => !v)) s += `<path d="M${X0 - 8} ${ys[0] - 70}V${ys[n - 1] + 70}" stroke="${T.frame}" stroke-width="6" stroke-dasharray="14 12" stroke-linecap="round"/>`;
      L.forEach((w, k) => {
        const y = ys[k], at = r.seq.indexOf(k), hi = hint(k) || (r.done && sp.mode === 'pick' && k === want);
        const badge = at >= 0 ? `<circle cx="${X0 - 58}" cy="${y}" r="34" fill="#2FD3B0"/><text x="${X0 - 58}" y="${y + 17}" text-anchor="middle" font-family="${NUM}" font-size="48" font-weight="800" fill="#fff">${at + 1}</text>` : '';
        s += tapG(k, ribbon(X0 + r.off[k], y, w, [0, 3, 2, 4][k], { hi }) + badge, hit(130, y - (n === 4 ? rp : 152) / 2 + 1, 1340, (n === 4 ? rp : 152) - 2));
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      const sp = r.spec; if (r.done || a !== 'rib' || r.out.includes(k) || r.seq.includes(k)) return;
      if (k === this.want(r)) { if (sp.mode !== 'order') return win(); r.seq.push(k); r.bad = null; A.sfx('tap'); if (r.seq.length === sp.L.length) return win(); return draw(); }
      r.bad = k; miss(); if (r.tries >= 2) r.reveal = true;
      if (sp.mode === 'gap') { r.out.push(k); say(sp.L[k] > sp.G ? 'gapNoLong' : 'gapNoShort'); }
      else if (sp.mode === 'order') say(sp.desc ? 'ordLenDownNo' : 'ordLenNo'); else say(r.tries >= 2 ? 'lenNo' : 'think');
      draw();
    },
  },
  /* 借绳子量：两三样搬不动的东西，点一下量一个，绳子上留下一样长的一条，再说哪个长 */
  rope: {
    intro: () => [['ropeTell']],
    askKey: (sp) => (sp.ask === 'long' ? 'ropeLong' : 'ropeShort') + (sp.L.length === 2 ? '2' : ''),
    start(r) { r.got = []; r.phase = 'measure'; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      const sp = r.spec, L = sp.L, want = L.indexOf(sp.ask === 'long' ? Math.max(...L) : Math.min(...L)), RX = 190, CI = [0, 3, 2];
      const at = L.length === 2 ? [{ x: 190, y: 400 }, { x: 1290, y: 790, up: true }] : [{ x: 190, y: 330 }, { x: 1330, y: 790, up: true }, { x: 520, y: 560 }];
      let s = ground(790), first = L.findIndex((_, k) => !r.got.includes(k));
      L.forEach((w, k) => {
        const p = at[k], hi = (r.reveal && !r.done && k === want && r.phase === 'ask') || (r.done && k === want);
        const body = p.up ? `<g transform="translate(${p.x} ${p.y}) rotate(-90)">${ribbon(0, 0, w, CI[k], { hi })}</g>` : ribbon(p.x, p.y, w, CI[k], { hi });
        s += `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="obj" data-k="${k}">${body}${p.up ? hit(p.x - 80, p.y - w - 24, 160, w + 48) : hit(p.x - 24, p.y - 76, w + 48, 152)}</g>`;
        if (r.phase === 'measure' && k === first && !r.got.length) s += p.up ? handAt(p.x + 6, p.y - w / 2) : handAt(p.x + w / 2, p.y + 6);
      });
      // 绳子：从同一头量起，量过的东西在绳子上面留下一样长的一条
      s += `<path d="M${RX} 800V934" stroke="${T.frame}" stroke-width="8" stroke-linecap="round"/><rect x="${RX}" y="912" width="640" height="16" rx="8" fill="#D9A066" stroke="#9A6327" stroke-width="4"/><circle cx="${RX}" cy="920" r="15" fill="#D9A066" stroke="#9A6327" stroke-width="4"/>`;
      r.got.forEach((k, j) => { const y = 882 - j * 38, hi = r.reveal && !r.done && k === want; s += `<g class="${r.last === k ? 'pop' : ''}"><rect x="${RX}" y="${y - 15}" width="${L[k]}" height="30" rx="15" fill="${BLOB[CI[k]]}" stroke="${hi ? '#FFC233' : BLOB_D[CI[k]]}" stroke-width="${hi ? 9 : 4}"/><path d="M${RX + L[k]} ${y - 22}V932" stroke="${BLOB_D[CI[k]]}" stroke-width="5" stroke-dasharray="8 8"/></g>`; });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      const sp = r.spec, L = sp.L; if (r.done || a !== 'obj') return;
      if (r.phase === 'measure') { if (r.got.includes(k)) return; r.got.push(k); r.last = k; A.sfx('board'); if (r.got.length === L.length) { r.phase = 'ask'; r.t0 = performance.now(); ask(this.askKey(sp)); } return draw(); }
      if (performance.now() - r.t0 < HOLD) return;   // 量完最后一样时连点的第二下
      r.last = null; if (k === L.indexOf(sp.ask === 'long' ? Math.max(...L) : Math.min(...L))) return win();
      r.bad = k; miss(); if (r.tries >= 2) r.reveal = true; say(r.tries >= 2 ? 'ropeNo' : 'think'); draw();
    },
  },
  /* 用方块量：一块接一块摆，摆到和彩带一样长，按好了，再数有几块 */
  units: {
    intro: (sp) => [[sp.m ? 'mTell' : 'unitsTell']],
    start(r) { r.cnt = 0; r.hist = []; r.pop = -1; r.phase = 'move'; say(this.intro(r.spec)); this.ui(r); },
    ui(r) {
      if (r.phase !== 'move') return; const n = r.spec.n, m = r.spec.m;   // m：摆的是一米的尺子，量的是木板
      zoneButtons([{ big: '+1', label: t(m ? 'mAdd' : 'unitsAdd'), tip: m ? 'mAdd' : 'unitsAdd', icon: m ? I_STICK : I_BLOCK, cls: 'one', fn: () => { if (r.done) return; if (r.cnt >= n + 2) { A.sfx('wrong'); say(m ? 'mMore' : 'unitsMore'); return; } r.cnt++; r.hist.push(1); r.pop = r.cnt - 1; A.sfx('board'); draw(); } }], [
        ...undoTools(() => { if (r.done || !r.hist.length) return; r.hist.pop(); r.cnt--; r.pop = -1; A.sfx('tap'); draw(); }, () => { if (r.done) return; r.cnt = 0; r.hist = []; r.pop = -1; A.sfx('tap'); draw(); }),
        { label: t('okBtn'), tip: 'okDone', icon: I_GO, cls: 'go', fn: () => {
          if (r.done) return;
          if (r.cnt === n) { A.sfx('right'); return this.toAsk(r); }
          miss(r.cnt); if (r.tries >= 2) r.reveal = true;
          // 错到第三次，替孩子摆好，直接问有几块
          if (r.tries >= 3) { r.cnt = n; r.pop = -1; return this.toAsk(r, true); }
          say(r.cnt < n ? (m ? 'mLess' : 'unitsLess') : m ? 'mMore' : 'unitsMore'); draw();
        } },
      ]);
      syncTools(r);
    },
    toAsk(r, helped) { const q = r.spec.m ? 'mAsk' : 'unitsAsk'; r.phase = 'ask'; r.t0 = performance.now(); say(helped ? [['unitsHelp'], [q]] : q); choiceButtons(r.spec.opts, pickAns); draw(); },
    draw(r) {
      if (r.spec.m) {   // 一米的尺子一根接一根摆在木板下面
        const n = r.spec.n, U = Math.min(150, Math.floor(1240 / (n + 2))), X0 = Math.round(800 - (n + 1) * U / 2), fs = Math.min(32, Math.round(U * 0.27));
        let s = ground(566) + `<path d="M${X0} 330V556M${X0 + n * U} 330V556" stroke="${T.frame}" stroke-width="5" stroke-dasharray="12 12" stroke-linecap="round" opacity=".8"/>` + plank(X0, 404, n * U);
        for (let j = 0; j < r.cnt; j++) s += `<g${r.pop === j ? ' class="pop"' : ''}><rect x="${X0 + j * U + 3}" y="${481}" width="${U - 6}" height="50" rx="10" fill="#B8791A" opacity=".4"/><rect x="${X0 + j * U + 3}" y="474" width="${U - 6}" height="50" rx="10" fill="#FFE9A8" stroke="#D99A1C" stroke-width="5"/><text x="${X0 + j * U + U / 2}" y="${499 + fs * 0.36}" text-anchor="middle" font-family="${NUM}" font-size="${fs}" font-weight="800" fill="#5B3D00">1 ${uw('m')}</text></g>`;
        el.world.innerHTML = s; if (r.phase === 'move') syncTools(r); return;
      }
      const n = r.spec.n, U = Math.min(110, Math.floor(1240 / (n + 2))), X0 = Math.round(800 - (n + 1) * U / 2), by = 560 - U;
      let s = ground(566) + `<path d="M${X0} ${by - 110}V556M${X0 + n * U} ${by - 110}V556" stroke="${T.frame}" stroke-width="5" stroke-dasharray="12 12" stroke-linecap="round" opacity=".8"/>` + ribbon(X0, by - 58, n * U, 0);
      s += blocks(X0, by, r.cnt, U, { tag: r.spec.tag || r.reveal, pop: r.pop });
      el.world.innerHTML = s; if (r.phase === 'move') syncTools(r);
    },
  },
  /* ───────── 第 11 章：比多少 ───────── */
  /* 两队比：一对一对手拉手，没有伴的就是多出来的；或者给人少的一队再请几位，请到一样多 */
  match: {
    intro: (sp) => [[sp.mode === 'pair' ? 'matchTell' : sp.tell]],
    start(r) { r.links = []; r.add = 0; r.hist = []; r.phase = 'move'; say(this.intro(r.spec)); el.acts.innerHTML = ''; this.ui(r); },
    ui(r) {
      const sp = r.spec; if (sp.mode !== 'fill' || r.phase !== 'move') return;
      zoneButtons([{ big: '+1', label: t('add1'), tip: 'fillAdd', icon: sp.red < sp.blue ? I_RED : I_BLUE, cls: 'one', fn: () => { if (r.done) return; if (r.add >= sp.ans + 2) { A.sfx('wrong'); say('fillMore'); return; } r.add++; r.hist.push(1); r.pop = true; A.sfx('board'); draw(); } }], [
        ...undoTools(() => { if (r.done || !r.hist.length) return; r.hist.pop(); r.add--; r.pop = false; A.sfx('tap'); draw(); }, () => { if (r.done) return; r.add = 0; r.hist = []; r.pop = false; A.sfx('tap'); draw(); }),
        { label: t('okBtn'), tip: 'okDone', icon: I_GO, cls: 'go', fn: () => {
          if (r.done) return;
          if (r.add === sp.ans) { A.sfx('right'); return this.toAsk(r); }
          miss(r.add); if (r.tries >= 2) r.reveal = true;
          if (r.tries >= 3) { r.add = sp.ans; r.pop = false; return this.toAsk(r, true); }
          say(r.add < sp.ans ? 'fillLess' : 'fillMore'); draw();
        } },
      ]);
      syncTools(r);
    },
    toAsk(r, helped) { r.phase = 'ask'; r.t0 = performance.now(); say(helped ? [['adjHelp'], [r.spec.q]] : r.spec.q); choiceButtons(r.spec.opts, pickAns); draw(); },
    draw(r) { el.world.innerHTML = teamRows(r.spec, r); if (r.phase === 'move' && r.spec.mode === 'fill') syncTools(r); },
    act(r, a, k) {
      const sp = r.spec; if (r.done || a !== 'link' || r.phase !== 'move' || sp.mode !== 'pair' || r.links.includes(k)) return;
      r.links.push(k); A.sfx('board'); if (r.links.length === Math.min(sp.red, sp.blue)) return this.toAsk(r); draw();
    },
  },
  /* 图表：三四种东西各排一队。先把散着的一样一样送去排队，再看图回答 */
  graph: {
    intro: (sp) => [[sp.build ? 'graphTell' : GRAPH_ASK[sp.ask]]],
    start(r) { const sp = r.spec; r.put = []; r.phase = sp.build ? 'build' : 'ask'; say(this.intro(sp)); el.acts.innerHTML = ''; if (!sp.build && sp.opts) choiceButtons(sp.opts, pickAns); },
    toAsk(r) { const sp = r.spec; r.phase = 'ask'; r.t0 = performance.now(); ask(GRAPH_ASK[sp.ask]); if (sp.opts) choiceButtons(sp.opts, pickAns); },
    draw(r) {
      const sp = r.spec, K = sp.c.length, CW = 150, CH = 72, BY = 660, gx = sp.build ? 880 : 800 - K * CW / 2, top = BY - 6 * CH - 30, ask = r.phase === 'ask';
      const cnt = sp.c.map((n, k) => (ask ? n : r.put.filter((j) => sp.pile[j] === k).length));
      let s = ground(790) + `<rect x="${gx - 36}" y="${top}" width="${K * CW + 72}" height="${BY - top + 104}" rx="46" fill="${T.frame}" opacity=".3" transform="translate(0 10)"/><rect x="${gx - 36}" y="${top}" width="${K * CW + 72}" height="${BY - top + 104}" rx="46" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>`;
      for (let q = 1; q <= 6; q++) s += `<path d="M${gx} ${BY - q * CH}H${gx + K * CW}" stroke="${T.frame}" stroke-width="3" opacity=".22"/>`;
      sp.c.forEach((_, k) => {
        const x = gx + k * CW + CW / 2, lit = ask && sp.hl && sp.hl.includes(k), hint = ask && r.reveal && !r.done && sp.pickK === k, good = r.done && sp.pickK === k;
        let col = lit || hint || good ? `<rect x="${x - CW / 2 + 9}" y="${top + 14}" width="${CW - 18}" height="${BY - top + 76}" rx="30" fill="${good ? '#C9F5E6' : '#FFEFB8'}" stroke="${good ? '#2FD3B0' : '#FFC233'}" stroke-width="8"/>` : '';
        for (let q = 0; q < cnt[k]; q++) col += `<g${!ask && sp.pile[r.put[r.put.length - 1]] === k && q === cnt[k] - 1 ? ' class="pop"' : ''}>${icon(sp.ico[k], x, BY - q * CH - CH / 2, 0.92)}</g>`;
        if (ask && sp.hl && r.reveal && lit) col += `<text x="${x}" y="${BY - cnt[k] * CH - 12}" text-anchor="middle" font-family="${NUM}" font-size="54" font-weight="800" fill="#232A7A">${cnt[k]}</text>`;
        col += `<circle cx="${x}" cy="${BY + 42}" r="30" fill="#fff" stroke="${T.frame}" stroke-width="5"/>${icon(sp.ico[k], x, BY + 42, 0.56)}`;
        s += ask && sp.pickK != null ? `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="col" data-k="${k}">${col}${hit(x - CW / 2 + 4, top + 8, CW - 8, BY - top + 88)}</g>` : col;
      });
      s += `<path d="M${gx - 8} ${BY}H${gx + K * CW + 8}" stroke="${T.frame}" stroke-width="8" stroke-linecap="round"/>`;
      if (sp.build) sp.pile.forEach((kd, j) => {
        if (r.put.includes(j)) return; const x = 200 + (j % 5) * 118 + ((j * 37) % 21) - 10, y = 320 + Math.floor(j / 5) * 104 + ((j * 53) % 17) - 8;
        s += `<g class="tap" data-act="ico" data-k="${j}">${icon(kd, x, y, 1.2)}${hit(x - 58, y - 52, 116, 104)}</g>`;
        if (!r.put.length && j === 0) s += handAt(x, y + 4);
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      const sp = r.spec; if (r.done) return;
      if (a === 'ico') { if (r.phase !== 'build' || r.put.includes(k)) return; r.put.push(k); A.sfx('board'); if (r.put.length === sp.pile.length) this.toAsk(r); return draw(); }
      if (a !== 'col' || r.phase !== 'ask' || sp.pickK == null) return;
      if (k === sp.pickK) return win(); r.bad = k; miss(); if (r.tries >= 2) r.reveal = true; say(r.tries >= 2 ? (sp.ask === 'most' ? 'graphNo' : 'graphNoLeast') : 'think'); draw();
    },
  },
  /* ───────── 二年级上册 第 1 章：1000 以内的数 ───────── */
  /* 拨数字轮：三格各有上、下两个箭头，拨出牌子上（或者听到的）那个数，再按好了。错到第三次，替孩子拨好 */
  dial: {
    intro: (sp) => (sp.src === 'hear' ? [['dialHear'], ['numSay', { w: sp.hear }]] : [[{ blocks: 'dialBlocks', expand: 'dialExpand', words: 'dialWords' }[sp.src]]]),
    start(r) {
      r.d = [0, 0, 0]; r.bad = []; say(this.intro(r.spec));
      actionButtons([{ label: t('okBtn'), tip: 'okDone', cls: 'go', fn: () => {
        if (r.done) return; const n = r.spec.n, v = r.d[0] * 100 + r.d[1] * 10 + r.d[2], want = [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
        if (v === n) return win();
        miss(v); const tell = (k) => say(r.spec.hear ? [[k], ['numSay', { w: r.spec.hear }]] : k);   // 听一听的题，数没有写出来：每次都再念一遍，小喇叭也能重听
        if (r.tries >= 3) { r.d = want; r.bad = []; tell('dialHelp'); }
        else { r.bad = r.tries >= 2 ? [0, 1, 2].filter((k) => r.d[k] !== want[k]) : []; tell(r.tries >= 2 ? 'dialNo2' : 'dialNo'); }
        draw();
      } }]);
    },
    draw(r) {
      const sp = r.spec, X = [560, 800, 1040], lab = STR[S.lang].places, tall = Math.max(86, Math.min(tapU(), 150));   // 上下两个箭头能点的范围：屏幕小就往外多让一点
      let s = ground(600);
      if (sp.src === 'blocks') { const m = hto(sp.n, 0, 0), z = Math.min(1, 176 / m.H, 1240 / m.W); s += hto(sp.n, 800, 300, z).svg; }
      else s += numCard(sp.card || '? ? ?', 316);
      X.forEach((x, k) => {
        const c = HTO_C[k], bad = r.bad.includes(k), arrow = (y, d) => `<path d="M${x - 46} ${y + 23 * d}L${x} ${y - 23 * d}L${x + 46} ${y + 23 * d}" fill="none" stroke="${c[1]}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>`;
        s += `<g class="tap" data-act="up" data-k="${k}">${arrow(448, 1)}${hit(x - 100, 490 - tall, 200, tall)}</g>`
          + `<g class="${bad ? 'shake' : ''}"><rect x="${x - 96}" y="498" width="192" height="208" rx="44" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="${x - 96}" y="498" width="192" height="208" rx="44" fill="#fff" stroke="${bad ? '#FF6BB5' : c[1]}" stroke-width="${bad ? 12 : 8}"/><rect x="${x - 56}" y="514" width="112" height="44" rx="22" fill="${c[0]}" stroke="${c[1]}" stroke-width="4"/>${txt(x, 548, lab[k], S.lang === 'zh' ? 32 : 26)}${txt(x, 682, r.d[k], 124)}</g>`
          + `<g class="tap" data-act="dn" data-k="${k}">${arrow(758, -1)}${hit(x - 100, 802 - tall, 200, tall)}</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) { if (r.done || (a !== 'up' && a !== 'dn')) return; r.d[k] = (r.d[k] + (a === 'up' ? 1 : 9)) % 10; r.bad = r.bad.filter((x) => x !== k); A.sfx('tap'); draw(); },
  },
  /* 拆数：345 = □ + □ + □，从下面的牌子里挑几百、几十和几。点上面放好的牌子能拿下来 */
  split: {
    intro: () => [['splitTell']],
    start(r) { r.got = []; r.last = -1; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      const sp = r.spec, m = sp.parts.length, n = sp.cards.length, cw = 216, W = 330 + m * cw + (m - 1) * 84, x0 = 800 - W / 2;
      const card = (x, y, w, v, hi) => `<rect x="${x}" y="${y + 10}" width="${w}" height="130" rx="38" fill="${T.frame}" opacity=".35"/><rect x="${x}" y="${y}" width="${w}" height="130" rx="38" fill="#fff" stroke="${hi ? '#FFC233' : T.frame}" stroke-width="${hi ? 14 : 7}"/>${txt(x + w / 2, y + 96, v, 92)}`;
      let s = ground(720) + `<rect x="${x0 - 56}" y="246" width="${W + 112}" height="196" rx="60" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="${x0 - 56}" y="246" width="${W + 112}" height="196" rx="60" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>` + txt(x0 + 120, 384, sp.n, 116) + txt(x0 + 284, 378, '=', 96);
      for (let j = 0; j < m; j++) {
        const x = x0 + 330 + j * (cw + 84), k = r.got[j];
        if (j) s += txt(x - 42, 378, '+', 90);
        s += k == null ? `<rect x="${x}" y="279" width="${cw}" height="130" rx="38" fill="#FFF6D8" stroke="#E39A0B" stroke-width="6" stroke-dasharray="14 10"/>` : `<g class="${r.done ? '' : 'tap'} ${r.last === k ? 'pop' : ''}" data-act="slot" data-k="${j}">${card(x, 279, cw, sp.cards[k])}${hit(x, 279, cw, 130)}</g>`;
      }
      const tw = Math.min(216, Math.floor((1500 - (n - 1) * 24) / n)), tx = 800 - (n * tw + (n - 1) * 24) / 2;
      if (!r.done) sp.cards.forEach((v, k) => { if (r.got.includes(k)) return; const x = tx + k * (tw + 24); s += `<g class="tap ${r.shake ? 'shake' : ''}" data-act="card" data-k="${k}">${card(x, 560, tw, v, r.reveal && sp.parts.includes(v))}${hit(x - 8, 552, tw + 16, 150)}</g>`; });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done) return; const sp = r.spec; r.shake = false;
      if (a === 'slot') { if (k < r.got.length) { r.got.splice(k, 1); r.last = -1; A.sfx('tap'); draw(); } return; }
      if (a !== 'card' || r.got.includes(k) || r.got.length >= sp.parts.length) return;
      r.got.push(k); r.last = k; A.sfx('board');
      if (r.got.length === sp.parts.length) {
        const vals = r.got.map((i) => sp.cards[i]);
        if (vals.every((v) => sp.parts.includes(v))) return win();
        miss(vals.join(' + ')); r.got = []; r.last = -1; r.shake = true; if (r.tries >= 2) r.reveal = true; say(r.tries >= 2 ? 'splitNo2' : 'splitNo');
      }
      draw();
    },
  },
  /* 两个三位数比大小：两个数写在百、十、个三格里。先点从哪一位分出大小，再点大的（小的）那个数 */
  cmp3: {
    intro: (sp) => [[sp.direct ? (sp.ask === 'big' ? 'cmp3Big' : 'cmp3Small') : 'cmp3Tell']],
    start(r) { r.phase = r.spec.direct ? 'row' : 'col'; r.col = -1; r.bad = -1; r.badRow = -1; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      const sp = r.spec, N = [String(sp.a), String(sp.b)], X = [620, 800, 980], Y = [404, 584], lab = STR[S.lang].places, first = [0, 1, 2].find((i) => N[0][i] !== N[1][i]);
      let s = ground(720) + `<rect x="500" y="300" width="600" height="388" rx="56" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="500" y="300" width="600" height="388" rx="56" fill="#fff" stroke="${T.frame}" stroke-width="8"/><path d="M524 494H1076" stroke="${T.frame}" stroke-width="5" stroke-dasharray="4 14" stroke-linecap="round"/>`;
      X.forEach((x, k) => { s += `<rect x="${x - 60}" y="236" width="120" height="50" rx="25" fill="${HTO_C[k][0]}" stroke="${HTO_C[k][1]}" stroke-width="4"/>${txt(x, 274, lab[k], S.lang === 'zh' ? 34 : 28)}`; });
      if (r.col >= 0) s += `<rect x="${X[r.col] - 80}" y="314" width="160" height="360" rx="40" fill="#FFC233" opacity=".4"/>`;
      N.forEach((ds, j) => [...ds].forEach((c, i) => { s += txt(X[i], Y[j] + 48, c, 136); }));
      if (r.phase === 'col') X.forEach((x, k) => { const hint = r.reveal && k === first; s += `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="colp" data-k="${k}"><rect x="${x - 80}" y="314" width="160" height="360" rx="40" fill="#FFC233" fill-opacity="${hint ? 0.4 : 0}" stroke="${hint ? '#E39A0B' : '#A9B2EA'}" stroke-width="6" stroke-dasharray="14 12"/></g>`; });
      else N.forEach((ds, j) => { const y = Y[j], on = r.done && +ds === sp.ans, hint = r.reveal && !r.done && +ds === sp.ans; s += `<g class="${r.done ? '' : 'tap'} ${r.badRow === j ? 'shake' : ''}" data-act="rowp" data-k="${j}"><rect x="514" y="${y - 82}" width="572" height="164" rx="44" fill="${on ? '#2FD3B0' : '#FFC233'}" fill-opacity="${on ? 0.22 : 0}" stroke="${on ? '#149C80' : hint ? '#FFC233' : '#A9B2EA'}" stroke-width="${on || hint ? 12 : 6}" ${on || hint ? '' : 'stroke-dasharray="14 12"'}/></g>`; });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done) return; const sp = r.spec, N = [String(sp.a), String(sp.b)], first = [0, 1, 2].find((i) => N[0][i] !== N[1][i]);
      if (a === 'colp' && r.phase === 'col') {
        if (k === first) { r.col = k; r.phase = 'row'; r.hold = performance.now(); r.bad = -1; r.reveal = false; A.sfx('board'); ask(sp.ask === 'big' ? 'cmp3Big' : 'cmp3Small'); }
        else { r.bad = k; miss(); if (r.tries >= 2) r.reveal = true; say(k < first ? 'cmp3Same' : 'cmp3Left'); }
        return draw();
      }
      if (a !== 'rowp' || r.phase !== 'row' || performance.now() - r.hold < HOLD) return;   // 点完哪一位，连点的第二下会落在数上：不算
      const v = [sp.a, sp.b][k]; if (v === sp.ans) return win();
      r.badRow = k; miss(v); if (r.tries >= 2) r.reveal = true; say(sp.direct ? 'think' : 'cmp3RowNo'); draw();
    },
  },
  /* 放大数轴：0 到 1000 的线分成十段，点这个数在的那一段，线就放大成那一段；一层一层找，最后点它在的那个点 */
  zoom: {
    intro: () => [['zoomTell']],
    start(r) { r.step = 0; r.lo = 0; r.size = 1000; r.bad = -1; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      const sp = r.spec, sz = r.size / 10, last = r.step === sp.depth - 1, U = Math.min(spread(128, 10.6), 150), X0 = 800 - 5 * U, Y = 690, want = Math.floor((sp.n - r.lo) / sz);
      let s = ground(840) + numCard(String(sp.n), 400) + `<g class="${r.pop ? 'pop' : ''}"><rect x="${X0 - 34}" y="${Y - 14}" width="${U * 10 + 68}" height="28" rx="14" fill="${T.frame}"/>`;
      for (let k = 0; k <= 10; k++) {
        const x = X0 + k * U, v = r.lo + k * sz;
        s += `<path d="M${x} ${Y - 48}V${Y + 48}" stroke="${T.frame}" stroke-width="${k % 5 ? 8 : 12}" stroke-linecap="round"/>` + (!sp.bare || r.step === 0 || k % 5 === 0 ? txt(x, Y + 112, v, String(v).length > 3 ? 40 : 46, T.ink).replace('<text ', T.id === 'night' ? '<text ' : '<text stroke="#fff" stroke-width="9" stroke-linejoin="round" paint-order="stroke" ') : '');   // 这一排数字写在天上：夜空用白字，另外三套用深色字垫一圈白边，天深天浅都看得清
      }
      if (!last) for (let k = 0; k < 10; k++) { const x = X0 + k * U, hint = r.reveal && k === want; s += `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="seg" data-k="${k}"><rect x="${x + 9}" y="${Y - 60}" width="${U - 18}" height="120" rx="26" fill="${hint ? '#FFC233' : k % 2 ? '#DDF4FF' : '#fff'}" fill-opacity="${hint ? 0.8 : 0.6}" stroke="${hint ? '#E39A0B' : '#9EC9F0'}" stroke-width="5"/>${hit(x, Y - 76, U, 210)}</g>`; }
      else for (let k = 0; k <= 10; k++) { const x = X0 + k * U, v = r.lo + k * sz, on = r.done && v === sp.n, hint = r.reveal && !r.done && v === sp.n; s += `<g class="${r.done ? '' : 'tap'} ${r.bad === k ? 'shake' : ''}" data-act="dotp" data-k="${k}"><circle cx="${x}" cy="${Y}" r="34" fill="${on ? '#2FD3B0' : hint ? '#FFC233' : '#fff'}" stroke="${on ? '#149C80' : hint ? '#E39A0B' : T.frame}" stroke-width="8"/>${hit(x - U / 2, Y - 70, U, 200)}</g>`; }
      el.world.innerHTML = s + '</g>'; r.pop = false;
    },
    act(r, a, k) {
      if (r.done || performance.now() - r.hold < HOLD) return;   // 线刚放大，连点的第二下会落在新的一段上：不算
      const sp = r.spec, sz = r.size / 10, last = r.step === sp.depth - 1;
      if (a === 'seg' && !last) {
        if (k === Math.floor((sp.n - r.lo) / sz)) { r.lo += k * sz; r.size = sz; r.step++; r.hold = performance.now(); r.bad = -1; r.reveal = false; r.pop = true; A.sfx('board'); ask(r.step === sp.depth - 1 ? 'zoomTick' : 'zoomMore'); }
        else { r.bad = k; miss(`${r.lo + k * sz}–${r.lo + (k + 1) * sz}`); if (r.tries >= 2) r.reveal = true; say(r.tries >= 2 ? 'zoomNo2' : 'zoomNo'); }
        return draw();
      }
      if (a !== 'dotp' || !last) return;
      const v = r.lo + k * sz; if (v === sp.n) return win();
      r.bad = k; miss(v); if (r.tries >= 2) r.reveal = true; say(r.tries >= 2 ? 'zoomNo2' : 'zoomTickNo'); draw();
    },
  },
  /* ───────── 二年级上册 第 2 章：加法和减法（一） ───────── */
  /* 凑整十：38 + 5，把 5 拆成 2 和 3，先凑成 40，再加 3。先点对的拆法，再算 */
  bond: {
    // 老的出法只拆后面的数（sp.pairs，三位数，留给二年级下册第 8 章）；新的出法 sp.ways，拆前面的、拆后面的都有
    ways: (sp) => sp.ways || sp.pairs.map((pair, k) => ({ of: 'b', pair, ok: k === sp.good })),
    intro: (sp) => [[sp.ways && sp.ways.some((w) => w.of === 'a') ? (sp.op === '+' ? 'bond2Add' : 'bond2Sub') : (sp.op === '+' ? 'bondAdd' : 'bondSub') + (sp.hund ? 'H' : '')]],   // hund：拆的是几个十，先凑成（减到）整百
    start(r) { r.phase = 'split'; r.out = []; r.got = []; r.bad = -1; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    // 一种拆法写成两步。加法 8 + 7：拆后面 8 + 2 = 10，10 + 5 = 15；拆前面 3 + 7 = 10，10 + 5 = 15。
    // 减法 15 − 7：拆后面 15 − 5 = 10，10 − 2 = 8；拆前面 10 − 7 = 3，3 + 5 = 8
    steps(sp, w, done) {
      const [p, q] = w.pair, end = done ? sp.ans : '?';
      if (sp.op === '+') return w.of === 'b' ? `${sp.a} + ${p} = ${sp.a + p}　　${sp.a + p} + ${q} = ${end}` : `${q} + ${sp.b} = ${q + sp.b}　　${q + sp.b} + ${p} = ${end}`;
      return w.of === 'b' ? `${sp.a} − ${p} = ${sp.a - p}　　${sp.a - p} − ${q} = ${end}` : `${p} − ${sp.b} = ${p - sp.b}　　${p - sp.b} + ${q} = ${end}`;
    },
    draw(r) {
      const sp = r.spec, W = this.ways(sp), sg = sp.op === '+' ? '+' : '−', open = r.phase !== 'split', X = { a: 600, b: 1000 }, both = W.some((w) => w.of === 'a');
      const dot = (x, y, v, z = 1) => `<circle cx="${x}" cy="${y}" r="${56 * z}" fill="${v === '?' ? '#FFF6D8' : '#fff'}" stroke="${v === '?' ? '#E39A0B' : T.frame}" stroke-width="7" ${v === '?' ? 'stroke-dasharray="12 9"' : ''}/>${txt(x, y + 27 * z, v, 78 * z, v === '?' ? '#B36B00' : '#232A7A')}`;
      const fork = (x, pr) => `<path d="M${x - 18} 366L${x - 66} 402M${x + 18} 366L${x + 66} 402" stroke="${T.frame}" stroke-width="8" stroke-linecap="round"/>` + dot(x - 74, 452, pr[0]) + dot(x + 74, 452, pr[1]);
      const got = r.got.map((k) => W[k]), shown = { a: got.find((w) => w.of === 'a'), b: got.find((w) => w.of === 'b') };
      let s = ground(720) + `<rect x="380" y="214" width="840" height="${open ? 300 : 316}" rx="60" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="380" y="214" width="840" height="${open ? 300 : 316}" rx="60" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>`
        + txt(X.a, 346, sp.a, 116) + txt(800, 340, sg, 100) + txt(X.b, 346, sp.b, 116);
      for (const of of ['a', 'b']) { if (shown[of]) s += fork(X[of], shown[of].pair); else if (!open && (of === 'b' || both)) s += fork(X[of], ['?', '?']); }
      if (!open) {
        const n = W.length, gap = n > 3 ? 300 : 340;
        W.forEach((w, k) => {
          if (r.out.includes(k) || r.got.includes(k)) return; const x = 800 + (k - (n - 1) / 2) * gap, hint = r.reveal && w.ok;
          // 一张拆法：上面是要拆的那个数，下面两个小圆圈
          s += `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="sp" data-k="${k}"><rect x="${x - 130}" y="562" width="260" height="226" rx="50" fill="${T.frame}" opacity=".35"/><rect x="${x - 130}" y="552" width="260" height="226" rx="50" fill="#fff" stroke="${hint ? '#FFC233' : T.frame}" stroke-width="${hint ? 14 : 7}"/>`
            + (sp.ways ? txt(x, 622, w.of === 'a' ? sp.a : sp.b, 64) + `<path d="M${x - 12} 634L${x - 46} 664M${x + 12} 634L${x + 46} 664" stroke="${T.frame}" stroke-width="7" stroke-linecap="round"/>${dot(x - 58, 712, w.pair[0], 0.76)}${dot(x + 58, 712, w.pair[1], 0.76)}` : dot(x - 62, 665, w.pair[0], 0.86) + dot(x + 62, 665, w.pair[1], 0.86))
            + `${hit(x - gap / 2 + 4, 544, gap - 8, 244)}</g>`;
        });
      } else {
        // 点出来的拆法各写一行；答对以后，没点的那一种对的拆法也写出来，让孩子看到两种都行
        const rows = r.done ? W.filter((w) => w.ok) : got, two = rows.length > 1;
        rows.forEach((w, q) => { const y = two ? 552 + q * 104 : 560, h = two ? 94 : 110, fs = Math.min(two ? 60 : 70, Math.floor(1500 / [...this.steps(sp, w, true)].length)); s += `<rect x="330" y="${y}" width="940" height="${h}" rx="${two ? 44 : 50}" fill="#fff" stroke="${T.frame}" stroke-width="7"/>` + txt(800, y + h / 2 + fs * 0.36, this.steps(sp, w, r.done), fs); });
      }
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || a !== 'sp' || r.phase !== 'split' || r.out.includes(k) || r.got.includes(k)) return; const sp = r.spec, W = this.ways(sp), w = W[k];
      if (w.ok) {
        r.got.push(k); r.bad = -1; A.sfx('board');
        if (sp.two && r.got.length < W.filter((x) => x.ok).length) ask('bond2More');
        else { r.phase = 'ans'; ask('bondAsk'); choiceButtons(sp.opts, pickAns); }
      } else { r.out.push(k); r.bad = k; miss(w.pair.join(' , ')); if (r.tries >= 2) r.reveal = true; say(r.tries >= 2 ? 'bondNo2' : sp.ways ? 'bond2No' : (sp.op === '+' ? 'bondNoAdd' : 'bondNoSub') + (sp.hund ? 'H' : '')); }
      draw();
    },
  },
  /* 线段图：先点用加法还是减法，算式就写出来，再算。
     带着一件事的题（sp.story）：那几句短话写在最上面的一张牌子上，一句一行，点一下再听一遍；上面的题目条里只写这一步要做什么。
     第二档先从两张图里挑出画对的那一张（sp.models），第三档不给图（sp.blind），加减选错了才把图拿出来 */
  bar: {
    intro: (sp) => (sp.story ? [...sp.story, [sp.models ? 'storyModel' : 'barOp']] : [sp.sayk, ['barOp']]),
    tale: (sp) => sp.story.map(([k, v]) => t(k, v)).join(S.lang === 'zh' ? '' : ' '),
    start(r) {
      const sp = r.spec; r.phase = sp.models ? 'model' : 'op'; r.out = -1; r.mout = -1; r.help = !sp.blind; el.acts.innerHTML = '';
      if (!sp.story) return say(this.intro(sp));
      this.step(r, sp.models ? 'storyModel' : 'barOp', true, true);
    },
    // 带着一件事的题：题目条里写这一步的话；开头把那件事连着这一步一起念，后面只念这一步
    step(r, key, isAsk, withTale) {
      if (!r.spec.story) return isAsk ? ask(key) : say(key);
      clearTimeout(tipT); const text = promptText(key); el.prompt.classList.remove('pulse'); void el.prompt.offsetWidth; el.prompt.classList.add('pulse');
      if (S.voice) A.speak(withTale ? this.tale(r.spec) + (S.lang === 'zh' ? '' : ' ') + text : text, S.lang);
      if (isAsk) r.ask = lastSay;
    },
    draw(r) {
      const sp = r.spec, sg = sp.op === '+' ? '+' : '−', st = sp.story;
      let s = ground(720), top = 248, k = 1;   // top：线段图那张牌子的上边；k：它缩到多大
      if (st) {
        top = 158 + taleH(st) + 14; k = 0.85; s += taleCard(st);
      }
      const pic = (m, cy, z) => `<g transform="translate(800 ${cy}) scale(${z}) translate(-800 -340)">${picSvg({ pic: m }, 800, 340)}</g>`;
      if (r.phase === 'model') sp.models.forEach((m, q) => {
        if (r.mout === q) return; const cy = top + 6 + 92 + q * 204, hint = r.reveal && q === sp.good;
        s += `<g class="tap ${r.bad === q ? 'shake' : ''}" data-act="md" data-k="${q}">${pic(m, cy, 1)}${hint ? `<rect x="204" y="${cy - 98}" width="1192" height="196" rx="60" fill="none" stroke="#FFC233" stroke-width="14"/>` : ''}${hit(210, cy - 100, 1180, 200)}</g>`;
      });
      else if (r.help) s += st ? pic(sp.pic, top + 78, k) : picSvg(sp, 800, 340);
      if (r.phase === 'op') ['+', '−'].forEach((c, q) => { if (r.out === q) return; const x = 800 + (q ? 190 : -190), y = st ? 652 : 640, rad = st ? 90 : 98; s += `<g class="tap" data-act="opc" data-k="${q}"><circle cx="${x}" cy="${y}" r="${rad}" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><circle cx="${x}" cy="${y}" r="${rad}" fill="#fff" stroke="${T.frame}" stroke-width="8"/>${txt(x, y + 52, c, 156, q ? '#E0348C' : '#128AA3')}${hit(x - 112, y - 104, 224, 216)}</g>`; });
      else if (r.phase === 'ans') s += numCard(`${sp.x} ${sg} ${sp.y} = ${r.done ? sp.ans : '?'}`, st ? 646 : 640);
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      const sp = r.spec;
      if (a === 'tale') { if (S.voice) A.speak(this.tale(sp), S.lang); return; }   // 点那张牌子：把这件事再念一遍
      if (r.done) return;
      if (a === 'md' && r.phase === 'model' && r.mout !== k) {
        if (k === sp.good) { r.phase = 'op'; r.bad = -1; r.hold = performance.now(); A.sfx('board'); this.step(r, 'barOp', true); }
        else { r.mout = k; r.bad = k; miss(sp.op === '+' ? '−' : '+'); this.step(r, 'storyNoModel'); }   // 挑错的那张图，就是把加和减想反了的那一张
        return draw();
      }
      if (a !== 'opc' || r.phase !== 'op' || r.out === k || performance.now() - (r.hold || 0) < HOLD) return;   // 刚挑完图，连点的第二下会落在加号减号上：不算
      if ((k === 0) === (sp.op === '+')) { r.phase = 'ans'; A.sfx('board'); if (sp.story) ask('barCalc'); else say('barCalc'); choiceButtons(sp.opts, pickAns); }
      else { r.out = k; r.help = true; miss(k ? '−' : '+'); this.step(r, sp.op === '+' ? 'barNoAdd' : 'barNoSub'); }
      draw();
    },
  },
  /* 排成几排几列的队伍：一排一排（一列一列）点着数，数完写成乘法 */
  arr: {
    intro: (sp) => [['arrTell'], [sp.direct ? 'eqAsk' : sp.by === 'col' ? 'arrColGo' : 'arrRowGo']],
    start(r) { const sp = r.spec; r.on = []; r.phase = sp.direct ? 'ask' : 'count'; say(this.intro(sp)); if (sp.direct) choiceButtons(sp.opts, pickAns); else el.acts.innerHTML = ''; },
    draw(r) {
      const sp = r.spec, col = sp.by === 'col', all = r.done || r.reveal, big = r.phase === 'count' && !all;
      // 数的时候画大：能点的一排（一列）在手机上也够手指点。数完了缩小，给算式和选项让地方
      const sm = Math.min(96, 330 / sp.r, 1240 / sp.c), py = !big ? sm : col ? (sp.r <= 4 ? 110 : 96) : sp.r <= 4 ? 125 : 108, px = !big ? sm : col ? 125 : Math.min(py, 1240 / sp.c), rad = Math.min(px, py) * 0.32, B = big ? 32 : 23;
      const cy = big ? (col ? 462 : 480) : 356, x0 = 800 - (sp.c - 1) * px / 2 - (col ? 0 : B + 4), y0 = cy - (sp.r - 1) * py / 2 - (col ? B + 4 : 0);
      // 乘客站在一块垫子上；垫子右边（下边）留出写“数到几了”的地方
      const mx = x0 - px / 2 - 22, my = y0 - py / 2 - 16, mw = sp.c * px + 44 + (col ? 0 : 2 * B + 10), mh = sp.r * py + 32 + (col ? 2 * B + 10 : 0);
      let s = ground(720) + `<rect x="${mx}" y="${my + 10}" width="${mw}" height="${mh}" rx="52" fill="${T.frame}" opacity=".35"/><rect x="${mx}" y="${my}" width="${mw}" height="${mh}" rx="52" fill="url(#gcard)" stroke="${T.frame}" stroke-width="7"/>`;
      for (let i = 0; i < sp.g; i++) {
        const on = all || r.on.includes(i), num = !on ? null : all ? (i + 1) * sp.k : (r.on.indexOf(i) + 1) * sp.k;
        const bx = col ? x0 + i * px - px / 2 : x0 - px / 2, by = col ? y0 - py / 2 : y0 + i * py - py / 2, bw = col ? px : sp.c * px, bh = col ? sp.r * py : py;
        let g = on ? `<rect x="${bx + 4}" y="${by + 4}" width="${bw - 8}" height="${bh - 8}" rx="${Math.min(px, py) * 0.44}" fill="#FFE9A8" stroke="#FFC233" stroke-width="6"/>` : '';
        for (let j = 0; j < sp.k; j++) g += mini(col ? x0 + i * px : x0 + j * px, col ? y0 + j * py : y0 + i * py, rad, i);
        if (num != null) { const nx = col ? x0 + i * px : bx + bw + B + 6, ny = col ? by + bh + B + 6 : y0 + i * py; g += `<circle cx="${nx}" cy="${ny}" r="${B}" fill="${T.sign}"/><text x="${nx}" y="${ny + B * 0.36}" text-anchor="middle" font-family="${NUM}" font-size="${B * (num > 9 ? 0.95 : 1.15)}" font-weight="800" fill="#fff">${num}</text>`; }
        s += big && !on ? `<g class="tap" data-act="row" data-k="${i}">${g}${hit(bx, by, bw, bh)}</g>` : g;
      }
      if (!big) s += numCard(`${sp.g} × ${sp.k} = ${r.done ? sp.ans : '?'}`, 664);
      el.world.innerHTML = s;
    },
    act(r, a, i) {
      if (a !== 'row' || r.phase !== 'count' || r.on.includes(i)) return; r.on.push(i);
      if (r.on.length === r.spec.g) { A.sfx('ten'); r.phase = 'ask'; r.t0 = performance.now(); say([['mulSay', r.spec], ['eqAsk']]); choiceButtons(r.spec.opts, pickAns); } else A.sfx('board');
      draw();
    },
  },
  /* 小故事：读一件事，先挑用哪道算式来算，再算出来 */
  sent: {
    intro: (sp) => [...sp.story, ['sentAsk']],
    start(r) { r.phase = 'pick'; r.out = []; r.bad = -1; el.acts.innerHTML = ''; K.bar.step(r, 'sentAsk', true, true); },
    draw(r) {
      const sp = r.spec, y = 158 + taleH(sp.story) + 150;
      let s = ground(720) + taleCard(sp.story);
      if (r.phase === 'pick') sp.sen.forEach((label, q) => {
        const x = 800 + (q - 1) * 440, shut = r.out.includes(q), hint = r.reveal && q === sp.good;
        s += `<g class="${shut ? '' : 'tap'} ${r.bad === q ? 'shake' : ''}"${shut ? '' : ` data-act="sen" data-k="${q}"`}><rect x="${x - 200}" y="${y - 54}" width="400" height="118" rx="40" fill="${T.frame}" opacity=".35"/><rect x="${x - 200}" y="${y - 64}" width="400" height="118" rx="40" fill="${shut ? '#E4E7F5' : '#fff'}" stroke="${hint ? '#FFC233' : shut ? '#C9CEE8' : T.frame}" stroke-width="${hint ? 14 : 7}"/>`
          + txt(x, y + 17, label, 60, shut ? '#5A629F' : '#232A7A') + (shut ? '' : hit(x - 214, y - 72, 428, 136)) + `</g>`;
      });
      else s += numCard(`${sp.sen[sp.good]} = ${r.done ? sp.ans : '?'}`, y + 14);
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      const sp = r.spec;
      if (a === 'tale') { if (S.voice) A.speak(K.bar.tale(sp), S.lang); return; }   // 点那张牌子：把这件事再念一遍
      if (r.done || a !== 'sen' || r.phase !== 'pick' || r.out.includes(k)) return;
      if (k === sp.good) { r.phase = 'ans'; r.bad = -1; A.sfx('board'); ask('barCalc'); choiceButtons(sp.opts, pickAns); }
      else { r.out.push(k); r.bad = k; miss(sp.sen[k].replace(/ /g, '')); if (r.tries >= 2) r.reveal = true; K.bar.step(r, 'sentNo'); }
      draw();
    },
  },
  /* 一张图能写出哪几道算式：把对的都点出来 */
  fam: {
    intro: () => [['famAsk']],
    start(r) { r.on = []; r.out = []; r.need = r.spec.tix.filter((x) => x.ok).length; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      const tix = r.spec.tix, n = tix.length, top = Math.ceil(n / 2), side = r.spec.pic.t === 'arr', W = side ? 420 : 440;   // side：图是排好队的乘客，要画大才数得清，放左边，算式在右边排两列
      let s = ground(720) + (side ? picSvg(r.spec, 400, 452) : picSvg(r.spec, 800, 318));
      tix.forEach((tk, k) => {
        const row = k < top ? 0 : 1, cnt = row ? n - top : top, x = side ? 920 + (k % 2) * W : 800 + ((row ? k - top : k) - (cnt - 1) / 2) * W, y = side ? 338 + Math.floor(k / 2) * 148 : 520 + row * 150, on = r.on.includes(k), shut = r.out.includes(k), hintOn = r.reveal && tk.ok && !on, live = !on && !shut;
        s += `<g class="${live ? 'tap' : ''} ${r.bad === k ? 'shake' : ''}"${live ? ` data-act="fam" data-k="${k}"` : ''}><rect x="${x - 200}" y="${y - 54}" width="400" height="118" rx="40" fill="${T.frame}" opacity=".35"/><rect x="${x - 200}" y="${y - 64}" width="400" height="118" rx="40" fill="${on ? '#DDF8F0' : shut ? '#E4E7F5' : '#fff'}" stroke="${on ? '#14A98B' : hintOn ? '#FFC233' : shut ? '#C9CEE8' : T.frame}" stroke-width="${hintOn ? 14 : 7}"/>`
          + txt(x, y + 17, tk.label, 60, shut ? '#5A629F' : '#232A7A') + (live ? hit(x - W / 2 + 6, y - 72, W - 12, 136) : '') + `</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || a !== 'fam' || r.on.includes(k) || r.out.includes(k)) return; const tk = r.spec.tix[k];
      if (tk.ok) { r.on.push(k); r.bad = null; A.sfx('board'); if (r.on.length === r.need) return win(); return draw(); }
      r.out.push(k); r.bad = k; miss(tk.label.replace(/ /g, '')); if (r.tries >= 2) r.reveal = true; say(r.tries >= 2 ? 'famSee' : 'famNo'); draw();
    },
  },
  /* 竖式：从个位起一位一位算，点下面的数字。加法满十要进一，减法不够减要从左边借。
     help 是 auto：进位、借位由游戏来做；tap：孩子自己点小格子、点左边的数；none：不用点，点了也算 */
  col: {
    intro: (sp) => [[sp.op === '+' ? 'colAdd' : 'colSub']],
    start(r) {
      const sp = r.spec; r.top = dg3(sp.a); r.bt = dg3(sp.b); r.exp = dg3(sp.ans); r.out = [null, null, null]; r.cry = [0, 0, 0]; r.lent = [0, 0]; r.c = 2; r.ct = 0; r.pend = -1; r.badKey = -1; r.badCry = -1; r.hold = 0;
      el.acts.innerHTML = ''; const more = this.enter(r); say(more ? [...this.intro(sp), [more]] : this.intro(sp)); if (more) this.asks(r);
    },
    // 这一题问的一直是“从个位算起”：替孩子借好的那一句、叫孩子点小格子的那一句，做完那一步就不留了
    asks(r) { r.ask = [this.intro(r.spec), undefined]; },
    // 走到一位上。减法第一档：这一位不够减，游戏先替孩子借好，返回要念的那句话
    enter(r) { const sp = r.spec, c = r.c; if (sp.op !== '-' || sp.help !== 'auto' || r.top[c] >= r.bt[c]) return null; return this.borrow(r) ? 'colBorZ' : c === 2 ? 'colBor1' : 'colBor2'; },
    // 给正在算的这一位借一个。左边是 0，就先从更左边借（返回 true）
    borrow(r) { const c = r.c; let z = false; if (r.top[c - 1] === 0) { r.top[c - 2]--; r.top[c - 1] = 10; r.lent[c - 2]++; z = true; } r.top[c - 1]--; r.top[c] += 10; r.lent[c - 1]++; return z; },
    draw(r) { el.world.innerHTML = ground(720) + colSvg(r) + (r.done ? '' : digitRow(r, 728)); },
    // 这一位写对了：把进位、借位的记号补上，走到前面一位
    fill(r, helped) {
      const sp = r.spec, c = r.c; r.out[c] = r.exp[c]; r.badKey = -1; r.ct = 0;
      if (sp.op === '-') { if (r.top[c] < r.bt[c]) this.borrow(r); }   // 心里借过了
      else if (c > 0 && cin3(sp.a, sp.b, c - 1) && !r.cry[c - 1]) {
        if (sp.help === 'tap' && !helped) { r.pend = c - 1; ask(c === 2 ? 'colCarryTap1' : 'colCarryTap2'); draw(); return; }
        r.cry[c - 1] = 1; if (sp.help === 'auto' && !helped) { say(c === 2 ? 'colCarry1' : 'colCarry2'); return this.next(r, helped, true); }
      }
      this.next(r, helped, helped);
    },
    // told：刚说了一句这一步的话（“向十位进一”“我帮你写上了”），让它说完
    next(r, helped, told) {
      r.c--; if (r.c < 0 || !r.exp.slice(0, r.c + 1).some((d) => d > 0)) { r.c = -1; return win(); }   // 前面几位都是 0，就不用写了
      const more = this.enter(r); if (more) say(helped ? [['colHelp'], [more]] : more); else if (!told) unhint(r); draw();
    },
    act(r, a, k) {
      if (r.done) return; const sp = r.spec, c = r.c, sub = sp.op === '-', now = performance.now();
      if (a === 'cry') {   // 加法：点小格子，进一
        if (sub || r.cry[k] || now - r.hold < HOLD) return;
        if (k === c - 2 && cin3(sp.a, sp.b, k)) return say(r.pend === 1 ? 'colCarryTap1' : 'colAdd');   // 百位的那一格点早了：要进，还没轮到
        if (r.pend !== k && !(k === c - 1 && cin3(sp.a, sp.b, k))) { r.badCry = k; miss(); say('colNoCarry'); draw(); return; }   // 等着点的那一格；或者这一位还没写，先把进位点上
        r.cry[k] = 1; r.badCry = -1; r.hold = now; A.sfx('board');
        if (r.pend === k) { r.pend = -1; this.asks(r); return this.next(r); }
        unhint(r); return draw();
      }
      if (a === 'bor') {   // 减法：点左边的数，借一个给右边
        if (!sub || sp.help === 'auto' || now - r.hold < HOLD) return;
        const da = dg3(sp.a), db = dg3(sp.b), bu = da[2] < db[2], want = [da[1] - bu < db[1] ? 1 : 0, bu ? 1 : 0];   // 百位、十位各要借出去几次
        if (r.lent[k] >= want[k] || r.out[k + 1] != null) { miss(); say(r.top[c] < r.bt[c] ? 'colBorTap1' : 'colNoNeed'); return draw(); }
        if (r.top[k] === 0) return say('colZero');
        r.top[k]--; r.top[k + 1] += 10; r.lent[k]++; r.hold = now; A.sfx('board'); unhint(r); return draw();
      }
      if (a !== 'key' || k < 0 || c < 0 || twice(r, k)) return;
      if (r.pend >= 0) return say(r.pend === 1 ? 'colCarryTap1' : 'colCarryTap2');
      A.sfx('tap');
      if (k === r.exp[c]) return this.fill(r);
      r.badKey = k; r.ct++; miss(`${STR[S.lang].places[c]} ${k}`);
      if (r.ct >= 3) { say('colHelp'); return this.fill(r, true); }
      if (!sub) say(cin3(sp.a, sp.b, c) && k === (r.exp[c] + 9) % 10 ? 'colCarryIn' : 'colNo');
      else if (r.top[c] < r.bt[c] && sp.help !== 'auto') say(c === 1 ? 'colBorTap2' : r.top[1] === 0 ? 'colZero' : 'colBorTap1');
      else say(c < 2 && lent3(sp.a, sp.b, c) && k === (r.exp[c] + 1) % 10 ? 'colBorrowed' : 'colNo');
      draw();
    },
  },
  /* 找错：一道算完的竖式，有一位算错了。先把它点出来，再改对 */
  colfix: {
    intro: () => [['cfFind']],
    start(r) { const sp = r.spec; r.top = dg3(sp.a); r.exp = dg3(sp.ans); r.cry = [0, 0, 0]; r.c = -1; r.phase = 'find'; r.tried = []; r.badKey = -1; r.hintKey = -1; r.ft = 0; r.hold = 0; el.acts.innerHTML = ''; say(this.intro(sp)); },
    draw(r) { el.world.innerHTML = ground(720) + colSvg(r) + (r.phase === 'fix' && !r.done ? digitRow(r, 728) : ''); },
    act(r, a, k) {
      if (r.done) return; const sp = r.spec, lab = STR[S.lang].places;
      if (a === 'ad' && r.phase === 'find') {
        if (r.tried.includes(k)) return;
        if (k === sp.k) { r.phase = 'fix'; r.c = k; r.hold = performance.now(); A.sfx('board'); ask('cfFix'); }
        else { r.tried.push(k); miss(`${lab[k]} ✗`); if (r.tries >= 2) r.reveal = true; say(r.tries >= 2 ? 'seeAns' : 'cfNo'); }
        return draw();
      }
      if (a !== 'key' || r.phase !== 'fix' || k < 0 || performance.now() - r.hold < HOLD || twice(r, k)) return;
      A.sfx('tap');
      if (k === r.exp[sp.k]) return win();
      r.badKey = k; r.ft++; miss(`${lab[sp.k]} ${k}`);
      if (r.ft >= 2) r.hintKey = r.exp[sp.k];
      say(r.ft >= 2 ? 'seeAns' : 'colNo'); draw();
    },
  },
  /* 方块：加法把两个数的方块放在一起，哪一格满了十个就点一下，换成左边的一个；
     减法要拿走下面的数，哪一位不够拿，就点它左边的一格，拆开一个。弄好了按按钮，再回答是多少 */
  regroup: {
    intro: (sp) => (sp.op === '+' ? [['rgAdd'], ['rgAdd2']] : [['rgSub'], ['rgSub2']]),
    start(r) { const sp = r.spec, da = dg3(sp.a), db = dg3(sp.b); r.n = sp.op === '+' ? da.map((v, k) => v + db[k]) : da; r.bt = db; r.brk = [0, 0, 0]; r.phase = 'work'; r.flash = -1; r.hold = 0; r.badCol = -1; say(this.intro(sp)); this.ui(r); },
    ui(r) {
      if (r.phase !== 'work') return; const sp = r.spec, sub = sp.op === '-';
      actionButtons([{ label: t(sub ? 'takeBtn' : 'okBtn'), tip: sub ? 'takeAway' : 'okDone', cls: 'go', fn: () => {
        if (r.done || r.phase !== 'work' || performance.now() - r.hold < HOLD) return;
        const bad = [2, 1].find((k) => (sub ? r.n[k] < r.bt[k] : r.n[k] >= 10));
        if (bad !== undefined) { r.badCol = bad; miss(); say(sub ? 'rgLack' : 'rgMore'); return draw(); }
        if (sub) r.n = r.n.map((v, k) => v - r.bt[k]);
        r.phase = 'ans'; r.flash = -1; r.badCol = -1; A.sfx('board'); say(sub ? 'rgAskLeft' : 'rgAskSum'); choiceButtons(sp.opts, pickAns); draw();
      } }]);
    },
    draw(r) {
      const sp = r.spec, sub = sp.op === '-', CX = [410, 830, 1220], XL = [200, 620, 1040, 1400], lab = STR[S.lang].places, work = r.phase === 'work' && !r.done;
      let s = ground(790) + `<rect x="200" y="176" width="1200" height="600" rx="56" fill="${T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="200" y="176" width="1200" height="600" rx="56" fill="#fff" stroke="${T.frame}" stroke-width="8"/>`
        + `<path d="M620 262V760M1040 262V760" stroke="${T.frame}" stroke-width="5" stroke-dasharray="4 14" stroke-linecap="round"/>`
        + `<rect x="${800 - 250}" y="190" width="500" height="62" rx="31" fill="#EEF0FF"/>${txt(800, 240, `${sp.a} ${sub ? '−' : '+'} ${sp.b}${r.done ? ' = ' + sp.ans : ''}`, 52)}`;
      [0, 1, 2].forEach((k) => {
        const c = HTO_C[k], cx = CX[k], n = r.n[k], full = !sub && work && n >= 10, pop = (j) => (r.flash === k && j >= n - (sub ? 10 : 1) ? ' class="pop"' : '');
        let b = `<rect x="${cx - 50}" y="266" width="100" height="42" rx="21" fill="${c[0]}" stroke="${c[1]}" stroke-width="4"/>${txt(cx, 298, lab[k], S.lang === 'zh' ? 30 : 24)}`;
        for (let j = 0; j < n; j++) {
          if (k === 0) { const x = cx + (j % 3 - 1) * 106 - 48, y = 328 + Math.floor(j / 3) * 106; b += `<g${pop(j)}><rect x="${x}" y="${y}" width="96" height="96" rx="13" fill="${c[0]}" stroke="${c[1]}" stroke-width="5"/><path d="${K9.map((q) => `M${x + 6} ${(y + q * 9.6).toFixed(1)}H${x + 90}M${(x + q * 9.6).toFixed(1)} ${y + 6}V${y + 90}`).join('')}" stroke="${c[1]}" stroke-width="2" opacity=".45"/></g>`; }
          else if (k === 1) { const x = cx + (j % 10 - 4.5) * 30 - 10, y = 328 + Math.floor(j / 10) * 112; b += `<g${pop(j)}><rect x="${x}" y="${y}" width="20" height="96" rx="7" fill="${c[0]}" stroke="${c[1]}" stroke-width="4"/><path d="${K9.map((q) => `M${x + 4} ${(y + q * 9.6).toFixed(1)}H${x + 16}`).join('')}" stroke="${c[1]}" stroke-width="2" opacity=".55"/></g>`; }
          else { const x = cx + (j % 5 - 2) * 34 - 12, y = 328 + Math.floor(j / 5) * 34 + (j >= 10 ? 16 : 0); b += `<rect${pop(j)} x="${x}" y="${y}" width="24" height="24" rx="7" fill="${c[0]}" stroke="${c[1]}" stroke-width="4"/>`; }
        }
        if (full && sp.frame) b += k === 1 ? `<rect x="${cx - 156}" y="318" width="312" height="116" rx="18" fill="none" stroke="#FF6BB5" stroke-width="5" stroke-dasharray="12 9"/>` : `<rect x="${cx - 90}" y="318" width="180" height="78" rx="16" fill="none" stroke="#FF6BB5" stroke-width="5" stroke-dasharray="12 9"/>`;
        if (sub && work) { const lack = n < r.bt[k]; b += `<rect x="${cx - 70}" y="694" width="140" height="62" rx="31" fill="${lack && sp.frame ? '#FFE3F0' : '#EEF0FF'}" stroke="${lack && sp.frame ? '#FF6BB5' : T.frame}" stroke-width="5"/>${txt(cx, 742, '− ' + r.bt[k], 46, lack && sp.frame ? '#B81456' : '#232A7A')}`; }
        const can = work && (sub || k > 0);
        s += can ? `<g class="tap ${r.badCol === k ? 'shake' : ''}" data-act="rg" data-k="${k}">${b}${hit(XL[k] + 10, 258, XL[k + 1] - XL[k] - 20, sub ? 430 : 506)}</g>` : `<g class="${r.badCol === k ? 'shake' : ''}">${b}</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || a !== 'rg' || r.phase !== 'work') return; const sp = r.spec, now = performance.now();
      if (now - r.hold < HOLD) return;
      if (sp.op === '+') {
        if (r.n[k] < 10) { r.badCol = k; miss(); say('rgNot'); return draw(); }
        r.n[k] -= 10; r.n[k - 1]++; r.flash = k - 1; say(k === 2 ? 'rgOnes' : 'rgTens');
      } else {
        const da = dg3(sp.a), bu = da[2] < r.bt[2], want = [da[1] - bu < r.bt[1] ? 1 : 0, bu ? 1 : 0, 0];   // 百、十各要拆几个，个位不用拆
        if (r.n[k] < r.bt[k] && !(want[k] > r.brk[k])) return say('rgSub');   // 点的是不够拿的那一格自己：该点它左边的
        if (k === 2 || r.brk[k] >= want[k]) { r.badCol = k; miss(); say('rgNoNeed'); return draw(); }
        if (r.n[k] === 0) return say('rgEmpty');
        r.n[k]--; r.n[k + 1] += 10; r.brk[k]++; r.flash = k + 1; say(k === 1 ? 'rgBrkT' : 'rgBrkH');
      }
      r.hold = now; r.badCol = -1; A.sfx('board'); draw();
    },
  },
  /* ───────── 二年级下册 第 8 章：心算 ───────── */
  /* 加（减）九十几：先走一大步（100），多走了几，再一小步一小步退回来。牌子上写着算式，旁边记着现在一共加（减）了多少。
     第三档不动手，直接算；答错两次才把两步写出来 */
  near: {
    intro: (sp) => (sp.direct ? [['calc']] : [[sp.op === '+' ? 'nearAdd' : 'nearSub'], [sp.op === '+' ? 'nearGoAdd' : 'nearGoSub']]),
    start(r) { const sp = r.spec; r.big = 0; r.small = 0; r.hist = []; r.phase = sp.direct ? 'ask' : 'move'; say(this.intro(sp)); if (sp.direct) choiceButtons(sp.opts, pickAns); else this.ui(r); },
    moved: (r) => r.big * 100 - r.small,
    toAsk(r, help) { const sp = r.spec; r.phase = 'ask'; r.t0 = performance.now(); r.big = 1; r.small = sp.k; r.hist = []; if (help) say([['nearHelp'], ['nearAsk']]); else ask('nearAsk'); choiceButtons(sp.opts, pickAns); draw(); },
    ui(r) {
      if (r.phase !== 'move') return;
      const sp = r.spec, add = sp.op === '+';
      const jump = () => { if (r.done) return; if (r.big) { A.sfx('wrong'); say(add ? 'nearOnceAdd' : 'nearOnceSub'); return; } r.big = 1; r.hist.push('b'); A.sfx('hop10'); draw(); };   // 大步只走一次；再按不算错，只说一句
      const step = () => { if (r.done) return; if (!r.big) { A.sfx('wrong'); say('nearBig'); return; } if (r.small >= 5) { A.sfx('wrong'); return; } r.small++; r.hist.push('s'); A.sfx('hop'); draw(); };   // 还没走大步就按小步：只是早了，不算错
      zoneButtons([{ big: add ? '+100' : '−100', label: t('nearBigL'), tip: add ? 'near100a' : 'near100s', cls: 'ten', fn: jump }, { big: add ? '−1' : '+1', label: t(add ? 'nearBackL' : 'nearFwdL'), tip: add ? 'near1a' : 'near1s', cls: 'one', fn: step }], [
        ...undoTools(() => { if (r.done || !r.hist.length) return; if (r.hist.pop() === 'b') r.big = 0; else r.small--; A.sfx('tap'); draw(); }, () => { if (r.done) return; r.big = 0; r.small = 0; r.hist = []; A.sfx('tap'); draw(); }),
        { label: t('okBtn'), tip: 'okDone', icon: I_GO, cls: 'go', fn: () => {
          if (r.done) return;
          if (this.moved(r) === sp.b) { A.sfx('right'); return this.toAsk(r); }
          miss((add ? '+' : '−') + this.moved(r));
          // 错到第三次，替孩子走好，直接问到了几号站
          if (r.tries >= 3) return this.toAsk(r, true);
          say('nearNo'); draw();
        } },
      ]);
      syncTools(r);
    },
    // 两步写成一行：245 + 100 = 345　　345 − 2 = ?
    steps(sp, done) { const add = sp.op === '+'; return `${sp.a} ${add ? '+' : '−'} 100 = ${sp.far}　　${sp.far} ${add ? '−' : '+'} ${sp.k} = ${done ? sp.ans : '?'}`; },
    row(text, y) { const fs = Math.min(70, Math.round(1500 / [...text].length)), w = [...text].length * fs * 0.6 + 120; return `<rect x="${800 - w / 2}" y="${y}" width="${w}" height="110" rx="50" fill="#fff" stroke="${T.frame}" stroke-width="7"/>` + txt(800, y + 55 + fs * 0.36, text, fs); },
    draw(r) {
      const sp = r.spec, add = sp.op === '+', sym = add ? '+' : '−', Y = 640;
      if (sp.direct) { el.world.innerHTML = ground(600) + numCard(cardEq(`${sp.a} ${sym} ${sp.b}`, r.done ? sp.ans : '?'), 400) + (r.reveal || r.done ? this.row(this.steps(sp, r.done), 520) : ''); return; }
      const move = r.phase === 'move', X0 = add ? 300 : 1300, X1 = add ? 1300 : 300, dir = add ? -1 : 1, GAP = 86, at = r.big ? X1 + dir * r.small * GAP : X0, m = this.moved(r);
      const here = !r.big ? sp.a : !r.small ? sp.far : r.done ? sp.ans : '?';   // 退回来以后车上的号先不写：到了几号站要自己算
      const dotAt = (x, big) => `<circle cx="${x}" cy="${Y + 6}" r="${big ? 17 : 11}" fill="#fff" stroke="${T.sign}" stroke-width="${big ? 7 : 5}"/>`;
      let s = rail(Y) + ground(Y + 24) + dotAt(X0, true) + dotAt(X1, true) + txt(X0, Y + 104, sp.a, 58, T.ink) + txt(X1, Y + 104, r.big ? sp.far : '?', 58, r.big ? T.ink : T.inkSoft);
      for (let j = 1; j <= 5; j++) s += dotAt(X1 + dir * j * GAP, false);
      if (r.big) {
        s += `<path d="M${X0} ${Y - 40}Q800 ${Y - 300} ${X1} ${Y - 40}" fill="none" stroke="#2FB8D3" stroke-width="9" stroke-linecap="round" stroke-dasharray="4 20"/>` + txt(800, Y - 196, `${sym}100`, 60, T.ink);
        for (let j = 1; j <= r.small; j++) { const xa = X1 + dir * (j - 1) * GAP, xb = X1 + dir * j * GAP; s += `<path d="M${xa} ${Y - 14}Q${(xa + xb) / 2} ${Y - 74} ${xb} ${Y - 14}" fill="none" stroke="#FF6BB5" stroke-width="7" stroke-linecap="round"/>`; }
      }
      s += `<g style="transform:translate(${at}px,0px)"><g transform="translate(0 ${Y - 772 * 0.2}) scale(0.2)">${engine(skin(), -246, r.mood)}</g><rect x="-80" y="${Y - 232}" width="160" height="76" rx="38" fill="${T.sign}" opacity=".4" transform="translate(0 10)"/><rect x="-80" y="${Y - 242}" width="160" height="76" rx="38" fill="url(#gcard)" stroke="${T.sign}" stroke-width="6"/><text x="0" y="${Y - 186}" text-anchor="middle" font-family="${NUM}" font-size="50" font-weight="800" fill="${T.sign}">${here}</text></g>`;
      // 上面：牌子上的算式，旁边记着现在一共加（减）了多少；走对了以后换成两步写成的一行
      if (move) s += cardAt(`${sp.a} ${sym} ${sp.b}`, 560, 322, 0.8) + `<g transform="translate(1060 322)"><rect x="-150" y="-62" width="300" height="118" rx="52" fill="#E8C76A" opacity=".5" transform="translate(0 9)"/><rect x="-150" y="-62" width="300" height="118" rx="52" fill="#FFE9A8" stroke="${m === sp.b ? '#3CCB7F' : '#E8C76A'}" stroke-width="${m === sp.b ? 12 : 8}"/>${txt(0, 30, `${sym} ${m}`, 88)}</g>`;
      else s += this.row(this.steps(sp, r.done), 262);
      el.world.innerHTML = s;
      if (move) syncTools(r);
    },
  },
  /* ───────── 第 9 章：圆圈里填符号。a ○ b = c，四个符号里只有一个填进去算式才对 ───────── */
  sym: {
    S4: ['+', '−', '×', '÷'], S3: ['>', '<', '='],   // 比钱数的时候，圆圈里填的是大于号、小于号、等于号
    intro: (sp) => [[sp.cmp ? 'cmpSignAsk' : 'symAsk']],
    start(r) { r.out = []; r.bad = -1; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      const sp = r.spec, S4 = sp.cmp ? this.S3 : this.S4, cx = sp.cmp ? 0 : -130, fs = (x) => labSize(x, 112, 380);
      let s = ground(580) + `<g transform="translate(800 366)"><rect x="-520" y="-112" width="1040" height="224" rx="70" fill="${T.frame}" opacity=".4" transform="translate(0 10)"/><rect x="-520" y="-112" width="1040" height="224" rx="70" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>`
        + (sp.frac ? fracT(-300, 2, sp.fa, 86) : sp.cmp ? txt(-300, fs(sp.la) * 0.36, sp.la, fs(sp.la)) : txt(-330, 44, sp.a, 128)) + (r.done ? `<circle cx="${cx}" cy="0" r="70" fill="#FFE9A8" stroke="#3CCB7F" stroke-width="10"/>` + txt(cx, 42, S4[sp.ans], 116) : `<circle cx="${cx}" cy="0" r="70" fill="#FFF6D8" stroke="#E39A0B" stroke-width="8" stroke-dasharray="14 10"/>`)
        + (sp.frac ? fracT(300, 2, sp.fb, 86) : sp.cmp ? txt(300, fs(sp.lb) * 0.36, sp.lb, fs(sp.lb)) : txt(50, 44, sp.b, 128) + txt(210, 40, '=', 116) + txt(370, 44, sp.c, 128)) + '</g>';
      // 比分数：点错一次，下面把两个分数画成同样长的纸条
      if (sp.frac && (r.out.length || r.done)) s += strip(290, 524, 420, 56, frD(sp.fa), frN(sp.fa)) + strip(890, 524, 420, 56, frD(sp.fb), frN(sp.fb), { col: BLOB[0] });
      S4.forEach((v, k) => {
        const x = 800 + (k - (S4.length - 1) / 2) * 270, y = 740, shut = r.out.includes(k), hint = r.reveal && k === sp.ans && !r.done, c = BLOB[(k * 2 + 1) % 5];
        if (r.done && k !== sp.ans) return;
        s += `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="sym" data-k="${k}"${shut ? ' opacity=".4"' : ''}><circle cx="${x}" cy="${y + 10}" r="100" fill="${T.frame}" opacity=".35"/><circle cx="${x}" cy="${y}" r="100" fill="#fff" stroke="${hint ? '#FFC233' : c}" stroke-width="${hint ? 18 : 12}"/>${txt(x, y + 44, v, 128)}${hit(x - 130, y - 118, 260, 240)}</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || a !== 'sym' || r.out.includes(k)) return; const sp = r.spec;
      if (k === sp.ans) return win();
      r.out.push(k); r.bad = k; miss((sp.cmp ? this.S3 : this.S4)[k]);
      if (r.tries >= 2 || (sp.cmp && r.out.length >= 2)) { r.reveal = true; say('seeAns'); } else say(sp.cmp ? 'cmpSignNo' : 'symNo');
      draw();
    },
  },
  /* 加挂一节车：上面一列是知道的那道（6 × 3 = 18），下面一列自己挂上、摘下，挂成牌子上的几个几，再说一共多少位。
     两列车从左边对齐，挂好以后，多出来（少掉）的那一节画出来：多一节，就多一个 3 */
  hook: {
    intro: (sp) => [['mulSay', { g: sp.to, k: sp.k }], ['hookSet']],
    start(r) { const sp = r.spec; r.n = sp.g; r.top = Math.min(10, Math.max(sp.g, sp.to) + 2); r.pop = -1; r.phase = 'move'; say(this.intro(sp)); this.ui(r); },   // top：下面一列最多挂到几节。按它定每节画多大，挂的时候车不忽大忽小
    ui(r) {
      if (r.phase !== 'move') return;
      const go = (d) => () => { if (r.done || r.phase !== 'move') return; const n = Math.max(1, Math.min(r.top, r.n + d)); if (n === r.n) return; r.pop = d > 0 ? n - 1 : -1; r.n = n; A.sfx(d > 0 ? 'board' : 'tap'); draw(); };
      actionButtons([{ label: t('hookAdd'), tip: 'call', big: '+', fn: go(1) }, { label: t('hookOff'), tip: 'slotOut', big: '−', cls: 'soft', fn: go(-1) }, { label: t('depart'), tip: 'depart', cls: 'go', fn: () => K.hook.check(r) }]);
    },
    check(r) {
      if (r.done || r.phase !== 'move') return; const sp = r.spec;
      if (r.n === sp.to) return this.toAsk(r, false);
      miss(`${r.n} × ${sp.k}`); if (r.tries >= 2) r.reveal = true;
      if (r.tries >= 3) { r.n = sp.to; return this.toAsk(r, true); }   // 错到第三次，替孩子挂好
      say('hookNo'); draw();
    },
    toAsk(r, helped) { const [key, v] = r.spec.askQ; r.phase = 'ask'; r.t0 = performance.now(); r.reveal = false; r.pop = -1; r.ask0 = r.tries; if (helped) say([['adjHelp'], [key, v]]); else { A.sfx('ten'); ask(key, v); } choiceButtons(r.spec.opts, pickAns); draw(); },
    draw(r) {
      const sp = r.spec, { g, to, k } = sp, move = r.phase === 'move' && !r.done, w = boxW(k) + 26, z = Math.min(0.94, 1400 / (r.top * w), 104 / boxH(k)), X0 = 100, U = w * z, H = boxH(k) * z, Y = [430, 690], lo = Math.min(g, to), hi = Math.max(g, to);
      const row = (n, y, base0, o = {}) => { let q = ''; for (let i = 0; i < n; i++) { const cx = X0 + U * (i + 0.5); q += (i ? `<path d="M${f1(cx - U / 2 - 16 * z)} ${f1(y - 34 * z)}h${f1(32 * z)}" stroke="${T.dark}" stroke-width="${f1(11 * z)}" stroke-linecap="round"/>` : '') + `<g${i === o.pop ? ' class="pop"' : ''}><g transform="translate(${f1(cx)} ${y}) scale(${z.toFixed(3)}) translate(0 -600)">${box(0, k, k, base0 + i * k, { hi: o.hi && o.hi(i) })}</g></g>`; } return q; };
      const line = (y) => `<rect x="60" y="${y - 2}" width="1480" height="10" rx="5" fill="${T.rail}"/><rect x="60" y="${y + 6}" width="1480" height="4" rx="2" fill="${T.railD}"/>`;
      let s = ground(740) + line(Y[0]) + line(Y[1]) + row(g, Y[0], 0) + row(r.n, Y[1], 0, { pop: r.pop, hi: (i) => !move && !r.done && i >= g });
      s += cardAt(`${g} × ${k} = ${g * k}`, 340, 250, 0.62) + cardAt(move ? `${to} × ${k}` : `${to} × ${k} = ${r.done ? sp.ans : '?'}`, 340, 520, 0.62);
      // 提示该看牌子上的哪个数：要挂成几节
      if (r.reveal && move) s += `<circle cx="${340 - 55}" cy="512" r="${to > 9 ? 46 : 38}" fill="none" stroke="#FF6BB5" stroke-width="8" stroke-dasharray="14 10"/>`;
      if (!move) {   // 两列车比一比：一样多的一截画一条竖线，多出来（少掉）的写上多几（少几）
        const xa = X0 + U * lo, xb = X0 + U * hi, d = (hi - lo) * k;
        s += `<path d="M${f1(xa)} ${Y[0] - H - 44}V${Y[1] + 24}" stroke="#232A7A" stroke-width="6" stroke-dasharray="14 12" stroke-linecap="round"/>`;
        if (to < g) for (let i = to; i < g; i++) s += `<rect x="${f1(X0 + U * i + 13 * z)}" y="${f1(Y[1] - 19 * z - H)}" width="${f1(U - 26 * z)}" height="${f1(H)}" rx="${f1(32 * z)}" fill="#fff" fill-opacity=".45" stroke="#E39A0B" stroke-width="6" stroke-dasharray="14 10"/>`;
        if (r.tries > r.ask0 || r.done) s += `<rect x="${f1((xa + xb) / 2 - 62)}" y="${Y[1] - H - 106}" width="124" height="70" rx="35" fill="#FFF6D8" stroke="#E39A0B" stroke-width="6"/>` + txt((xa + xb) / 2, Y[1] - H - 53, (to > g ? '+' : '−') + d, 52, '#8A4B00');
      }
      el.world.innerHTML = s;
    },
    act() {},
  },
  /* 切一切、涂一涂：一整条纸，按“多切一份”“少切一份”切成几份，点一点涂上几份，做出牌子上的分数。
     rest：纸条已经切好、涂了几份，把剩下的都涂上，再说后来涂的是几分之几 */
  cutbar: {
    intro: (sp) => [[sp.rest ? 'restSet' : 'cutSet']],
    start(r) { const sp = r.spec; r.d = sp.rest ? sp.d : 1; r.on = []; r.phase = 'move'; say(this.intro(sp)); this.ui(r); },
    need: (sp) => (sp.rest ? sp.d - sp.k : frN(sp.v)),
    ui(r) {
      if (r.phase !== 'move') return; const sp = r.spec;
      const cut = (dn) => () => { if (r.done) return; const d = Math.max(1, Math.min(8, r.d + dn)); /* 最多切八份，再多，一份就小得点不准 */ if (d === r.d) return; r.d = d; r.on = []; A.sfx('tap'); draw(); };
      actionButtons([...(sp.rest ? [] : [{ label: t('cutMore'), tip: 'cutMore', big: '+', fn: cut(1) }, { label: t('cutLess'), tip: 'cutLess', big: '−', cls: 'soft', fn: cut(-1) }]), { label: t('okBtn'), tip: 'ok', cls: 'go', fn: () => K.cutbar.check(r) }]);
    },
    check(r) {
      if (r.done || r.phase !== 'move') return; const sp = r.spec, need = this.need(sp), d = sp.rest ? sp.d : frD(sp.v);
      if (r.d === d && r.on.length === need) { if (!sp.rest) return win(); return this.toAsk(r, false); }
      miss(sp.rest ? r.on.length + '/' + r.d : r.on.length + '/' + r.d); if (r.tries >= 2) r.reveal = true;
      // 错到第三次，替孩子切好、涂好，改成问一问
      if (r.tries >= 3) { r.d = d; r.on = Array.from({ length: need }, (_, i) => (sp.rest ? sp.k + i : i)); return this.toAsk(r, true); }
      say(sp.rest ? 'restNo' : r.d !== d ? 'cutNoParts' : 'cutNoPaint'); draw();
    },
    toAsk(r, helped) {
      const sp = r.spec, q = sp.rest ? 'restAsk' : frN(sp.v) === 1 ? 'cutAskD' : 'cutAskN';
      r.phase = 'ask'; r.t0 = performance.now(); r.reveal = false; if (helped) say([[sp.rest ? 'restHelp' : 'cutHelp'], [q]]); else { A.sfx('ten'); ask(q); }
      choiceButtons(sp.opts, pickAns, sp.frac ? fracH : undefined); draw();
    },
    draw(r) {
      const sp = r.spec, move = r.phase === 'move' && !r.done, d = sp.rest ? sp.d : frD(sp.v), need = this.need(sp), X = sp.rest ? 190 : 320, W = 1220;   // 切八份时，最小的手机（667×375）上每一份也有 56 像素宽
      const pre = sp.rest ? Array.from({ length: sp.k }, (_, i) => i) : r.on, hint = r.reveal && move && r.d === d ? Array.from({ length: d }, (_, i) => i).filter((i) => !pre.includes(i) && !r.on.includes(i)).slice(0, need - r.on.length) : [];
      let s = ground(700);
      // 左边的牌子：要做出来的分数。提示的时候，该看的那个数圈出来（份数不对圈下面的，涂得不对圈上面的）
      if (!sp.rest) s += fracCard(172, 440, sp.v, 1.2) + (r.reveal && move ? `<circle cx="172" cy="${r.d !== d ? 506 : 386}" r="62" fill="none" stroke="#FF6BB5" stroke-width="9" stroke-dasharray="14 10"/>` : '');
      s += strip(X, 350, W, 190, r.d, pre, { second: sp.rest ? r.on : null, hint, act: move ? 'cell' : null, hi: r.done });
      s += `<rect x="${X + W / 2 - 190}" y="580" width="380" height="70" rx="35" fill="#fff" fill-opacity=".9"/>` + txt(X + W / 2, 632, r.d === 1 ? t('cutOne') : t('cutParts', { n: r.d }), 46);   // 垫一块白底，四套皮肤上都看得清
      el.world.innerHTML = s;
    },
    act(r, a, i) {
      if (r.done || r.phase !== 'move' || a !== 'cell') return; const sp = r.spec;
      if (sp.rest && i < sp.k) return;   // 本来就涂好的那几份不动
      const q = r.on.indexOf(i); if (q >= 0) r.on.splice(q, 1); else r.on.push(i); A.sfx('tap'); draw();
    },
  },
  /* 修好分数纸条：纸条切歪了，几份有宽有窄。点一下，离得最近的那条切线就往点的那边挪一格，挪到每份一样宽，按好了；再涂上分子那么多份。
     没挪对就按好了：最宽的和最窄的拿到上面，左边对齐比一比 */
  mend: {
    intro: () => [['mendSet']],
    start(r) { const sp = r.spec; r.at = sp.at.slice(); r.on = []; r.cmp = false; r.hand = true; r.show = !sp.bare; r.phase = 'move'; say(this.intro()); this.ui(r); },
    sizes: (r) => [...r.at, frD(r.spec.v) * r.spec.m].map((v, i) => v - (i ? r.at[i - 1] : 0)),
    good: (r) => r.at.every((v, i) => v === (i + 1) * r.spec.m),
    ui(r) { if (r.phase !== 'ask') actionButtons([{ label: t('okBtn'), tip: 'okDone', cls: 'go', fn: () => K.mend.check(r) }]); },
    check(r) {
      if (r.done || r.phase === 'ask') return; const sp = r.spec, n = frN(sp.v), d = frD(sp.v);
      if (r.phase === 'move') {
        if (this.good(r)) return this.toPaint(r, false);
        const sz = this.sizes(r); miss(fracTxt(sp.v) + '≠'); r.show = r.cmp = true; r.hand = false; if (r.tries >= 2) r.reveal = true;
        if (r.tries >= 3) { r.at = r.at.map((_, i) => (i + 1) * sp.m); return this.toPaint(r, true); }   // 错到第三次，替孩子对好切线，涂还是自己涂
        say(r.reveal ? 'zoomNo2' : 'cutNo'); return draw();
      }
      if (performance.now() - r.t1 < HOLD) return;   // 切线对好了时连点的第二下
      if (r.on.length === n) return win();
      miss(r.on.length + '/' + d); r.bad2 = (r.bad2 || 0) + 1; if (r.bad2 >= 2) r.reveal = true;
      if (r.bad2 >= 3) {   // 涂也错了三次：替孩子涂好，改成问一问
        const q = n === 1 ? 'cutAskD' : 'cutAskN'; r.on = Array.from({ length: n }, (_, i) => i); r.phase = 'ask'; r.t0 = performance.now(); r.reveal = false; say([['restHelp'], [q]]); choiceButtons(sp.opts, pickAns); return draw();
      }
      say('cutNoPaint'); draw();
    },
    toPaint(r, helped) { r.phase = 'paint'; r.t1 = performance.now(); r.cmp = r.hand = r.reveal = false; if (helped) { say([['rulerHelp'], ['cutNoPaint']]); r.ask = [[['cutNoPaint']], undefined]; } else { A.sfx('ten'); ask('cutNoPaint'); } this.ui(r); draw(); },
    draw(r) {
      const sp = r.spec, d = frD(sp.v), N = d * sp.m, C = Math.min(168, 1500 / N), W = C * N, X = 800 - W / 2, Y = 480, H = 190, move = r.phase === 'move' && !r.done, sz = this.sizes(r), from = (i) => (i ? r.at[i - 1] : 0), TINT = ['#FFFFFF', '#DCEBFF'];
      let s = ground(720) + fracCard(330, 316, sp.v, 0.78), cells = '';
      if (r.reveal && r.phase === 'paint') s += `<circle cx="330" cy="273" r="50" fill="none"stroke="#FF6BB5" stroke-width="9" stroke-dasharray="14 10"/>`;
      s += `<rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="14" fill="${T.frame}" opacity=".35" transform="translate(0 9)"/>`;
      const hintN = r.reveal && r.phase === 'paint' ? Array.from({ length: d }, (_, i) => i).filter((i) => !r.on.includes(i)).slice(0, Math.max(0, frN(sp.v) - r.on.length)) : [];
      sz.forEach((q, i) => { const c = `<rect x="${f1(X + from(i) * C)}" y="${Y}" width="${f1(q * C)}" height="${H}" fill="${r.on.includes(i) ? BLOB[2] : hintN.includes(i) ? '#FFE9A8' : TINT[move ? i % 2 : 0]}"/>`; s += r.phase === 'paint' && !r.done ? `<g class="tap" data-act="cell" data-k="${i}">${c}</g>` : c; });
      if (move && r.show) for (let i = 1; i < N; i++) if (!r.at.includes(i)) s += `<path d="M${f1(X + i * C)} ${Y + 6}V${Y + H - 6}" stroke="#5A629F" stroke-width="3" stroke-dasharray="8 10" opacity=".7"/>`;
      s += `<rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="10" fill="none" pointer-events="none" stroke="${r.done ? '#FFC233' : T.frame}" stroke-width="${r.done ? 14 : 8}"/>`;
      // 切线：能挪的时候两头有圆头和左右箭头；提示的时候，还没对好的那几条亮起来
      r.at.forEach((v, i) => {
        const x = f1(X + v * C), lit = move && r.reveal && v !== (i + 1) * sp.m, c = lit ? '#FF6BB5' : '#232A7A';
        s += `<g pointer-events="none"${r.moved === i ? ' class="pop"' : r.stuck === i ? ' class="shake"' : ''}><path d="M${x} ${Y - (move ? 16 : 0)}V${Y + H + (move ? 16 : 0)}" stroke="${c}" stroke-width="${move ? 12 : 6}" stroke-linecap="round"/>` + (move ? [Y - 30, Y + H + 30].map((y) => `<circle cx="${x}" cy="${y}" r="25" fill="${lit ? '#FF6BB5' : '#FFC233'}" stroke="#232A7A" stroke-width="5"/><path d="M${x - 5} ${y - 8}l-8 8l8 8M${x + 5} ${y - 8}l8 8l-8 8" fill="none" stroke="#232A7A" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`).join('') : '') + `</g>`;
      });
      if (move) { for (let i = 0; i < N; i++) cells += `<g class="tap" data-act="mcell" data-k="${i}"><rect x="${f1(X + i * C)}" y="${Y - 56}" width="${f1(C)}" height="${H + 112}" fill="#fff" fill-opacity="0"/></g>`; s += cells; }
      if (r.cmp && move) {   // 最宽的一份和最窄的一份，左边对齐
        const a = sz.indexOf(Math.max(...sz)), b = sz.indexOf(Math.min(...sz)), cw = Math.min(C, 560 / sz[a]), x0 = 780;
        s += `<rect x="${x0 - 50}" y="208" width="${f1(sz[a] * cw + 100)}" height="196" rx="40" fill="${T.frame}" opacity=".35" transform="translate(0 9)"/><rect x="${x0 - 50}" y="208" width="${f1(sz[a] * cw + 100)}" height="196" rx="40" fill="url(#gcard)" stroke="${T.frame}" stroke-width="7"/>` + [[sz[a], 232, BLOB[0]], [sz[b], 312, BLOB[3]]].map(([q, y, c]) => `<rect x="${x0}" y="${y}" width="${f1(q * cw)}" height="66" rx="8" fill="${c}" stroke="${T.frame}" stroke-width="6"/>`).join('');
        for (const [i, c] of [[a, BLOB[0]], [b, BLOB[3]]]) s += `<rect x="${f1(X + from(i) * C + 14)}" y="${Y + 12}" width="${f1(sz[i] * C - 28)}" height="${H - 24}" rx="12" fill="none" stroke="${c}" stroke-width="12" pointer-events="none"/>`;
      }
      if (move && r.hand && !r.tries) s += handAt(X + (r.at[0] + (sz[0] > sz[1] ? -0.5 : 0.5)) * C, Y + H * 0.62);
      el.world.innerHTML = s;
    },
    act(r, a, i) {
      if (r.done) return; const sp = r.spec;
      if (a === 'cell' && r.phase === 'paint') { if (performance.now() - r.t1 < HOLD) return; const q = r.on.indexOf(i); if (q >= 0) r.on.splice(q, 1); else r.on.push(i); A.sfx('tap'); return draw(); }
      if (a !== 'mcell' || r.phase !== 'move') return;
      // 离点的这一格最近的一条切线，往这边挪一格；挪过去会让一份没有了，就不动
      let b = 0, best = 99; r.at.forEach((v, q) => { const far = i < v ? v - i : i - v + 1; if (far < best) { best = far; b = q; } });
      const to = r.at[b] + (i < r.at[b] ? -1 : 1), lo = b ? r.at[b - 1] : 0, hi = b + 1 < r.at.length ? r.at[b + 1] : frD(sp.v) * sp.m;
      if (to <= lo || to >= hi) { A.sfx('wrong'); r.stuck = b; draw(); r.stuck = -1; return; }
      r.at[b] = to; r.moved = b; r.hand = r.cmp = false; A.sfx('tap'); draw(); r.moved = -1;
    },
  },
  /* 点一个：read 是三四个图里找涂的是牌子上那个分数的；big、small 是几个分子是 1 的分数比大小，同样大的纸条各涂一份；
     most、least 是几个小伙伴各吃了一块同样大的饼，谁吃得最多（最少） */
  fpick: {
    KEY: { read: 'fpickRead', big: 'fpickBig', small: 'fpickSmall', most: 'fpickMost', least: 'fpickLeast' },
    intro(sp) { return [[this.KEY[sp.mode]]]; },
    start(r) { r.out = []; r.bad = -1; r.tell = !r.spec.hide; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      const sp = r.spec, n = sp.items.length, w = 1460 / n, read = sp.mode === 'read', story = sp.mode === 'most' || sp.mode === 'least'; let s = ground(720);
      if (read) s += fracCard(800, 356, sp.sign, 0.8);   // 牌子放在提示条下面，不压在一起
      sp.items.forEach((it, i) => {
        const x = 70 + i * w + w / 2, shut = r.out.includes(i), hi = (r.reveal || r.done) && i === sp.ans, d = frD(it.v), on = frN(it.v), bw = Math.min(w - 44, 430), py = read ? 612 : 600;
        const picS = sp.shape === 'pie' ? pie(x, py + (read ? 0 : 6), read ? 112 : 104, d, on, { uneven: it.uneven, hi, col: BLOB[(i * 2 + 1) % 5] }) : strip(x - bw / 2, py - 56, bw, 112, d, on, { uneven: it.uneven, hi, col: BLOB[(i * 2 + 1) % 5] });
        let g = '';
        if (read) g = picS;
        else if (story) g = blob(x - 78, 372, 52, (i * 2 + 1) % 5, { feet: true }) + fracCard(x + 62, 352, it.v, 0.62, { hi: hi && !r.tell }) + picS;
        else g = fracCard(x, r.tell ? 372 : 470, it.v, r.tell ? 0.7 : 1, { hi: hi && !r.tell, c: BLOB[(i * 2 + 1) % 5] }) + (r.tell ? picS : '');
        s += `<g class="tap ${r.bad === i ? 'shake' : ''}" data-act="fp" data-k="${i}"${shut ? ' opacity=".4"' : ''}>${g}${hit(x - w / 2 + 6, 250, w - 12, 470)}</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, i) {
      if (r.done || a !== 'fp' || r.out.includes(i)) return; const sp = r.spec, it = sp.items[i];
      if (i === sp.ans) return win();
      r.out.push(i); r.bad = i; miss(fracTxt(it.v) + (it.uneven ? '≠' : ''));
      if (r.tries >= 2 || sp.items.length - r.out.length < 2) { r.reveal = true; r.tell = true; say('figSee'); }
      else if (sp.mode === 'read') say(it.uneven ? 'fpickUneven' : 'think');
      else if (!r.tell) { r.tell = true; say('fpickShow'); } else say('think');
      draw();
    },
  },
  /* 比一比钱：两三堆钱，点最多（最少）的那一堆。点错一次，每一堆下面写出是多少 */
  purses: {
    intro: (sp) => [[sp.most ? 'purseMost' : 'purseLeast']],
    start(r) { r.out = []; r.bad = -1; r.tell = !!r.spec.tell; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      const sp = r.spec, n = sp.piles.length, w = 1480 / n; let s = ground(720);
      sp.piles.forEach((pile, i) => {
        const x = 60 + i * w + w / 2, shut = r.out.includes(i), hi = (r.reveal || r.done) && i === sp.ans, tw = w - 36, per = n === 2 ? 4 : 3;
        const rows = []; for (let q = 0; q < pile.length; q += per) rows.push(pile.slice(q, q + per));   // 一排三四个，摆得开，硬币上的字看得清
        s += `<g class="tap ${r.bad === i ? 'shake' : ''}" data-act="purse" data-k="${i}"${shut ? ' opacity=".4"' : ''}><rect x="${x - tw / 2}" y="270" width="${tw}" height="330" rx="56" fill="${hi ? '#FFC233' : T.frame}" opacity=".35" transform="translate(0 10)"/><rect x="${x - tw / 2}" y="270" width="${tw}" height="330" rx="56" fill="url(#gcard)" stroke="${hi ? '#FFC233' : T.frame}" stroke-width="${hi ? 16 : 8}"/>`
          + rows.map((row, q) => moneyRow(sp.set, row, x, 435 + (q - (rows.length - 1) / 2) * 104, tw - 56, 1.02)).join('')
          + (r.tell || r.done ? cardAt(fmt(sp.vals[i], sp.unit), x, 694, 0.5) : '') + hit(x - tw / 2, 262, tw, 346) + `</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, i) {
      if (r.done || a !== 'purse' || r.out.includes(i)) return; const sp = r.spec;
      if (i === sp.ans) return win();
      r.out.push(i); r.bad = i; miss(fmt(sp.vals[i], sp.unit));
      if (r.tries >= 2 || sp.piles.length - r.out.length < 2) { r.reveal = true; r.tell = true; say('seeAns'); } else { r.tell = true; say('purseCount'); }
      draw();
    },
  },
  /* 花钱：自己带的钱摆在右边，点一点要付出去的，付得正好再按付钱；付好了说还剩多少 */
  spend: {
    intro: (sp) => [[sp.tags ? 'pay2Set' : 'spendSet']],
    start(r) { r.gone = []; r.phase = 'move'; say(this.intro(r.spec)); this.ui(r); },
    sum: (r) => r.gone.reduce((x, k) => x + r.spec.mine[k], 0),
    ui(r) {
      if (r.phase !== 'move') return;
      actionButtons([{ label: t('payGo'), tip: 'payGo', cls: 'go', fn: () => {
        if (r.done || r.phase !== 'move') return; const sp = r.spec, sum = K.spend.sum(r);
        if (sum === sp.price) return K.spend.toAsk(r, false);
        miss(fmt(sum, sp.unit)); if (r.tries >= 2) r.reveal = true;
        // 错到第三次，替孩子付好
        if (r.tries >= 3) { let left = sp.price; r.gone = []; sp.mine.map((v, k) => [v, k]).sort((x, y) => y[0] - x[0]).forEach(([v, k]) => { if (v <= left) { r.gone.push(k); left -= v; } }); return K.spend.toAsk(r, true); }
        say(sum < sp.price ? 'payLess' : 'payMore'); draw();
      } }]);
    },
    toAsk(r, helped) { r.phase = 'ask'; r.t0 = performance.now(); r.reveal = false; if (helped) say([['spendHelp'], ['spendAsk']]); else { A.sfx('ten'); ask('spendAsk'); } choiceButtons(r.spec.opts, pickAns, (v) => fmt(v, r.spec.unit)); draw(); },
    draw(r) {
      const sp = r.spec, { set, unit, mine } = sp, sum = this.sum(r), move = r.phase === 'move' && !r.done, even = sum === sp.price, showSum = !sp.blind || r.reveal || !move;
      // 左边是售货机：东西、价钱牌，小屏幕上是已经付了多少
      let s = station(470) + `<g><rect x="150" y="196" width="420" height="274" rx="44" fill="${T.frame}" opacity=".4" transform="translate(0 10)"/><rect x="150" y="186" width="420" height="284" rx="44" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/><rect x="186" y="366" width="348" height="80" rx="26" fill="${T.dark}"/><rect x="196" y="374" width="328" height="64" rx="20" fill="${T.sign}" stroke="${even ? '#3CCB7F' : T.led}" stroke-width="${even ? 8 : 4}"/><text x="360" y="425" text-anchor="middle" font-family="${NUM}" font-size="${labSize(fmt(sum, unit), 52, 290)}" font-weight="800" fill="#fff">${showSum ? fmt(sum, unit) : '?'}</text></g>`
        + shelf(sp, fmt(sp.price, unit));
      // 右边的台子上是付出去的钱（点一下拿回来）；下面一排是自己还拿着的钱（点一下付出去）
      s += `<rect x="640" y="206" width="850" height="250" rx="50" fill="#fff" fill-opacity=".34" stroke="${T.frame}" stroke-width="6" stroke-dasharray="20 16"/>`;
      r.gone.forEach((k, q) => { const x = 720 + (q % 6) * 138, y = 276 + Math.floor(q / 6) * 112; s += `<g class="${move ? 'tap' : ''} ${q === r.pop ? 'pop' : ''}"${move ? ` data-act="back" data-k="${k}"` : ' opacity=".6"'}>${money(set, mine[k], x, y, 0.8)}${move ? hit(x - 66, y - 54, 132, 108) : ''}</g>`; });
      const rest = mine.map((v, k) => [v, k]).filter(([, k]) => !r.gone.includes(k)), w = 1320 / Math.max(rest.length, 4);
      rest.forEach(([v, k], q) => { const x = 140 + q * w + w / 2, z = Math.min(1.7, (w - 22) / moneyW(set, v)); s += move ? `<g class="tap" data-act="mine" data-k="${k}"><g class="bob" style="animation-delay:${q * 0.13}s">${money(set, v, x, 648, z)}</g>${hit(x - w / 2 + 4, 530, w - 8, 236)}</g>` : money(set, v, x, 648, z, { hint: r.reveal || r.done }); });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || r.phase !== 'move' || (a !== 'mine' && a !== 'back')) return;
      const q = r.gone.indexOf(k); if (a === 'back' && q >= 0) { r.gone.splice(q, 1); r.pop = -1; A.sfx('tap'); } else if (a === 'mine' && q < 0) { r.gone.push(k); r.pop = r.gone.length - 1; A.sfx('board'); } else return;
      draw();
    },
  },
  /* ───────── 二年级下册 第 12 章：时间 ───────── */
  /* 过了多久：牌子上写着开车和到站的时间（或者开车的时间和路上要多久）。五分钟、半小时、一小时地拨钟，钟外面留下走过的一圈；拨好了按好了，再回答。
     dur 说过了多久；end 说到站是几点；back 往回拨，说开车是几点。错到第三次，替孩子拨好 */
  span: {
    intro: (sp) => [[sp.mode === 'dur' ? 'spanDurSet' : sp.mode === 'end' ? 'spanEndSet' : 'spanBackSet']],
    start(r) { r.el = 0; r.hist = []; r.phase = 'move'; say(this.intro(r.spec)); this.ui(r); },
    askKey: (sp) => (sp.mode === 'dur' ? (sp.hour ? 'spanAskHr' : 'spanAskMin') : sp.mode === 'end' ? 'spanEndAsk' : 'spanBackAsk'),
    ui(r) {
      if (r.phase !== 'move') return; const sp = r.spec, back = sp.mode === 'back';
      const go = (d) => () => { if (r.done) return; if (r.el + d > sp.dur + (sp.hour ? 180 : 60)) { A.sfx('wrong'); say('spanMore'); return; } r.hist.push(r.el); r.el += d; A.sfx(d === 60 ? 'ten' : 'board'); draw(); };
      zoneButtons(sp.adds.map((d) => ({ big: (back ? '−' : '+') + (d === 60 ? 1 : d), label: t(d === 60 ? 'clkHour' : 'clkMin'), tip: (back ? 'clkB' : 'clk') + d, fn: go(d) })), [
        ...undoTools(() => { if (r.done || !r.hist.length) return; r.el = r.hist.pop(); A.sfx('tap'); draw(); }, () => { if (r.done) return; r.el = 0; r.hist = []; A.sfx('tap'); draw(); }),
        { label: t('okBtn'), tip: 'okDone', icon: I_GO, cls: 'go', fn: () => {
          if (r.done || r.phase !== 'move') return;
          if (r.el === sp.dur) return this.toAsk(r, false);
          miss(fmt(t12((back ? sp.end : sp.start) + (back ? -1 : 1) * r.el), 'time')); if (r.tries >= 2) r.reveal = true;
          if (r.tries >= 3) { r.el = sp.dur; return this.toAsk(r, true); }
          say(r.el < sp.dur ? 'spanLess' : 'spanMore'); draw();
        } },
      ]);
      syncTools(r);
    },
    toAsk(r, helped) { const sp = r.spec, q = this.askKey(sp); r.phase = 'ask'; r.t0 = performance.now(); r.reveal = false; if (helped) say([['spanHelp'], [q]]); else { A.sfx('ten'); ask(q); } choiceButtons(sp.opts, pickAns, sp.unit ? (v) => fmt(v, sp.unit) : undefined); draw(); },
    draw(r) {
      const sp = r.spec, back = sp.mode === 'back', dir = back ? -1 : 1, from = back ? sp.end : sp.start, now = t12(from + dir * r.el), goal = back ? sp.start : sp.end, cx = 470, cy = 396, rr = 160, move = r.phase === 'move' && !r.done;
      const per = sp.hour ? 1 : 5, n = Math.round(r.el / (sp.hour ? 60 : 5)), a0 = sp.hour ? ((from / 60) % 12) * 30 : (from % 60) * 6;
      // 走过的一圈上写不写数：说过了多久的题，拨的时候不写（第一档到回答的时候写上），答错两次以后写；别的题拨的时候就写，第三档不写
      const nums = r.done || r.reveal || (sp.mode === 'dur' ? !move && sp.nums : !sp.blind || !move);
      const dot = (deg, c) => { const q = (deg - 90) * Math.PI / 180; return `<circle class="tw" cx="${(cx + Math.cos(q) * rr * 0.98).toFixed(1)}" cy="${(cy + Math.sin(q) * rr * 0.98).toFixed(1)}" r="15" fill="${c}" stroke="#fff" stroke-width="5"/>`; };
      const tip = r.reveal && move ? dot(((goal / 60) % 12) * 30, '#232A7A') + dot((goal % 60) * 6, '#FF5AAB') : '';
      const f = (v) => fmt(v, 'time'), amt = (sp.hour ? sp.dur / 60 : sp.dur) + ' ' + t(sp.hour ? 'uHr' : 'uMin');
      const [l1, l2] = sp.mode === 'dur' ? (sp.ap ? [apText(S.lang, sp.ap[0]), '→ ' + apText(S.lang, sp.ap[1])] : [f(sp.start), '→ ' + f(sp.end)]) : sp.mode === 'end' ? [f(sp.start), '+ ' + amt] : [f(sp.end), '− ' + amt];
      // 往前（往回）拨了多久：小屏幕上记着。说过了多久的题不记，第三档也不记，要自己数
      const cnt = sp.mode === 'dur' ? '' : `<rect x="1010" y="556" width="280" height="76" rx="26" fill="${T.dark}"/><text x="1150" y="612" text-anchor="middle" font-family="${NUM}" font-size="50" font-weight="800" fill="#fff">${sp.blind && move && !r.reveal ? '?' : (sp.hour ? r.el / 60 : r.el) + ' ' + t(sp.hour ? 'uHr' : 'uMin')}</text>`;
      el.world.innerHTML = station(640) + `<rect x="${cx - 16}" y="${cy + rr - 6}" width="32" height="${640 - cy - rr + 6}" fill="${T.frame}"/><rect x="${cx - 60}" y="626" width="120" height="16" rx="8" fill="${T.frame}"/>` + clock(cx, cy, rr, now, { hint: r.done || r.phase === 'ask' }) + ringArc(cx, cy, rr * 1.26, a0, n, dir, per, nums) + tip
        + sign2(1150, 392, l1, l2) + cnt + [0, 1].map((k) => `<g class="bob" style="animation-delay:${k * 0.2}s">${blob(1370 + k * 92, 636, 40, k + 3, { feet: true, mood: r.mood })}</g>`).join('');
      if (move) syncTools(r);
    },
  },
  /* ───────── 二年级下册 第 13 章：容量 ───────── */
  /* 倒水：两三样东西都装满了水，点一下倒出一杯，倒完了看谁倒满的杯子多。most、least 点装得最多（最少）的那一样；diff 说红的比蓝的多装几杯；litre 是一桶水一升一升倒进量杯，说能装几升 */
  pour: {
    intro: (sp) => [[sp.mode === 'litre' ? 'pourLSet' : 'pourSet']],
    start(r) { r.out = r.spec.caps.map(() => 0); r.no = []; r.phase = 'move'; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    askKey: (sp) => ({ most: 'pourMost', least: 'pourLeast', diff: 'pourDiff', litre: 'pourLAsk' }[sp.mode]),
    xs: (n) => (n === 1 ? [300] : n === 2 ? [480, 1120] : [290, 800, 1310]),
    draw(r) {
      const sp = r.spec, n = sp.caps.length, xs = this.xs(n), move = r.phase === 'move' && !r.done, pickNow = r.phase === 'pick' && !r.done, lit = sp.mode === 'litre', show = r.reveal || r.done;
      let s = ground(740);
      sp.caps.forEach((cap, k) => {
        const x = xs[k], ci = [0, 3, 1][k], left = cap - r.out[k], can = (move && left > 0) || pickNow, key = show && sp.key === k;
        const body = vessel(sp.cs[k], x, lit ? 610 : 500, lit ? 1.6 : 1.25, left / cap, ci, { dim: r.no.includes(k), hi: key });
        s += can ? `<g class="tap ${r.bad === k ? 'shake' : ''}" data-act="jar" data-k="${k}">${move ? `<g class="bob" style="animation-delay:${k * 0.2}s">${body}</g>` : body}${hit(x - 150, lit ? 200 : 240, 300, lit ? 420 : 270)}</g>` : body;
        // 倒出来的水：一杯一杯排在下面（一桶水的，一个一个 1 升的量杯排在右边）
        for (let i = 0; i < r.out[k]; i++) {   /* 只画倒出来的杯子：先摆好空杯子，不用倒就数得出来了 */
          if (lit) s += beakerSvg(570 + i * 124, 610, true, 1.3, r.pop === k && i === r.out[k] - 1);
          else { const per = 4, cx = x - (Math.min(cap, per) - 1) * 41 + (i % per) * 82, cy = 612 + Math.floor(i / per) * 92; s += cupSvg(cx, cy, true, 1.4, r.pop === k && i === r.out[k] - 1); }
        }
        if (show && !lit) s += `<rect x="${x + 118}" y="370" width="96" height="72" rx="24" fill="#FFF6D8" stroke="#E39A0B" stroke-width="5"/>` + txt(x + 166, 424, cap, 52);   // 答错两次以后，旁边写出倒满了几杯
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || a !== 'jar') return; const sp = r.spec;
      if (r.phase === 'move') {
        if (r.out[k] >= sp.caps[k]) return; r.out[k]++; r.pop = k; A.sfx('board');
        if (r.out.every((v, i) => v === sp.caps[i])) { r.phase = sp.mode === 'most' || sp.mode === 'least' ? 'pick' : 'ask'; r.hold = performance.now(); r.t0 = r.hold; r.pop = -1; A.sfx('ten'); ask(this.askKey(sp)); if (r.phase === 'ask') choiceButtons(sp.opts, pickAns); }
        return draw();
      }
      if (r.phase !== 'pick' || performance.now() - r.hold < HOLD || twice(r, k)) return;   // 刚倒完最后一杯，连点的第二下不算
      if (k === sp.key) return win(); if (r.no.includes(k)) return;
      r.no.push(k); r.bad = k; miss(sp.caps[k]); if (r.tries >= 2) { r.reveal = true; say('seeAns'); } else say('think'); draw();
    },
  },
  /* 水箱：一格 1 升。to 加水，加到牌子上写的那么多；add 本来有一些，再倒进去牌子上写的几升，说现在有几升；out 放掉牌子上写的几升，说还剩几升。错到第三次，替孩子弄好 */
  tank: {
    intro: (sp) => [[sp.mode === 'to' ? 'tankSet' : sp.mode === 'add' ? 'tankAddSet' : 'tankOutSet']],
    start(r) { r.cur = r.spec.from; r.hist = []; r.phase = 'move'; say(this.intro(r.spec)); this.ui(r); },
    ui(r) {
      if (r.phase !== 'move') return; const sp = r.spec, out = sp.mode === 'out', dir = out ? -1 : 1;
      const go = (d) => () => { if (r.done) return; const nx = r.cur + dir * d; if (nx > sp.max || nx < 0) { A.sfx('wrong'); return; } r.hist.push(r.cur); r.cur = nx; A.sfx('board'); draw(); };
      zoneButtons(sp.adds.map((d) => ({ big: (out ? '−' : '+') + d, label: uw('L'), tip: (out ? 'out' : 'add') + d + 'L', cls: 'one', fn: go(d) })), [
        ...undoTools(() => { if (r.done || !r.hist.length) return; r.cur = r.hist.pop(); A.sfx('tap'); draw(); }, () => { if (r.done) return; r.cur = sp.from; r.hist = []; A.sfx('tap'); draw(); }),
        { label: t('okBtn'), tip: 'okDone', icon: I_GO, cls: 'go', fn: () => {
          if (r.done || r.phase !== 'move') return;
          if (r.cur === sp.v) return sp.mode === 'to' ? win() : this.toAsk(r, false);
          miss(r.cur); if (r.tries >= 2) r.reveal = true;
          if (r.tries >= 3) { r.cur = sp.v; return this.toAsk(r, true); }
          say(out ? (r.cur > sp.v ? 'tankOutLess' : 'tankOutOver') : r.cur < sp.v ? 'tankLess' : 'tankOver'); draw();
        } },
      ]);
      syncTools(r);
    },
    toAsk(r, helped) { r.phase = 'ask'; r.t0 = performance.now(); r.reveal = false; if (helped) say([['tankHelp'], ['tankAsk']]); else { A.sfx('ten'); ask('tankAsk'); } choiceButtons(r.spec.opts, pickAns); draw(); },
    draw(r) {
      const sp = r.spec, move = r.phase === 'move' && !r.done, moved = Math.abs(r.cur - sp.from);
      const text = sp.mode === 'to' ? sp.v + ' ' + uw('L') : (sp.mode === 'add' ? '+ ' : '− ') + sp.d + ' ' + uw('L');
      // 倒进去（放掉）了几升：小屏幕上记着，第三档不记
      const cnt = sp.mode === 'to' ? '' : `<rect x="1000" y="500" width="260" height="76" rx="26" fill="${T.dark}"/><text x="1130" y="556" text-anchor="middle" font-family="${NUM}" font-size="50" font-weight="800" fill="#fff">${sp.blind && move && !r.reveal ? '?' : moved + ' ' + uw('L')}</text>`;
      el.world.innerHTML = station(640) + tankSvg(500, 626, { max: sp.max, v: r.cur }, 1, { hint: r.reveal && move ? sp.v : null, hi: r.done || (r.reveal && r.phase === 'ask') })
        + `<rect x="1120" y="440" width="20" height="200" fill="${T.frame}"/>` + board(1130, 340, text, 1.02) + cnt
        + [0, 1].map((k) => `<g class="bob" style="animation-delay:${k * 0.2}s">${blob(1370 + k * 92, 636, 40, k + 3, { feet: true, mood: r.mood })}</g>`).join('');
      if (move) syncTools(r);
    },
  },
  /* ───────── 二年级下册 第 14 章：图表 ───────── */
  /* 象形图（一个笑脸代表几位乘客）和条形图。build：照着左边的表点每一列，贴笑脸、把条画高，再按好了；fix：有一列画错了，点它，用两个按钮改对；
     弄好了（或者错到第三次替孩子弄好）再问一句。direct：不动手，看图回答 */
  gr2: {
    intro: (sp) => (sp.build ? [[sp.style === 'pic' ? 'gr2PicSet' : sp.src === 'pic' ? 'gr2FromPic' : 'gr2BarSet', { n: sp.per }]] : [...(sp.style === 'pic' ? [['gr2Key', { n: sp.per }]] : []), [sp.fix ? 'gr2Fix' : sp.qk]]),
    start(r) {
      const sp = r.spec; r.hist = []; r.sel = null; r.phase = sp.build ? 'build' : sp.fix ? 'fix' : 'ask';
      r.cnt = sp.build ? sp.st.map(() => 0) : sp.fix ? sp.shown.slice() : sp.st.map((v, k) => (sp.half === k ? v - 0.5 : v));
      say(this.intro(sp)); if (r.phase === 'ask') choiceButtons(sp.opts, pickAns); else this.ui(r);
    },
    ui(r) {
      const sp = r.spec; if (r.phase === 'ask' || r.done) return;
      const undo = () => { if (r.done || !r.hist.length) return; const [k, d] = r.hist.pop(); r.cnt[k] -= d; A.sfx('tap'); draw(); };
      const reset = () => { if (r.done) return; r.cnt = sp.build ? sp.st.map(() => 0) : sp.shown.slice(); r.hist = []; A.sfx('tap'); draw(); };
      const move = (d) => () => { if (r.done) return; if (r.sel == null) { say('gr2FixPick'); return; } const nx = r.cnt[r.sel] + d; if (nx < 0 || nx > 5) { A.sfx('wrong'); return; } r.cnt[r.sel] = nx; r.hist.push([r.sel, d]); A.sfx('board'); draw(); };
      zoneButtons(sp.fix ? [{ big: '+', label: t('gr2Up'), tip: 'gr2Up', cls: 'one', fn: move(1) }, { big: '−', label: t('gr2Dn'), tip: 'gr2Dn', cls: 'one', fn: move(-1) }] : [], [...undoTools(undo, reset), { label: t('okBtn'), tip: 'okDone', icon: I_GO, cls: 'go', fn: () => {
        if (r.done || r.phase === 'ask') return;
        if (r.cnt.every((v, k) => v === sp.st[k])) return sp.only || sp.fix ? win() : this.toAsk(r, false);
        miss(r.cnt.map((v) => v * sp.per).join(' ')); if (r.tries >= 2) r.reveal = true;
        if (r.tries >= 3) return this.toAsk(r, true);
        say(sp.fix ? 'gr2FixNo' : sp.style === 'pic' ? 'gr2PicNo' : 'gr2BarNo', { n: sp.per }); draw();
      } }]);
      syncTools(r);
    },
    toAsk(r, helped) { const sp = r.spec; r.phase = 'ask'; r.t0 = performance.now(); r.reveal = false; r.sel = null; r.cnt = sp.st.slice(); if (helped) say([['tankHelp'], [sp.qk]]); else { A.sfx('ten'); ask(sp.qk); } choiceButtons(sp.opts, pickAns); draw(); },
    draw(r) {
      const sp = r.spec, K = sp.c.length, CW = 160, CH = 70, BY = 650, bar = sp.style === 'bar', side = !!sp.src || !bar, top = BY - 5 * CH - 46, ax = bar ? 84 : 0;
      const gx = side ? (bar ? 770 : 730) + (K === 3 ? 70 : 0) : 800 - K * CW / 2 + ax / 2, ask = r.phase === 'ask', live = !ask && !r.done;
      let s = ground(800) + `<rect x="${gx - 36 - ax}" y="${top}" width="${K * CW + 72 + ax}" height="${BY - top + 108}" rx="46" fill="${T.frame}" opacity=".3" transform="translate(0 10)"/><rect x="${gx - 36 - ax}" y="${top}" width="${K * CW + 72 + ax}" height="${BY - top + 108}" rx="46" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>`, cols = '';
      sp.c.forEach((_, k) => {
        const x = gx + k * CW + CW / 2, n = r.cnt[k], ci = (k * 2 + 1) % 5, off = live && r.reveal && n !== sp.st[k], lit = ask ? !!sp.hl && sp.hl.includes(k) && sp.qk !== 'gr2All' : sp.fix && r.sel === k;
        let col = lit || off ? `<rect x="${x - CW / 2 + 8}" y="${top + 12}" width="${CW - 16}" height="${BY - top + 84}" rx="30" fill="${off ? '#FFE6F1' : ask ? '#FFEFB8' : '#DCE6FF'}" stroke="${off ? '#FF6BB5' : ask ? '#FFC233' : '#4D9BFF'}" stroke-width="8"/>` : '';
        if (bar) { if (n > 0) col += `<rect x="${x - 50}" y="${BY - n * CH}" width="100" height="${n * CH}" rx="10" fill="${BLOB[ci]}" stroke="${BLOB_D[ci]}" stroke-width="6"/>`; }
        else for (let q = 0; q < n; q++) col += `<g${live && r.hist.length && r.hist[r.hist.length - 1][0] === k && r.hist[r.hist.length - 1][1] > 0 && q === n - 1 ? ' class="pop"' : ''}>${token(x, BY - q * CH - CH / 2, ci, 1.08)}</g>`;
        if (off) col += `<path d="M${x - 64} ${BY - sp.st[k] * CH}H${x + 64}" stroke="#FF6BB5" stroke-width="9" stroke-dasharray="14 10" stroke-linecap="round"/>`;
        if (r.done || (ask && r.reveal && (sp.qk === 'gr2All' || lit))) col += txt(x, BY - n * CH - 12, sp.c[k], 46);
        col += `<circle cx="${x}" cy="${BY + 50}" r="34" fill="#fff" stroke="${T.frame}" stroke-width="5"/>${icon(sp.ico[k], x, BY + 50, 0.62)}`;
        cols += live ? `<g class="tap" data-act="gcol" data-k="${k}">${col}${hit(x - CW / 2, top + 8, CW, BY - top + 92)}</g>` : col;
        if (live && sp.build && !r.hist.length && k === 0) cols += handAt(x, BY - 44);
      });
      // 横线画在每一列的底色上面、笑脸和条的下面看不清，所以画在最上面，淡一些；条形图左边写着数
      for (let q = 0; q <= 5; q++) cols += `<path d="M${gx - 8} ${BY - q * CH}H${gx + K * CW + 8}" stroke="${T.frame}" stroke-width="${q ? 3 : 8}" opacity="${q ? (bar ? 0.45 : 0.16) : 1}" stroke-linecap="round" pointer-events="none"/>` + (bar ? `<text x="${gx - 24}" y="${BY - q * CH + 15}" text-anchor="end" font-family="${NUM}" font-size="42" font-weight="800" fill="#232A7A" pointer-events="none">${q * sp.per}</text>` : '');
      el.world.innerHTML = s + cols + (side ? gr2Side(sp) : '');
      if (live) syncTools(r);
    },
    act(r, a, k) {
      const sp = r.spec; if (r.done || a !== 'gcol' || r.phase === 'ask') return;
      if (sp.fix) { r.sel = k; A.sfx('tap'); return draw(); }
      if (r.cnt[k] >= 5) { A.sfx('wrong'); return; } r.cnt[k]++; r.hist.push([k, 1]); A.sfx('board'); draw();
    },
  },
  /* ───────── 第 15 章：图形 ───────── */
  /* 一个大图形：点一点每一条直的边（st）、每一条边（all）、每一个角（co），点完了再说有几条。点到弯的边算错一次，错到第三次替孩子点好 */
  sides: {
    intro: (sp) => [[{ st: 'sidesSt', all: 'sidesAll', co: 'sidesCo' }[sp.mode]]],
    els: (sp) => (sp.mode === 'co' ? SH2[sp.sh].vs.map((p) => ({ cv: false, mid: p })) : SH2[sp.sh].e),
    start(r) { r.on = []; r.phase = 'tap'; r.need = this.els(r.spec).filter((e) => !e.cv).length; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    toAsk(r, helped) { const q = { st: 'shStAsk', all: 'shAllAsk', co: 'shCoAsk' }[r.spec.mode]; r.phase = 'ask'; r.t0 = performance.now(); r.reveal = false; r.bad = null; if (helped) say([['sidesHelp'], [q]]); else { A.sfx('ten'); ask(q); } choiceButtons(r.spec.opts, pickAns); draw(); },
    draw(r) {
      const sp = r.spec, g = SH2[sp.sh], Z = 2.5, co = sp.mode === 'co', els = this.els(sp), tap = r.phase === 'tap' && !r.done;
      const cen = g.cen || [g.vs.reduce((a, p) => a + p[0], 0) / g.vs.length, g.vs.reduce((a, p) => a + p[1], 0) / g.vs.length];
      let s = `<g class="${r.bad != null ? 'shake' : ''}"><path d="${g.d}" transform="scale(${Z})" fill="${BLOB[sp.ci]}" stroke="${BLOB_D[sp.ci]}" stroke-width="${(9 / Z).toFixed(2)}" stroke-linejoin="round"/></g>`, zones = '', hand = '';
      els.forEach((e, i) => {
        const at = r.on.indexOf(i), mx = e.mid[0] * Z, my = e.mid[1] * Z;
        // 写着第几条的小圆牌：摆在图形外面。边的牌子顺着边的垂线往外挪，角的牌子顺着从中心到角的方向往外挪
        let nx = e.mid[0] - cen[0], ny = e.mid[1] - cen[1];
        if (!co && e.a) { const ux = e.b[1] - e.a[1], uy = e.a[0] - e.b[0]; [nx, ny] = ux * nx + uy * ny >= 0 ? [ux, uy] : [-ux, -uy]; }
        const d = Math.hypot(nx, ny) || 1, bx = mx + nx / d * 64, by = my + ny / d * 64;
        if (at >= 0) s += (co ? `<circle cx="${mx}" cy="${my}" r="30" fill="#FF6BB5" stroke="#fff" stroke-width="6"/>` : `<path d="M${e.a[0] * Z} ${e.a[1] * Z}L${e.b[0] * Z} ${e.b[1] * Z}" stroke="#FF6BB5" stroke-width="22" stroke-linecap="round"/>`) + (sp.nolab && !r.done && !r.reveal ? '' : `<circle cx="${bx}" cy="${by}" r="34" fill="#fff" stroke="#FF6BB5" stroke-width="6"/>${txt(bx, by + 17, at + 1, 48)}`);
        else if (tap) {
          // 能点的地方：边的正中一处，长的边两头再各添一处；弯的边沿着它摆几处
          let pts = [[mx, my]];
          if (e.cv) pts = e.hits.map((p) => [p[0] * Z, p[1] * Z]);
          else if (!co) { const L = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) * Z, ux = (e.b[0] - e.a[0]) * Z / L, uy = (e.b[1] - e.a[1]) * Z / L, o = Math.min(L / 2 - 100, 130); if (L >= 440) pts.push([mx + ux * o, my + uy * o], [mx - ux * o, my - uy * o]); }
          zones += `<g class="tap" data-act="sd" data-k="${i}">${pts.map((p, q) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${e.cv && q === 1 ? 100 : 76}" fill="#fff" fill-opacity="0"/>`).join('')}</g>`;   /* 弯边能点的三处围着一段弧，正中那一处大一些，这一整块的中心才点得到 */
          if (!hand && !e.cv && !r.on.length) hand = handAt(mx, my);
        }
      });
      el.world.innerHTML = ground(830) + `<g transform="translate(800 505)">${s}${zones}${hand}</g>`;
    },
    act(r, a, k) {
      if (r.done || a !== 'sd' || r.phase !== 'tap' || r.on.includes(k)) return; const els = this.els(r.spec);
      if (els[k].cv) { r.bad = k; miss('⌒'); if (r.tries >= 3) { r.on = els.map((x, i) => (x.cv ? -1 : i)).filter((i) => i >= 0); return this.toAsk(r, true); } say('sidesCv'); return draw(); }
      r.bad = null; r.on.push(k); A.sfx('board');
      if (r.on.length === r.need) { r.phase = 'wait'; later(() => { if (P && P.r === r && !r.done) this.toAsk(r, false); }, 500); }
      draw();
    },
  },
  /* 把对的都点出来：一些图形（或者立体图形、长得像它们的东西）摆成两排。点错的那一个暗下去，说为什么不对；第二次起把还没点的亮出来 */
  shp: {
    intro: (sp) => [[sp.pk]],
    start(r) { r.on = []; r.out = []; r.need = r.spec.items.filter((x) => x.ok).length; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      const sp = r.spec, its = sp.items, n = its.length, top = Math.ceil(n / 2), W = Math.min(340, 1400 / top), PW = Math.min(284, W - 30) /* 每个图形垫一块白底：夜空那套皮肤里紫色的图形才看得清 */; let s = ground(880);
      its.forEach((it, k) => {
        const row = k < top ? 0 : 1, cnt = row ? n - top : top, x = 800 + ((row ? k - top : k) - (cnt - 1) / 2) * W, y = 410 + row * 290, on = r.on.includes(k), shut = r.out.includes(k), hintOn = r.reveal && it.ok && !on && !r.done, live = !on && !shut && !r.done;
        const art = it.so != null ? `<g transform="scale(1.2)">${solidArt(it.so, it.ci)}</g>` : `<g transform="rotate(${it.rot}) scale(${it.z})"><path d="${SH2[it.sh].d}" fill="${BLOB[it.ci]}" stroke="${BLOB_D[it.ci]}" stroke-width="7" stroke-linejoin="round"/></g>`;
        s += `<g class="${live ? 'tap' : ''} ${r.bad === k ? 'shake' : ''}"${live ? ` data-act="shp" data-k="${k}"` : ''}>` + `<rect x="${x - PW / 2}" y="${y - 130}" width="${PW}" height="260" rx="44" fill="${on ? '#DDF8F0' : hintOn ? '#FFF6D8' : shut ? '#E4E7F5' : '#fff'}" stroke="${on ? '#14A98B' : hintOn ? '#FFC233' : shut ? '#C9CEE8' : '#D3DAF6'}" stroke-width="${hintOn ? 13 : on || shut ? 7 : 5}"/>`
          + `<g transform="translate(${x} ${y})">${art}</g>` + (on ? `<circle cx="${x + 104}" cy="${y - 92}" r="28" fill="#14A98B"/><path d="M${x + 91} ${y - 92}l10 10l17 -20" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` : shut ? `<circle cx="${x + 104}" cy="${y - 92}" r="28" fill="#8A91BD"/><path d="M${x + 93} ${y - 103}l22 22m0 -22l-22 22" stroke="#fff" stroke-width="7" stroke-linecap="round"/>` : '') + (live ? hit(x - 142, y - 130, 284, 260) : '') + `</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      if (r.done || a !== 'shp' || r.on.includes(k) || r.out.includes(k)) return; const sp = r.spec, it = sp.items[k];
      if (it.ok) { r.on.push(k); r.bad = null; A.sfx('board'); if (r.on.length === r.need) return win(); return draw(); }
      r.out.push(k); r.bad = k; miss(it.so != null ? '◆' + it.so : it.sh); if (r.tries >= 2) r.reveal = true;
      say(r.tries >= 2 ? 'shpSee' : it.so != null ? (sp.rule === 'like' ? 'soLikeNo' + sp.v : sp.rule === 'roll' ? 'soRollNo' : 'soFlatNo') : shpNo(sp.rule, it)); draw();
    },
  },
  /* 接着摆：一排图形照着一个规律排。fill：后面空着，从下面的牌子里一个一个摆上去；spot：有一个摆错了，点出来 */
  nxt: {
    intro: (sp) => [[sp.mode === 'spot' ? 'nxtSpot' : sp.row.length - sp.shown === 1 ? 'nxtOne' : 'nxtFill']],
    start(r) { r.fill = 0; r.out = []; say(this.intro(r.spec)); el.acts.innerHTML = ''; },
    draw(r) {
      const sp = r.spec, N = sp.row.length, spot = sp.mode === 'spot', PT = Math.min(160, 1440 / N), x0 = 800 - (N - 1) * PT / 2, y = spot ? 500 : 392;
      const art = (e, z) => `<g transform="rotate(${e.rot || 0}) scale(${((e.z || 1) * z).toFixed(3)})"><path d="${SH2[e.sh].d}" fill="${BLOB[e.ci]}" stroke="${BLOB_D[e.ci]}" stroke-width="9" stroke-linejoin="round"/></g>`;
      let s = ground(spot ? 720 : 600) + `<rect x="${x0 - PT / 2 - 22}" y="${y - 106}" width="${N * PT + 44}" height="212" rx="52" fill="${T.frame}" opacity=".3" transform="translate(0 10)"/><rect x="${x0 - PT / 2 - 22}" y="${y - 106}" width="${N * PT + 44}" height="212" rx="52" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>`;
      sp.row.forEach((v, i) => {
        const x = x0 + i * PT;
        if (spot) {
          const fixed = r.done && i === sp.wrong, shut = r.out.includes(i), hintOn = r.reveal && i === sp.wrong && !r.done, live = !shut && !r.done;
          s += `<g class="${live ? 'tap' : ''} ${r.bad === i ? 'shake' : ''}"${live ? ` data-act="cell2" data-k="${i}"` : ''}>` + (fixed || shut || hintOn ? `<rect x="${x - PT / 2 + 8}" y="${y - 92}" width="${PT - 16}" height="184" rx="34" fill="${fixed ? '#DDF8F0' : hintOn ? '#FFF6D8' : '#E4E7F5'}" stroke="${fixed ? '#14A98B' : hintOn ? '#FFC233' : '#C9CEE8'}" stroke-width="${hintOn ? 12 : 6}"/>` : '')
            + `<g transform="translate(${x} ${y})"><g${fixed ? ' class="pop"' : ''}>${art(sp.els[fixed ? sp.fixv : v], 0.6)}</g></g>` + (live ? hit(x - PT / 2, y - 100, PT, 200) : '') + `</g>`;
        } else if (i >= sp.shown + r.fill && !r.done) { const cur = i === sp.shown + r.fill; s += `<rect x="${x - 62}" y="${y - 62}" width="124" height="124" rx="28" fill="${cur ? '#FFF6D8' : '#EEF0FF'}" stroke="${cur ? '#E39A0B' : T.frame}" stroke-width="6" stroke-dasharray="14 10"/>` + (cur ? txt(x, y + 25, '?', 72, '#B36B00') : ''); }
        else s += `<g transform="translate(${x} ${y})"><g${i >= sp.shown && i === sp.shown + r.fill - 1 ? ' class="pop"' : ''}>${art(sp.els[v], 0.6)}</g></g>`;
      });
      if (!spot) sp.bank.forEach((v, k) => {
        const n = sp.bank.length, x = 800 + (k - (n - 1) / 2) * 320, yb = 772, shut = r.out.includes(k), hintOn = r.reveal && !r.done && v === sp.row[sp.shown + r.fill], live = !shut && !r.done;
        s += `<g class="${live ? 'tap' : ''} ${r.bad === k ? 'shake' : ''}"${live ? ` data-act="bank" data-k="${k}"` : ''}><rect x="${x - 120}" y="${yb - 96}" width="240" height="204" rx="44" fill="${T.frame}" opacity=".35"/><rect x="${x - 120}" y="${yb - 106}" width="240" height="204" rx="44" fill="${shut ? '#E4E7F5' : '#fff'}" stroke="${hintOn ? '#FFC233' : shut ? '#C9CEE8' : T.frame}" stroke-width="${hintOn ? 14 : 7}"/><g transform="translate(${x} ${yb - 4})">${art(sp.els[v], 0.72)}</g>${live ? hit(x - 150, yb - 112, 300, 216) : ''}</g>`;
      });
      el.world.innerHTML = s;
    },
    act(r, a, k) {
      const sp = r.spec; if (r.done || r.out.includes(k)) return;
      if (a === 'cell2' && sp.mode === 'spot') { if (k === sp.wrong) return win(); r.out.push(k); r.bad = k; miss(k + 1); if (r.tries >= 2) r.reveal = true; say(r.tries >= 2 ? 'figSee' : 'nxtSpotNo'); return draw(); }
      if (a !== 'bank' || sp.mode === 'spot' || twice(r, k)) return; const at = sp.shown + r.fill;
      if (sp.bank[k] === sp.row[at]) { r.fill++; r.out = []; r.bad = null; r.reveal = false; A.sfx('board'); if (at + 1 === sp.row.length) return win(); return draw(); }
      r.out.push(k); r.bad = k; miss(k + 1); if (r.tries >= 2) r.reveal = true; say(r.tries >= 2 ? 'figSee' : 'nxtNo'); draw();
    },
  },
  ask: {
    intro: (sp) => [sp.prompt],
    labOf: (sp) => (sp.yn ? (v) => t(v ? 'ynYes' : 'ynNo') : sp.frac ? fracH : sp.unit ? (v) => fmt(v, sp.unit) : undefined),
    start(r) { say(this.intro(r.spec)); choiceButtons(r.spec.opts, r.spec.soft ? pickAns : answer, this.labOf(r.spec), r.spec.unit === 'so'); },   /* 立体图形的名字字多，三个按钮都做宽的 */
    // 换语言：“够”“不够”两个按钮上的字跟着换
    ui(r) { if (r.spec.yn) el.acts.querySelectorAll('button.choice').forEach((b) => { b.textContent = t(+b.dataset.v ? 'ynYes' : 'ynNo'); }); if (r.spec.unit === 'so') el.acts.querySelectorAll('button.choice').forEach((b) => { b.textContent = fmt(+b.dataset.v, 'so'); }); },   /* 立体图形的名字也跟着换 */
    draw(r) {
      const sc = r.spec.scene; let s = '';
      if (sc.type === 'pic') s = ground(640) + picSvg({ pic: sc.pic, unit: sc.unit || r.spec.unit }, 800, 430);   // 一张图：一堆钱、两样东西的价钱、带的钱和要买的东西
      else if (sc.type === 'frac') s = ground(640) + (sc.shape === 'pie' ? pie(800, 420, 190, frD(sc.v), sc.on, { uneven: sc.uneven }) : strip(300, 330, 1000, 180, frD(sc.v), sc.on, { uneven: sc.uneven }));   // 一条纸或者一个饼，涂了几份
      else if (sc.type === 'fsum') {   // 牌子上少一个分数：3/5 + ? = 1
        s = ground(640) + `<g><rect x="390" y="296" width="820" height="280" rx="70" fill="${T.frame}" opacity=".4" transform="translate(0 10)"/><rect x="390" y="296" width="820" height="280" rx="70" fill="url(#gcard)" stroke="${T.frame}" stroke-width="8"/>` + fracT(540, 436, sc.v, 96) + txt(690, 474, '+', 110)
          + (r.done ? fracT(840, 436, r.spec.ans, 96, '#149C7E') : `<rect x="772" y="330" width="136" height="212" rx="34" fill="#FFF6D8" stroke="#E39A0B" stroke-width="8" stroke-dasharray="14 10"/>` + txt(840, 474, '?', 110)) + txt(980, 474, '=', 110) + txt(1100, 476, '1', 124) + `</g>`;
      }
      else if (sc.type === 'card') s = ground(640) + numCard(String(sc.text).includes('?') && r.done ? cardEq(sc.text, lab(r, r.spec.ans)) : sc.text, 440);
      else if (sc.type === 'queue') s = queueRow(sc.n, { star: sc.k - 1, seed: sc.n });   // 排队的乘客，有一位头上有星星
      else if (sc.type === 'train') s = base() + placeTrain(sc.n, { labels: r.reveal, mood: r.mood });
      else if (sc.type === 'pods') {
        const items = [...Array(sc.t).fill(0).map((_, k) => ({ w: 250, svg: (cx) => pod(cx, 525, k * 10, r.reveal) })), ...Array(sc.u).fill(0).map((_, k) => ({ w: 100, svg: (cx) => blob(cx, 548, 44, sc.t * 10 + k, { feet: true }) }))];
        const W = items.reduce((a, it) => a + it.w, 0); let x = (1600 - W) / 2;
        s = platform(596); for (const it of items) { s += it.svg(x + it.w / 2); x += it.w; }
      } else if (sc.type === 'line') s = K.hop.line(sc.a, null, r.mood);
      else if (sc.type === 'groups') { s = base() + placeTrain(r.done ? r.spec.ans : 0, { fitCars: Math.ceil(r.spec.ans / 10), cars: r.done ? Math.ceil(r.spec.ans / 10) : 1, mood: r.mood, popFrom: 0, who: sc.g.flatMap((n, k) => Array.from({ length: n }, (_, j) => k * 10 + 3 + j)) }); if (!r.done) sc.g.forEach((n, k) => { s += group(400 + k * 400, 725, n, k * 10 + 3, true); }); }
      else if (sc.type === 'bars2') {   // 两条彩带，下面各摆着一排方块；看出来以后，长出来的几块变成黄色
        const U = 100, X0 = 240, lo = Math.min(sc.a, sc.b), mark = r.reveal || r.done;
        s = ground(700) + `<path d="M${X0} 250V690" stroke="${T.frame}" stroke-width="5" stroke-dasharray="12 12" stroke-linecap="round" opacity=".8"/>`;
        [[sc.a, 300, 0], [sc.b, 520, 3]].forEach(([n, y, ci]) => { s += ribbon(X0, y, n * U, ci) + blocks(X0, y + 46, n, U, { hi: mark && n > lo ? lo : 0 }); });
      } else if (sc.type === 'rows') s = teamRows({ ...r.spec, ...sc }, { phase: 'ask', reveal: r.reveal, done: r.done });
      el.world.innerHTML = s;
    },
  },
};
function draw() { if (P && P.r) K[P.r.spec.kind].draw(P.r); }

/* ───────── 一站 ───────── */
// 玩过、能拿来回头看的站
const played = () => STATIONS.map((st, i) => ({ i, rec: recOf(i) })).filter((x) => x.rec && x.rec.total && STATIONS[x.i].quick && !STATIONS[x.i].big);
// 这一站开头回头看哪一站：这一册里到了日子的先来；没有到日子的，就看以前一次答对最少的那一站。今天开头抽过的先不抽，一样少的随便挑一个
function lookBack(i) { const due = RV.queue(played().filter((x) => BK[x.i] === BK[i] && x.i !== i), today()); return due.length ? due[0].i : weakest(i); }
function weakest(i) {
  const j = RV.warmUp(played().filter((x) => BK[x.i] === BK[i] && x.i < i), today());   // 没玩过的站不拿来复习
  return j < 0 ? (STATIONS[i].quick ? i : 0) : j;
}
// 回头看的一题。有一半的时候，换成那一站里要动手的一题；第 17、19 站的题要连着看，不拆开
const ONE_TAP = ['tunnel', 'fish', 'pad', 'ask', 'fact'];
function warmSpec(src) {
  const st = STATIONS[src], lvl = (recOf(src) && recOf(src).lvl) || 1;
  const own = Math.random() < 0.5 ? Array.from({ length: st.rounds }, (_, ri) => st.gen(lvl, ri, false)).filter((sp) => !ONE_TAP.includes(sp.kind) && !sp.direct) : [];
  return own.length ? own[R(0, own.length - 1)] : st.quick(lvl);
}
function startStation(i) {
  A.initAudio(); A.setMusic(S.music);
  // 新的一站从课本这一章的范围（第二档）起；上一站玩下来在哪一档，就接着那一档
  const prev = i > FIRST[i] && recOf(i - 1) && recOf(i - 1).total ? recOf(i - 1).lvl || 1 : 2;
  const st = STATIONS[i]; const rec = recOf(i) || (S.st[sid(i)] = { plays: 0, first: 0, total: 0, lvl: prev, best: 0 });
  rec.plays++; S.last = sid(i); save();
  const warm = i - FIRST[i] >= 2 && !st.big;   // 复习题只从这一册前面玩过的站里出
  P = { i, st, ri: 0, n: st.rounds + (warm ? 1 : 0), warm, lvl: rec.lvl || 1, streak: 0, miss: 0, first: 0, combo: 0, scaf: false, marks: [], s0: S.stars };
  tok++; show('play'); setBg(true); nextRound();
  wantVoice();
}
// 一组复习题，从家长页开始：先出今天弄混的，再出到了日子的，一站一题，最多五题。不算哪一站的星星，只把每一题记回它自己的那一站
function reviewList() { const day = today(), mixed = [...new Set(S.mist.filter((m) => RV.dayOf(m.d) + dayShift === day && IDX[m.s] != null).map((m) => IDX[m.s]))]; return RV.pick(played(), day, mixed); }
function startReview() {
  const list = reviewList(); if (!list.length) return false;
  A.initAudio(); A.setMusic(S.music);
  P = { i: list[0], review: true, list, st: STATIONS[list[0]], ri: 0, n: list.length, warm: false, lvl: 1, streak: 0, miss: 0, first: 0, combo: 0, scaf: false, marks: [], s0: S.stars };
  tok++; el.panel.hidden = true; show('play'); setBg(true); nextRound(); wantVoice();
  return true;
}
// 这一站的第 ri 题。上一题没做完就先出好了，好提前取录音；难度、语言后来变了，就重出
function specAt(ri) {
  const key = [ri, P.lvl, P.scaf, S.lang].join();
  if (!P.next || P.next.key !== key) P.next = { key, spec: P.review ? Object.assign(STATIONS[P.list[ri]].quick((recOf(P.list[ri]) && recOf(P.list[ri]).lvl) || 1), { warm: true }) : P.st.gen(P.lvl, ri - (P.warm ? 1 : 0), P.scaf) };
  return P.next.spec;
}
// 孩子还在做这一题，先把接下来会念的话取来：这一题里还要问的、答完以后说的、下一题开头说的
const THEN = { count: ['countAsk'], board: ['boardAsk'], alight: ['alightAsk'], three: ['threeNo', 'threeLast', 'threeAsk'], eq: ['eqAsk'], share: ['shareAsk'], grp: ['grpAsk'], adj: ['boardAsk', 'alightAsk'], rope: ['ropeLong', 'ropeShort', 'ropeLong2', 'ropeShort2'], units: ['unitsAsk'], graph: ['graphN', 'graphMore', 'graphMost', 'graphLeast'], dial: ['dialNo'], cmp3: ['cmp3Big', 'cmp3Small'], zoom: ['zoomMore', 'zoomTick'], bond: ['bondAsk'], bar: ['barCalc'], near: ['nearAsk'], hop: ['hopFarAsk'], pay: ['payAsk', 'topAsk', 'chgAsk'], spend: ['spendAsk'], cutbar: ['cutAskN', 'cutAskD', 'restAsk'] };
const LATER = ['ruler', 'sense', 'scale', 'bal', 'heavy'];   // 这几种玩法后面要说的话都列在题目的 lines 里，先取回来
function ahead() {
  if (!S.voice) return;
  const sp = P.r.spec, last = P.ri + 1 >= P.n, next = last ? null : specAt(P.ri + 1);
  A.soon(S.lang, [...(THEN[sp.kind] || []).map((k) => t(k)), ...(LATER.includes(sp.kind) || sp.m || sp.soon ? sp.lines.map(([k, v]) => t(k, v)) : []), ...(sp.q ? [t(sp.q)] : []), ...STR[S.lang].right, ...(sp.ans == null ? [] : [sp.big ? t('seeAns') : sp.unit ? t('isV', { v: lab(P.r, sp.ans) }) : t('isN', { n: sp.ans })]), t('think'), t('wrong1'),
    ...(last ? ['resTitle', 'resGreen', 'resAgain'].map((k) => t(k)) : K[next.kind].intro(next).map(([k, v]) => t(k, v)))]);
}
function nextRound() {
  tok++; el.world.classList.remove('depart'); setCur(S.lang);
  if (P.ri >= P.n) return finishStation();
  let spec;
  let src = null;
  if (P.review) { src = P.list[P.ri]; spec = specAt(P.ri); }
  else if (P.warm && P.ri === 0) { src = lookBack(P.i); spec = warmSpec(src); spec.warm = true; if (src === P.i) src = null; else recOf(src).wd = today(); }
  else spec = specAt(P.ri);
  P.next = null;
  const now = performance.now();
  P.r = { spec, tries: 0, t0: now, born: now - lastTap < HOLD ? now : -1e9, mood: 'smile' }; if (src != null) P.r.src = src;
  el.dots.innerHTML = Array(P.n).fill(0).map((_, k) => `<i class="${k < P.ri ? 'done' : k === P.ri ? 'now' : ''}"></i>`).join('');
  el.acts.innerHTML = ''; refreshTop();
  K[spec.kind].start(P.r); if (!P.r.ask) P.r.ask = lastSay; draw(); ahead();
  if (spec.warm) toast(t('review'));
  el.world.classList.remove('arrive'); void el.world.getBoundingClientRect(); el.world.classList.add('arrive'); later(() => el.world.classList.remove('arrive'), 600);
}
function finishStation() {
  tok++;
  const q = P.n, stars = P.first >= q - 1 ? 3 : P.first >= Math.ceil(q / 2) ? 2 : 1, green = P.first >= Math.ceil(q * 2 / 3);
  if (P.review) {   // 一组复习题做完了：不动哪一站的星星和难度，告诉孩子还有没有等着看的
    save(); res = { review: true, n: q, first: P.first, stars, green: true, last: true, gain: S.stars - P.s0, marks: P.marks.slice(), left: RV.queue(played(), today()).length };
    A.sfx('win'); A.hush(); drawResult(); show('result');
    later(() => { if (S.voice && el.garage.hidden) resSay(); }, 1100);
    return;
  }
  const rec = recOf(P.i), day = today(), log = dayLog(); rec.lvl = P.lvl;
  rec.best = Math.max(rec.best || 0, stars);
  if (!log.done.includes(sid(P.i))) log.done.push(sid(P.i));
  // 排复习的日子：第一次到站，明天回头看；以后再玩，到了日子的算一次回头看，没亮绿灯的明天再来
  if (P.st.quick && !P.st.big) { if (!rec.rv) rec.rv = RV.begin(day, !green); else if (!RV.attempt(rec.rv, day, green) && !green) RV.slip(rec.rv, day); }
  markOpen(); save();   // 下一站开了
  const last = P.i === LASTI[P.i];   // 这一册的最后一站
  res = { i: P.i, n: q, first: P.first, stars, green, last, gain: S.stars - P.s0, marks: P.marks.slice() };
  A.sfx('win'); A.hush(); drawResult(); show('result');
  later(() => { if (S.voice && el.garage.hidden) resSay(); }, 1100);
}
// 到站页：六岁的孩子还认不得几个字，所以星星、小乘客、信号灯都是图，按钮带图标，下一步该点哪个有小手指着，还念出来。
let res = null;   // 刚开完的那一站。从这里去看小伙伴，回来还要照着重画
const resText = () => t(res.review ? (res.left ? 'revLeft' : 'revDone') : res.last && res.green ? 'done' : res.green ? 'resGreen' : 'resAgain');
const resHead = () => t(res.review ? 'revTitle' : 'resTitle');
const resSay = () => A.speak(resHead() + (S.lang === 'zh' ? '' : ' ') + resText(), S.lang);
function drawResult() {
  const { i, n, first, stars, green, last, gain, marks, review, left } = res, best = review ? (left ? 'again' : 'home') : last && green ? 'home' : green ? 'next' : 'again';   // 黄色的大按钮，和念的话对得上
  const btn = (k, icon, label) => `<button class="act ${k === best ? 'go call' : 'soft'}" id="r-${k}" data-tip="${{ next: 'next', again: review ? 'revAgain' : 'replay', home: 'home' }[k]}">${icon}<span>${label}</span>${k === best ? `<svg class="hand" viewBox="0 0 70 70"><g class="tapme">${HAND}</g></svg>` : ''}</button>`;
  const goPic = `<svg class="ico long" viewBox="0 0 62 24"><path d="M3 12h20M16 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><rect x="32" y="1.5" width="28" height="21" rx="7" fill="#232A7A"/><text x="46" y="17.5" text-anchor="middle" font-family="${NUM}" font-size="16" font-weight="800" fill="#fff">${last ? '' : numIn(i + 1)}</text></svg>`;
  const lamp = (y, c, on) => `${on ? `<circle class="tw" cx="32" cy="${y}" r="27" fill="${c}" fill-opacity=".35"/>` : ''}<circle cx="32" cy="${y}" r="16" fill="${on ? c : '#59609E'}"/>${on ? `<circle cx="26" cy="${y - 6}" r="4.5" fill="#fff" opacity=".8"/>` : ''}`;
  el.result.innerHTML = `<div class="card res"><div class="top">
      <button class="rpet" id="r-pet" data-tip="house" aria-label="${t('garage')}">${petSvg({ mood: 'happy' })}${petWants() ? `<i class="want">${S.pet ? '★' : '?'}</i>` : ''}<b class="gain" data-tip="won">★ +${gain}</b></button>
      <div class="rmain"><h2>${resHead()}</h2>
        <div class="bigstars" data-tip="got${stars}">${[0, 1, 2].map((k) => `<svg class="${k < stars ? 'pop' : ''}" style="animation-delay:${0.15 + k * 0.2}s" viewBox="0 0 100 100">${star(50, 52, 44, k < stars ? '#FFC233' : '#DADFF5')}</svg>`).join('')}</div>
        <div class="marks">${marks.map((ok, k) => `<svg class="${ok ? '' : 'off'}" data-tip="${ok ? 'mark' : 'markOff'}" viewBox="-54 -62 108 124">${blob(0, 0, 44, k, { feet: true })}</svg>`).join('')}</div>
        <p class="small dim">${t('resStars', { a: first, b: n })}</p></div></div>
    <div class="rmsg">${review ? '' : `<svg class="light" data-tip="${green ? 'green' : 'yellow'}" viewBox="0 0 64 104"><rect x="8" y="4" width="48" height="96" rx="24" fill="#232A7A"/>${lamp(30, '#FFC233', !green)}${lamp(74, '#3BE08F', green)}</svg>`}<p>${resText()}</p><button class="ic" id="r-say" data-tip="say" aria-label="${t('pSay')}">${$('#b-say').innerHTML}</button></div>
    <div class="row">${last ? '' : btn('next', goPic, t('next'))}${review && !left ? '' : btn('again', I_REDO, t(review ? 'revAgain' : 'again'))}${btn('home', I_HOME, t('back'))}</div></div>`;
  if (!last) $('#r-next').onclick = () => goOn(i + 1);
  if (!review) $('#r-again').onclick = () => startStation(i); else if (left) $('#r-again').onclick = startReview;
  $('#r-home').onclick = goHome; $('#r-pet').onclick = openHouse;
  $('#r-say').onclick = () => { A.initAudio(); resSay(); };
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

/* ───────── 站和站之间：隔一站玩一局小游戏。六种打乱了轮着来，同一种再出来就难一点 ───────── */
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
function goOn(nextI) {
  if (!S.ride) S.ride = RD.newBag(STATIONS.filter((_, i) => recOf(i) && recOf(i).total).length);
  const got = RD.nextRide(S.ride, shuffle); save();
  if (got) startRide(nextI, got.kind, got.lvl); else startStation(nextI);
}
// force、round 不写（检查脚本用），就照站号算是哪一种、第几轮
function startRide(nextI, force, round) {
  stopRide();
  const kind = force || RD.ORDER[(nextI - 1) % RD.ORDER.length], lvl = round || 1 + Math.floor((nextI - 1) / RD.ORDER.length);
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

/* ───────── 车站首页、线路图、小伙伴的家、家长页 ───────── */
// 首页分两层。首页只放一段的站牌，左右箭头换一段；线路图上一段一个大站，点一下就回首页看那一段。
// 有哪几段、每一段在哪一册，都是从车站表和 levels.js 的 BOOKS 里数出来的：以后加车站、加一段、加一册，这里不用改
const partName = (u) => t('unit' + u).split(/　| · /).slice(1).join(' ') || t('unit' + u);
function chapters() {
  return [...new Set(STATIONS.map((x) => x.unit))].map((u) => {
    const idx = STATIONS.map((x, i) => (x.unit === u ? i : -1)).filter((i) => i >= 0), best = idx.map((i) => (recOf(i) && recOf(i).best) || 0);
    return { u, no: partNo(u), name: partName(u), book: bookOf(u), idx, best, stars: best.reduce((p, q) => p + q, 0), tot: idx.length * 3, done: best.every((q) => q > 0) };
  });
}
const I_MAP = '<svg class="pic" viewBox="0 0 64 48" aria-hidden="true"><path d="M6 36C18 36 16 14 30 14S42 34 58 30" fill="none" stroke="#2FB8D3" stroke-width="6" stroke-linecap="round"/><circle cx="6" cy="36" r="7" fill="#232A7A"/><circle cx="30" cy="14" r="7" fill="#FFC233" stroke="#232A7A" stroke-width="3"/><circle cx="58" cy="30" r="7" fill="#fff" stroke="#232A7A" stroke-width="3"/></svg>';
let homeCh = 0, mapBook = 0;   // 首页正放着第几段，线路图正翻在第几册
function goHome(pg) {
  tok++; P = null; stopRide(); A.hush(); el.world.classList.remove('depart', 'arrive'); show('home'); setBg(false); el.fx.innerHTML = ''; el.steam.style.visibility = '';
  el.world.innerHTML = station(600) + `<g class="hover">${placeTrain(7, { maxScale: 0.62, x: 330, mood: 'smile' })}</g>` + `<g class="tap" data-act="buddy"><g transform="translate(176 552) scale(.84)"><g class="breathe">${petPic()}</g></g>` +
    (petWants() ? `<g transform="translate(276 400)"><g class="bob"><path d="M0 -40C30 -40 48 -22 48 2S30 42 0 42C-8 42 -16 41 -22 38L-46 50L-40 24C-46 17 -48 9 -48 2C-48 -22 -30 -40 0 -40z" fill="#fff" stroke="#A9B2EA" stroke-width="5" stroke-linejoin="round"/>${S.pet ? star(0, 2, 24) : `<text x="0" y="20" text-anchor="middle" font-family="${NUM}" font-size="54" font-weight="800" fill="#B01560">?</text>`}</g></g>` : '') + `${hit(56, 370, 270, 290)}</g>`;
  const names = STR[S.lang].names, ch = chapters(), cur0 = curOf(curBook());
  // 没说看哪一段，就打开下一个要去的站在的那一段。换语言、换皮肤、从小伙伴的家回来（'keep'），留在原来那一段
  const ci = typeof pg === 'number' ? Math.max(0, Math.min(ch.length - 1, pg)) : pg === 'keep' ? Math.min(homeCh, ch.length - 1) : Math.max(0, ch.findIndex((c) => c.idx.includes(cur0))), c = ch[ci]; homeCh = ci;
  const cur = curOf(c.book);   // 出发按钮去的是正在看的这一册里下一个要去的站
  const btn = (i) => { const rec = recOf(i), lock = !isOpen(i); return `<button class="stn ${lock ? 'lock' : ''} ${STATIONS[i].big ? 'big' : ''} ${i === cur ? 'cur' : ''}" data-i="${i}" title="${names[i]}"><b>${numIn(i)}</b><span>${[0, 1, 2].map((k) => `<i class="${rec && rec.best > k ? 'on' : ''}">★</i>`).join('')}</span></button>`; };
  el.home.innerHTML = `<h1>${t('title')}</h1>
    <button id="h-go" class="act go huge" data-i="${cur}"><span>${t('goTo', { name: names[cur] })}</span></button>
    <div class="chapnav"><button class="pg prev" data-tip="pgPrev" aria-label="${t('pgPrev')}" ${ci === 0 ? 'disabled' : ''}>‹</button>
      <div class="chap${c.idx.length > 5 ? ' two' : ''}"><div class="chead"><b class="cnum">${c.no}</b><em style="font-size:calc(${Math.min(2.7, 32 / [...c.name].reduce((w, ch) => w + (ch >= '\u2e80' ? 1 : 0.52), 0)).toFixed(2)} * var(--cq))">${c.name}</em>${STR[S.lang].books.length > 1 ? `<span class="cbook">${STR[S.lang].books[c.book]}</span>` : ''}<span class="cprog">★ ${c.stars}/${c.tot}</span></div><div class="tiles${c.idx.length > 8 ? ' many' : ''}">${c.idx.map(btn).join('')}</div></div>
      <button class="pg next" data-tip="pgNext" aria-label="${t('pgNext')}" ${ci === ch.length - 1 ? 'disabled' : ''}>›</button></div>
    <button id="h-map" class="act soft" data-tip="map">${I_MAP}<span>${t('map')}</span></button>
    <div class="homebtns"><button id="h-garage" class="act soft withpet" data-tip="house">${petSvg()}<span>${t('garage')}</span></button><button id="h-parents" class="act soft small" data-tip="parents"><span>${t('parents')}</span></button></div>`;
  $('#h-go').onclick = () => startStation(cur);
  el.home.querySelectorAll('.stn').forEach((b) => b.onclick = () => { const i = +b.dataset.i; if (!isOpen(i)) { toast(t('locked')); return; } $('#h-go').querySelector('span').textContent = t('goTo', { name: names[i] }); $('#h-go').dataset.i = i; $('#h-go').onclick = () => startStation(i); el.home.querySelectorAll('.stn').forEach((x) => x.classList.toggle('cur', x === b)); A.initAudio(); A.sfx('tap'); });
  el.home.querySelector('.pg.prev').onclick = () => { A.sfx('tap'); goHome(ci - 1); }; el.home.querySelector('.pg.next').onclick = () => { A.sfx('tap'); goHome(ci + 1); };
  $('#h-map').onclick = () => { A.initAudio(); A.sfx('tap'); openMap(c.book); };
  $('#h-garage').onclick = openHouse; $('#h-parents').onclick = openPanel;
  if (!el.hmap.hidden) { if (pg === 'keep') openMap(mapBook); else closeMap(); }
  refreshTop();
}
// 线路图：一段一个大站，连成一条线。不止一册的时候，上面多一排册名，点哪一册看哪一册
function openMap(bk) {
  const ch = chapters(), books = STR[S.lang].books;
  mapBook = bk = Math.max(0, Math.min(books.length - 1, bk)); const cur = curOf(bk);
  const state = (c) => (c.idx.includes(cur) ? 'cur' : !isOpen(c.idx[0]) ? 'lock' : c.done ? 'done' : '');
  el.hmap.innerHTML = `<div class="card wide mapcard"><button class="ic" id="m-close" data-tip="close" aria-label="${t('pClose')}">${ICO('M6 6l12 12M18 6L6 18')}</button>
    <div class="mhead"><h2>${t('map')}</h2>${books.length > 1 ? `<div class="mbooks">${books.map((b, k) => `<button class="mbk ${k === bk ? 'on' : ''}" data-b="${k}">${b}</button>`).join('')}</div>` : `<span class="mbook1">${books[0]}</span>`}</div>
    <div class="mgrid">${ch.map((c, k) => (c.book === bk ? `<button class="mc ${state(c)}" data-c="${k}" data-u="${c.u}"><b class="mnum">${c.no}${state(c) === 'lock' ? `<i class="lk">${ICO('M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z')}</i>` : ''}</b><em>${c.name}</em><span class="mdots">${c.best.map((q) => `<i class="${q >= 3 ? 'full' : q ? 'on' : ''}"></i>`).join('')}</span><span class="mst">★ ${c.stars}/${c.tot}</span></button>` : '')).join('')}</div></div>`;
  el.hmap.hidden = false; $('#m-close').onclick = () => { A.sfx('tap'); closeMap(); };
  el.hmap.querySelectorAll('.mbk').forEach((b) => b.onclick = () => { A.sfx('tap'); openMap(+b.dataset.b); });
  el.hmap.querySelectorAll('.mc').forEach((b) => b.onclick = () => { const k = +b.dataset.c; if (!isOpen(ch[k].idx[0])) { toast(t('lockedPart')); return; } A.sfx('tap'); closeMap(); goHome(k); });
}
function closeMap() { el.hmap.hidden = true; el.hmap.innerHTML = ''; }
// 小伙伴的家。左边是它的房间和喂星星的大按钮，右边挑伙伴、挑打扮、挑列车
let house = null;   // { tab 右边开着哪一栏, busy 正在吃 }
const eggOk = () => Object.values(S.pets).every((f) => grown(f).st >= 3);   // 现在的都养大了，才能再挑一颗蛋
function openHouse() {
  A.initAudio(); house = { tab: 'pet', busy: false };
  el.garage.innerHTML = `<div class="card house"><button class="ic" id="g-close" data-tip="close" aria-label="${t('pClose')}">${ICO('M6 6l12 12M18 6L6 18')}</button>
    <div class="hleft"><button class="tellbox" id="g-tell" data-tip="say"><span></span>${$('#b-say').innerHTML}</button>
      <svg class="roompic" id="g-room" viewBox="0 0 640 440" preserveAspectRatio="xMidYMax slice">${roomArt()}<g transform="translate(320 285) scale(1.12)"><g class="breathe"><g id="g-pet"></g></g></g><g id="g-fx"></g></svg>
      <div class="hfoot" id="g-foot"></div></div>
    <div class="hright"><div class="hstars" data-tip="stars">★ <b></b></div><div class="tabs" id="g-tabs"></div><div class="items" id="g-items"></div></div></div>`;
  el.garage.hidden = false; paintPet(); paintHouse();
  $('#g-close').onclick = closeHouse; $('#g-tell').onclick = () => { if (house.say) A.speak(house.say, S.lang); };
  $('#g-room').onclick = () => {
    const p = myPet(); if (house.busy) return; if (!p) return tell('petPick');
    A.sfx(p.st ? 'giggle' : 'tap'); joy(p.st ? 'happy' : '', p.st ? 'jump' : 'wob');
  };
  const p = myPet(), more = PETS.some((x) => !(x.id in S.pets));
  tell(!p ? 'petPick' : p.st === TOP ? (more && eggOk() ? 'petPick' : 'petMax') : S.stars < p.cost ? 'petNeed' : p.st ? 'petFeed' : 'petEgg');
}
function closeHouse() { house = null; el.garage.hidden = true; el.garage.innerHTML = ''; A.hush(); if (screen === 'home') goHome('keep'); else if (screen === 'result') drawResult(); }
// 气泡里的话，同时念出来
function tell(...keys) { house.say = keys.map((k) => t(k)).join(S.lang === 'zh' ? '' : ' '); $('#g-tell span').textContent = house.say; if (S.voice) A.speak(house.say, S.lang); }
function paintPet(o) { $('#g-pet').innerHTML = petPic(o); }
// 高兴一下：做个动作，过一会儿再变回来
function joy(mood, cls, hearts = true) {
  const h = house, g = $('#g-pet'); paintPet({ mood }); g.setAttribute('class', ''); void g.getBoundingClientRect(); g.setAttribute('class', cls);
  if (hearts) $('#g-fx').innerHTML = [0, 1, 2, 3].map((k) => `<g transform="translate(${250 + k * 47} ${170 + (k % 2) * 30})"><g class="burst" style="animation-delay:${k * 0.1}s;--dx:${(k - 1.5) * 34}px;--dy:-110px"><path d="M0 20C-30 -4 -26 -26 -10 -26C-4 -26 0 -22 0 -16C0 -22 4 -26 10 -26C26 -26 30 -4 0 20z" fill="#FF6BA8" stroke="#fff" stroke-width="4"/></g></g>`).join('');
  clearTimeout(h.back); h.back = setTimeout(() => { if (house === h) { paintPet(); g.setAttribute('class', ''); $('#g-fx').innerHTML = ''; } }, 1500);
}
function paintHouse() {
  const p = myPet(), mini5 = (n, on) => Array.from({ length: n }, (_, k) => `<svg viewBox="0 0 100 100">${star(50, 52, 44, k < on ? '#FFC233' : '#DADFF5')}</svg>`).join('');
  el.garage.querySelector('.house').classList.toggle('nopet', !p);
  el.garage.querySelector('.hstars b').textContent = S.stars; refreshTop();
  $('#g-foot').innerHTML = !p ? '' : p.st === TOP ? `<div class="slots top">${mini5(5, 5)}<b>${t('petTop')}</b></div>` :
    `<div class="slots" data-tip="slots">${mini5(p.need, p.at)}</div><button class="act go feed ${S.stars < p.cost ? 'poor' : 'call'}" id="g-feed" data-tip="feed"><b>★ ${p.cost}</b><span>${t('feed')}</span></button>`;
  if ($('#g-feed')) $('#g-feed').onclick = feed;
  const loco = (x) => `<svg viewBox="830 290 540 500">${engine(withDriver(x), 850, 'happy')}</svg>`;
  $('#g-tabs').innerHTML = [['pet', petSvg(), 'tabPet'], ['wear', wearIcon('party'), 'tabWear'], ['train', loco(TRAINS.find((x) => x.id === S.train) || TRAINS[0]), 'tabTrain']].map(([k, pic, l]) => `<button class="tab ${house.tab === k ? 'on' : ''}" data-t="${k}" data-tip="${l}">${pic}<span>${t(l)}</span></button>`).join('');
  $('#g-tabs').querySelectorAll('button').forEach((b) => b.onclick = () => { house.tab = b.dataset.t; A.sfx('tap'); paintHouse(); });
  const card = (id, pic, own, use, cost, cls = '', name = '') => `<button class="item ${use ? 'use' : ''} ${cls}" data-id="${id}" aria-label="${name || id}">${pic}<em>${use ? '✓' : own ? '' : cost ? `<span class="${S.stars < cost ? 'no' : ''}">★ ${cost}</span>` : ''}${name}</em></button>`;
  const box = $('#g-items'); box.dataset.t = house.tab;
  if (house.tab === 'pet') box.innerHTML = PETS.map((x) => { const own = x.id in S.pets, g = grown(S.pets[x.id]), use = S.pet === x.id; return card(x.id, `<svg viewBox="${boxOf(g)}">${own ? petArt(x.id, g.st, { at: g.at, wear: use ? S.wear : [] }) : eggArt(x.id)}</svg>`, own, use, 0, own ? '' : eggOk() ? 'fresh' : 'shut', ' ' + STR[S.lang].petNames[x.id]); }).join('');
  else if (house.tab === 'wear') box.innerHTML = WEAR.map((x) => card(x.id, wearIcon(x.id), S.items.includes(x.id), S.wear.includes(x.id), x.cost)).join('');
  else box.innerHTML = TRAINS.map((x) => card(x.id, loco(x), S.owned.includes(x.id), S.train === x.id, x.cost)).join('');
  box.querySelectorAll('button').forEach((b) => b.onclick = () => { if (!house.busy) choose(house.tab, b.dataset.id, b); });
}
const nope = (b, key) => { A.sfx('wrong'); if (b) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); } tell(key); };
function choose(tab, id, b) {
  const p = myPet();
  const pay = (list, cost) => { if (list.includes(id)) return true; if (S.stars < cost) { nope(b, 'petNeed'); return false; } S.stars -= cost; list.push(id); return true; };
  if (tab === 'pet') {
    if (!(id in S.pets)) { if (!eggOk()) return nope(b, 'petWait'); S.pets[id] = 0; }
    if (S.pet !== id) { S.pet = id; A.sfx('ten'); const q = myPet(); joy(q.st ? 'happy' : '', q.st ? 'jump' : 'wob'); if (q.st < TOP) tell(S.stars < q.cost ? 'petNeed' : q.st ? 'petFeed' : 'petEgg'); }
  } else if (tab === 'wear') {
    if (!p || !p.st) return nope(b, p ? 'petEgg' : 'petPick');   // 蛋还不能打扮
    const x = WEAR.find((q) => q.id === id); if (!pay(S.items, x.cost)) return;
    S.wear = S.wear.includes(id) ? S.wear.filter((q) => q !== id) : [...S.wear.filter((q) => WEAR.find((y) => y.id === q).slot !== x.slot), id];
    A.sfx('ten'); joy('happy', 'jump');
  } else { if (!pay(S.owned, TRAINS.find((x) => x.id === id).cost)) return; S.train = id; A.sfx('ten'); }
  save(); paintHouse();
}
// 喂一次：星星飞过去，吃掉；喂够了就孵出来或者长大一级
function feed() {
  const p = myPet(), h = house; if (!p || h.busy || p.st === TOP) return;
  if (S.stars < p.cost) return nope($('#g-feed'), 'petNeed');
  S.stars -= p.cost; S.pets[p.id]++; save(); h.busy = true; clearTimeout(h.back); $('#g-pet').setAttribute('class', '');
  const q = myPet(), up = q.st > p.st, wait = (fn, ms) => setTimeout(() => { if (house === h) fn(); }, ms);
  A.sfx('tap'); $('#g-pet').innerHTML = petArt(p.id, p.st, { at: p.at, wear: S.wear, mood: 'eat' });
  $('#g-fx').innerHTML = `<g transform="translate(320 300)"><g class="fly">${star(0, 0, 34)}</g></g>`;
  wait(() => { A.sfx('eat'); $('#g-fx').innerHTML = ''; if (!up) { h.busy = false; paintHouse(); joy(q.st ? 'happy' : '', q.st ? 'jump' : 'wob'); } }, 480);
  if (!up) return;
  wait(() => { $('#g-pet').setAttribute('class', 'wob'); }, 500);
  wait(() => {
    A.sfx('grow'); joy('happy', 'born', false); paintHouse();
    $('#g-fx').innerHTML = `<circle class="flash" cx="320" cy="270" r="230" fill="#FFF6C2"/>` + Array.from({ length: 12 }, (_, k) => `<g transform="translate(320 260)"><g class="burst" style="animation-delay:${(k % 4) * 0.06}s;--dx:${Math.round(Math.cos(k * 0.524) * 230)}px;--dy:${Math.round(Math.sin(k * 0.524) * 170)}px">${star(0, 0, k % 2 ? 16 : 24)}</g></g>`).join('');
  }, 1150);
  const more = q.st === TOP && eggOk() && PETS.some((x) => !(x.id in S.pets));
  wait(() => { h.busy = false; tell(...(p.st === 0 ? ['petHatch', 'petFeed'] : q.st === TOP ? ['petMax', ...(more ? ['petPick'] : [])] : ['petGrow'])); }, 1900);
}
function openPanel() {
  const names = STR[S.lang].names, books = STR[S.lang].books, two = books.length > 1;   // 不止一册的时候，每一册前面写册名；站名会重（两册都有“第一大站”），错题前面也写
  const rows = STATIONS.map((st, i) => { const r = recOf(i); return (two && i === FIRST[i] ? `<tr class="bk"><th colspan="4">${books[BK[i]]}</th></tr>` : '') + `<tr><td>${numIn(i)}　${names[i]}</td>` + (r && r.total ? `<td>${t('times', { n: r.plays })}</td><td>${r.first} / ${r.total}</td><td>${STR[S.lang].lvl[r.lvl || 1]}</td>` : `<td colspan="3" class="dim">${t('pNone')}</td>`) + `</tr>`; }).join('');
  const mist = S.mist.length ? S.mist.filter((m) => IDX[m.s] != null).slice(0, 12).map((m) => `<li>${two ? `<span class="dim">${books[BK[IDX[m.s]]]}</span>　` : ''}${names[IDX[m.s]]}：${m.q}　→　${m.a}</li>`).join('') : `<li class="dim">${t('pMistNone')}</li>`;
  // 先说今天：孩子今天自己做到了什么，刚弄混了哪几题，再给一个马上能开始的复习
  const day = today(), log = S.day && S.day.d === day ? S.day : null, any = played().length > 0, due = RV.queue(played(), day).length;
  const mixed = S.mist.filter((m) => IDX[m.s] != null && RV.dayOf(m.d) + dayShift === day).slice(0, 3), gone = S.day ? day - S.day.d : 0;
  const todayHtml = `<div class="today"><h3>${t('pToday')}</h3>` + (log && log.q
    ? `<p>${t('pTodayQ', { a: log.f, b: log.q })}</p>` + (log.done.filter((id) => IDX[id] != null).length ? `<p>${t('pTodayDone', { list: log.done.filter((id) => IDX[id] != null).map((id) => names[IDX[id]]).join(S.lang === 'zh' ? '、' : ', ') })}</p>` : '') + (log.rq ? `<p>${t('pTodayRev', { a: log.rf, b: log.rq })}</p>` : '')
      + (mixed.length ? `<p>${t('pTodayMix')}</p><ul>${mixed.map((m) => `<li>${names[IDX[m.s]]}：${m.q}　→　${m.a}</li>`).join('')}</ul>` : '')
    : `<p class="dim">${any || S.day ? t('pTodayNone') + (gone > 0 ? (S.lang === 'zh' ? '' : ' ') + t(gone === 1 ? 'pLast1' : 'pLast', { n: gone }) : '') : t('pNever')}</p>`)
    + `<div class="rev"><p class="small">${!any ? t('pRevEmpty') : (due ? t('pRevDue', { n: due }) : t('pRevNone')) + (mixed.length ? (S.lang === 'zh' ? '' : ' ') + t('pRevMix') : '')}</p>${any ? `<button class="act go" id="p-review" data-tip="pRevGo"><span>${t('pRevGo', { n: reviewList().length })}</span></button>` : ''}</div></div>`;
  const tog = (id, tip, label, on) => `<button class="tog" id="${id}" data-tip="${tip}">${label}：<b>${on ? t('on') : t('off')}</b></button>`;
  el.panel.innerHTML = `<div class="card wide scroll"><div class="body"><h2>${t('pTitle')}</h2>${todayHtml}<p class="small">${t('pIntro')}</p>
    <div class="togs">${tog('p-say', 'pSay', t('pSay'), S.voice)}${tog('p-music', 'music', t('pMusic'), S.music)}${tog('p-unlock', 'pUnlock', t('pUnlock'), S.unlockAll)}</div>
    <table><tr><th>${t('pSt')}</th><th>${t('pPlays')}</th><th>${t('pFirst')}</th><th>${t('pLvl')}</th></tr>${rows}</table>
    <h3>${t('pMist')}</h3><ul>${mist}</ul>
    <div class="wipe"><h3>${t('pReset')}</h3><p class="small">${t('pResetWhat')}</p><button class="tog warn" id="p-reset" data-tip="pReset">${t('pReset')}</button></div></div><div class="row"><button class="act soft" id="p-close" data-tip="close"><span>${t('pClose')}</span></button></div></div>`;
  el.panel.hidden = false;
  $('#p-say').onclick = () => { S.voice = !S.voice; if (!S.voice) A.hush(); save(); wantVoice(); openPanel(); };
  $('#p-music').onclick = () => { S.music = !S.music; A.initAudio(); A.setMusic(S.music); save(); refreshTop(); openPanel(); };
  $('#p-unlock').onclick = () => { S.unlockAll = !S.unlockAll; save(); openPanel(); };
  if ($('#p-review')) $('#p-review').onclick = startReview;
  // 清空进度：先问一遍。默认停在“保留进度”上；按 Esc、点到外面、点“保留进度”都什么也不删，只有点“清空”才清
  $('#p-reset').onclick = () => {
    const box = document.createElement('div'); box.className = 'confirm'; box.tabIndex = -1; box.setAttribute('role', 'alertdialog');
    box.innerHTML = `<div class="card"><h2>${t('pResetAsk')}</h2><p>${t('pResetWhat')}</p><div class="row"><button class="act go" id="p-keep" data-tip="pKeep"><span>${t('pKeep')}</span></button><button class="act soft warn" id="p-wipe" data-tip="pWipe"><span>${t('pWipe')}</span></button></div></div>`;
    const shut = () => box.remove();
    box.onclick = (e) => { if (e.target === box) shut(); }; box.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } };
    el.panel.appendChild(box); $('#p-keep').onclick = shut; $('#p-keep').focus();
    $('#p-wipe').onclick = () => { const keep = { lang: S.lang, skin: S.skin, music: S.music, voice: S.voice }; S = Object.assign(fresh(), keep); save(); openPanel(); toast(t('pResetOk')); };
  };
  $('#p-close').onclick = () => { el.panel.hidden = true; if (screen === 'home') goHome(); };
}

/* ───────── 鼠标停在一样东西上，念它是什么 ───────── */
// 按钮上写着 data-tip（要念哪一句，见 i18n.js 的 tips），站牌上写着 data-num（要念的数）。画面里能点的东西按 data-act 查这张表
const TIP = (k, vars) => { let s = STR[S.lang].tips[k]; for (const v in vars || {}) s = s.split('{' + v + '}').join(vars[v]); return s; };
const dot = (x) => x + (S.lang === 'zh' ? '。' : '.'), joinTips = (list) => list.join(S.lang === 'zh' ? '' : ' ');
const MIXU = (u) => u === 'yj' || u === 'dc' || u === 'ap';   // 几元几角、几美元几美分的钱数太多，没有一个一个录音；悬停只问“是这一个吗”
// 一个分数怎么念：五分之三，three fifths
const fracSay = (v) => dot(fracWords(S.lang, frN(v), frD(v)));
const ofSpec = (f) => (r, k) => (r.spec.frac ? fracSay(r.spec[f][k]) : r.spec.face || MIXU(r.spec.unit) ? TIP('fig') : r.spec.unit ? dot(lab(r, r.spec[f][k])) : numTip(r.spec[f][k]));   // 带单位的念“3:30”“25 元”；选项是钟面、硬币的，念出来就成了告诉答案，只问“是这一个吗”
// 一道算式一块一块念：数、加、减去、乘、除以
const eqTip = (label) => joinTips(label.split(' ').filter((x) => !(/^\d+$/.test(x) && +x > SAY_HI)).map((x) => (x === '+' ? TIP('plus') : x === '×' ? TIP('times') : x === '÷' ? TIP('divide') : /^\d+$/.test(x) ? dot(x) : TIP('minus'))));   // 大过 109 的数没有录音，跳过去：248 + 5 念“加。5。”
const ACT_TIP = {
  pod: () => TIP('pod'), one: () => TIP('board'), on: (r, k) => (r.items[k].n === 2 ? t('twins') : TIP('board')), off: () => TIP('off'), off10: () => TIP('off10'), pick: () => TIP('pick'),
  tun: ofSpec('opts'), fish: ofSpec('opts'), plank: ofSpec('opts'), ord: ofSpec('nums'), pair: ofSpec('nums'), grp: ofSpec('g'),
  md: () => TIP('mdPick'), fam: () => TIP('famPick'), tale: () => TIP('taleAgain'), tick: (r, k) => eqTip(r.spec.tix[k].label), sen: (r, k) => eqTip(r.spec.sen[k]), row: (r) => TIP(r.spec.by === 'col' ? 'arrColTap' : 'arrRowTap'),
  key: (r, k) => (k === -1 ? TIP('erase') : k === -2 ? TIP('enter') : dot(k)), box: () => TIP('box'), fig: () => TIP('fig'),
  jar: (r) => TIP(r.phase === 'move' ? (r.spec.mode === 'litre' ? 'jarL' : 'jar') : 'fig'),
  coin: () => TIP('coin'), hv: () => TIP('fig'), purse: () => TIP('purse'), mine: () => TIP('mine'), back: () => TIP('payBack'), fp: (r, k) => (r.spec.mode === 'read' ? TIP('fig') : fracSay(r.spec.items[k].v)), cell: (r, k) => TIP(r.on.includes(k) ? 'unpaint' : 'paint'),
  rib: () => TIP('fig'), col: () => TIP('fig'), obj: (r) => TIP(r.phase === 'measure' ? 'ropeTap' : 'fig'), link: () => TIP('linkTap'), ico: () => TIP('icoTap'),
  up: () => TIP('dialUp'), dn: () => TIP('dialDn'), card: (r, k) => numTip(r.spec.cards[k]), slot: () => TIP('slotOut'), colp: () => TIP('cmp3Col'), bor: () => TIP('colBor'), cry: () => TIP('colCarry'), ad: () => TIP('fig'), rg: (r, k) => (r.spec.op === '+' ? TIP('rgSwap') : k === 2 ? t('rgSub') : TIP('rgBrk')), rowp: () => TIP('fig'), seg: () => TIP('zoomSeg'), dotp: () => TIP('zoomDot'), sp: () => TIP('bondPick'), sym: (r, k) => (r.spec.cmp ? TIP('sign') : TIP(['plus', 'minus', 'times', 'divide'][k])), opc: (r, k) => TIP(k ? 'opSub' : 'opAdd'),
  gcol: (r) => TIP(r.spec.fix ? 'gr2Sel' : r.spec.style === 'pic' ? 'gr2Add' : 'gr2Raise'), sd: (r) => TIP(r.spec.mode === 'co' ? 'sdCo' : 'sdSide'), shp: () => TIP('fig'), cell2: () => TIP('fig'), bank: () => TIP('bankPut'),
  psg: () => TIP('partsTap'), pc: () => TIP('makeTap'), psn: () => TIP('nthTap'), mcell: () => TIP('fig'), car: (r, k) => TIP(!r.left || r.cars[k] >= 10 ? 'carOff' : 'car'), part: (r, k) => TIP(r.on.includes(k) ? 'unpaint' : 'paint'),
};
function tipOf(node) {
  const x = node.closest && node.closest('[data-tip],[data-num],[data-act],.choice,.stn,.mc,.mbk,.item,#h-go,#g-room'); if (!x) return null;
  const d = x.dataset, names = STR[S.lang].names;
  if (d.tip) return d.tip === 'steam' && P && P.combo >= 5 ? TIP('express') : TIP(d.tip);
  if (d.num) return numTip(d.num);
  if (d.act === 'buddy') return TIP('house');
  if (d.act) return P && P.r && !P.r.done && ACT_TIP[d.act] ? ACT_TIP[d.act](P.r, +d.k) : null;
  if (x.matches('.choice') && P && P.r && P.r.spec.kind === 'sense') return TIP({ cm: 'uCm', m: 'uM', g: 'uG', kg: 'uKg', am: 'uAm', pm: 'uPm', lt: 'uLt', gt: 'uGt' }[P.r.spec.us[+d.v]]);   // 选单位：念这个单位
  if (x.matches('.choice') && P && P.r && P.r.spec.yn) return TIP(+d.v ? 'ynYes' : 'ynNo');
  if (x.matches('.choice') && P && P.r && P.r.spec.frac) return fracSay(+d.v);
  if (x.matches('.choice') && P && P.r && (MIXU(P.r.spec.unit) || P.r.spec.big)) return TIP('fig');
  if (x.matches('.choice')) return P && P.r && P.r.spec.unit ? dot(lab(P.r, +d.v)) : numTip(d.v);
  if (x.id === 'h-go') return joinTips([TIP('go'), dot(names[+d.i])]);
  if (x.matches('.stn')) return joinTips([TIP('stop', { n: numIn(+d.i) }), x.matches('.lock') ? TIP('lock') : dot(names[+d.i])]);
  if (x.matches('.mc')) return joinTips([dot(t('unit' + d.u)), ...(x.matches('.lock') ? [TIP('lockPart')] : [])]);   // 线路图上的大站：念这一段叫什么
  if (x.matches('.mbk')) return dot(STR[S.lang].books[+d.b]);
  if (x.id === 'g-room') { const p = myPet(); return p ? TIP(p.st ? 'pat' : 'egg') : t('petPick'); }
  if (x.matches('.item')) {
    const id = d.id; if (house.tab === 'pet') return joinTips([TIP('named', { n: STR[S.lang].petNames[id] }), ...(x.matches('.shut') ? [t('petWait')] : [])]);
    const [all, own, use] = house.tab === 'wear' ? [WEAR, S.items, S.wear.includes(id)] : [TRAINS, S.owned, S.train === id];
    return joinTips([TIP(id), ...(use ? [TIP('using')] : own.includes(id) ? [] : [TIP('cost', { n: all.find((q) => q.id === id).cost })])]);
  }
  return null;
}
// 停住 0.35 秒才念。题目还在念就等它念完；点下去就不念了。同一句话 6 秒里只念一次（数字除外），免得在一排乘客上来回走的时候一直重复。
// 手指点屏幕没有“停在上面”这回事，所以只管鼠标和触控板
let tipT = 0, tipOver = null, tipNode = null, tipLast = ['', -1e9];
el.stage.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch' || e.target === tipNode) return;
  tipNode = e.target; const text = e.buttons ? null : tipOf(e.target); if (text === tipOver) return;
  tipOver = text; clearTimeout(tipT); if (!text) return;
  const node = e.target, lang = S.lang, speak = () => {
    if (tipOver !== text || !S.voice || !node.isConnected) return;
    if (A.talking()) { tipT = setTimeout(speak, 250); return; }
    if (text === tipLast[0] && !/^\d/.test(text) && performance.now() - tipLast[1] < 6000) return;
    tipLast = [text, performance.now()]; A.speak(text, S.lang);
  };
  tipT = setTimeout(() => { if (S.voice) A.soon(lang, [text]); tipT = setTimeout(speak, 230); }, 120);   // 停住了就先去取录音，到点再念
});
el.stage.addEventListener('pointerleave', () => { tipOver = tipNode = null; clearTimeout(tipT); });
el.stage.addEventListener('pointerdown', () => clearTimeout(tipT), true);

/* ───────── 顶上的按钮 ───────── */
el.scene.addEventListener('click', (e) => {
  if (screen === 'home' && e.target.closest('[data-act="buddy"]')) return openHouse();
  if (performance.now() - dragEnd < 80) return;   // 刚拖完，这一下不算点
  if (screen !== 'play' || !P || !P.r) return;
  const g = e.target.closest('[data-act]'); if (!g) return;
  A.initAudio(); const k = K[P.r.spec.kind]; if (k.act) k.act(P.r, g.dataset.act, +g.dataset.k);
});
// 安排乘客那一站：按住车上的乘客拖出来
let drag = null, dragEnd = 0;
el.scene.addEventListener('pointerdown', (e) => {
  if (screen !== 'play' || !P || !P.r || P.r.done || !K[P.r.spec.kind].drop) return;
  const g = e.target.closest('[data-act="off"]'); if (!g) return;
  const p = pt(e); drag = { id: e.pointerId, x: p.x, y: p.y, k: +g.dataset.k, g, r: P.r, on: false };
});
window.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return; const p = pt(e);
  if (!drag.on) { if (Math.hypot(p.x - drag.x, p.y - drag.y) < 18) return; drag.on = true; drag.g.setAttribute('fill-opacity', '1'); }   // 座位先盖住，不重画：重画会丢掉手指正按着的东西
  el.fx.innerHTML = `<g pointer-events="none">${blob(p.x, p.y, 50, drag.r.who && drag.r.who[drag.k] != null ? drag.r.who[drag.k] : drag.k, { feet: true })}</g>`;
});
const endDrag = (e, ok) => {
  if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.on) return;
  el.fx.innerHTML = ''; d.g.setAttribute('fill-opacity', '0'); dragEnd = performance.now();
  if (ok && P && P.r === d.r) K[d.r.spec.kind].drop(d.r, pt(e), d.k);
};
window.addEventListener('pointerup', (e) => endDrag(e, true)); window.addEventListener('pointercancel', (e) => endDrag(e, false));
$('#b-home').onclick = goHome;
$('#b-say').onclick = () => { A.initAudio(); const sp = screen === 'play' && P && P.r && !P.r.done && P.r.spec; if (sp) reAsk(P.r); if (lastSay) A.speak((sp && sp.story ? K.bar.tale(sp) + (S.lang === 'zh' ? '' : ' ') : '') + lastText, S.lang); };   // 带着一件事的题：喇叭把那件事也再念一遍
$('#b-express').onclick = express;
$('#b-lang').onclick = () => {
  S.lang = S.lang === 'zh' ? 'en' : 'zh'; save(); wantVoice(); document.documentElement.lang = S.lang === 'zh' ? 'zh-CN' : 'en';
  if (screen === 'home') goHome('keep');
  else if (screen === 'play' && P && P.r && (P.r.spec.set || (P.r.spec.pic && P.r.spec.pic.set) || P.r.spec.kind === 'dial') && !P.r.done) nextRound();   // 钱、拨数的题里带着语言：换一题
  else if (screen === 'play' && P && P.r) { if (lastSay) { const isAsk = lastSay === P.r.ask; say(lastSay[0], lastSay[1], true); if (isAsk) P.r.ask = lastSay; } const k = K[P.r.spec.kind]; if (k.ui && !P.r.done && P.r.phase !== 'ask') { relang = true; try { k.ui(P.r); } finally { relang = false; } } draw(); }   // 画面里的字（牌子、单位、故事）也要换，所以不管哪种玩法都重画一遍，和换皮肤一样
  else if (lastSay) say(lastSay[0], lastSay[1], true);
  refreshTop();
};
$('#b-skin').onclick = () => {
  S.skin = SKIN_IDS[(SKIN_IDS.indexOf(S.skin) + 1) % SKIN_IDS.length]; save(); applySkin();
  const calm = bgCalm; bgCalm = null; setBg(calm);
  if (screen === 'home') goHome('keep');
  else if (screen === 'play' && P && P.r) draw();
  else if (screen === 'ride') { const o = $('#riderail'); if (o) o.innerHTML = rail(800); const b = $('#ridebg'); if (b && rideCtl) b.innerHTML = rideCtl.bg(); }
  toast(STR[S.lang].skins[S.skin]);
};
$('#b-music').onclick = () => { S.music = !S.music; save(); A.initAudio(); A.setMusic(S.music); refreshTop(); };
document.documentElement.lang = S.lang === 'zh' ? 'zh-CN' : 'en';
goHome(); wantVoice();
window.__game = { nextRound, startStation, startReview, finishStation, shiftDay: (n) => { dayShift += n; }, today,  state: () => ({ P, S, screen }), express, startRide, ride: () => rideCtl && { kind: rideCtl.kind, d: rideCtl.debug() }, voiceMissing: A.missing, clipCount: A.clipCount, lastText: () => lastText, tipOf, talking: A.talking };
