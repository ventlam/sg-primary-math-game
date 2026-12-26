// 三十五站的出题规则。范围和顺序照 Dimensions Math 1B 第 12 到 17 章，题目自己出。
// lvl 是难度 1 到 3；scaf 为真时给数字提示。
import { CUTS, LET, PARTS_ON } from './shapes.js';
export const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = (arr) => arr[R(0, arr.length - 1)];
export const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const swap = (n) => (n >= 10 ? (n % 10) * 10 + Math.floor(n / 10) : n);
export function options(ans, extra = [], lo = 0, hi = 49) {
  const set = [ans];
  const cands = [...extra, ...shuffle([ans + 1, ans - 1, ans + 10, ans - 10]), ans + 2, ans - 2, ans + 3];
  for (const c of cands) if (set.length < 3 && c >= lo && c <= hi && !set.includes(c)) set.push(c);
  return shuffle(set);
}

const qCount = (lvl) => { const n = [0, R(11, 19), R(21, 29), R(31, 40)][lvl]; return { kind: 'ask', scene: { type: 'train', n }, prompt: ['countAsk'], ans: n, opts: options(n, [swap(n)]), show: String(n) }; };
const qTens = (lvl) => { const t = [0, 1, 2, 3][lvl], u = R(1, 9), n = t * 10 + u; return { kind: 'ask', scene: { type: 'pods', t, u }, prompt: ['qTens', { t, u }], ans: n, opts: options(n, [swap(n), t + u]), show: t + '×10+' + u }; };
const qHop = (lvl) => { const a = [0, R(1, 9), R(11, 19), R(21, 29)][lvl]; return { kind: 'ask', scene: { type: 'line', a }, prompt: ['qHop', { a }], ans: a + 10, opts: options(a + 10, [a + 1, a + 11]), show: a + '+10' }; };
const cmp = (lvl) => {
  let x, y;
  if (lvl === 1) { x = R(11, 19); y = R(21, 39); }
  else if (lvl === 2) { const t = R(1, 3) * 10; x = t + R(1, 4); y = t + R(5, 9); }
  else { x = pick([12, 13, 23]); y = swap(x); }
  if (Math.random() < 0.5) [x, y] = [y, x];
  return { kind: 'compare', x, y, ask: lvl === 1 ? 'more' : pick(['more', 'less']), hidden: lvl === 3, show: x + ' ? ' + y };
};
const addNo = (lvl) => { const a = [0, R(11, 16), R(21, 26), R(31, 35)][lvl], o = a % 10, b = R(lvl === 1 ? 1 : 2, Math.min([0, 3, 5, 8][lvl], 9 - o)); return { a, b }; };
const subNo = (lvl) => { const a = [0, R(13, 19), R(24, 29), R(35, 39)][lvl], o = a % 10, b = R(lvl === 3 ? Math.min(3, o) : 1, Math.min([0, 3, 5, 7][lvl], o)); return { a, b }; };
const addCross = (lvl) => { const a = [0, R(16, 19), R(26, 29), R(23, 29)][lvl], o = a % 10, b = R(11 - o, Math.min(lvl === 3 ? 9 : 7, 40 - a)); return { a, b }; };
const subTen = (lvl) => { const a = [0, 20, 30, pick([30, 40])][lvl], b = [0, R(1, 4), R(3, 7), R(5, 9)][lvl]; return { a, b }; };
const triple = (lvl) => {
  if (lvl === 3) { const x = R(12, 15); return shuffle([x, 20 - x, R(3, 9)]); }
  const x = R(6, 9); return shuffle([x, 10 - x, lvl === 1 ? R(2, 5) : R(4, 9)]);
};
const fact = (a, b, op, tip) => { const ans = op === '+' ? a + b : a - b; return { kind: 'fact', a, b, op, tip, ans, opts: options(ans, op === '+' ? [ans - 10, ans + 10] : [ans + 10, ans - 10], 0, 49), show: a + (op === '+' ? '+' : '−') + b }; };
const q3 = (lvl) => { const g = triple(Math.min(lvl, 2)), ans = g[0] + g[1] + g[2]; return { kind: 'ask', scene: { type: 'groups', g }, prompt: ['threeAsk'], ans, opts: options(ans, [ans - 10, ans + 1]), show: g.join('+') }; };

/* ───────── 六种换着玩的小游戏的出题 ───────── */
// 多给几个选项，可以排除画面上已经有的数
const optsN = (ans, extra, n, skip = [], hi = 49) => {
  const set = [ans];
  const c = [...extra, ...shuffle([ans + 1, ans - 1, ans + 10, ans - 10]), ans + 2, ans - 2, ans + 3, ans + 11, ans - 11, ans + 20];
  for (const x of c) if (set.length < n && x >= 0 && x <= hi && !set.includes(x) && !skip.includes(x)) set.push(x);
  return shuffle(set);
};
const qf = (a, b, op) => { const ans = op === '+' ? a + b : a - b; return { sayk: [op === '+' ? 'factAdd' : 'factSub', { a, b }], card: a + (op === '+' ? ' + ' : ' − ') + b, ans, show: a + (op === '+' ? '+' : '−') + b, extra: op === '+' ? [ans - 10, ans + 10] : [ans + 10, ans - 10] }; };
const qFind = (lvl) => { const n = [0, R(11, 19), R(21, 29), R(31, 40)][lvl]; return { sayk: ['findN', { n }], card: null, ans: n, show: String(n), extra: [swap(n), n + 10, n - 10] }; };
const qTensQ = (lvl) => { const t = [0, 1, 2, 3][lvl], u = R(1, 9), n = t * 10 + u; return { sayk: ['qTens', { t, u }], card: t * 10 + ' + ' + u, ans: n, show: t + '×10+' + u, extra: [swap(n), t + u] }; };
const qHopQ = (lvl) => { const a = [0, R(1, 9), R(11, 19), R(21, 29)][lvl]; return { sayk: ['qHop', { a }], card: a + ' + 10', ans: a + 10, show: a + '+10', extra: [a + 1, a + 11] }; };
const CLOSE = [[12, 21, 13, 31], [23, 32, 13, 31], [14, 24, 34, 31], [19, 29, 39, 30]];
const someNums = (lvl) => {
  if (lvl === 1) return shuffle([R(1, 9), R(11, 19), R(21, 29), R(31, 40)]);
  if (lvl === 2) { const t = R(1, 3) * 10; return shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4).map((u) => t + u); }
  return shuffle(pick(CLOSE));
};
const qBig = (lvl) => { const nums = someNums(lvl), most = lvl === 1 || Math.random() < 0.5; return { sayk: [most ? 'fishMost' : 'fishLeast'], card: null, ans: most ? Math.max(...nums) : Math.min(...nums), opts: nums, show: nums.join(',') }; };
const q3t = (lvl) => { const g = triple(Math.min(lvl, 2)), ans = g[0] + g[1] + g[2]; return { sayk: ['sum3'], card: g.join(' + '), ans, show: g.join('+'), extra: [ans - 10, ans + 1] }; };
const chainAdd = () => { const p = R(6, 9), q = R(Math.max(3, 11 - p), 8); return { a: p + pick([0, 10, 20]), b: q }; };
const chainSub = () => { const m = R(11, 17), q = R(m - 9, 9); return { a: m + pick([0, 10, 20]), b: q }; };
// 比一个数多 1、少 1、多 10、少 10：第二档起用它换掉“找到这个数”
const qNear = (lvl) => {
  const m = pick(['m1', 'l1', 'm10', 'l10']); let n;
  if (m === 'm1') n = lvl === 2 ? R(11, 28) : pick([19, 29, 39, R(30, 38)]);
  else if (m === 'l1') n = lvl === 2 ? R(12, 29) : pick([20, 30, 40, R(31, 39)]);
  else if (m === 'm10') n = lvl === 2 ? R(2, 19) : R(15, 30);
  else n = lvl === 2 ? R(21, 30) : R(25, 40);
  const up = m[0] === 'm', ten = m.length > 2, ans = n + (up ? 1 : -1) * (ten ? 10 : 1);
  return { sayk: [{ m1: 'more1', l1: 'less1', m10: 'more10', l10: 'less10' }[m], { n }], card: null, ans, show: n + (up ? '+' : '−') + (ten ? 10 : 1), extra: [n, n + (up ? 1 : -1) * (ten ? 1 : 10), n - (up ? 1 : -1) * (ten ? 10 : 1)] };
};
const qFindUp = (lvl) => (lvl === 1 ? qFind(1) : qNear(lvl));
// 最难的一档不给选项，自己把答案按出来
const pad = (q) => ({ kind: 'pad', ...q });
const fp = (q, l) => (l >= 3 ? pad(q) : fish(q));
const tunnel = (q) => ({ kind: 'tunnel', ...q, opts: optsN(q.ans, q.extra || [], 3, [], q.hi) });
const fish = (q) => ({ kind: 'fish', ...q, opts: q.opts || optsN(q.ans, q.extra || [], 4, [], q.hi) });
// 修铁轨：一串数里缺一个。tens 为真时十个十个地数
const fix = (lvl, tens) => {
  let seq;
  if (!tens) { if (lvl === 3) { const s = R(15, 40); seq = [s, s - 1, s - 2, s - 3, s - 4]; } else { const s = lvl === 1 ? R(11, 25) : R(26, 36); seq = [s, s + 1, s + 2, s + 3, s + 4]; } }
  else if (lvl === 1) seq = [10, 20, 30, 40];
  else if (lvl === 2) { const s = R(1, 9); seq = [s, s + 10, s + 20, s + 30]; }
  else { const s = R(31, 39); seq = [s, s - 10, s - 20, s - 30]; }
  const gap = lvl === 1 && !tens ? R(1, seq.length - 2) : R(0, seq.length - 1), ans = seq[gap];
  return { kind: 'fix', seq, gap, ans, opts: optsN(ans, tens ? [ans + 1, ans - 1, ans + 5] : [ans + 10, ans - 10, ans + 5], 3, seq.filter((v) => v !== ans)), show: seq.map((v, k) => (k === gap ? '?' : v)).join(' ') };
};
// 排大小：三个或四个数，从小到大（最难的一档有时从大到小）点
const order = (lvl) => { const nums = lvl === 1 ? shuffle([R(11, 19), R(21, 29), R(31, 40)]) : someNums(lvl); return { kind: 'order', nums, desc: lvl === 3 && Math.random() < 0.5, show: nums.join(',') }; };
// 检票：车要开到 n 号站，票上算出来是 n 的乘客才上车
const ticket = (mode, lvl) => {
  const mk = (a, b, op) => ({ label: a + (op === '+' ? ' + ' : ' − ') + b, val: op === '+' ? a + b : a - b });
  const total = lvl === 1 ? 4 : 5;
  for (let guard = 0; guard < 60; guard++) {
    let n; const good = [], bad = [];
    const add = (list, x) => { if (x.val >= 0 && !good.concat(bad).some((y) => y.label === x.label)) list.push(x); };
    if (mode === 'tens') {
      const t = [0, 1, 2, 3][lvl], u = R(1, 9); n = t * 10 + u;
      add(good, mk(t * 10, u, '+')); add(good, mk(u, t * 10, '+')); if (t >= 2) add(good, mk((t - 1) * 10, 10 + u, '+'));
      for (const x of shuffle([mk(u * 10, t, '+'), mk(t * 10, u === 9 ? 8 : u + 1, '+'), mk(t, u, '+'), mk((t + 1) * 10, u, '+'), mk(t * 10, u === 1 ? 2 : u - 1, '+')])) if (x.val !== n) add(bad, x);
    } else {
      const useAdd = mode === 'add' || (mode === 'mix' && Math.random() < 0.5);
      if (useAdd) { const { a, b } = lvl === 1 ? addNo(1) : addCross(lvl); n = a + b; } else { const { a, b } = lvl === 1 ? subNo(1) : subTen(lvl); n = a - b; }
      for (const b of shuffle([2, 3, 4, 5, 6, 7, 8, 9])) {
        const plus = mode === 'add' || (mode === 'mix' && b % 2 === 0);
        if ((plus ? n - b >= 10 : n + b <= 40) && good.length < 3) add(good, plus ? mk(n - b, b, '+') : mk(n + b, b, '-'));
        const d = pick([1, -1, 10]), w = plus ? mk(n - b + d, b, '+') : mk(n + b + d, b, '-');
        if (w.val !== n && (plus ? n - b + d >= 1 : n + b + d <= 49) && bad.length < 4) add(bad, w);
      }
    }
    const ng = Math.min(good.length, lvl === 1 ? 2 : R(2, 3));
    if (n < 10 || n > 40 || ng < 2 || bad.length < total - ng) continue;
    const tix = shuffle([...good.slice(0, ng).map((x) => ({ label: x.label, ok: true })), ...bad.slice(0, total - ng).map((x) => ({ label: x.label, ok: false }))]);
    return { kind: 'ticket', n, tix, show: '→' + n };
  }
  return { kind: 'ticket', n: 24, tix: shuffle([{ label: '20 + 4', ok: true }, { label: '4 + 20', ok: true }, { label: '40 + 2', ok: false }, { label: '20 + 5', ok: false }]), show: '→24' };
};
// 凑十：几对能凑成十的数，打乱了摆出来
const pairQ = (lvl) => { const firsts = shuffle([1, 2, 3, 4, 5]).slice(0, lvl === 1 ? 3 : 4); const nums = shuffle(firsts.flatMap((a) => [a, 10 - a])); return { kind: 'pair', nums, sum: 10, show: nums.join(',') }; };

const cnt = (lvl, scaf) => { const n = [0, R(11, 19), R(21, 29), R(31, 40)][lvl]; return { kind: 'count', n, badge: lvl === 1 || scaf, labels: scaf, ans: n, opts: options(n, [swap(n)]), show: String(n) }; };
const bld = (lvl) => { const n = [0, pick([10, 12, 13, 15, 17, 18, 20]), R(21, 29), R(30, 40)][lvl]; return { kind: 'build', n, show: String(n) }; };
const hopQ = (lvl) => {
  if (lvl === 1) { const a = pick([0, 10, 20]), b = a + 10 + R(1, 5); return { kind: 'hop', a, b, fuel: null, tensOnly: false, show: a + '→' + b }; }
  if (lvl === 2) { const a = R(1, 9), b = a + 10 * R(1, 3); return { kind: 'hop', a, b, fuel: null, tensOnly: true, show: a + '→' + b }; }
  const a = R(2, 15), t = R(1, 2), u = R(1, 4), b = a + t * 10 + u; return { kind: 'hop', a, b, fuel: t + u, tensOnly: false, show: a + '→' + b };
};
const brd = (lvl) => { const { a, b } = addNo(lvl); return { kind: 'board', a, b, twins: lvl === 3 && b >= 3, fillAsk: false, ans: a + b, opts: options(a + b, [a + b + 10, a + b - 10]), show: a + '+' + b }; };
const brdFill = (lvl) => { const { a, b } = addCross(lvl); return { kind: 'board', a, b, twins: false, fillAsk: true, ans: a + b, opts: options(a + b, [a + b - 10, a + b + 10]), show: a + '+' + b }; };
const off = (lvl) => { const { a, b } = subNo(lvl); return { kind: 'alight', a, b, ans: a - b, opts: options(a - b, [a - b + 10, a - b - 10]), show: a + '−' + b }; };
const offTen = (lvl) => { const { a, b } = subTen(lvl); return { kind: 'alight', a, b, ans: a - b, opts: options(a - b, [a - b + 10, a - 10 + b]), show: a + '−' + b }; };
const thr = (lvl) => { const g = triple(lvl), ans = g[0] + g[1] + g[2]; return { kind: 'three', g, ans, opts: options(ans, [ans - 10, ans + 10]), show: g.join('+') }; };
const fAdd = (g) => (lvl) => { const { a, b } = g(lvl); return qf(a, b, '+'); };
const fSub = (g) => (lvl) => { const { a, b } = g(lvl); return qf(a, b, '-'); };
const seqOf = (list) => (lvl, ri, scaf) => list[ri % list.length](lvl, scaf, ri);

let chain = null;
const chainFact = (op) => (lvl, scaf, ri) => {
  if (ri % 3 === 0 || !chain || chain.op !== op) chain = op === '+' ? (() => { const p = R(6, 9), q = R(Math.max(3, 11 - p), 8); return { p, q, op }; })() : (() => { const m = R(11, 17), q = R(m - 9, 9); return { p: m, q, op }; })();
  return fact(chain.p + (ri % 3) * 10, chain.q, op, ri % 3 === 1);
};
/* ───────── 第 14 章：几组一样多的加起来、平分、分组 ───────── */
const EQK = [2, 3, 4, 5, 10];
const terms = (g, k) => Array(g).fill(k).join(' + ');
const eqGK = (lvl) => { for (;;) { const k = lvl === 1 ? R(2, 3) : lvl === 2 ? R(2, 5) : pick(EQK), g = lvl === 1 ? R(2, 3) : lvl === 2 ? R(2, 4) : R(3, 6); if (g * k <= 40) return { g, k }; } };
const eqQ = (lvl) => { const { g, k } = eqGK(lvl), ans = g * k; return { sayk: ['eqQ', { g, k }], card: terms(g, k), ans, show: terms(g, k).replace(/ /g, ''), extra: [ans + k, ans - k, g + k] }; };
const eqS = (lvl, direct) => { const { g, k } = eqGK(lvl), ans = g * k; return { kind: 'eq', g, k, direct: direct || lvl === 3, ans, opts: options(ans, [ans + k, ans - k, g + k], 0, 60), show: terms(g, k).replace(/ /g, ''), lines: [['eqTell', { g, k }], ['eqTap'], ['eqAsk'], ['think'], ['isN', { n: ans }]] }; };
const ticketEq = (lvl) => {
  for (let guard = 0; guard < 80; guard++) {
    const n = pick(lvl === 1 ? [12, 16, 20] : lvl === 2 ? [12, 16, 18, 20, 24] : [12, 18, 20, 24]), good = [], bad = [];
    for (const k of shuffle([2, 3, 4, 5, 6, 8, 9, 10])) { const g = n / k; if (Number.isInteger(g) && g >= 2 && g <= (k < 10 ? 4 : 3)) good.push(terms(g, k)); }
    for (const k of shuffle([2, 3, 4, 5, 6, 8, 10])) for (const g of shuffle([2, 3, 4])) if (g * k !== n && Math.abs(g * k - n) <= 8 && (k < 10 || g <= 3) && bad.length < 4 && !bad.includes(terms(g, k))) bad.push(terms(g, k));
    const total = lvl === 1 ? 4 : 5, ng = Math.min(good.length, lvl === 1 ? 2 : R(2, 3));
    if (ng < 2 || bad.length < total - ng) continue;
    return { kind: 'ticket', n, tix: shuffle([...good.slice(0, ng).map((label) => ({ label, ok: true })), ...bad.slice(0, total - ng).map((label) => ({ label, ok: false }))]), show: '→' + n };
  }
  return { kind: 'ticket', n: 12, tix: shuffle([{ label: '6 + 6', ok: true }, { label: '4 + 4 + 4', ok: true }, { label: '5 + 5', ok: false }, { label: '3 + 3 + 3', ok: false }]), show: '→12' };
};
const shareS = (lvl, direct) => {
  let n, g, q; do { g = lvl === 1 ? 2 : lvl === 2 ? R(2, 4) : R(2, 5); q = lvl === 3 ? R(3, 10) : R(2, 5); n = g * q; } while (n > (lvl === 3 ? 30 : 20));
  return { kind: 'share', n, g, ans: q, direct: direct || lvl === 3, opts: options(q, [q + 1, q - 1, g], 1, 12), show: n + '÷' + g, lines: [['shareTell', { n, g }], ['shareTap'], ['shareNo'], ['shareAsk'], ['think'], ['isN', { n: q }]] };
};
const grpS = (lvl, direct) => {
  let n, k, c; do { k = lvl === 1 ? 2 : lvl === 2 ? R(2, 5) : pick(EQK); c = lvl === 3 ? R(3, 6) : R(2, 4); n = k * c; } while (n > 40);
  return { kind: 'grp', n, k, ans: c, direct: direct || lvl === 3, opts: options(c, [c + 1, c - 1, k], 1, 12), show: n + '÷' + k, lines: [['grpTell', { n, k }], ['grpTap'], ['grpAsk'], ['think'], ['isN', { n: c }]] };
};

/* ───────── 第 15 章：一半和四分之一 ───────── */
const SHAPES = ['circle', 'square', 'rect'];
const figOf = (ids, used, table = null) => {
  for (let q = 0; q < 80; q++) { const shape = pick(SHAPES), cut = pick(ids); if ((table ? table[cut] : CUTS[cut].on).includes(LET[shape]) && !used.some((it) => it.shape === shape && it.cut === cut)) return { shape, cut }; }
  return { shape: 'square', cut: ids[0] };
};
// 哪一个切成了一样大的两块（四块）
const cutPick = (n, lvl) => {
  const ok = n === 2 ? (lvl === 1 ? ['V0', 'H0'] : ['V0', 'H0', 'D']) : (lvl === 1 ? ['X'] : ['X', 'XD', 'S4']);
  const bad = n === 2 ? (lvl === 1 ? ['Voff', 'Hoff'] : ['Voff', 'Hoff', 'Slant']) : (lvl === 1 ? ['Xoff', 'Sbad'] : ['Xoff', 'Xoff2', 'Sbad', 'S4c']);
  const other = n === 2 ? ['X', 'T3'] : ['V0', 'H0', 'T3'];
  const items = []; const add = (ids, why) => items.push({ ...figOf(ids, items), ok: !why, why });
  add(ok); add(bad, 'cutNo'); if (lvl === 2 && Math.random() < 0.5) add(other, 'think'); else add(bad, 'cutNo'); if (lvl === 3) add(other, 'think');
  const ask = n === 2 ? 'cutHalf' : 'cutFour';
  return { kind: 'figs', ask, items: shuffle(items).map((it, i) => ({ ...it, c: i })), lines: [[ask], ['cutNo'], ['think'], ['figSee']] };
};
// 哪一个涂了一半（四分之一）
const shadePick = (n, lvl) => {
  const items = []; const add = (ids, shade, ok) => { const f = figOf(ids, items, PARTS_ON); items.push({ ...f, shade: typeof shade === 'function' ? shade(f) : shade, ok, why: 'think' }); };
  if (n === 2) {
    if (lvl === 3 && Math.random() < 0.6) add(['X', 'S4'], [0, 1], true); else add(lvl === 1 ? ['V0', 'H0'] : ['V0', 'H0', 'D'], [R(0, 1)], true);
    add(['X'], [R(0, 3)], false); add(lvl === 1 ? ['V0', 'H0'] : ['Voff'], lvl === 1 ? [0, 1] : [1], false); if (lvl === 3) add(['X', 'S4'], [0, 1, 2], false);
  } else {
    add(lvl === 1 ? ['X'] : ['X', 'S4', 'XD'], [R(0, 3)], true);
    add(['V0', 'H0'], [R(0, 1)], false); add(['X', 'S4'], lvl === 1 ? [0, 1, 2] : [0, 1], false); if (lvl === 3) add(['X'], [0, 1, 2], false);
  }
  const ask = n === 2 ? 'shadeHalf' : 'shadeFour';
  return { kind: 'figs', ask, items: shuffle(items).map((it, i) => ({ ...it, c: i })), lines: [[ask], ['think'], ['figSee']] };
};
// 自己涂：涂一半，或者涂四分之一
const paintS = (n, lvl, tell) => {
  const ids = n === 2 ? (lvl === 1 ? ['V0', 'H0'] : lvl === 2 ? ['V0', 'H0', 'D'] : ['X', 'S4']) : (lvl === 1 ? ['X'] : lvl === 2 ? ['X', 'S4'] : ['XD', 'S4', 'X']);
  const f = figOf(ids, [], PARTS_ON), ask = n === 2 ? 'paintHalf' : 'paintFour', no = n === 2 ? 'paintNoHalf' : 'paintNoFour', tl = tell ? (n === 2 ? 'tellHalf' : 'tellFour') : null;
  return { kind: 'paint', ...f, need: n === 2 ? CUTS[f.cut].n / 2 : 1, ask, no, tell: tl, lines: [[ask], [no], ...(tl ? [[tl]] : [])] };
};
// 几个一半（四分之一）拼成一整个
const joinS = (n) => { const f = figOf(n === 2 ? ['V0', 'H0'] : ['X'], [], PARTS_ON), ask = n === 2 ? 'joinHalf' : 'joinFour'; return { kind: 'join', ...f, ask, ans: n, opts: [2, 3, 4], show: n === 2 ? '½+½' : '¼+¼+¼+¼', lines: [[ask], ['think'], ['isN', { n }]] }; };

/* ───────── 第 16 章：100 以内的数 ───────── */
const HI = 109;
const tensOf = (lvl) => [0, R(4, 5), R(6, 7), R(8, 9)][lvl];
const two = (lvl) => tensOf(lvl) * 10 + R(1, 9);
// 整十的数：坐满几节车厢
const bldT = (lvl) => ({ kind: 'build', n: [0, pick([50, 60]), pick([70, 80]), pick([90, 100])][lvl], show: 'tens' });
const bld100 = (lvl) => { const n = two(lvl); return { kind: 'build', n, show: String(n) }; };
// 修铁轨：整十整十地数、一个一个数（会跨过整十）、从随便哪个数起十个十个数
const fix100 = (lvl, mode) => {
  let seq;
  if (mode === 'tens') { const st = R(1, 6) * 10; seq = [0, 1, 2, 3, 4].map((k) => st + k * 10); if (lvl === 3) seq.reverse(); }
  else if (mode === 'ones') {
    if (lvl === 1) { const st = R(4, 9) * 10 + R(1, 5); seq = [0, 1, 2, 3, 4].map((k) => st + k); }
    else if (lvl === 2) { const st = R(4, 8) * 10 + R(7, 9); seq = [0, 1, 2, 3, 4].map((k) => st + k); }
    else { const st = R(5, 9) * 10 + R(1, 3); seq = [0, 1, 2, 3, 4].map((k) => st - k); }
  } else if (lvl === 3) { const st = R(6, 9) * 10 + R(1, 9); seq = [0, 1, 2, 3].map((k) => st - k * 10); }
  else { const st = R(lvl === 1 ? 2 : 1, 5) * 10 + R(1, 9); seq = (lvl === 1 ? [0, 1, 2, 3] : [0, 1, 2, 3, 4]).map((k) => st + k * 10); }
  const gap = lvl === 1 ? R(1, seq.length - 2) : R(0, seq.length - 1), ans = seq[gap], far = mode === 'ones' ? 10 : 1;
  return { kind: 'fix', seq, gap, ans, opts: optsN(ans, [ans + far, ans - far, ans + (mode === 'ones' ? 2 : 5)], 3, seq.filter((v) => v !== ans), HI), show: seq.map((v, k) => (k === gap ? '?' : v)).join(' ') };
};
// 数轴一直到 100，只走大步。出发的站不超过 40
const hopT = (lvl) => {
  const a = lvl === 1 ? pick([0, 10, 20]) : lvl === 2 ? pick([10, 20, 30, 40]) : R(1, 9) + 10 * R(0, 3), b = a + 10 * (lvl === 1 ? R(3, 5) : R(4, 6));
  return { kind: 'hop', a, b, fuel: null, tensOnly: true, max: 100, show: a + '→' + b };
};
// 找整十的数：混进一个容易听错的（七十和十七）
const qFindT = (lvl) => { const t = lvl === 1 ? R(5, 7) : R(6, 10), n = t * 10, near = shuffle([n - 10, n + 10, n - 20, n + 20].filter((v) => v >= 30 && v <= 100)); return { sayk: ['findN', { n }], card: null, ans: n, show: String(n), opts: shuffle([n, ...(t < 10 ? [10 + t] : []), ...near].slice(0, 4)) }; };
const qTens100 = (lvl) => { const t = tensOf(lvl), u = R(1, 9), n = t * 10 + u; return { sayk: ['qTens', { t, u }], card: t * 10 + ' + ' + u, ans: n, show: t + '×10+' + u, extra: [swap(n), t + u, n + 10], hi: HI }; };
const ticketT = (lvl) => {
  for (let guard = 0; guard < 60; guard++) {
    const t = tensOf(lvl), u = R(1, 9), n = t * 10 + u, good = [], bad = [];
    const mk = (a, b) => ({ label: a + ' + ' + b, val: a + b });
    const add = (list, x) => { if (!good.concat(bad).some((y) => y.label === x.label)) list.push(x); };
    add(good, mk(t * 10, u)); add(good, mk(u, t * 10)); add(good, mk((t - 1) * 10, 10 + u));
    for (const x of shuffle([mk(u * 10, t), mk(t * 10, u === 9 ? 8 : u + 1), mk(t, u), mk((t + 1) * 10, u), mk(t * 10, u === 1 ? 2 : u - 1), mk((t - 1) * 10, u)])) if (x.val !== n) add(bad, x);
    const total = lvl === 1 ? 4 : 5, ng = lvl === 1 ? 2 : R(2, 3);
    if (bad.length < total - ng) continue;
    return { kind: 'ticket', n, tix: shuffle([...good.slice(0, ng).map((x) => ({ label: x.label, ok: true })), ...bad.slice(0, total - ng).map((x) => ({ label: x.label, ok: false }))]), show: '→' + n };
  }
  return { kind: 'ticket', n: 54, tix: shuffle([{ label: '50 + 4', ok: true }, { label: '4 + 50', ok: true }, { label: '40 + 5', ok: false }, { label: '50 + 5', ok: false }]), show: '→54' };
};
// 座位表：一百以内的数排成十个一行，缺一格。往右多 1，往下多 10
const chartQ = (lvl) => {
  const r0 = R(2, 5), row = R(lvl === 2 ? 1 : 0, lvl === 2 ? 3 : 4), col = R(lvl === 1 ? 1 : 0, lvl === 1 ? 8 : 9), ans = (r0 + row) * 10 + col + 1;
  const hide = [];
  for (let i = 0; i < 50; i++) {
    const rr = Math.floor(i / 10), cc = i % 10, same = rr === row && cc === col;
    if (same) continue;
    if (lvl === 1) { if ((cc === col && Math.abs(rr - row) === 1) || (!(rr === row && Math.abs(cc - col) <= 2) && Math.random() < 0.3)) hide.push(i); }
    else if (lvl === 2) { if (rr === row || (Math.abs(rr - row) > 1 && Math.random() < 0.4) || (Math.abs(rr - row) === 1 && cc !== col && Math.random() < 0.5)) hide.push(i); }
    else if (rr !== 0 && cc !== 0) hide.push(i);
  }
  const shown = []; for (let i = 0; i < 50; i++) if (!hide.includes(i) && !(Math.floor(i / 10) === row && i % 10 === col)) shown.push(r0 * 10 + i + 1);
  // 错的选项不用表上已经写着的数
  const cands = [...shuffle(lvl === 1 ? [ans + 10, ans - 10] : [ans + 1, ans - 1]), ...shuffle([ans + 11, ans - 11, ans + 9, ans - 9, ans + 10, ans - 10, ans + 1, ans - 1]), ans + 20, ans - 20, ans + 2, ans - 2].filter((v) => v >= 1 && v <= HI && !shown.includes(v));
  return { kind: 'chart', r0, row, col, hide, ans, opts: shuffle([ans, ...new Set(cands)].slice(0, 3)), show: '表 ' + ans };
};
// 比大小：第一档看车厢，后两档只看牌子上的数
const cmp100 = (lvl) => {
  let x, y;
  if (lvl === 1) { const a = R(4, 9); let b; do { b = R(4, 9); } while (b === a); x = a * 10 + R(1, 9); y = b * 10 + R(1, 9); }
  else if (lvl === 2) { const t = R(4, 9) * 10; x = t + R(1, 4); y = t + R(5, 9); }
  else { const a = R(4, 8), b = R(a + 1, 9); x = a * 10 + b; y = b * 10 + a; }
  if (Math.random() < 0.5) [x, y] = [y, x];
  return { kind: 'compare', x, y, ask: lvl === 1 ? 'more' : pick(['more', 'less']), hidden: lvl >= 2, show: x + ' ? ' + y };
};
const nums100 = (lvl) => {
  if (lvl === 1) return shuffle([4, 5, 6, 7, 8, 9]).slice(0, 4).map((t) => t * 10 + R(1, 9));
  if (lvl === 2) { const t = R(4, 9) * 10; return shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4).map((u) => t + u); }
  const a = R(4, 7), b = R(a + 1, 9); return shuffle([a * 10 + b, b * 10 + a, a * 10 + a, b * 10 + b]);
};
const order100 = (lvl) => { const nums = nums100(lvl); return { kind: 'order', nums, desc: lvl === 3 && Math.random() < 0.5, show: nums.join(',') }; };
const qBig100 = (lvl) => { const nums = nums100(lvl), most = lvl === 1 || Math.random() < 0.5; return { sayk: [most ? 'fishMost' : 'fishLeast'], card: null, ans: most ? Math.max(...nums) : Math.min(...nums), opts: nums, show: nums.join(',') }; };

/* ───────── 第 17 章：100 以内的加和减 ───────── */
// 算式写在牌子上，念的时候只说“算一算”
const qc = (a, b, op) => { const ans = op === '+' ? a + b : a - b; return { sayk: ['calc'], card: a + (op === '+' ? ' + ' : ' − ') + b, ans, show: a + (op === '+' ? '+' : '−') + b, extra: op === '+' ? [ans - 10, ans + 10, ans + 1] : [ans + 10, ans - 10, ans - 1], hi: HI }; };
const P = {
  // 加几个一，不用凑满
  addOnes: (lvl) => { const o = R(1, 5), a = tensOf(lvl) * 10 + o, b = R(lvl === 1 ? 1 : 2, Math.min(lvl === 1 ? 3 : 8, 9 - o)); return { a, b, op: '+' }; },
  // 加整十
  addTens: (lvl) => { if (lvl === 1) { const a = R(1, 5) * 10, b = R(1, 4) * 10; return { a, b, op: '+' }; } const a = lvl === 2 ? R(11, 49) : R(21, 68), b = R(lvl === 2 ? 1 : 2, Math.floor((99 - a) / 10)) * 10; return { a, b, op: '+' }; },
  // 加几个一，先凑满这一节
  addCross: (lvl) => { const o = R(6, 9), a = [0, R(4, 5), R(5, 7), R(6, 8)][lvl] * 10 + o, b = R(11 - o, lvl === 1 ? Math.min(9, 13 - o) : 9); return { a, b, op: '+' }; },
  // 加几十几：第一档个位不用凑满，后两档要凑满
  addTwo: (lvl) => { for (;;) { const a = R(11, lvl === 1 ? 45 : 58), b = R(11, lvl === 1 ? 44 : 39), ones = (a % 10) + (b % 10); if (a % 10 && b % 10 && a + b <= 99 && (lvl === 1 ? ones < 10 : ones > 10)) return { a, b, op: '+' }; } },
  // 减几个一，这一节够减
  subOnes: (lvl) => { const o = R(4, 9), a = tensOf(lvl) * 10 + o, b = R(lvl === 1 ? 1 : 2, lvl === 1 ? Math.min(3, o) : o - (lvl === 2 ? 1 : 0)); return { a, b, op: '-' }; },
  // 从整十里减
  subFromTens: (lvl) => ({ a: [0, R(4, 5), R(6, 7), R(8, 10)][lvl] * 10, b: [0, R(1, 4), R(3, 7), R(5, 9)][lvl], op: '-' }),
  // 减几个一，这一节不够，要从前面一节里减
  subCross: (lvl) => { const o = R(1, 5), a = tensOf(lvl) * 10 + o, b = R(o + 1, lvl === 1 ? Math.min(9, o + 3) : 9); return { a, b, op: '-' }; },
  // 减整十
  subTens: (lvl) => { if (lvl === 1) { const a = R(4, 9) * 10, b = R(1, a / 10 - 1) * 10; return { a, b, op: '-' }; } const a = lvl === 2 ? R(41, 79) : R(61, 99), b = R(lvl === 2 ? 1 : 2, Math.floor(a / 10) - 1) * 10; return { a, b, op: '-' }; },
  // 减几十几：第一档个位够减，后两档不够
  subTwo: (lvl) => { for (;;) { const a = R(lvl === 1 ? 45 : 51, 99), b = R(11, lvl === 1 ? 44 : 48); if (a % 10 && b % 10 && a - b >= 11 && (lvl === 1 ? a % 10 > b % 10 : a % 10 < b % 10)) return { a, b, op: '-' }; } },
};
const calc = (g) => (lvl) => { const { a, b, op } = g(lvl); return qc(a, b, op); };
const o100 = (ans, extra) => options(ans, extra, 0, HI);
const brd100 = (lvl) => { const { a, b } = P.addOnes(lvl); return { kind: 'board', a, b, twins: false, fillAsk: false, ans: a + b, opts: o100(a + b, [a + b + 10, a + b - 10]), show: a + '+' + b }; };
const brdFill100 = (lvl) => { const { a, b } = P.addCross(lvl); return { kind: 'board', a, b, twins: false, fillAsk: true, ans: a + b, opts: o100(a + b, [a + b - 10, a + b + 10]), show: a + '+' + b }; };
const off100 = (g) => (lvl) => { const { a, b } = g(lvl); return { kind: 'alight', a, b, ans: a - b, opts: o100(a - b, [a - b + 10, a - b - 10]), show: a + '−' + b }; };
// 自己安排：车上本来有 a 位，照牌子上写的再上（或者下去）b 位
const adj = (g) => (lvl) => { const { a, b, op } = g(lvl), ans = op === '+' ? a + b : a - b; return { kind: 'adj', a, b, op, ans, blind: lvl === 3, opts: o100(ans, op === '+' ? [ans - 10, ans + 10] : [ans + 10, ans - 10]), show: a + (op === '+' ? '+' : '−') + b }; };
// 检票：票上的算式，算出来是 n 的才上车。算式是整十加几十几，或者几十几减整十
const ticketC = (mode) => (lvl) => {
  for (let guard = 0; guard < 80; guard++) {
    const n = R(lvl === 1 ? 41 : 52, lvl === 3 ? 98 : 79), good = [], bad = [];
    if (n % 10 === 0) continue;
    const lab = (a, b, op) => a + (op === '+' ? ' + ' : ' − ') + b;
    for (const k of shuffle([1, 2, 3, 4, 5])) {
      const plus = mode === '+' || (mode === 'mix' && k % 2 === 1), t = k * 10;
      if (plus ? n - t >= 11 : n + t <= 99) { if (good.length < 3) good.push(plus ? lab(t, n - t, '+') : lab(n + t, t, '-')); const d = pick([1, -1, 10, -10]); const w = plus ? [t, n - t + d, '+'] : [n + t + d, t, '-']; if (w[plus ? 1 : 0] >= 1 && w[plus ? 1 : 0] <= 99 && bad.length < 4) bad.push(lab(...w)); }
    }
    const total = lvl === 1 ? 4 : 5, ng = Math.min(good.length, lvl === 1 ? 2 : R(2, 3)), all = [...good.slice(0, ng), ...bad.slice(0, total - ng)];
    if (ng < 2 || bad.length < total - ng || new Set(all).size !== all.length) continue;
    return { kind: 'ticket', n, tix: shuffle([...good.slice(0, ng).map((label) => ({ label, ok: true })), ...bad.slice(0, total - ng).map((label) => ({ label, ok: false }))]), show: '→' + n };
  }
  return { kind: 'ticket', n: 54, tix: shuffle([{ label: '20 + 34', ok: true }, { label: '30 + 24', ok: true }, { label: '20 + 35', ok: false }, { label: '40 + 24', ok: false }]), show: '→54' };
};

// 每站六题（大站十题），先动手做，再换两种小游戏玩同一个本领；相邻两站用的小游戏不一样
export const STATIONS = [
  { unit: 1, rounds: 6, gen: seqOf([cnt, cnt, (l) => fix(l, false), (l) => fish(qFindUp(l)), cnt, (l) => fix(l, false)]), quick: (l) => fish(qFindUp(l)) },
  { unit: 1, rounds: 6, gen: seqOf([bld, (l) => ticket('tens', l), bld, (l) => fp(qTensQ(l), l), bld, (l) => ticket('tens', l)]), quick: (l) => fish(qTensQ(l)) },
  { unit: 1, rounds: 6, gen: seqOf([hopQ, hopQ, (l) => fix(l, true), (l) => tunnel(qHopQ(l)), hopQ, (l) => (l > 1 ? fish(qNear(l)) : fix(l, true))]), quick: (l) => tunnel(qHopQ(l)) },
  { unit: 1, rounds: 6, gen: seqOf([cmp, order, cmp, (l) => fish(qBig(l)), order, cmp]), quick: cmp },
  { unit: 1, rounds: 10, big: true, gen: seqOf([(l) => fix(l, false), (l) => ticket('tens', l), (l) => tunnel(qHopQ(l)), order, (l) => fp(qTensQ(l), l), (l) => fix(l, true), (l) => fish(qFindUp(l)), cmp, (l) => ticket('tens', l), (l) => fish(qBig(l))]) },
  { unit: 2, rounds: 6, gen: seqOf([brd, brd, (l) => tunnel(fAdd(addNo)(l)), brd, (l) => fp(fAdd(addNo)(l), l), (l) => tunnel(fAdd(addNo)(l))]), quick: (l) => tunnel(fAdd(addNo)(l)) },
  { unit: 2, rounds: 6, gen: seqOf([off, off, (l) => fish(fSub(subNo)(l)), off, (l) => ticket('sub', l), (l) => fp(fSub(subNo)(l), l)]), quick: (l) => fish(fSub(subNo)(l)) },
  { unit: 2, rounds: 6, gen: seqOf([pairQ, brdFill, brdFill, (l) => tunnel(fAdd(addCross)(l)), brdFill, (l) => fp(fAdd(addCross)(l), l)]), quick: (l) => tunnel(fAdd(addCross)(l)) },
  { unit: 2, rounds: 6, gen: seqOf([chainFact('+'), chainFact('+'), chainFact('+'), (l) => ticket('add', l), (l) => tunnel(fAdd(chainAdd)(l)), (l) => fp(fAdd(chainAdd)(l), l)]), quick: (l) => fish(fAdd(addCross)(l)) },
  { unit: 2, rounds: 6, gen: seqOf([pairQ, offTen, offTen, (l) => tunnel(fSub(subTen)(l)), offTen, (l) => fp(fSub(subTen)(l), l)]), quick: (l) => fish(fSub(subTen)(l)) },
  { unit: 2, rounds: 6, gen: seqOf([chainFact('-'), chainFact('-'), chainFact('-'), (l) => ticket('mix', l), (l) => tunnel(fSub(chainSub)(l)), (l) => fp(fSub(chainSub)(l), l)]), quick: (l) => tunnel(fSub(subTen)(l)) },
  { unit: 2, rounds: 6, gen: seqOf([thr, thr, pairQ, thr, (l) => tunnel(q3t(l)), thr]), quick: q3 },
  { unit: 2, rounds: 10, big: true, gen: seqOf([(l) => tunnel(fAdd(addNo)(l)), (l) => fp(fSub(subNo)(l), l), (l) => ticket('mix', l), pairQ, (l) => tunnel(fAdd(addCross)(l)), (l) => fp(fSub(subTen)(l), l), (l) => ticket('add', l), thr, (l) => tunnel(fAdd(chainAdd)(l)), (l) => fp(fSub(chainSub)(l), l)]) },
  // 第 14 章：分组和平分
  { unit: 3, rounds: 6, gen: seqOf([eqS, eqS, (l) => tunnel(eqQ(l)), eqS, ticketEq, (l) => fp(eqQ(l), l)]), quick: (l) => tunnel(eqQ(l)) },
  { unit: 3, rounds: 6, gen: seqOf([shareS, shareS, (l) => shareS(l, true), shareS, (l) => tunnel(eqQ(l)), (l) => shareS(l, true)]), quick: (l) => shareS(l, true) },
  { unit: 3, rounds: 6, gen: seqOf([grpS, grpS, (l) => grpS(l, true), grpS, ticketEq, (l) => grpS(l, true)]), quick: (l) => grpS(l, true) },
  { unit: 3, rounds: 10, big: true, gen: seqOf([(l) => tunnel(eqQ(l)), (l) => shareS(l, true), (l) => grpS(l, true), ticketEq, (l) => fp(eqQ(l), l), (l) => shareS(l, true), (l) => grpS(l, true), (l) => eqS(l, true), (l) => tunnel(eqQ(l)), (l) => fp(eqQ(l), l)]) },
  // 第 15 章：一半和四分之一
  { unit: 4, rounds: 6, gen: seqOf([(l) => paintS(2, l, true), (l) => cutPick(2, l), (l) => paintS(2, l), (l) => shadePick(2, l), (l) => cutPick(2, l), () => joinS(2)]), quick: (l) => cutPick(2, l) },
  { unit: 4, rounds: 6, gen: seqOf([(l) => paintS(4, l, true), (l) => cutPick(4, l), (l) => paintS(4, l), (l) => shadePick(4, l), (l) => cutPick(4, l), () => joinS(4)]), quick: (l) => cutPick(4, l) },
  { unit: 4, rounds: 10, big: true, gen: seqOf([(l) => cutPick(2, l), (l) => shadePick(2, l), (l) => paintS(4, l), (l) => cutPick(4, l), (l) => tunnel(eqQ(l)), (l) => shadePick(4, l), (l) => shareS(l, true), (l) => paintS(2, Math.max(l, 3)), () => joinS(4), (l) => cutPick(4, l)]) },
  // 第 16 章：100 以内的数
  { unit: 5, rounds: 6, gen: seqOf([bldT, (l) => fix100(l, 'tens'), hopT, (l) => fish(qFindT(l)), bldT, (l) => fix100(l, 'tens')]), quick: (l) => fix100(l, 'tens') },
  { unit: 5, rounds: 6, gen: seqOf([bld100, ticketT, bld100, (l) => fp(qTens100(l), l), bld100, ticketT]), quick: (l) => fish(qTens100(l)) },
  { unit: 5, rounds: 6, gen: seqOf([chartQ, (l) => fix100(l, 'ones'), chartQ, (l) => fix100(l, 'skip'), chartQ, (l) => fix100(l, l > 1 ? 'skip' : 'ones')]), quick: chartQ },
  { unit: 5, rounds: 6, gen: seqOf([cmp100, order100, cmp100, (l) => fish(qBig100(l)), order100, cmp100]), quick: cmp100 },
  { unit: 5, rounds: 10, big: true, gen: seqOf([(l) => fix100(l, 'tens'), ticketT, chartQ, order100, (l) => fp(qTens100(l), l), (l) => fix100(l, 'skip'), cmp100, hopT, (l) => fish(qBig100(l)), chartQ]) },
  // 第 17 章：100 以内的加和减
  { unit: 6, rounds: 6, gen: seqOf([brd100, brd100, (l) => tunnel(calc(P.addOnes)(l)), brd100, (l) => pad(calc(P.addOnes)(l)), (l) => tunnel(calc(P.addOnes)(l))]), quick: (l) => tunnel(calc(P.addOnes)(l)) },
  { unit: 6, rounds: 6, gen: seqOf([adj(P.addTens), hopT, adj(P.addTens), (l) => fish(calc(P.addTens)(l)), adj(P.addTens), (l) => fp(calc(P.addTens)(l), l)]), quick: (l) => fish(calc(P.addTens)(l)) },
  { unit: 6, rounds: 6, gen: seqOf([pairQ, brdFill100, brdFill100, ticketC('+'), brdFill100, (l) => fp(calc(P.addCross)(l), l)]), quick: (l) => tunnel(calc(P.addCross)(l)) },
  { unit: 6, rounds: 6, gen: seqOf([adj(P.addTwo), adj(P.addTwo), ticketC('+'), (l) => tunnel(calc(P.addTwo)(l)), adj(P.addTwo), (l) => fp(calc(P.addTwo)(l), l)]), quick: (l) => tunnel(calc(P.addTwo)(l)) },
  { unit: 6, rounds: 6, gen: seqOf([off100(P.subOnes), off100(P.subOnes), (l) => fish(calc(P.subOnes)(l)), off100(P.subOnes), () => fix100(3, 'ones'), (l) => fp(calc(P.subOnes)(l), l)]), quick: (l) => fish(calc(P.subOnes)(l)) },
  { unit: 6, rounds: 6, gen: seqOf([pairQ, off100(P.subFromTens), off100(P.subFromTens), (l) => tunnel(calc(P.subFromTens)(l)), off100(P.subFromTens), (l) => fp(calc(P.subFromTens)(l), l)]), quick: (l) => tunnel(calc(P.subFromTens)(l)) },
  { unit: 6, rounds: 6, gen: seqOf([off100(P.subCross), off100(P.subCross), (l) => fish(calc(P.subCross)(l)), off100(P.subCross), (l) => pad(calc(P.subCross)(l)), (l) => fish(calc(P.subCross)(l))]), quick: (l) => fish(calc(P.subCross)(l)) },
  { unit: 6, rounds: 6, gen: seqOf([adj(P.subTens), adj(P.subTens), () => fix100(3, 'skip'), (l) => tunnel(calc(P.subTens)(l)), adj(P.subTens), (l) => fp(calc(P.subTens)(l), l)]), quick: (l) => tunnel(calc(P.subTens)(l)) },
  { unit: 6, rounds: 6, gen: seqOf([adj(P.subTwo), adj(P.subTwo), ticketC('mix'), (l) => fish(calc(P.subTwo)(l)), adj(P.subTwo), (l) => fp(calc(P.subTwo)(l), l)]), quick: (l) => fish(calc(P.subTwo)(l)) },
  { unit: 6, rounds: 10, big: true, gen: seqOf([(l) => tunnel(calc(P.addOnes)(l)), (l) => fp(calc(P.subOnes)(l), l), ticketC('mix'), (l) => fish(calc(P.addTens)(l)), (l) => tunnel(calc(P.subFromTens)(l)), adj(P.addTwo), (l) => fp(calc(P.addCross)(l), l), (l) => fish(calc(P.subCross)(l)), adj(P.subTwo), (l) => tunnel(calc(P.subTens)(l))]) },
];
