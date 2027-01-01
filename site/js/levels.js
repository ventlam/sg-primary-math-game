// 五十二站的出题规则。范围和顺序照 Dimensions Math 1B 第 10 到 19 章，题目自己出。
// lvl 是难度 1 到 3；scaf 为真时给数字提示。
import { CUTS, LET, PARTS_ON } from './shapes.js';
import { SH2, POLY, CURVY, stOf, cvOf, nameOf, SOLIDS, OBJ, ROLLS, baseOf } from './geo.js';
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
// 牌子上的算式写出来是什么样：“8 + 7”后面接“= ?”；算式里已经有问号的（“13 − ? = 5”）不再接，把问号换成答案或者孩子按的数
export const cardEq = (card, v) => (String(card).includes('?') ? String(card).replace('?', v) : card + ' = ' + v);
const pad = (q) => ({ kind: 'pad', ...q });
const fp = (q, l) => (l >= 3 ? pad(q) : fish(q));
const tunnel = (q) => ({ kind: 'tunnel', ...q, opts: q.opts || optsN(q.ans, q.extra || [], 3, q.skip || [], q.hi) });
const fish = (q) => ({ kind: 'fish', ...q, opts: q.opts || optsN(q.ans, q.extra || [], 4, q.skip || [], q.hi) });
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
// 这三种平时先动手（一节一节点、一位一位分、一节一节叫车），再问一共多少；how 写 'ask' 就不动手，直接问。第三档也直接问，只有一站的第一题（ri 是 0）还是先动手。
// how 要认准 'ask'：直接写在车站单子里的时候，第二个参数是 scaf（答错两题、降了一档才是 true），那时候更该动手
const askNow = (lvl, how, ri) => how === 'ask' || (lvl === 3 && ri !== 0);
const eqS = (lvl, how, ri) => { const { g, k } = eqGK(lvl), ans = g * k; return { kind: 'eq', g, k, direct: askNow(lvl, how, ri), ans, opts: options(ans, [ans + k, ans - k, g + k], 0, 60), show: terms(g, k).replace(/ /g, ''), lines: [['eqTell', { g, k }], ['eqTap'], ['eqAsk'], ['think'], ['isN', { n: ans }]] }; };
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
const shareS = (l0, how, ri) => {
  const direct = askNow(l0, how, ri), lvl = direct ? l0 : Math.min(l0, 2);   // 要一位一位分的，最多 20 位；第三档的 30 位只用来直接问
  let n, g, q; do { g = lvl === 1 ? 2 : lvl === 2 ? R(2, 4) : R(2, 5); q = lvl === 3 ? R(3, 10) : R(2, 5); n = g * q; } while (n > (lvl === 3 ? 30 : 20));
  return { kind: 'share', n, g, ans: q, direct, opts: options(q, [q + 1, q - 1, g], 1, 12), show: n + '÷' + g, lines: [['shareTell', { n, g }], ['shareTap'], ['shareNo'], ['shareAsk'], ['think'], ['isN', { n: q }]] };
};
const grpS = (lvl, how, ri) => {
  let n, k, c; do { k = lvl === 1 ? 2 : lvl === 2 ? R(2, 5) : pick(EQK); c = lvl === 3 ? R(3, 6) : R(2, 4); n = k * c; } while (n > 40);
  return { kind: 'grp', n, k, ans: c, direct: askNow(lvl, how, ri), opts: options(c, [c + 1, c - 1, k], 1, 12), show: n + '÷' + k, lines: [['grpTell', { n, k }], ['grpTap'], ['grpAsk'], ['think'], ['isN', { n: c }]] };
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

// 检票：票上全是这一站正在学的那一种算式。g 是出两个数的规则；错的票和站号差 1、2 或者 10
const ticketG = (g, op) => (lvl) => {
  const total = lvl === 1 ? 4 : 5, all = new Map();
  for (let i = 0; i < 400; i++) { const { a, b } = g(lvl); all.set(`${a} ${op === '+' ? '+' : '−'} ${b}`, op === '+' ? a + b : a - b); }
  for (const n of shuffle([...new Set(all.values())])) {
    const at = (ok) => shuffle([...all].filter(([, v]) => ok(v)).map(([label]) => label)), good = at((v) => v === n).slice(0, lvl === 1 ? 2 : 3), bad = at((v) => [1, 2, 10].includes(Math.abs(v - n))).slice(0, total - good.length);
    if (good.length >= 2 && good.length + bad.length === total) return { kind: 'ticket', n, tix: shuffle([...good.map((label) => ({ label, ok: true })), ...bad.map((label) => ({ label, ok: false }))]), show: '→' + n };
  }
  return ticketG(g, op)(lvl);
};

/* ───────── 第 18 章：认钟表。一个时间用“从 0 点起过了多少分钟”这一个数来记，3:30 就是 210 ───────── */
// 选项、牌子上的写法：time 是几点几分，yuan 元，jiao 角（10 角写成 1 元），cent 美分，usd 美元
const SO_NAME = { zh: ['正方体', '长方体', '圆柱', '圆锥', '球'], en: ['cube', 'cuboid', 'cylinder', 'cone', 'sphere'] };   // 立体图形的名字跟着语言写
export const fmt = (v, u) => (u === 'so' ? SO_NAME[CUR][v] : u === 'time' ? Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0') : u === 'ap' ? apText(CUR, v) : u === 'yuan' ? v + ' 元' : u === 'jiao' ? (v === 10 ? '1 元' : v + ' 角') : u === 'cent' ? v + '¢' : u === 'usd' ? '$' + v : u === 'yj' ? [v >= 10 ? Math.floor(v / 10) + ' 元' : '', v % 10 ? (v % 10) + ' 角' : ''].filter(Boolean).join(' ') || '0 角' : u === 'dc' ? (v < 100 ? v + '¢' : '$' + (v % 100 ? (v / 100).toFixed(2) : v / 100)) : String(v));
// 钱跟着语言走：中文用人民币，英文用美元
let CUR = 'zh';
export const setCur = (lang) => { CUR = lang === 'en' ? 'en' : 'zh'; };
const t12 = (m) => ((m - 60 + 7200) % 720) + 60;   // 钟面上只有 1:00 到 12:55
// type：hour 整点，half 半点，five 五分五分地看，mix 三种都有
const tmOf = (type, lvl) => {
  if (type === 'mix') type = pick(['hour', 'half', 'five', 'five']);
  const h = R(1, 12);
  if (type === 'hour') return [h * 60, type];
  if (type === 'half') return [h * 60 + 30, type];
  // 第一档长针在右半边，短针离整点近；后两档长针转到左半边，短针快到下一个数了
  return [h * 60 + pick(lvl === 1 ? [5, 10, 15, 20, 25] : lvl === 2 ? [10, 20, 25, 35, 40, 45] : [35, 40, 45, 50, 55, 5]), type];
};
// 看钟容易看错成什么：把长针指的数当成几点，短针快到下一个数就读成下一个钟头，长针指 5 就读成 5 分
const optsT = (m, type, lvl, n) => {
  const h = Math.floor(m / 60), mm = m % 60, c = [];
  if (type === 'hour') c.push(...shuffle([m + 60, m - 60]), 720, m + 120, m - 120);
  else if (type === 'half') c.push(m + 60, ...shuffle([m - 30, m + 30]), m - 60, 6 * 60 + 30);
  else {
    const swapped = (mm / 5 || 12) * 60 + (h % 12) * 5;
    c.push(...shuffle([m + 60, swapped]), h * 60 + (mm % 25 === 0 ? mm / 5 : mm), ...shuffle([m + 5, m - 5]), m - 60, m + 30);
  }
  const set = [m];
  for (const x of c.map(t12)) if (set.length < n && !set.includes(x)) set.push(x);
  for (let k = 1; set.length < n; k++) { const x = t12(m + k * (type === 'five' ? 10 : 120)); if (!set.includes(x)) set.push(x); }
  return shuffle(set);
};
const clockQ = (type, lvl, n) => { const [m, ty] = tmOf(type, lvl); return { sayk: ['clkAsk'], pic: { t: 'clock', m }, unit: 'time', ans: m, opts: optsT(m, ty, lvl, n), show: fmt(m, 'time') }; };
// 看钟选时间：开进隧道，或者点星星
const clkTun = (type) => (lvl) => tunnel(clockQ(type, lvl, 3));
const clkFish = (type) => (lvl) => fish(clockQ(type, lvl, lvl === 3 ? 4 : 3));
// 牌子上写着时间，从几个钟里点出对的那一个
const clkPick = (type) => (lvl) => { const [m, ty] = tmOf(type, lvl); return { kind: 'fish', face: 'clock', sayk: ['clkPick'], pic: { t: 'sign', m, words: lvl === 3 }, unit: 'time', ans: m, opts: optsT(m, ty, Math.max(2, lvl), 3), show: '→' + fmt(m, 'time') }; };
// 自己拨钟：牌子上写着开车的时间，按“过一小时”“过半小时”“过 5 分钟”把钟拨到那个时间
const clkSet = (type) => (lvl) => {
  const [m, ty] = tmOf(type, lvl), h0 = Math.floor(m / 60) * 60;
  const start = ty === 'hour' ? m - 60 * R(1, lvl === 1 ? 2 : 4) : lvl === 1 ? h0 : h0 - 60 * R(ty === 'half' ? 1 : 0, ty === 'half' ? 3 : 1);
  return { kind: 'clock', type: ty, start: t12(start), words: lvl === 3, unit: 'time', ans: m, opts: optsT(m, ty, 2, 3), show: '→' + fmt(m, 'time') };
};

/* ───────── 第 19 章：认钱。四套钱：zc 角（1 角、5 角、1 元硬币），zy 元，ec 美分硬币，eb 美元纸币 ───────── */
const UNIT = { zc: 'jiao', zy: 'yuan', ec: 'cent', eb: 'usd' };
// 一笔钱用哪几种面值、是多少。cls：coin 认硬币，count 数钱，bill 纸币，shop 买东西
const amount = (cls, lvl) => {
  const zh = CUR === 'zh';
  if (cls === 'coin') return zh ? { set: 'zc', den: [5, 1], v: [0, R(2, 4), R(6, 9), 10][lvl] } : { set: 'ec', den: [[], [5, 1], [10, 5, 1], [25, 10, 5, 1]][lvl], v: [0, R(6, 9), R(11, 24), R(26, 45)][lvl] };
  if (cls === 'count') {
    if (zh) return { set: 'zy', den: [[], [10, 1], [10, 5, 1], [20, 10, 5, 1]][lvl], v: lvl === 1 ? R(1, 3) * 10 + R(1, 4) : lvl === 2 ? R(1, 4) * 10 + R(5, 9) : R(51, 99) };
    return { set: 'ec', den: [[], [10, 1], [10, 5, 1], [25, 10, 5, 1]][lvl], v: lvl === 1 ? R(1, 4) * 10 + R(1, 4) : lvl === 2 ? R(1, 5) * 10 + R(5, 9) : R(51, 99) };
  }
  // 纸币和买东西：先是整十，再带上 5，最后几十几
  const v = lvl === 1 ? R(2, 9) * 10 : lvl === 2 ? R(1, 9) * 10 + 5 : R(21, 99);
  return zh ? { set: 'zy', den: lvl === 1 ? [50, 20, 10] : [50, 20, 10, 5, 1], v } : { set: 'eb', den: lvl === 1 ? [20, 10] : [20, 10, 5, 1], v };
};
// 用最少的张数凑出 v
export const breakup = (v, den) => { const out = []; for (const d of den) while (v >= d) { out.push(d); v -= d; } return out; };
const amountOk = (cls, lvl) => { for (;;) { const a = amount(cls, lvl); if (breakup(a.v, a.den).length <= 9) return a; } };
// 数一数有多少钱：摆出几个钱，问一共多少
const moneyQ = (cls) => (lvl) => {
  const a = amountOk(cls, lvl), items = breakup(a.v, a.den), big = a.den[0];
  return { sayk: ['moneySum'], pic: { t: 'purse', set: a.set, items: lvl === 1 ? items : shuffle(items) }, unit: UNIT[a.set], ans: a.v, extra: [a.v + big, a.v - big, a.v + 5, a.v - 5], skip: [0], hi: cls === 'coin' && CUR === 'zh' ? 10 : 100, show: fmt(a.v, UNIT[a.set]) };
};
// 付钱：看价钱，从钱包里点钱放进去，放得正好再按付钱
const pay = (cls) => (lvl) => {
  const a = amountOk(cls, lvl), u = UNIT[a.set];
  return { kind: 'pay', set: a.set, den: a.den, good: cls === 'shop' ? R(0, 5) : 6, unit: u, blind: lvl === 3, ans: a.v, opts: optsN(a.v, [a.v + a.den[0], a.v - a.den[0], a.v + 5], 3, [0], cls === 'coin' && CUR === 'zh' ? 10 : 100), show: '→ ' + fmt(a.v, u) };
};
// 比一比哪一堆钱最多（最少）：两三堆同一种钱，差得越来越少。钱少的那一堆，张数（个数）可能反而多
const pileS = (cls) => (lvl) => {
  for (;;) {
    const as = Array.from({ length: lvl === 1 ? 2 : 3 }, () => amountOk(cls, lvl)), vals = as.map((a) => a.v), gap = [0, 10, 5, 2][lvl], piles = as.map((a) => shuffle(breakup(a.v, a.den)));
    if (vals.some((v, i) => vals.some((w, j) => i !== j && Math.abs(v - w) < gap)) || piles.some((q) => q.length > 8)) continue;
    const most = Math.random() < 0.6, { set } = as[0], unit = UNIT[set];
    return { kind: 'purses', set, unit, piles, vals, most, ans: vals.indexOf(most ? Math.max(...vals) : Math.min(...vals)), big: true, tell: lvl === 1, show: vals.map((v) => fmt(v, unit)).join(' , '), lines: [['purseMost'], ['purseLeast'], ['purseCount'], ['seeAns']] };
  }
};
// 认硬币：听名字点硬币；看硬币说它是多少钱
const coinPick = () => { const set = CUR === 'zh' ? 'zc' : 'ec', den = set === 'zc' ? [1, 5, 10] : [1, 5, 10, 25], v = pick(den); return { kind: 'fish', face: 'money', set, sayk: ['coin_' + set + v], unit: UNIT[set], ans: v, opts: shuffle(den), show: '→ ' + fmt(v, UNIT[set]) }; };
const coinVal = (kind) => () => { const set = CUR === 'zh' ? 'zc' : 'ec', den = set === 'zc' ? [1, 5, 10] : [1, 5, 10, 25], v = pick(den); return { kind, sayk: ['coinAsk'], pic: { t: 'purse', set, items: [v] }, unit: UNIT[set], ans: v, opts: shuffle([v, ...shuffle(den.filter((x) => x !== v)).slice(0, 2)]), show: fmt(v, UNIT[set]) + '?' }; };
// 买东西：两样都买一共多少；哪个价钱最贵、最便宜；买了以后还剩多少
const shopSet = () => (CUR === 'zh' ? 'zy' : 'eb');
const two2 = () => { const g = shuffle([0, 1, 2, 3, 4, 5]); return [g[0], g[1]]; };
const sum2 = (lvl) => { const set = shopSet(), { a, b } = [0, P.addOnes, P.addTens, P.addTwo][lvl](Math.min(lvl, 2)); return { sayk: ['shopSum'], pic: { t: 'tags', set, goods: two2(), prices: [a, b] }, unit: UNIT[set], ans: a + b, extra: [a + b + 10, a + b - 10], skip: [0], hi: 100, show: a + '+' + b }; };
const cost = (lvl) => { const set = shopSet(), nums = nums100(lvl), most = Math.random() < 0.5; return { kind: 'fish', sayk: [most ? 'costMost' : 'costLeast'], card: null, unit: UNIT[set], ans: most ? Math.max(...nums) : Math.min(...nums), opts: nums, show: nums.join(',') }; };
const change = (lvl) => { const set = shopSet(); let { a, b } = P.subFromTens(lvl); if (set === 'eb' && a > 60) a -= 40; /* 美元最大的一张是 20，带的钱多了画不下 */ return { sayk: ['changeAsk'], pic: { t: 'change', set, have: breakup(a, set === 'zy' ? [50, 20, 10] : [20, 10]), good: R(0, 5), price: b }, unit: UNIT[set], ans: a - b, extra: [a - b + 10, a - b - 10, a - 10 + (b % 10)], skip: [0], hi: 100, show: a + '−' + b }; };
const mTun = (g) => (lvl) => tunnel(g(lvl));
const mFish = (g) => (lvl) => fish(g(lvl));
const mFp = (g) => (lvl) => fp(g(lvl), lvl);

// 每站六题（大站十题），先动手做，再换别的玩法练同一个本领。怎么排、哪种玩法最多几道，写在 docs/design-spec.md 最后一节
// 一册书从第几段开始。现在只有一册（一年级下册），从第一段起。
// 以后加一册：在这里加上它第一段的号码，再到 i18n.js 的 books 里写上这一册的名字（中文、英文各一个），首页和线路图不用改。
// 给一册加一段更省事：下面的车站表里写上新的 unit，i18n.js 里加一句 unitN，这一段就排在线路图的最后
/* ───────── 第 10 章：长度 ───────── */
// 长短说的是画面上的宽度。几条一起出，两两至少差 gap
const lens = (n, lo, hi, gap) => { for (;;) { const a = Array.from({ length: n }, () => R(lo / 10, hi / 10) * 10).sort((x, y) => x - y); if (a.every((v, i) => !i || v - a[i - 1] >= gap)) return shuffle(a); } };
const LEN_LINES = [['lenLong'], ['lenShort'], ['lenLong2'], ['lenShort2'], ['lenLined'], ['lenNo'], ['ordLen'], ['ordLenDown'], ['ordLenNo'], ['ordLenDownNo'], ['fixTell'], ['gapAsk'], ['gapNoLong'], ['gapNoShort'], ['think']];
// 比长短：两三条彩带，点最长或最短的。最难一档一头没有对齐，短的那条反而伸得更远
const lenPick = (lvl) => {
  const L = lvl === 1 ? lens(2, 300, 1100, 250) : lvl === 2 ? lens(3, 300, 1100, 120) : lens(3, 450, 900, 80), mx = Math.max(...L);
  const off = L.map((v) => (lvl < 3 || v === mx ? 0 : R((mx - v) / 10 + 3, (1180 - v) / 10) * 10));
  return { kind: 'len', mode: 'pick', L, off, ask: pick(['long', 'short']), lines: LEN_LINES, show: 'L ' + L.join(' ') };
};
// 从短到长一条一条点；最难一档从长到短
const lenOrder = (lvl) => { const L = lvl === 1 ? lens(3, 300, 1000, 160) : lvl === 2 ? lens(4, 250, 1100, 110) : lens(4, 350, 1000, 70); return { kind: 'len', mode: 'order', L, off: L.map(() => 0), desc: lvl === 3, lines: LEN_LINES, show: 'L ' + L.join(' ') }; };
// 铁轨缺了一截，三块木板里只有一块正好。最难一档木板是竖着放的
const lenGap = (lvl) => { const G = R(22, lvl === 3 ? 36 : 42) * 10, d = lvl === 1 ? [R(14, 20), R(12, 16)] : [R(6, 9), R(6, 9)], L = shuffle([G, G + d[0] * 10, G - d[1] * 10]); return { kind: 'len', mode: 'gap', L, G, up: lvl === 3, off: L.map(() => R(0, 30) * 10), lines: LEN_LINES, show: 'G ' + G }; };
// 搬不动的东西，借一根绳子量：点一下量一个，再说哪个长
const ROPE_LINES = [['ropeTell'], ['ropeLong'], ['ropeShort'], ['ropeLong2'], ['ropeShort2'], ['ropeNo'], ['think']];
const rope = (lvl) => { let L; if (lvl === 2) { const a = R(30, 46) * 10; L = shuffle([a, a + R(5, 8) * 10]); } else L = lvl === 1 ? lens(2, 260, 540, 130) : lens(3, 260, 540, 50); return { kind: 'rope', L, ask: pick(['long', 'short']), lines: ROPE_LINES, show: 'L ' + L.join(' ') }; };
// 用一样大的方块量：一块接一块摆到一样长，再数有几块
const UNIT_LINES = [['unitsTell'], ['unitsLess'], ['unitsMore'], ['unitsHelp'], ['unitsAsk'], ['think']];
const unitsS = (lvl, scaf) => { const n = [0, R(3, 5), R(6, 9), R(8, 12)][lvl]; return { kind: 'units', n, tag: lvl === 1 || !!scaf, ans: n, opts: options(n, [n - 1, n + 1], 1, 14), lines: UNIT_LINES, show: n + ' □' }; };
const barQ = (lvl) => { const n = [0, R(3, 6), R(5, 9), R(7, 10)][lvl]; return { sayk: ['unitsAsk'], pic: { t: 'bar', n }, ans: n, show: n + ' □', extra: [n - 1, n + 1, n + 2], hi: 14 }; };
const barDiff = (lvl) => { const big = R(lvl === 1 ? 5 : 7, lvl === 1 ? 8 : 10), small = big - R(1, [0, 2, 4, 6][lvl]), ans = big - small, top = Math.random() < 0.5; return { kind: 'ask', soft: true, scene: { type: 'bars2', a: top ? big : small, b: top ? small : big }, prompt: ['barDiff'], ans, opts: options(ans, [small, ans + 1], 0, 12), show: big + '−' + small }; };

/* ───────── 第 11 章：比多少（用减法比）、看图表 ───────── */
// 红队和蓝队。问“多几位”还是“少几位”，问的是哪一队，念的话不一样
const teamQ = (red, blue, ask) => (ask === 'more' ? (red > blue ? 'moreRed' : 'moreBlue') : red < blue ? 'fewRed' : 'fewBlue');
const twoTeams = (lvl) => { const big = lvl === 1 ? R(5, 8) : R(7, 10), small = big - (lvl === 1 ? R(1, 3) : R(2, 5)); return Math.random() < 0.5 ? [big, small] : [small, big]; };
const teams = (lvl, ask) => { const [red, blue] = twoTeams(Math.min(lvl, 2)), ans = Math.abs(red - blue); return { red, blue, q: teamQ(red, blue, ask), ans, opts: options(ans, [Math.min(red, blue), ans + 1], 0, 12), show: Math.max(red, blue) + '−' + Math.min(red, blue) }; };
const rowsAsk = (b) => ({ kind: 'ask', soft: true, scene: { type: 'rows', red: b.red, blue: b.blue }, prompt: [b.q], ans: b.ans, opts: b.opts, show: b.show });
// 一对一对手拉手，剩下没有伴的就是多出来的
const matchS = (lvl, scaf) => { const b = teams(lvl, 'more'); return { kind: 'match', mode: 'pair', tag: lvl === 1 || !!scaf, lines: [['matchTell'], [b.q], ['think']], ...b }; };
// 人少的那一队再请几位，请到两队一样多。请了几位，就是少几位
const fillS = (lvl, scaf) => { const b = teams(lvl, 'few'), tell = b.red < b.blue ? 'fillRed' : 'fillBlue'; return { kind: 'match', mode: 'fill', tell, tag: lvl === 1 || !!scaf, lines: [[tell], [b.q], ['fillLess'], ['fillMore'], ['adjHelp'], ['think']], ...b }; };
// 一站三道动手的题，最难一档里有一道不动手，看着两队直接算。不能三道都换掉：上一站到了第三档的孩子，会一次也玩不到
const matchQ = (lvl, scaf) => (lvl === 3 ? rowsAsk(teams(lvl, 'more')) : matchS(lvl, scaf)), fillQ = (lvl, scaf) => (lvl === 3 ? rowsAsk(teams(lvl, 'few')) : fillS(lvl, scaf));
// 两条一长一短的条，写着两队各有几位：比多少的故事，20 以内
const CMPK = { moreRed: 'cmpMoreRed', moreBlue: 'cmpMoreBlue', fewRed: 'cmpFewRed', fewBlue: 'cmpFewBlue' };
const model = (ask) => (lvl) => {
  const big = [0, R(6, 10), R(11, 15), R(13, 20)][lvl], small = big - [0, R(1, 4), R(2, 6), R(4, 9)][lvl], [red, blue] = Math.random() < 0.5 ? [big, small] : [small, big], ans = big - small;
  return { sayk: [CMPK[teamQ(red, blue, ask === 'mix' ? pick(['more', 'few']) : ask)], { a: red, b: blue }], pic: { t: 'model', red, blue }, ans, show: big + '−' + small, extra: [small, ans + 1, ans - 1], hi: 20 };
};
// 图表：三四种东西各排一队。build 为真时先把散着的一样一样送去排队，再问
const GRAPH_LINES = [['graphTell'], ['graphMost'], ['graphLeast'], ['graphN'], ['graphMore'], ['graphNo'], ['graphNoLeast'], ['think']];
const graphS = (ask, build) => (lvl) => {
  const K = lvl === 1 || (build && lvl === 2) ? 3 : 4, lo = lvl === 1 ? 1 : 2, hi = build || lvl === 1 ? 5 : 6; let c;
  do c = Array.from({ length: K }, () => R(lo, hi)); while (c.filter((v) => v === Math.max(...c)).length > 1 || c.filter((v) => v === Math.min(...c)).length > 1);
  const sp = { kind: 'graph', c, ico: shuffle([0, 1, 2, 3]).slice(0, K), ask, build: !!build, lines: GRAPH_LINES, show: c.join(' ') };
  if (build) sp.pile = shuffle(c.flatMap((n, k) => Array(n).fill(k)));
  if (ask === 'most') sp.pickK = c.indexOf(Math.max(...c)); else if (ask === 'least') sp.pickK = c.indexOf(Math.min(...c));
  else if (ask === 'n') { const k = R(0, K - 1); sp.hl = [k]; sp.ans = c[k]; sp.opts = options(sp.ans, [sp.ans + 1, sp.ans - 1], 0, 9); }
  else { let i, j; do { i = R(0, K - 1); j = R(0, K - 1); } while (c[i] === c[j]); sp.hl = [i, j]; sp.ans = Math.abs(c[i] - c[j]); sp.opts = options(sp.ans, [Math.min(c[i], c[j]), Math.max(c[i], c[j])], 0, 9); }
  return sp;
};

// 每一站的 id 是它自己的名字（哪一册第几章的第几站），存档按它记。以后在前面、中间加站，旧存档不用动；已经用过的 id 不要改、不要挪给别的站。
// V1_IDS：最早的存档是按“第几站”记的，那时候的四十四站依次是这些
/* ───────── 二年级上册 第 1 章：1000 以内的数 ───────── */
// 三位数太多，没法每个数录一句。所以这几站念的话里不带数：数写在牌子上、画在图上；答错了只把答案圈出来，不念。
// 只有“听一听，拨出这个数”用到数的读法，固定用下面四十二个数，每个数录了一句。
const d3 = (n) => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
const D9 = [1, 2, 3, 4, 5, 6, 7, 8, 9], D10 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
// 一个三位数：第一档三位都不是 0，百位不超过 5；第二档十位或者个位可能是 0；第三档还会有两位一样的
const n3 = (lvl) => {
  if (lvl === 1) return R(1, 5) * 100 + R(1, 9) * 10 + R(1, 9);
  if (lvl === 2) return R(1, 9) * 100 + pick([R(1, 9) * 10 + R(1, 9), R(1, 9) * 10 + R(1, 9), R(1, 9) * 10, R(1, 9)]);
  return R(1, 9) * 100 + pick([R(1, 9) * 10 + R(1, 9), R(1, 9), R(1, 9) * 10, R(1, 9) * 11]);
};
// 三位数的几个选项：两位对调的、差一百的、差十的
const opts3 = (ans, extra, n) => {
  const [h, t, u] = d3(ans), set = [ans];
  const c = [...extra, ...shuffle([h * 100 + u * 10 + t, t * 100 + h * 10 + u, ans + 100, ans - 100, ans + 10, ans - 10]), ans + 1, ans - 1, ans + 20, ans + 2, ans + 30];
  for (const x of c) if (set.length < n && x > 0 && x <= 999 && !set.includes(x)) set.push(x);
  return shuffle(set);
};
// 题目带着 mk(n)：要几个选项就出几个。隧道三个，星星四个，第三档自己按数字
const tun3 = ({ mk, ...q }) => tunnel({ ...q, opts: mk(3) });
const fish3 = ({ mk, ...q }) => fish({ ...q, opts: mk(4) });
const fp3 = (q, l) => { if (l < 3) return fish3(q); const { mk, ...rest } = q; return pad({ ...rest, wide: true }); };
const ZHD = '零一二三四五六七八九';
const EN1 = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN10 = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
// 一个三位数怎么读：三百四十五、四百零七；three hundred forty-five
export const numWord = (n, lang) => {
  const [h, t, u] = d3(n), r = n % 100;
  if (lang === 'zh') return ZHD[h] + '百' + (t ? ZHD[t] + '十' + (u ? ZHD[u] : '') : u ? '零' + ZHD[u] : '');
  const w = EN1[h] + ' hundred' + (r ? ' ' + (r < 20 ? EN1[r] : EN10[t] + (u ? '-' + EN1[u] : '')) : '');
  return w[0].toUpperCase() + w.slice(1);
};
export const HEAR = [[120, 150, 230, 260, 310, 340, 420, 470, 510, 580, 630, 690, 740, 850], [125, 136, 248, 263, 357, 372, 419, 484, 561, 593, 635, 678, 746, 829], [103, 205, 308, 407, 502, 609, 706, 804, 901, 110, 212, 313, 515, 919]];
const DIAL_LINES = [['dialBlocks'], ['dialExpand'], ['dialWords'], ['dialHear'], ['dialNo'], ['dialNo2'], ['dialHelp']];
// 拨数字轮：看方块、看拆开的算式、看“几个百几个十几个一”，或者听一听，拨出这个数
const dialS = (src) => (lvl) => {
  let n = src === 'hear' ? pick(HEAR[lvl - 1]) : src === 'blocks' && lvl === 1 ? R(1, 5) * 100 + R(1, 9) * 10 : n3(lvl), card = null;
  const [h, t, u] = d3(n);
  if (src === 'expand') { const p = [h * 100, t * 10, u].filter((v) => v); card = (lvl === 1 ? p : shuffle(p)).join(' + '); }
  if (src === 'words') {
    const zh = CUR === 'zh';
    if (lvl === 3 && Math.random() < 0.4) { const k = R(11, 98); n = k * 10; card = zh ? `${k} 个十` : `${k} tens`; }
    else { const w = zh ? ['个百', '个十', '个一'] : ['hundred', 'ten', 'one'], p = [h, t, u].map((v, i) => (v ? `${v} ${w[i]}${zh || v === 1 ? '' : 's'}` : '')).filter((x) => x); card = (lvl === 3 ? shuffle(p) : p).join(zh ? '，' : ', '); }
  }
  const w = src === 'hear' ? numWord(n, CUR) : null;
  return { kind: 'dial', n, src, card, hear: w, show: String(n), lines: w ? [...DIAL_LINES, ['numSay', { w }]] : DIAL_LINES };
};
// 这些方块一共是多少
const htoQ = (lvl) => { const n = lvl === 1 ? R(1, 4) * 100 + R(1, 9) * 10 + R(1, 9) : n3(lvl); return { sayk: ['htoAsk'], pic: { t: 'hto', n }, ans: n, show: '▦ ' + n, big: true, mk: (k) => opts3(n, [], k) }; };
// 圈起来的那个数字表示多少：345 里的 4 是 40
const digitQ = (lvl) => {
  let ds; if (lvl < 3) ds = shuffle(D9).slice(0, 3); else { const a = R(1, 9), b = R(1, 9); ds = shuffle([a, a, b]); if (Math.random() < 0.4) ds[R(1, 2)] = 0; if (ds[0] === 0) ds.reverse(); }
  const at = pick([0, 1, 2].filter((i) => ds[i] > 0)), d = ds[at], n = ds[0] * 100 + ds[1] * 10 + ds[2], ans = d * [100, 10, 1][at];
  const mk = (k) => { const set = [ans]; for (const x of [...shuffle([d, d * 10, d * 100]), ...shuffle([ds[0] * 100, ds[1] * 10, ds[2], ((d % 9) + 1) * [100, 10, 1][at]])]) if (set.length < k && x > 0 && !set.includes(x)) set.push(x); return shuffle(set); };
  return { sayk: ['digitAsk'], pic: { t: 'digit', n, at }, ans, show: [...String(n)].map((c, i) => (i === at ? `[${c}]` : c)).join(''), big: ans > 100, mk };
};
// 从这些牌子里挑 m 块，加起来正好是 n，有几种挑法
const ways = (cards, m, n) => (m === 0 ? +(n === 0) : cards.reduce((a, v, i) => a + ways(cards.slice(i + 1), m - 1, n - v), 0));
const SPLIT_LINES = [['splitTell'], ['splitNo'], ['splitNo2']];
// 把一个数拆成几百、几十和几：从下面的牌子里挑。错的牌子不能凑出第二种对的：159 不能又是 100 + 50 + 9，又是 60 + 90 + 9
const splitS = (lvl) => {
  const n = n3(lvl), [h, t, u] = d3(n), parts = [h * 100, t * 10, u].filter((v) => v > 0);
  const wrong = [...new Set(shuffle([h * 10, h, t * 100, t, u * 10, u * 100, ((h % 9) + 1) * 100, (((t || 4) % 9) + 1) * 10, (u % 9) + 1]))].filter((v) => v > 0 && v < 1000 && !parts.includes(v));
  const cards = [...parts], full = parts.length + (lvl === 1 ? 3 : 4);
  for (const v of wrong) if (cards.length < full && ways([...cards, v], parts.length, n) === 1) cards.push(v);
  return { kind: 'split', n, parts, cards: shuffle(cards), show: String(n), lines: SPLIT_LINES };
};
const CMP3_LINES = [['cmp3Tell'], ['cmp3Big'], ['cmp3Small'], ['cmp3Same'], ['cmp3Left'], ['cmp3RowNo'], ['think']];
// 两个三位数比大小：先点从哪一位分出大小，再点大的（或者小的）那个。第三档有一半不用先点哪一位
const cmpS = (lvl) => {
  let a, b, direct = false;
  if (lvl === 1) { const h = shuffle(D9); a = h[0] * 100 + R(0, 99); b = h[1] * 100 + R(0, 99); }
  else if (lvl === 2) { const h = R(1, 9), t = shuffle(D10); a = h * 100 + t[0] * 10 + R(0, 9); b = h * 100 + t[1] * 10 + R(0, 9); }
  else if (Math.random() < 0.5) { const h = R(1, 9), t = R(0, 9), u = shuffle(D10); a = h * 100 + t * 10 + u[0]; b = h * 100 + t * 10 + u[1]; }
  else { const h = R(1, 8); a = h * 100 + R(90, 99); b = (h + 1) * 100 + R(0, 9); direct = true; if (Math.random() < 0.5) [a, b] = [b, a]; }
  const ask = lvl === 1 ? 'big' : pick(['big', 'small']);
  return { kind: 'cmp3', a, b, ask, direct, ans: ask === 'big' ? Math.max(a, b) : Math.min(a, b), show: a + ' ? ' + b, big: true, lines: CMP3_LINES };
};
const nums3 = (lvl) => {
  if (lvl === 1) return shuffle(D9).slice(0, 4).map((h) => h * 100 + R(0, 99));
  if (lvl === 2) { const h = R(1, 9); return shuffle(D10).slice(0, 4).map((t) => h * 100 + t * 10 + R(0, 9)); }
  const [a, b, c] = shuffle(D9).slice(0, 3); return shuffle([a * 100 + b * 10 + c, a * 100 + c * 10 + b, b * 100 + a * 10 + c, b * 100 + c * 10 + a, c * 100 + a * 10 + b, c * 100 + b * 10 + a]).slice(0, 4);
};
const order3 = (lvl) => { const nums = nums3(lvl); return { kind: 'order', nums, desc: lvl === 3 && Math.random() < 0.5, show: nums.join(',') }; };
const big3Q = (lvl) => { const nums = nums3(lvl), most = lvl === 1 || Math.random() < 0.5; return { sayk: [most ? 'fishMost' : 'fishLeast'], card: null, ans: most ? Math.max(...nums) : Math.min(...nums), opts: nums, show: nums.join(','), big: true }; };
const ZOOM_LINES = [['zoomTell'], ['zoomMore'], ['zoomTick'], ['zoomNo'], ['zoomTickNo'], ['zoomNo2']];
// 放大数轴：先点这个数在哪一段，线就放大那一段，一层一层找到它。第一档是整十的数，放大一次；第三档线上只标两头和中间
const zoomS = (lvl) => { let n; if (lvl === 1) { do { n = R(11, 98) * 10; } while (n % 100 === 0); } else { do { n = R(101, 989); } while (n % 10 === 0); } return { kind: 'zoom', n, depth: lvl === 1 ? 2 : 3, bare: lvl === 3, show: String(n), lines: ZOOM_LINES }; };
// 一串数缺一块：一百一百、十个十个、一个一个地数，要跨过整百、整十
const fix3 = (mode) => (lvl) => {
  const h = R(1, 4), d = mode === 'hundreds' ? 100 : mode === 'tens' ? 10 : 1;
  const st = mode === 'hundreds' ? h * 100 + (lvl === 1 ? 0 : R(0, 9) * 10 + (lvl === 3 ? R(1, 9) : 0)) : mode === 'tens' ? h * 100 + R(6, 8) * 10 + (lvl === 1 ? 0 : R(1, 9)) : h * 100 + (lvl === 3 ? 9 : R(1, 8)) * 10 + R(6, 8);
  const seq = [0, 1, 2, 3, 4].map((k) => st + k * d); if (lvl === 3 && Math.random() < 0.5) seq.reverse();
  const gap = lvl === 1 ? R(1, 3) : R(0, 4), ans = seq[gap], far = d === 10 ? 100 : 10;
  return { kind: 'fix', seq, gap, ans, big: ans > 100, opts: optsN(ans, [ans + far, ans - far, ans + d * 5], 3, seq.filter((v) => v !== ans), 999), show: seq.map((v, k) => (k === gap ? '?' : v)).join(' ') };
};
// 多一百、多十、少一：第三档要跨过整百、整十
const nearQ = (lvl) => {
  let n, d;
  if (lvl === 1) { n = R(1, 7) * 100 + R(1, 8) * 10 + R(1, 9); d = pick([100, 10]); }
  else if (lvl === 2) { n = R(2, 8) * 100 + R(1, 8) * 10 + R(1, 8); d = pick([100, -100, 10, -10, 1, -1]); }
  else { const h = R(2, 8); [n, d] = pick([[h * 100 + 90 + R(0, 9), 10], [h * 100 + R(0, 9), -10], [h * 100 + R(0, 9) * 10 + 9, 1], [h * 100 + R(0, 9) * 10, -1]]); }
  const ans = n + d, card = `${n} ${d > 0 ? '+' : '−'} ${Math.abs(d)}`;
  return { sayk: ['calc'], card, ans, show: card, big: true, mk: (k) => optsN(ans, [n - d, ans + (Math.abs(d) === 10 ? 100 : 10), ans - (Math.abs(d) === 10 ? 100 : 10)], k, [n], 999) };
};

/* ───────── 二年级上册 第 2 章：加法和减法（一） ───────── */
// 凑整十的两个数：加法要进位，减法个位不够减。第二档是三位数，第三档要跨过整百
const bondNums = (op, lvl) => {
  if (op === '+') { const o = R(6, 9), b = R(Math.max(4, 11 - o), 9); return { a: (lvl === 1 ? R(1, 8) * 10 : R(1, 8) * 100 + (lvl === 2 ? R(0, 8) : 9) * 10) + o, b, op }; }
  const o = R(1, 5), b = R(Math.max(4, o + 1), 9); return { a: (lvl === 1 ? R(2, 9) * 10 : R(1, 9) * 100 + (lvl === 2 ? R(1, 9) : 0) * 10) + o, b, op };
};
const SIGN = (op) => (op === '+' ? '+' : '−');
const BOND_LINES = [['bondAdd'], ['bondSub'], ['bondNoAdd'], ['bondNoSub'], ['bondNo2'], ['bondAsk'], ['think'], ['seeAns']];
// 把后面的数拆成两个：先凑成（退到）整十，再算剩下的
const bondS = (op) => (lvl) => {
  const { a, b } = bondNums(op, lvl), p = op === '+' ? 10 - (a % 10) : a % 10, ans = op === '+' ? a + b : a - b;
  const pairs = shuffle([p, ...shuffle(Array.from({ length: b - 1 }, (_, k) => k + 1).filter((v) => v !== p)).slice(0, 2)]).map((v) => [v, b - v]);
  return { kind: 'bond', a, b, op, ans, pairs, good: pairs.findIndex((x) => x[0] === p), opts: optsN(ans, [ans + 10, ans - 10, ans + 1], 3, [], 999), show: `${a} ${SIGN(op)} ${b}`, big: ans > 100, lines: BOND_LINES };
};
const P3 = {
  // 不进位、不退位：加（减）几个一、几个十、几个百
  addEasy: (lvl) => { const a = R(1, 7) * 100 + R(1, 6) * 10 + R(1, 5), k = lvl === 1 ? pick([1, 10]) : pick([1, 10, 100]); return { a, b: k === 1 ? R(1, 9 - (a % 10)) : k === 10 ? R(1, 9 - d3(a)[1]) * 10 : R(1, 9 - d3(a)[0]) * 100, op: '+' }; },
  subEasy: (lvl) => { const a = R(2, 9) * 100 + R(3, 9) * 10 + R(3, 9), k = lvl === 1 ? pick([1, 10]) : pick([1, 10, 100]); return { a, b: k === 1 ? R(1, a % 10) : k === 10 ? R(1, d3(a)[1]) * 10 : R(1, d3(a)[0] - 1) * 100, op: '-' }; },
  addCross: (lvl) => bondNums('+', lvl), subCross: (lvl) => bondNums('-', lvl),
};
const calc3 = (g) => (lvl) => { const { a, b, op } = g(lvl), ans = op === '+' ? a + b : a - b, card = `${a} ${SIGN(op)} ${b}`; return { sayk: ['calc'], card, ans, show: card, big: ans > 100, mk: (k) => optsN(ans, [ans + 10, ans - 10, ans + 100, ans - 100], k, [], 999) }; };
// 两段加起来不进位（第 3 章才学进位）
const noCarry = (lvl) => {
  if (lvl === 1) return [R(2, 5) * 10 + R(1, 5), R(1, 3) * 10 + R(1, 4)];
  if (lvl === 2) return [R(1, 5) * 100 + R(1, 4) * 10 + R(0, 4), R(1, 3) * 100 + R(0, 5) * 10 + R(0, 5)];
  return [R(2, 6) * 100 + R(0, 4) * 10 + R(1, 5), pick([R(1, 4) * 10 + R(1, 4), R(1, 3) * 100 + R(1, 5) * 10 + R(0, 4)])];
};
// 线段图。pw：一条分成红、蓝两段，求一整条或者蓝的一段。cmp：红的一条长、蓝的一条短，求差、求长的、求短的
const barQ3 = (mode, nums = noCarry) => (lvl) => {
  const [m, k] = nums(lvl), sum = m + k; let pic, key, op, x, y, ans;
  if (mode === 'pw') {
    if (lvl === 1 || Math.random() < 0.5) { pic = { t: 'pw', a: m, b: k, w: null }; key = 'barWhole'; op = '+'; x = m; y = k; ans = sum; }
    else { pic = { t: 'pw', a: m, b: null, w: sum }; key = 'barPart'; op = '-'; x = sum; y = m; ans = k; }
  } else {
    const un = lvl === 1 ? 'diff' : pick(['diff', 'big', 'small']);
    if (un === 'diff') { pic = { t: 'cmpb', big: sum, small: m, diff: null }; key = 'barGap'; op = '-'; x = sum; y = m; ans = k; }
    else if (un === 'big') { pic = { t: 'cmpb', big: null, small: m, diff: k }; key = 'barBig'; op = '+'; x = m; y = k; ans = sum; }
    else { pic = { t: 'cmpb', big: sum, small: null, diff: k }; key = 'barSmall'; op = '-'; x = sum; y = k; ans = m; }
  }
  return { sayk: [key], pic, op, x, y, ans, show: `${x} ${SIGN(op)} ${y}`, big: ans > 100, mk: (n) => optsN(ans, [op === '+' ? Math.abs(x - y) : x + y, ans + 10, ans - 10], n, [], 999) };
};
const BAR_LINES = [['barWhole'], ['barPart'], ['barGap'], ['barBig'], ['barSmall'], ['barOp'], ['barCalc'], ['barNoAdd'], ['barNoSub'], ['think'], ['seeAns']];
// 看线段图：先选用加法还是减法，再算
const barS = (mode, nums) => (lvl) => { const { mk, ...q } = barQ3(mode, nums)(lvl); return { kind: 'bar', ...q, opts: mk(3), lines: BAR_LINES }; };
const barT = (mode, nums) => (lvl) => tun3(barQ3(mode, nums)(lvl)), barF = (mode, nums) => (lvl) => fish3(barQ3(mode, nums)(lvl)), barP = (mode, nums) => (lvl) => fp3(barQ3(mode, nums)(lvl), lvl);

/* ───────── 二年级上册 第 6、7 章：乘法和除法 ─────────
   出版社公开的只有每课的标题（乘法一、二，除法一、二，乘法和除法；5、2、10 的乘法表，除以 2、5、10，小故事题），
   没有内页，所以数的范围、题型都是自己定的：第 6 章是 2 到 5 的几个几，积不超过 25；第 7 章是 2、5、10 的乘法表，乘到 10。
   “3 × 4”读作 3 个 4：前面的数是几份，后面的数是每份几个。 */
const TIMES = '×', DIV = '÷';
// 几个几。tab：第 7 章的乘法表（2、5 或 10）；small：动手数的题，份数不超过 6
const mulGK = (lvl, tab, small) => {
  const one = (t) => ({ g: lvl === 1 ? R(2, 5) : small ? R(2, 6) : R(2, 10), k: t });
  if (tab) return one(Array.isArray(tab) ? pick(tab) : tab);
  for (;;) { const g = lvl === 1 ? R(2, 3) : R(2, 5), k = lvl === 1 ? R(2, 4) : R(2, 5); if (g * k <= 25) return { g, k }; }
};
const optsM = (ans, k, n) => optsN(ans, shuffle([ans + k, ans - k, ans + 1, ans - 1, ans + 2]), n, [], 100);
// 一节一节数的小车，数完写成乘法。eqM、shareD、grpD 的 how 和前面的 eqS 一样，只认 'ask'
const eqM = (tab) => (lvl, how, ri) => {
  const { g, k } = mulGK(lvl, tab, true), ans = g * k;
  return { kind: 'eq', g, k, mul: true, direct: askNow(lvl, how, ri), ans, opts: optsM(ans, k, 3), show: `${g} ${TIMES} ${k}`, soon: true, lines: [['eqTell', { g, k }], ['eqTap'], ['mulSay', { g, k }], ['eqAsk'], ['think'], ['isN', { n: ans }]] };
};
// 排成几排几列：最多 5 排，一排最多 10 位。by 是一排一排数（row）还是一列一列数（col）
const arrRC = (lvl, tab) => {
  if (tab) { const t = Array.isArray(tab) ? pick(tab) : tab, o = lvl === 1 ? R(2, 5) : R(2, 10); return t <= 5 && (o > 5 || Math.random() < 0.5) ? { r: t, c: o } : t === 10 ? { r: R(2, 5), c: 10 } : { r: o > 5 ? t : o, c: o > 5 ? o : t }; }
  for (;;) { const r = lvl === 1 ? R(2, 3) : R(2, 5), c = lvl === 1 ? R(2, 5) : R(2, 5); if (r !== c && r * c <= 25) return { r, c }; }
};
const arrS = (tab, by = 'row') => (lvl, how, ri) => {
  const { r, c } = arrRC(lvl, tab), ans = r * c, col = by === 'col', g = col ? c : r, k = col ? r : c;
  return { kind: 'arr', r, c, by, g, k, direct: askNow(lvl, how, ri), ans, opts: optsM(ans, k, 3), show: `${g} ${TIMES} ${k}`, soon: true,
    lines: [['arrTell'], [col ? 'arrColGo' : 'arrRowGo'], ['mulSay', { g, k }], ['eqAsk'], ['think'], ['isN', { n: ans }]] };
};
// 平均分、几个一份：n 不超过 40（站台上站得下），分完写成除法
const divND = (lvl, tab, share) => {
  for (;;) {
    const d = tab ? (Array.isArray(tab) ? pick(tab) : tab) : lvl === 1 ? R(2, 3) : R(2, 5), q = tab ? (lvl === 1 ? R(2, 4) : R(2, 10)) : lvl === 1 ? R(2, 4) : R(2, 5), n = d * q;
    if (n <= (share ? 20 : 40) && (!share || d <= 5) && (tab || n <= 25)) return { n, d, q };
  }
};
const shareD = (tab) => (lvl, how, ri) => {
  const { n, d: g, q } = divND(lvl, tab, true);
  return { kind: 'share', n, g, sign: true, ans: q, direct: askNow(lvl, how, ri), opts: options(q, [q + 1, q - 1, g], 1, 12), show: `${n} ${DIV} ${g}`, soon: true, lines: [['shareTell', { n, g }], ['shareTap'], ['shareNo'], ['divSay', { n, d: g }], ['shareAsk'], ['think'], ['isN', { n: q }]] };
};
const grpD = (tab) => (lvl, how, ri) => {
  const { n, d: k, q } = divND(lvl, tab, false);
  return { kind: 'grp', n, k, sign: true, ans: q, direct: askNow(lvl, how, ri), opts: options(q, [q + 1, q - 1, k], 1, 12), show: `${n} ${DIV} ${k}`, soon: true, lines: [['grpTell', { n, k }], ['grpTap'], ['divSay', { n, d: k }], ['grpAsk'], ['think'], ['isN', { n: q }]] };
};
// 牌子上的算式：乘（mul）、除（div）、少一个数的乘法（miss，3 × ? = 12）
const calcM = (tab, ops) => (lvl) => {
  const { g, k } = mulGK(lvl, tab), n = g * k, op = pick(ops), flip = tab && Math.random() < 0.5;
  if (op === 'mul') { const card = flip ? `${k} ${TIMES} ${g}` : `${g} ${TIMES} ${k}`; return { sayk: ['calc'], card, ans: n, show: card, hi: 100, mk: (m) => optsM(n, k, m) }; }
  if (op === 'div') { const card = `${n} ${DIV} ${k}`; return { sayk: ['calc'], card, ans: g, show: card, hi: 10, mk: (m) => optsN(g, shuffle([g + 1, g - 1, g + 2, k]), m, [], 12) }; }
  const card = `${k} ${TIMES} ? = ${n}`; return { sayk: ['missAsk'], card, ans: g, show: card, hi: 10, mk: (m) => optsN(g, shuffle([g + 1, g - 1, g + 2, k]), m, [], 12) };
};
// 两个两个、五个五个、十个十个地数：一串数里缺一个
const skipS = (tab) => (lvl) => {
  const t = Array.isArray(tab) ? pick(tab) : tab, from = lvl === 1 ? R(1, 3) : R(1, 6), up = lvl < 3 || Math.random() < 0.5, seq = Array.from({ length: 5 }, (_, i) => t * (up ? from + i : from + 4 - i));
  const gap = lvl === 1 ? R(2, 4) : R(0, 4), ans = seq[gap];
  return { kind: 'fix', seq, gap, ans, opts: optsN(ans, shuffle([ans + 1, ans - 1, ans + t, ans - t].filter((v) => v > 0)), 3, seq.filter((v) => v !== ans), 100), show: seq.map((v, i) => (i === gap ? '?' : v)).join(' ') };
};
// 一张图能写出哪几道算式：排成 r 行 c 列的队伍。mode：mul 只有乘法；both 乘法除法都有
const famM = (tab, mode) => (lvl) => {
  let r, c; do { ({ r, c } = arrRC(lvl === 1 ? 2 : lvl, tab)); } while (r === c);   // 行和列一样多的时候，两道乘法是同一道
  const n = r * c, T2 = TIMES, D2 = DIV;
  const good = mode === 'mul' ? [`${r} ${T2} ${c} = ${n}`, `${c} ${T2} ${r} = ${n}`] : shuffle([`${r} ${T2} ${c} = ${n}`, `${c} ${T2} ${r} = ${n}`, `${n} ${D2} ${r} = ${c}`, `${n} ${D2} ${c} = ${r}`]).slice(0, 3);
  const bad = shuffle(mode === 'mul' ? [`${r} + ${c} = ${n}`, `${r} ${T2} ${r} = ${n}`, `${c} ${T2} ${c} = ${n}`, `${r} ${T2} ${c} = ${r + c}`] : [`${n} ${D2} ${r} = ${r}`, `${n} ${D2} ${c} = ${c}`, `${r} ${T2} ${c} = ${r + c}`, `${r} ${D2} ${c} = ${n}`, `${n} ${T2} ${r} = ${c}`]).slice(0, mode === 'mul' ? (lvl === 1 ? 1 : 2) : (lvl === 1 ? 1 : 2));
  return { kind: 'fam', pic: { t: 'arr', r, c }, nums: [r, c, n], tix: shuffle([...good.map((label) => ({ label, ok: true })), ...bad.map((label) => ({ label, ok: false }))]), soon: true, show: `${r} , ${c} , ${n}`, lines: FAM_LINES };
};
// 小故事：读一件事，挑出用哪道算式算，再算。mul 几节一样多的小车；share 平均分；grp 几个一份；row 排成几行
// 错的算式也只用故事里说了的两个数。写出第三个数，就是把答案写在选项上了：“有 50 位乘客，每节车坐 5 位，要几节车”，错的写 10 × 5，一看就知道是 10
const APART = (a, b) => { const x = Math.max(a, b), y = Math.min(a, b); return x % y ? `${x} − ${y}` : `${x} ${DIV} ${y}`; };   // 除得尽写除法，除不尽写减法：错的里面也有 ÷，不能看见 ÷ 就选
const SENT = {
  mul: (g, k) => ({ story: [['stCars', { n: g }], ['stEach', { n: k }], ['eqAsk']], sen: [`${g} ${TIMES} ${k}`, `${g} + ${k}`, APART(g, k)], ans: g * k }),
  row: (g, k) => ({ story: [['arrRowG', { n: g }], ['arrRowK', { n: k }], ['eqAsk']], sen: [`${g} ${TIMES} ${k}`, `${g} + ${k}`, APART(g, k)], ans: g * k }),
  share: (g, k) => ({ story: [['stAll', { n: g * k }], ['stInto', { n: g }], ['shareAsk']], sen: [`${g * k} ${DIV} ${g}`, `${g * k} − ${g}`, `${g * k} ${TIMES} ${g}`], ans: k }),
  grp: (g, k) => ({ story: [['stAll', { n: g * k }], ['stEach', { n: k }], ['grpAsk']], sen: [`${g * k} ${DIV} ${k}`, `${g * k} − ${k}`, `${g * k} ${TIMES} ${k}`], ans: g }),
};
const SENT_LINES = [['sentAsk'], ['sentNo'], ['barCalc'], ['think']];
const ROW_K = [3, 4, 5, 10];   // “每排站几位”录了的数
const sentS = (tab, kinds) => (lvl) => {
  const kind = pick(kinds); let g, k; do { ({ g, k } = mulGK(lvl, tab)); } while (g === k || (kind === 'row' && !ROW_K.includes(Math.max(g, k))));
  if (kind === 'row' ? g > k : kind === 'share' && tab) [g, k] = [k, g];   // 站成几排：排数少，每排人多。第 7 章的平均分，要除以的是 2、5、10，所以车有 2、5、10 节
  const q = SENT[kind](g, k), order = shuffle([0, 1, 2]);
  return { kind: 'sent', tale: kind, story: q.story, sen: order.map((i) => q.sen[i]), good: order.indexOf(0), ans: q.ans, opts: optsN(q.ans, shuffle([q.ans + 1, q.ans - 1, q.ans + k, g + k]), 3, [], 100), show: q.sen[0], soon: true, lines: [...q.story, ...SENT_LINES, ['isN', { n: q.ans }]] };
};
const tunM = (g) => (lvl) => { const { mk, ...q } = g(lvl); return tunnel({ ...q, opts: mk(3) }); };
const fishM = (g) => (lvl) => { const { mk, ...q } = g(lvl); return fish({ ...q, opts: mk(4) }); };
const fpM = (g) => (lvl) => { const { mk, ...q } = g(lvl); return lvl >= 3 ? pad(q) : fish({ ...q, opts: mk(4) }); };

/* ───────── 二年级上册 第 2 章，照课本样章改过的一版：20 以内 ─────────
   课本这一章教的是：20 以内进位加、退位减的两种拆法；先读一件事，画出线段图，想清楚用加法还是减法，再算。
   上面三位数的凑整十（bondS、bondNums、P3）这一章不用了，留给二年级下册第 8 章的口算。 */
// 20 以内要用到十的两个数。加法：两个数都是 2 到 9，和是 11 到 18。减法：十几减去几，差是 2 到 9。minB：后面的数至少是几（拆法要摆得出错的）
const fact20 = (op, minB = 2) => {
  if (op === '+') { const a = R(2, 9), b = R(Math.max(minB, 11 - a), 9); return { a, b, op }; }
  const w = R(11, 18), b = R(Math.max(minB, w - 9), 9); return { a: w, b, op };
};
const opts20 = (ans, n) => optsN(ans, shuffle([ans + 1, ans - 1, ans + 2, ans - 2]), n, [], 20);
const calc20 = (op) => () => { const f = fact20(op === 'mix' ? pick(['+', '-']) : op), ans = f.op === '+' ? f.a + f.b : f.a - f.b, card = `${f.a} ${SIGN(f.op)} ${f.b}`; return { sayk: ['calc'], card, ans, show: card, hi: 20, mk: (k) => opts20(ans, k) }; };
// 少了一个数的算式：8 + ? = 12，15 − ? = 9
const miss20 = () => { const f = fact20(pick(['+', '-'])), ans = f.b, sum = f.op === '+' ? f.a + f.b : f.a - f.b, card = `${f.a} ${SIGN(f.op)} ? = ${sum}`; return { sayk: ['missAsk'], card, ans, show: card, hi: 20, mk: (k) => opts20(ans, k) }; };
const tun20 = (g) => (lvl) => { const { mk, ...q } = g(lvl); return tunnel({ ...q, opts: mk(3) }); };
const fish20 = (g) => (lvl) => { const { mk, ...q } = g(lvl); return fish({ ...q, opts: mk(4) }); };
const fp20 = (g) => (lvl) => { const { mk, ...q } = g(lvl); return lvl >= 3 ? pad(q) : fish({ ...q, opts: mk(4) }); };
// 两种拆法：拆后面的数，或者拆前面的数，能用上十的都算对。
// 加法 8 + 7：7 拆成 2 和 5（8 + 2 = 10），或者 8 拆成 5 和 3（3 + 7 = 10）。
// 减法 15 − 7：7 拆成 5 和 2（15 − 5 = 10），或者 15 拆成 10 和 5（10 − 7 = 3）。
// 第一档只拆后面的数（一种对的、两种错的）；第二档两种对的、两种错的，点对一种就行；第三档两种都要点出来
const BOND2_LINES = [['bondAdd'], ['bondSub'], ['bond2Add'], ['bond2Sub'], ['bond2No'], ['bondNoAdd'], ['bondNoSub'], ['bondNo2'], ['bond2More'], ['bondAsk'], ['think']];
const bond2 = (op) => (lvl) => {
  const { a, b } = fact20(op, lvl === 1 ? 6 : 4), ans = op === '+' ? a + b : a - b, need = op === '+' ? 10 - a : a - 10;   // need：后面的数要先拆出来的那一块
  const okB = { of: 'b', pair: [need, b - need], ok: true }, okA = { of: 'a', pair: op === '+' ? [a - (10 - b), 10 - b] : [10, a - 10], ok: true };
  // 错的拆法：3 和 1、1 和 3 是同一种拆法，只留一种；和对的拆法一样的不要
  const others = (n, skip) => shuffle(Array.from({ length: Math.floor(n / 2) }, (_, k) => k + 1).filter((v) => v !== skip && n - v !== skip)).map((v) => (Math.random() < 0.5 ? [v, n - v] : [n - v, v]));
  const badB = others(b, need).map((pair) => ({ of: 'b', pair, ok: false })), badA = op === '+' ? others(a, 10 - b).map((pair) => ({ of: 'a', pair, ok: false })) : [];
  const ways = shuffle((lvl === 1 ? [okB, badB[0], badB[1]] : [okB, okA, badB[0], badA[0] || badB[1]]).filter(Boolean));
  return { kind: 'bond', a, b, op, ans, ways, two: lvl >= 3, soon: true, opts: opts20(ans, 3), show: `${a} ${SIGN(op)} ${b}`, lines: BOND2_LINES };
};
// 牌子上一个数，哪几张票算出来是它：课本里“找规律、做卡片”的那一页
const ticket20 = (op) => (lvl) => {
  const plus = op === 'mix' ? Math.random() < 0.5 : op === '+', n = plus ? R(11, 16) : R(4, 9), total = lvl === 1 ? 4 : 5, ng = lvl === 1 ? 2 : 3;
  const all = []; for (let x = 2; x <= 18; x++) for (let y = 2; y <= 9; y++) { if (plus && x <= 9) all.push({ label: `${x} + ${y}`, val: x + y }); if (!plus && x >= 11 && x - y >= 2 && x - y <= 9) all.push({ label: `${x} − ${y}`, val: x - y }); }
  const good = shuffle(all.filter((t) => t.val === n)).slice(0, ng), bad = shuffle(all.filter((t) => Math.abs(t.val - n) === 1)).slice(0, total - good.length);
  return { kind: 'ticket', n, tix: shuffle([...good.map((t) => ({ label: t.label, ok: true })), ...bad.map((t) => ({ label: t.label, ok: false }))]), show: '→' + n };
};
// 一件事：几句短话，一句里只有一个数。pw 是一个整体分成两部分，cmp 是两队比多少。
// 每一种给出：要念的几句、线段图、用加法还是减法、算式里的两个数。第一档只出最直的问法，第三档多出要拐个弯的问法
const STORY = {
  both: (a, b) => ({ story: [['stRed', { n: a }], ['stBlue', { n: b }], ['qBoth']], pic: { t: 'pw', a, b, w: null }, op: '+', x: a, y: b }),
  part: (a, b) => ({ story: [['stBoth', { n: a + b }], ['stRed', { n: a }], ['qBlue']], pic: { t: 'pw', a, b: null, w: a + b }, op: '-', x: a + b, y: a }),
  leave: (a, b) => ({ story: [['stOn', { n: a + b }], ['stOff', { n: a }], ['qLeft']], pic: { t: 'pw', a, b: null, w: a + b }, op: '-', x: a + b, y: a }),
  went: (a, b) => ({ story: [['stOn', { n: a + b }], ['stSomeOff'], ['stLeft', { n: a }], ['qWent']], pic: { t: 'pw', a, b: null, w: a + b }, op: '-', x: a + b, y: a }),
  came: (a, b) => ({ story: [['stOn', { n: a }], ['stSomeOn'], ['stNow', { n: a + b }], ['qCame']], pic: { t: 'pw', a, b: null, w: a + b }, op: '-', x: a + b, y: a }),
  first: (a, b) => ({ story: [['stFirst'], ['stWent', { n: a }], ['stLeft', { n: b }], ['qFirst']], pic: { t: 'pw', a, b, w: null }, op: '+', x: a, y: b }),
  gap: (s, d) => ({ story: [['stRed', { n: s + d }], ['stBlue', { n: s }], [pick(['qMore', 'qFewer'])]], pic: { t: 'cmpb', big: s + d, small: s, diff: null }, op: '-', x: s + d, y: s }),
  sum: (p, q, hi = Math.max(p, q), lo = Math.min(p, q)) => ({ story: [['stRed', { n: hi }], ['stBlue', { n: lo }], ['qBoth']], pic: { t: 'pw', a: hi, b: lo, w: null }, op: '+', x: hi, y: lo }),   // 两队合起来不超过 18
  bigM: (s, d) => ({ story: [['stBlue', { n: s }], ['stMoreR', { n: d }], ['qRed']], pic: { t: 'cmpb', big: null, small: s, diff: d }, op: '+', x: s, y: d }),
  smallM: (s, d) => ({ story: [['stRed', { n: s + d }], ['stMoreR', { n: d }], ['qBlue']], pic: { t: 'cmpb', big: s + d, small: null, diff: d }, op: '-', x: s + d, y: d }),
  bigF: (s, d) => ({ story: [['stBlue', { n: s }], ['stFewB', { n: d }], ['qRed']], pic: { t: 'cmpb', big: null, small: s, diff: d }, op: '+', x: s, y: d }),
  smallF: (s, d) => ({ story: [['stRed', { n: s + d }], ['stFewB', { n: d }], ['qBlue']], pic: { t: 'cmpb', big: s + d, small: null, diff: d }, op: '-', x: s + d, y: d }),
};
const STORY_KINDS = { pw: [['both', 'part'], ['both', 'part', 'leave', 'went', 'came'], ['leave', 'went', 'came', 'first', 'first']], cmp: [['gap'], ['gap', 'sum', 'bigM', 'smallF'], ['smallM', 'bigF', 'smallM', 'bigF', 'gap', 'sum']] };
// 和对的那张图摆在一起的另一张图：把数读错了地方的那一种（把一部分当成了整体，把比多少当成了合起来，把红队的数给了蓝队）
const wrongPic = (p) => {
  if (p.t === 'pw') return p.w == null ? { t: 'pw', a: Math.min(p.a, p.b), b: null, w: Math.max(p.a, p.b) } : { t: 'pw', a: p.w, b: p.a, w: null };
  if (p.diff == null) return { t: 'pw', a: p.big, b: p.small, w: null };
  return p.big == null ? { t: 'cmpb', big: Math.max(p.small, p.diff), small: Math.min(p.small, p.diff), diff: null } : { t: 'cmpb', big: null, small: p.big, diff: p.diff };   // 把“多几位”的那个数当成了一队的人数；把红队的数给了蓝队
};
const STORY_LINES = [['storyModel'], ['storyNoModel'], ['barOp'], ['barCalc'], ['barNoAdd'], ['barNoSub'], ['think']];
// mode：pw 或 cmp。第一档图直接给出来；第二档先从两张图里挑对的；第三档不给图，选错了加减才把图拿出来
const story = (mode) => (lvl) => {
  let a, b; do { a = R(2, 9); b = R(Math.max(2, 11 - a), 9); } while (a === b);   // 两个数不一样大，两张图才分得开
  const kind = pick(STORY_KINDS[mode][lvl - 1]), q = STORY[kind](a, b), ans = q.op === '+' ? q.x + q.y : q.x - q.y;
  const sumPic = mode === 'cmp' && kind === 'sum', models = lvl === 2 ? shuffle([q.pic, sumPic ? { t: 'cmpb', big: q.pic.a, small: q.pic.b, diff: null } : wrongPic(q.pic)]) : null;
  return { kind: 'bar', ...q, tale: kind, ans, models, good: models ? models.indexOf(q.pic) : -1, blind: lvl >= 3, soon: true, show: `${q.x} ${SIGN(q.op)} ${q.y}`, opts: opts20(ans, 3), lines: [...q.story, ...STORY_LINES] };
};
// 一张图能写出哪几道算式：三道对的，两道把数摆错了地方的（算出来也不对）
const FAM_LINES = [['famAsk'], ['famNo'], ['famSee']];
const fam = (mode) => (lvl) => {
  let a, b; do { a = R(2, 9); b = R(Math.max(2, 11 - a), 9); } while (a === b);
  const w = a + b, pic = mode === 'pw' ? { t: 'pw', a, b, w } : { t: 'cmpb', big: w, small: a, diff: b };
  const good = shuffle([`${a} + ${b} = ${w}`, `${b} + ${a} = ${w}`, `${w} − ${a} = ${b}`, `${w} − ${b} = ${a}`]).slice(0, 3), bad = shuffle([`${w} + ${a} = ${b}`, `${a} − ${b} = ${w}`, `${w} − ${a} = ${a}`, `${b} + ${w} = ${a}`]).slice(0, lvl === 1 ? 1 : 2);
  return { kind: 'fam', pic, nums: [a, b, w], tix: shuffle([...good.map((label) => ({ label, ok: true })), ...bad.map((label) => ({ label, ok: false }))]), soon: true, show: `${a} , ${b} , ${w}`, lines: FAM_LINES };
};

/* ───────── 二年级上册 第 3 章：加法和减法（二）：三位数，进位和退位 ───────── */
// 按每一位的数字凑两个数。how：n 不进位（不退位），o 只有个位，t 只有十位，ot 两位都要，z 十位是 0、个位又不够减（只有减法）。
// 第一档后面的数是两位数，第二、三档两个都是三位数。和不超过 999，差至少是 1
const num3 = (d) => d[0] * 100 + d[1] * 10 + d[2];
const addPair = (how, lvl) => {
  for (;;) {
    const a = [R(1, 8), R(0, 9), R(1, 9)], b = [lvl === 1 ? 0 : R(1, 8), R(lvl === 1 ? 1 : 0, 9), R(1, 9)];
    const cu = a[2] + b[2] >= 10, ct = a[1] + b[1] + cu >= 10;
    if (a[0] + b[0] + ct >= 10 || cu !== (how === 'o' || how === 'ot') || ct !== (how === 't' || how === 'ot')) continue;
    return { a: num3(a), b: num3(b), op: '+' };
  }
};
const subPair = (how, lvl) => {
  for (;;) {
    const a = [R(2, 9), how === 'z' ? 0 : R(0, 9), how === 'z' && lvl === 3 ? pick([0, R(0, 8)]) : R(0, 9)], b = [lvl === 1 ? 0 : R(1, 8), R(lvl === 1 ? 1 : 0, 9), R(1, 9)];
    const bu = a[2] < b[2], bt = a[1] - bu < b[1];
    if (a[0] - bt < b[0] || num3(a) - num3(b) < 1) continue;
    if (how === 'z' ? !bu : bu !== (how === 'o' || how === 'ot') || bt !== (how === 't' || how === 'ot') || (how === 'ot' && a[1] === 0)) continue;
    return { a: num3(a), b: num3(b), op: '-' };
  }
};
const pair3 = (op, how) => (lvl) => (op === '+' ? addPair(how, lvl) : subPair(how, lvl));
const COL_LINES = [['colAdd'], ['colSub'], ['colCarry1'], ['colCarry2'], ['colCarryTap1'], ['colCarryTap2'], ['colNoCarry'], ['colBor1'], ['colBor2'], ['colBorZ'], ['colBorTap1'], ['colBorTap2'], ['colZero'], ['colNoNeed'], ['colNo'], ['colCarryIn'], ['colBorrowed'], ['colHelp']];
// 竖式：从个位起一位一位算。help：auto 进位、借位由游戏来做，tap 孩子自己点，none 不用点（点了也算）
const colS = (op, how) => (lvl) => { const { a, b } = pair3(op, how)(lvl), ans = op === '+' ? a + b : a - b; return { kind: 'col', a, b, op, ans, help: ['auto', 'tap', 'none'][lvl - 1], show: `${a} ${SIGN(op)} ${b}`, big: true, lines: COL_LINES }; };
// 找错：一道算完的竖式，有一位算错了（忘了进上来的一，或者忘了这一位被借走了一个）。先点出来，再改对
const CF_LINES = [['cfFind'], ['cfNo'], ['cfFix'], ['colNo'], ['colHelp']];
const cfS = (op, how) => (lvl) => {
  for (;;) {
    const { a, b } = pair3(op, how)(Math.max(2, lvl)), ans = op === '+' ? a + b : a - b, A = d3(a), B = d3(b), D = d3(ans);
    // 哪几位是“从旁边进来、借走过”的：加法是有进位进来的那一位，减法是被借走过的那一位
    const hot = op === '+' ? [1, 0].filter((k) => (k === 1 ? A[2] + B[2] >= 10 : A[1] + B[1] + (A[2] + B[2] >= 10) >= 10)) : [1, 0].filter((k) => (k === 1 ? A[2] < B[2] : A[1] - (A[2] < B[2]) < B[1]));
    if (!hot.length) continue;
    const k = pick(hot), bad = (D[k] + (op === '+' ? 9 : 1)) % 10, shown = D.slice(); shown[k] = bad;
    if (ans < 100 || shown[0] === 0) continue;   // 答案要是三位数，改错以后最前面也不能是 0
    return { kind: 'colfix', a, b, op, ans, shown, k, show: `${a} ${SIGN(op)} ${b}`, big: true, lines: CF_LINES };
  }
};
// 方块：加法把两个数的方块放在一起，满十个就换成前面的一个；减法不够拿就把前面的一个拆开
const RG_LINES = [['rgAdd'], ['rgAdd2'], ['rgSub'], ['rgSub2'], ['rgOnes'], ['rgTens'], ['rgBrkT'], ['rgBrkH'], ['rgMore'], ['rgNot'], ['rgLack'], ['rgNoNeed'], ['rgEmpty'], ['rgAskSum'], ['rgAskLeft'], ['think'], ['seeAns']];
const rgS = (op, how) => (lvl) => { const { a, b } = pair3(op, how)(lvl), ans = op === '+' ? a + b : a - b; return { kind: 'regroup', a, b, op, ans, frame: lvl < 3, opts: optsN(ans, [ans + 10, ans - 10, ans + 100, ans - 100, ans + 1], 3, [], 999), show: `${a} ${SIGN(op)} ${b}`, big: true, lines: RG_LINES }; };
const calcR = (op, how) => calc3(pair3(op, how));
const cT = (op, how) => (l) => tun3(calcR(op, how)(l)), cF = (op, how) => (l) => fish3(calcR(op, how)(l)), cP = (op, how) => (l) => fp3(calcR(op, how)(l), l);
// 线段图里的两个数，加起来要进位
const carry0 = (lvl) => { const { a, b } = addPair('n', Math.max(2, lvl)); return [a, b]; };   // 第一站还没学进位
const carry2 = (lvl) => { const { a, b } = addPair(pick(['o', 't', 'ot']), Math.max(2, lvl)); return [a, b]; };

/* ───────── 二年级上册第 4、5 章：长度（厘米、米）和重量（克、千克） ───────── */
// 隔 step 一个的几个选项（几百克、几千克的题用）
const optsStep = (ans, step, n, extra = [], hi = 1000) => { const set = [ans]; for (const x of [...extra, ...shuffle([ans + step, ans - step]), ans + 2 * step, ans - 2 * step, ans + 3 * step, ans - 3 * step, ans + 4 * step, ans - 4 * step]) if (set.length < n && x > 0 && x < hi && !set.includes(x)) set.push(x); return shuffle(set); };
const fpm = (q, l) => { if (l < 3) return fish3(q); const { mk, ...rest } = q; return pad({ ...rest, wide: rest.ans > 99 }); };
// 挪尺子：尺子一开始歪了 off 格（正数是 0 在彩带左头的右边），挪到 0 对准彩带的左头，再读彩带有几厘米
const RULER_LINES = [['rulerTell'], ['rulerNo'], ['rulerHelp'], ['rulerAsk'], ['think']];
const rulerS = (lvl) => { const len = [0, R(3, 7), R(5, 11), R(7, 13)][lvl], off = pick([-1, 1]) * [0, R(1, 2), R(2, 3), R(2, 3)][lvl]; return { kind: 'ruler', len, off, ans: len, opts: options(len, [len + Math.abs(off), len - 1], 1, 15), lines: RULER_LINES, show: len + ' cm' }; };
// 看图读尺子：第三档彩带不从 0 起
const rulerQ = (lvl) => { const from = lvl === 3 ? R(1, 4) : 0, len = [0, R(3, 8), R(6, 13), R(4, 10)][lvl]; return { sayk: [from ? 'rulerFrom' : 'rulerAsk'], pic: { t: 'ruler', len, from }, ans: len, show: (from ? from + '→' + (from + len) : len) + ' cm', mk: (k) => optsN(len, from ? [len + from, len + 1, len - 1] : [len + 1, len - 1, len + 2], k, [0], 15) }; };
// 红彩带比蓝彩带长几厘米
const rcmpQ = (lvl) => { const b = [0, R(2, 5), R(3, 7), R(4, 8)][lvl], d = [0, R(1, 3), R(2, 5), R(3, 6)][lvl], a = b + d; return { sayk: ['rcmpAsk'], pic: { t: 'rcmp', a, b }, ans: d, show: a + ' cm − ' + b + ' cm', mk: (k) => optsN(d, [a, b, d + 1, d - 1], k, [0], 15) }; };
// 估一估：上面一条是 10 厘米（一根 1 米），下面的东西大约是它的几倍。选项和答案至少差答案的三分之一，不用量也分得出来
const EST = {
  cm: [[], [[20, [5, 40]], [30, [10, 50]], [40, [10, 20]]], [[5, [10, 20]], [20, [10, 30]], [30, [20, 40]], [40, [20, 60]]], [[5, [10, 15]], [15, [5, 25]], [25, [15, 35]], [35, [20, 50]], [50, [30, 70]]]],
  m: [[], [[2, [1, 5]], [3, [1, 6]], [4, [2, 8]]], [[2, [1, 3]], [3, [1, 5]], [4, [2, 6]], [5, [3, 8]]], [[3, [2, 4]], [4, [2, 6]], [5, [3, 7]], [6, [4, 8]], [7, [4, 10]]]],
};
const estQ = (u) => (lvl) => { const [ans, near] = pick(EST[u][lvl]), ref = u === 'cm' ? 10 : 1; return { sayk: [u === 'cm' ? 'estCm' : 'estM'], pic: { t: 'est', u, k: ans / ref }, ans, show: '≈ ' + ans + ' ' + u, mk: (n) => shuffle([ans, ...near, ...(n > 3 ? [Math.max(ans, ...near) + ref * Math.ceil(ans / ref / 3)] : [])]) }; };
const estT = (u) => (l) => tun3(estQ(u)(l)), estF = (u) => (l) => fish3(estQ(u)(l));
// 用 1 米长的尺子量木板：和一年级用方块量是同一种玩法，摆的是一根一根的米尺
const M_LINES = [['mTell'], ['mLess'], ['mMore'], ['unitsHelp'], ['mAsk'], ['think']];
const unitsM = (lvl) => { const n = [0, R(3, 5), R(4, 7), R(6, 9)][lvl]; return { kind: 'units', m: true, n, ans: n, opts: options(n, [n - 1, n + 1], 1, 12), lines: M_LINES, show: n + ' m' }; };
// 选单位：一样东西配一个数，厘米还是米、克还是千克。一轮里不重样
export const SENSE = { len: [['pencil', 'cm', 15], ['book', 'cm', 20], ['ticket', 'cm', 8], ['door', 'm', 2], ['car', 'm', 20], ['tree', 'm', 5]], wt: [['apple', 'g', 200], ['pencilw', 'g', 10], ['balloon', 'g', 5], ['ballw', 'g', 400], ['melon', 'kg', 5], ['bag', 'kg', 3], ['rice', 'kg', 10]],
  ap: [['bfast', 'am', 450], ['school', 'am', 480], ['read', 'am', 600], ['ballp', 'pm', 930], ['home', 'pm', 990], ['balloonp', 'pm', 870]],   /* 一天里的事：上午还是下午。第三个数是一天里的第几分钟 */
  cap: [['cupw', 'lt', 1], ['spoon', 'lt', 1], ['milk', 'lt', 1], ['bucket', 'gt', 1], ['tub', 'gt', 1], ['fishtank', 'gt', 1]] };   /* 比 1 升多，还是不到 1 升 */
const senseBag = { len: [], wt: [], ap: [], cap: [] }, SENSE_US = { len: ['cm', 'm'], wt: ['g', 'kg'], ap: ['am', 'pm'], cap: ['lt', 'gt'] };
const senseS = (set) => () => { if (!senseBag[set].length) senseBag[set] = shuffle(SENSE[set]); const [it, u, n0] = senseBag[set].pop(), us = SENSE_US[set], num = set === 'ap' ? fmt(t12(n0), 'time') : n0; return { kind: 'sense', it, num, us, u, ...(set === 'ap' ? { full: n0 } : set === 'cap' ? { cap: true } : {}), lines: [['sense_' + it], ['senseIs_' + u], ['think']], show: set === 'cap' ? it + ' ? 1 L' : num + ' ' + us.join(' / ') }; };
// 看秤：一圈 1000 克，一格 100 克（第三档有 50 克的小格）；一圈 10 千克，一格 1 千克（第三档一圈 20 千克）
const scaleQ = (u) => (lvl) => { const v = u === 'g' ? [0, R(1, 5) * 100, R(3, 9) * 100, R(3, 19) * 50][lvl] : [0, R(1, 5), R(3, 9), R(7, 19)][lvl]; return { sayk: [u === 'g' ? 'scaleG' : 'scaleKg'], pic: { t: 'scale', u, v, max: u === 'g' ? 1000 : lvl === 3 ? 20 : 10, half: u === 'g' && lvl === 3, ci: R(0, 4) }, ans: v, big: v > 109, show: '⚖ ' + v + ' ' + u, mk: (k) => optsStep(v, u === 'g' ? (lvl === 3 ? 50 : 100) : 1, k, [], u === 'g' ? 1000 : lvl === 3 ? 20 : 10) }; };
const scT = (u) => (l) => tun3(scaleQ(u)(l)), scF = (u) => (l) => fish3(scaleQ(u)(l));
// 往秤上加：加到牌子上写的那么重。adds 是每按一下加多少
const scaleS = (u) => (lvl) => {
  const v = u === 'g' ? [0, R(2, 5) * 100, R(4, 9) * 100, R(3, 9) * 100 + 50][lvl] : [0, R(2, 5), R(4, 9), R(11, 19)][lvl], adds = u === 'g' ? (lvl === 3 ? [100, 50] : [100]) : lvl === 3 ? [5, 1] : [1];
  return { kind: 'scale', u, v, adds, max: u === 'g' ? 1000 : lvl === 3 ? 20 : 10, half: u === 'g' && lvl === 3, ans: v, big: v > 109, opts: optsStep(v, adds[adds.length - 1], 3, [], u === 'g' ? 1000 : lvl === 3 ? 20 : 10), lines: [['fillTell'], ['sandLess'], ['sandMore'], ['fillHelp'], [u === 'g' ? 'scaleG' : 'scaleKg'], ['think']], show: '→ ' + v + ' ' + u };
};
// 天平：左边一个包裹，往右边放砝码，放到一样平。ws 是有哪几种砝码
const balS = (u) => (lvl) => {
  const ws = u === 'g' ? [[100], [100, 50], [100, 50, 10]][lvl - 1] : [[1], [5, 1], [10, 5, 1]][lvl - 1];
  const v = u === 'g' ? [0, R(2, 5) * 100, R(1, 5) * 100 + 50, R(1, 3) * 100 + pick([0, 50]) + R(1, 4) * 10][lvl] : [0, R(2, 6), pick([6, 7, 8, 9, 11, 12, 13]), R(16, 28)][lvl];
  return { kind: 'bal', u, ws, v, ci: R(0, 4), ans: v, big: v > 109, opts: optsStep(v, ws[ws.length - 1], 3, [v + ws[0]]), lines: [['balTell'], ['balLess'], ['balMore'], ['balBig'], ['balHelp'], [u === 'g' ? 'balG' : 'balKg'], ['think']], show: '⚖ = ' + v + ' ' + u };
};
// 比轻重：天平哪边低哪边重。第一档一架天平两个包裹；后面两架天平三个包裹，要连起来想。w 是每个包裹有多重（只用来分轻重），key 是该点哪一个
const heavyS = (lvl) => {
  const most = Math.random() < 0.5, cs = shuffle([0, 1, 2, 3, 4]).slice(0, 3);
  if (lvl === 1) { const hv = R(0, 1); return { kind: 'heavy', cs: cs.slice(0, 2), w: hv ? [1, 2] : [2, 1], pairs: [[0, 1]], most, key: most ? hv : 1 - hv, lines: [['heavyTell'], [most ? 'heavyTap' : 'lightTap'], ['think'], ['seeAns']], show: (most ? 'max' : 'min') + ' ⚖' }; }
  const w = shuffle([1, 2, 3]), mid = w.indexOf(2), key = w.indexOf(most ? 3 : 1);
  // 第二档：两架天平都带着不轻不重的那个，从左到右排着看；第三档：有一半的时候两架天平都带着要找的那个，左右也打乱
  const pairs = lvl === 3 && Math.random() < 0.5 ? [0, 1, 2].filter((k) => k !== key).map((k) => shuffle([key, k])) : [0, 1, 2].filter((k) => k !== mid).map((k) => (lvl === 2 ? [Math.min(k, mid), Math.max(k, mid)] : shuffle([k, mid])));
  return { kind: 'heavy', cs, w, pairs: lvl === 2 ? pairs : shuffle(pairs), most, key, lines: [[most ? 'heaviest' : 'lightest'], ['think'], ['seeAns']], show: (most ? 'max' : 'min') + ' ⚖⚖' };
};
// 两样东西都挂着牌子：差多少、一共多少。米用两根绳子，克和千克用两个包裹；红的（a）总是长的、重的
const twoQ = (u, op) => (lvl) => {
  let a, b;
  if (u === 'g') { const h = (lo, hi, half) => R(lo, hi) * 100 + (half && Math.random() < 0.5 ? 50 : 0); do { b = h(1, 4, lvl >= 2); a = op === '-' ? b + h(1, 4, lvl === 3) : h(1, 5, lvl === 3); } while (op === '+' && a + b > 950); }
  else if (op === '-') { b = [0, R(2, 5), R(4, 9), R(12, 35)][lvl]; a = b + [0, R(1, 4), R(3, 9), R(11, 38)][lvl]; }
  else { a = [0, R(3, 5), R(6, 9), R(25, 48)][lvl]; b = [0, R(2, 4), R(5, 9), R(12, 45)][lvl]; }
  if (a < b) [a, b] = [b, a];
  const ans = op === '-' ? a - b : a + b;
  return { sayk: ['two' + (op === '-' ? 'Diff' : 'Sum') + { m: 'M', g: 'G', kg: 'Kg' }[u]], pic: { t: 'two', u, a, b }, ans, big: ans > 109, show: a + ' ' + u + (op === '-' ? ' − ' : ' + ') + b + ' ' + u, mk: (k) => (u === 'g' ? optsStep(ans, lvl === 1 ? 100 : 50, k, [op === '-' ? a + b : a - b].filter((x) => x > 0 && x !== ans && x < 1000)) : optsN(ans, [op === '-' ? a + b : a - b, ans + 10, ans - 10].filter((x) => x > 0), k, [a, b], 99)) };
};

/* ───────── 二年级下册 第 8 章：心算 ─────────
   出版社只公开了这一章每课的标题（加几个一、加几个十、凑成 100、加 97 98 99，减法三课也一样），没有内页，数的范围和题型是自己定的。
   加减几个一、几个十：把后面的数拆成两块，先到整十（整百），再算剩下的。加减九十几：先加（减）100，多走了几再退回几。 */
// u 是 1（几个一）还是 10（几个十）。第一档数小，第三档几个一的要跨过整百，几个十的可以拆的张数多
const menNums = (op, u, lvl) => {
  if (u === 1) return bondNums(op, lvl);
  if (op === '+') { const T = lvl === 3 ? R(2, 9) : R(5, 9), p = (10 - T) * 10, b = R(p / 10 + 1, 9) * 10; return { a: (lvl === 1 ? 0 : R(1, 8) * 100) + T * 10, b, op }; }
  const T = lvl === 3 ? R(1, 7) : R(1, 5), b = R(T + 1, 9) * 10; return { a: (lvl === 1 ? 1 : R(2, 9)) * 100 + T * 10, b, op };
};
const BONDH_LINES = [['bondAddH'], ['bondSubH'], ['bondNoAddH'], ['bondNoSubH'], ['bondNo2'], ['bondAsk'], ['think'], ['seeAns']];
// 拆后面的数。错的拆法和对的不能是同样两个数（3 和 2、2 和 3 只留一种）
const bondM = (op, u) => (lvl) => {
  let a, b; do { ({ a, b } = menNums(op, u, lvl)); } while (b / u < 6);   // 后面的数不到 6（60），能摆出来的错拆法不够两张
  const step = u * 10, p = op === '+' ? step - (a % step) : a % step, ans = op === '+' ? a + b : a - b;
  const wrong = shuffle(Array.from({ length: b / u - 1 }, (_, k) => (k + 1) * u).filter((v) => v !== p && b - v !== p)).filter((v, k, all) => all.findIndex((x) => x === v || x === b - v) === k).slice(0, lvl === 3 ? 3 : 2);
  const pairs = shuffle([p, ...wrong]).map((v) => [v, b - v]);
  return { kind: 'bond', a, b, op, ans, pairs, good: pairs.findIndex((x) => x[0] === p), hund: u === 10, soon: true, opts: optsN(ans, [ans + step, ans - step, ans + u, ans - u], 3, [], 999), show: `${a} ${SIGN(op)} ${b}`, big: ans > 100, lines: u === 10 ? BONDH_LINES : BOND_LINES };
};
// 加（减）97、98、99。第一档数小，第二档退回（补上）的时候不过整十，第三档会过
const nearNums = (op, lvl) => {
  const b = lvl === 1 ? pick([98, 99]) : pick([97, 98, 99]), k = 100 - b;
  if (op === '+') return { a: lvl === 1 ? R(2, 8) * 10 + R(k, 9) : R(1, 8) * 100 + R(0, 9) * 10 + (lvl === 3 ? R(0, k - 1) : R(k, 9)), b, op };
  return { a: (lvl === 1 ? 1 : R(2, 9)) * 100 + R(1, 9) * 10 + (lvl === 3 ? R(10 - k, 9) : R(0, 9 - k)), b, op };
};
const NEAR_LINES = [['nearAdd'], ['nearSub'], ['nearGoAdd'], ['nearGoSub'], ['nearNo'], ['nearBig'], ['nearOnceAdd'], ['nearOnceSub'], ['nearHelp'], ['nearAsk'], ['calc'], ['think'], ['seeAns']];
// 动手的一题：先走一大步（100），再一小步一小步退回来。第三档直接算，答错两次才把两步写出来
const nearS = (op) => (lvl, how) => {
  const { a, b } = nearNums(op, lvl), k = 100 - b, ans = op === '+' ? a + b : a - b, far = op === '+' ? a + 100 : a - 100;
  return { kind: 'near', a, b, op, k, far, ans, direct: how === 'ask' || lvl === 3, big: true, soon: true, opts: optsN(ans, shuffle([far, op === '+' ? far + k : far - k, op === '+' ? ans - 10 : ans + 10]), 3, [], 999), show: `${a} ${SIGN(op)} ${b}`, lines: NEAR_LINES };
};
// 牌子上的算式。types 里挑一种：o 几个一，t 几个十，带 e 的不用过整十（整百），n 九十几
const MEN = {
  'o+': (lvl) => menNums('+', 1, lvl), 'o-': (lvl) => menNums('-', 1, lvl),
  'o+e': (lvl) => { const a = (lvl === 1 ? 0 : R(1, 8) * 100) + R(1, 8) * 10 + R(1, 5); return { a, b: R(2, 9 - (a % 10)), op: '+' }; },
  'o-e': (lvl) => { const a = (lvl === 1 ? 0 : R(1, 9) * 100) + R(1, 9) * 10 + R(4, 9); return { a, b: R(2, a % 10), op: '-' }; },
  't+': (lvl) => { const q = menNums('+', 10, lvl); return lvl === 3 ? { ...q, a: q.a + R(1, 9) } : q; }, 't-': (lvl) => { const q = menNums('-', 10, lvl); return lvl === 3 ? { ...q, a: q.a + R(1, 9) } : q; },
  't+e': (lvl) => { const T = R(1, 5); return { a: R(1, 8) * 100 + T * 10 + (lvl === 1 ? 0 : R(0, 9)), b: R(1, 9 - T) * 10, op: '+' }; },
  't-e': (lvl) => { const T = R(4, 9); return { a: R(1, 9) * 100 + T * 10 + (lvl === 1 ? 0 : R(0, 9)), b: R(1, T) * 10, op: '-' }; },
  'n+': (lvl) => nearNums('+', lvl), 'n-': (lvl) => nearNums('-', lvl),
};
const menVal = ({ a, b, op }) => (op === '+' ? a + b : a - b);
const calcMen = (types) => (lvl) => {
  const q = MEN[pick(types)](lvl), { a, b, op } = q, ans = menVal(q), card = `${a} ${SIGN(op)} ${b}`, u = b > 96 ? 100 : b % 10 ? 10 : 100;
  return { sayk: ['calc'], card, ans, show: card, big: true, mk: (k) => optsN(ans, b > 96 ? shuffle([op === '+' ? a + 100 : a - 100, op === '+' ? ans + 2 * (100 - b) : ans - 2 * (100 - b), ans + 10, ans - 10]) : shuffle([ans + u, ans - u, ans + u / 10, ans - u / 10]), k, [], 999) };
};
// 凑成 100：少的那个数
const miss100 = (lvl) => { const a = lvl === 1 ? R(1, 9) * 10 : lvl === 2 ? R(1, 9) * 10 + 5 : R(11, 89), ans = 100 - a, flip = lvl > 1 && Math.random() < 0.5, card = flip ? `? + ${a} = 100` : `${a} + ? = 100`; return { sayk: ['missAsk'], card, ans, show: card, hi: 100, mk: (k) => optsN(ans, a % 10 ? shuffle([ans + 10, ans - 10, ans + 1, ans - 1]) : shuffle([ans + 10, ans - 10, ans + 20, ans - 20]), k, [a], 99) }; };
// 十个十个地数，中间过一个整百：一串数里缺一个。down 是倒着数
const fixT = (down) => (lvl) => {
  const st = R(1, 8) * 100 + R(6, 8) * 10 + (lvl === 1 ? 0 : R(1, 9)), seq = [0, 1, 2, 3, 4].map((k) => st + k * 10); if (down) seq.reverse();
  const gap = lvl === 1 ? R(1, 3) : R(0, 4), ans = seq[gap];
  return { kind: 'fix', seq, gap, ans, big: ans > 100, opts: optsN(ans, [ans + 100, ans - 100, ans + 50], 3, seq.filter((v) => v !== ans), 999), show: seq.map((v, k) => (k === gap ? '?' : v)).join(' ') };
};
const tunC = (g) => (lvl) => { const { mk, ...q } = g(lvl); return tunnel({ ...q, opts: mk(3) }); };
const fishC = (g) => (lvl) => { const { mk, ...q } = g(lvl); return fish({ ...q, opts: mk(4) }); };
const fpC = (g) => (lvl) => { const { mk, ...q } = g(lvl); return lvl >= 3 ? pad({ ...q, wide: q.ans > 99 }) : fish({ ...q, opts: mk(4) }); };
// 点两个凑成 100 的数：第一档都是整十，第二档个位是 5，第三档什么数都有
const pair100 = (lvl) => {
  const pool = lvl === 1 ? [10, 20, 30, 40] : lvl === 2 ? [15, 25, 35, 45, 20, 30, 40] : Array.from({ length: 38 }, (_, k) => k + 11).filter((v) => v % 10);
  const firsts = shuffle(pool).slice(0, lvl === 1 ? 3 : 4), nums = shuffle(firsts.flatMap((a) => [a, 100 - a]));
  return { kind: 'pair', nums, sum: 100, show: nums.join(','), lines: [['pair100Ask'], ['pair100No']], soon: true };
};
// 从 a 号站开到 100 号站：大步 10，小步 1，到了说一共开了多少站。第三档不动手，直接问
const hopFar = (lvl, how) => {
  let a; do { a = lvl === 1 ? R(2, 8) * 10 + pick([0, 5]) : R(11, 89); } while (a === 50);   // 50 + 50：答案和出发的站是同一个数，选项里分不开
  const ans = 100 - a;
  return { kind: 'hop', a, b: 100, far: true, max: 100, fuel: null, tensOnly: false, direct: how === 'ask' || lvl === 3, ans, soon: true, opts: optsN(ans, shuffle([ans + 10, ans - 10, ans + 1, 110 - a]), 3, [a], 99), show: `${a} + ? = 100`, lines: [['hopFar'], ['hopFarAsk'], ['hopOver'], ['think'], ['isN', { n: ans }]] };
};
// 牌子上一个数，哪几张票算出来是它。错的票和它差一点点：差 1、差 10、差 100
const ticketMen = (types) => (lvl) => {
  const total = lvl === 1 ? 4 : 5, ng = lvl === 1 ? 2 : 3, label = (q) => `${q.a} ${SIGN(q.op)} ${q.b}`;
  for (;;) {
    const first = MEN[pick(types)](lvl), n = menVal(first), good = [first], bad = [];
    for (let i = 0; i < 300 && (good.length < ng || bad.length < total - ng); i++) {
      const q = MEN[pick(types)](lvl), v = menVal(q), d = Math.abs(v - n);
      // 同一个数再凑一张：把前面的数挪一挪，后面的数跟着变
      const same = (() => { const s = pick([1, 2, 3, -1, -2]) * (first.b % 10 ? 1 : 10), b2 = first.op === '+' ? first.b + s : first.b - s, a2 = first.a - s; return b2 > 1 && b2 < 100 && a2 > 10 ? { a: a2, b: b2, op: first.op } : null; })();
      if (good.length < ng && same && menVal(same) === n && !good.some((g) => label(g) === label(same)) && (same.b > 96) === (first.b > 96)) good.push(same);
      else if (bad.length < total - ng && [1, 2, 10, 20, 100].includes(d) && !bad.some((g) => label(g) === label(q))) bad.push(q);
    }
    if (good.length === ng && bad.length === total - ng) return { kind: 'ticket', n, plain: true, tix: shuffle([...good.map((q) => ({ label: label(q), ok: true })), ...bad.map((q) => ({ label: label(q), ok: false }))]), show: '→' + n };
  }
};
const ticket100 = (lvl) => {
  const total = lvl === 1 ? 4 : 5, ng = lvl === 1 ? 2 : 3, as = shuffle(lvl === 1 ? [20, 30, 40, 60, 70, 80] : Array.from({ length: 71 }, (_, k) => k + 15).filter((v) => (lvl === 3 ? v % 10 : v % 5 === 0)));
  const good = as.slice(0, ng).map((a) => ({ label: `${a} + ${100 - a}`, ok: true })), bad = as.slice(ng, total).map((a) => ({ label: `${a} + ${100 - a + pick(a % 10 && lvl > 1 ? [10, -10, 1, -1] : [10, -10])}`, ok: false }));
  return { kind: 'ticket', n: 100, tix: shuffle([...good, ...bad]), show: '→100' };
};

/* ───────── 二年级下册 第 9 章：3 和 4 的乘法、除法 ─────────
   出版社公开的样章正好是这一章的头三课（3 的乘法表、3 的乘法、除以 3），照它的思路出题，4 的三课同样安排：
   一排一排地添，多一个 3 就多 3（7 × 3 比 6 × 3 多 3，9 × 3 比 10 × 3 少 3）；3 × 4 和 4 × 3 一样多；除以 3 就想 3 的乘法；
   练习里在圆圈里填 + − × ÷。题目、故事、画面都是自己的。 */
// 知道一道，推出旁边的一道：上面一张小牌子写着知道的那道
const nextM = (tab) => (lvl) => {
  const t = Array.isArray(tab) ? pick(tab) : tab, up = lvl === 1 || Math.random() < 0.6, g = up ? R(lvl === 1 ? 2 : 3, 9) : pick(lvl === 3 ? [5, 10, 9, 6] : [5, 10]), g2 = up ? g + 1 : g - 1, ans = g2 * t, card = `${g2} ${TIMES} ${t}`;
  return tunnel({ sayk: [up ? 'nextMore' : 'nextLess', { k: t }], pre: `${g} ${TIMES} ${t} = ${g * t}`, card, ans, show: card, hi: 100, opts: optsN(ans, shuffle([ans + t, ans - t, g * t + 1, g * t - 1].filter((v) => v !== g * t)), 3, [g * t], 100) });
};
// 加挂一节车：上面一列车是知道的那道（6 × 3 = 18），下面一列一开始和它一样长，孩子自己挂上、摘下，挂成牌子上的 7 × 3，再说一共多少位。
// 第一档多一节；第二档多一节或者少一节；第三档也有差两节的。牌子上只写算式，不说要挂还是要摘
const HOOK_LINES = [['hookSet'], ['hookNo'], ['adjHelp'], ['think']];
const hookS = (tab) => (lvl) => {
  const k = Array.isArray(tab) ? pick(tab) : tab, step = lvl === 3 && Math.random() < 0.5 ? 2 : 1, up = lvl === 1 || Math.random() < 0.5;
  const g = up ? R(lvl === 1 ? 2 : 3, lvl === 1 ? 5 : 10 - step) : R(step + 2, 10), to = up ? g + step : g - step, ans = to * k, askQ = step === 2 ? ['eqAsk'] : [up ? 'nextMore' : 'nextLess', { k }];
  return { kind: 'hook', g, to, k, askQ, ans, opts: optsN(ans, shuffle([ans + k, ans - k, g * k + 1, g * k - 1].filter((v) => v > 0 && v !== g * k)), 3, [g * k], 100), show: `${to} ${TIMES} ${k}`, soon: true, lines: [['mulSay', { g: to, k }], ...HOOK_LINES, askQ, ['isN', { n: ans }]] };
};
// 两个数换个位置，积一样：7 × ? = 3 × 7
const swapM = (tab) => (lvl) => {
  const t = Array.isArray(tab) ? pick(tab) : tab; let g; do { g = R(2, 10); } while (g === t);
  const hole = pick([0, 1, 2, 3]), L = [g, t], Rr = [t, g], ans = [g, t, t, g][hole], parts = [...L, ...Rr].map((v, k) => (k === hole ? '?' : v)), card = `${parts[0]} ${TIMES} ${parts[1]} = ${parts[2]} ${TIMES} ${parts[3]}`;
  return { sayk: ['missAsk'], card, ans, show: card, hi: 100, mk: (k) => optsN(ans, shuffle([ans === g ? t : g, g * t, g + t]), k, [], 100) };
};
// 圆圈里填 + − × ÷：只有一个符号填进去算式才对
const SYMS = ['+', '−', TIMES, DIV];
const symS = (tab) => (lvl) => {
  for (;;) {
    const t = Array.isArray(tab) ? pick(tab) : tab, g = R(2, lvl === 1 ? 5 : 10), n = g * t, way = pick(lvl === 1 ? [2, 3] : [0, 1, 2, 3, 2, 3]);
    const [a, b, c] = way === 2 ? [g, t, n] : way === 3 ? [n, t, g] : way === 0 ? [n, t, n + t] : [n, t, n - t];
    const fits = [a + b === c, a - b === c, a * b === c, b && a % b === 0 && a / b === c];
    if (fits.filter(Boolean).length === 1) return { kind: 'sym', a, b, c, ans: way, big: true, soon: true, show: `${a} ○ ${b} = ${c}`, lines: [['symAsk'], ['symNo'], ['seeAns']] };
  }
};

/* ───────── 二年级下册 第 10 章：认钱 ─────────
   课本这一章公开的只有每课的标题（凑成一美元、几美元几美分、找钱、比钱、加钱、减钱），数和题型是自己定的。
   元和角、美元和美分混在一起用，数的都是小的那个单位：中文数角（10 角是 1 元，“整的”是十元），英文数美分（100 美分是 1 美元，“整的”是一美元）。
   一题用的是哪种钱记在题里（unit、set），玩到一半换语言，这一题的钱不变。 */
const mx = () => (CUR === 'zh' ? { set: 'zm', unit: 'yj', den: [100, 50, 10, 5, 1] } : { set: 'em', unit: 'dc', den: [500, 100, 25, 10, 5, 1] });
const small = (m) => m.den.filter((d) => d < 100);   // 不到“整的”的那几种钱
// 备选的钱数：对的一个，加上几个错的；不够就再添几个差不多的
const mOpts = (ans, cands, n = 3) => { const out = [ans]; for (const v of [...shuffle(cands), ans + 10, ans - 10, ans + 5, ans + 20, ans + 1, ans + 15]) { if (out.length >= n) break; if (v > 0 && !out.includes(v)) out.push(v); } return shuffle(out); };
// 不到“整的”的一笔钱（不出 50，免得凑成一对一样的）
const under = (lvl) => { for (;;) { const v = lvl === 1 ? R(2, 9) * 10 + pick([0, 0, 5]) : lvl === 2 ? R(3, 18) * 5 + pick([0, 0, 0, 1, 2, 3, 4]) : R(12, 97); if (v !== 50 && (lvl < 3 || v % 5)) return v; } };
// 一笔有大有小的钱：中文几元几角（不到十元），英文几美元几美分。摆出来不超过 9 个
const amt = (lvl) => {
  const m = mx();
  for (;;) {
    const v = CUR === 'zh' ? (lvl === 1 ? R(1, 5) : R(3, 9)) * 10 + (lvl === 1 ? pick([5, 2, 3]) : R(1, 9))
      : (lvl === 1 ? R(1, 3) : R(1, 6)) * 100 + (lvl === 1 ? pick([10, 25, 50, 5, 30]) : lvl === 2 ? R(1, 18) * 5 : R(1, 99));
    if (breakup(v, m.den).length <= 9) return v;
  }
};
// 把大的和小的两个数字说反了：3 元 5 角说成 5 元 3 角，$2.45 说成 $2.54
const flipM = (v) => { const f = CUR === 'zh' ? (v % 10) * 10 + Math.floor(v / 10) : Math.floor(v / 100) * 100 + (v % 10) * 10 + Math.floor((v % 100) / 10); return f === v || f < 10 ? v + 10 : f; };
// 两种钱的句子都列上：玩到一半换了语言，这一题的钱不变，另一种语言也要念得出来
const MONEY_LINES = [['pairMAsk_yj'], ['pairMAsk_dc'], ['pairMNo_yj'], ['pairMNo_dc'], ['topSet_yj'], ['topSet_dc'], ['topAsk'], ['chgSet'], ['chgAsk'], ['pay2Set'], ['payLess'], ['payMore'], ['payFull'], ['payHelp'], ['payAsk'], ['seeAns'], ['think']];
// 凑成十元（一美元）：点两笔能凑成整的钱
const pairM = (lvl) => {
  const m = mx(), n = lvl === 3 ? 4 : 3, as = [];
  while (as.length < n) { const a = under(lvl); if (!as.includes(a) && !as.includes(100 - a)) as.push(a); }
  return { kind: 'pair', sum: 100, unit: m.unit, big: true, nums: shuffle(as.flatMap((a) => [a, 100 - a])), show: '→' + fmt(100, m.unit), lines: MONEY_LINES };
};
// 台子上已经有一些钱，再放一些，凑成正好十元（一美元）
const topUp = (lvl) => {
  const m = mx(), den = small(m); let a; do { a = under(lvl); } while (breakup(a, den).length > 5 || breakup(100 - a, den).length > 6);
  const more = 100 - a;
  return { kind: 'pay', top: true, set: m.set, den, laid: breakup(a, den), unit: m.unit, big: true, good: 6, blind: lvl === 3, goal: 100, ans: more, opts: mOpts(more, [more + 10, more - 10, a, more + 5]), show: fmt(a, m.unit) + '→' + fmt(100, m.unit), lines: MONEY_LINES };
};
// 牌子上少一笔：6 元 5 角 + ? = 10 元
const missM = (lvl) => { const m = mx(), a = under(lvl), ans = 100 - a, u = m.unit; return { sayk: ['missMAsk'], card: `${fmt(a, u)} + ? = ${fmt(100, u)}`, unit: u, big: true, ans, opts: mOpts(ans, [ans + 10, ans - 10, a, ans + 5, ans - 5]), show: fmt(a, u) + '+?' }; };
// 照价钱付钱：钱包里大的小的都有
const payX = (lvl) => { const m = mx(), v = amt(lvl); return { kind: 'pay', set: m.set, den: m.den.filter((d) => d <= Math.max(100, v)), good: R(0, 5), unit: m.unit, big: true, blind: lvl === 3, ans: v, opts: mOpts(v, [flipM(v), v + m.den[2], v - m.den[2]]), show: '→ ' + fmt(v, m.unit), lines: MONEY_LINES }; };
// 价钱牌上写的是 35 角（245¢），台子上的钱照样有大有小：付之前先换一种说法
const paySm = (lvl) => { const q = payX(lvl), sm = CUR === 'zh' ? q.ans + ' 角' : q.ans + '¢'; return { ...q, price1: sm, show: '→ ' + sm }; };
// 一堆钱摆出来，问一共是多少（选一个）
const pileQ = (lvl) => {
  const m = mx(), v = amt(lvl), items = breakup(v, m.den);
  return { kind: 'ask', soft: true, prompt: ['moneySum'], scene: { type: 'pic', pic: { t: 'purse', set: m.set, items: lvl === 1 ? items : shuffle(items) } }, unit: m.unit, big: true, ans: v, opts: mOpts(v, [flipM(v), v + m.den[2], v - m.den[2], v + 1]), show: fmt(v, m.unit) };
};
// 换一种说法：24 角 = 2 元 4 角，245¢ = $2.45；反过来问有多少角（美分）
const convQ = (lvl) => {
  const m = mx(), v = amt(lvl), zh = CUR === 'zh', sm = zh ? v + ' 角' : v + '¢';
  return { kind: 'ask', soft: true, prompt: ['convAsk'], scene: { type: 'card', text: sm + ' = ?' }, unit: m.unit, big: true, ans: v, opts: mOpts(v, zh ? [flipM(v), v * 10, v + 10] : [flipM(v), Math.floor(v / 100) * 1000 + (v % 100) * 10, v + 100]), show: sm };
};
const convBack = (lvl) => {
  const m = mx(), v = amt(lvl), zh = CUR === 'zh', card = fmt(v, m.unit) + (zh ? ' = ? 角' : ' = ?¢');
  return { sayk: ['missAsk'], card, big: true, ans: v, opts: shuffle([v, flipM(v) === v ? v + 10 : flipM(v), zh ? Math.floor(v / 10) + (v % 10) : Math.floor(v / 100) + (v % 100)]), show: card };
};
// 找钱：客人给了一张整的，买一样东西，把要找的钱放到台子上
const chgPay = (lvl) => {
  const m = mx(), den = small(m), en5 = lvl === 3 && CUR === 'en' && Math.random() < 0.5;
  let paid, price; do { paid = en5 ? 500 : lvl > 1 && CUR === 'zh' && Math.random() < 0.3 ? 50 : 100; price = en5 ? R(52, 96) * 5 : paid === 50 ? R(11, 44) : under(lvl); } while (breakup(paid - price, m.den).length > 7);
  const ans = paid - price;
  return { kind: 'pay', chg: true, set: m.set, den: en5 ? [100, ...den] : den, paid, price, good: R(0, 5), unit: m.unit, big: true, blind: lvl === 3, ans, opts: mOpts(ans, [ans + 10, ans - 10, price, ans + 5]), show: fmt(paid, m.unit) + '−' + fmt(price, m.unit), lines: MONEY_LINES };
};
// 带了这么多钱，买了一样，还剩多少（看图选一个）
const leftQ = (lvl) => {
  const m = mx(); let have, price;
  do { have = lvl === 1 ? 100 : CUR === 'zh' ? pick([100, 50, 150, 200]) : pick([100, 200, 500]); price = have === 100 ? under(lvl) : lvl === 2 ? R(Math.ceil(have / 10) + 1, Math.floor(have / 5) - 1) * 5 : R(Math.ceil(have / 2), have - 6); } while (price >= have);
  const ans = have - price;
  return { kind: 'ask', soft: true, prompt: ['changeAsk'], scene: { type: 'pic', pic: { t: 'change', set: m.set, have: breakup(have, m.den), good: R(0, 5), price } }, unit: m.unit, big: true, ans, opts: mOpts(ans, [ans + 10, ans - 10, have - flipM(price), ans + 5, ans + 100].filter((x) => x < have)), show: fmt(have, m.unit) + '−' + fmt(price, m.unit) };
};
// 比一比钱：两三堆钱，点最多（最少）的那一堆。张数多的不一定钱多
const purseS = (lvl) => {
  const m = mx(), n = lvl === 1 ? 2 : 3, gap = lvl === 3 ? 5 : lvl === 2 ? 10 : 20;
  for (;;) {
    const vals = Array.from({ length: n }, () => (lvl === 1 ? under(1) : amt(lvl)));
    if (vals.some((v, i) => vals.some((w, j) => i !== j && Math.abs(v - w) < gap))) continue;
    // 钱少的那一堆换成零钱，个数反而多
    const piles = vals.map((v) => { const den = v === Math.min(...vals) && lvl > 1 ? m.den.filter((d) => d < (CUR === 'zh' ? 50 : 100) || d > v) : m.den; return shuffle(breakup(v, den)); });
    if (piles.some((p) => p.length > 8)) continue;
    const most = Math.random() < 0.6, ans = vals.indexOf(most ? Math.max(...vals) : Math.min(...vals));
    return { kind: 'purses', set: m.set, unit: m.unit, piles, vals, most, ans, big: true, tell: lvl === 1, show: vals.map((v) => fmt(v, m.unit)).join(' , '), lines: [['purseMost'], ['purseLeast'], ['purseCount'], ['seeAns']] };
  }
};
// 够不够买：带的钱在左边，要买的东西在右边
const afford = (lvl) => {
  const m = mx(), yes = Math.random() < 0.5;
  for (;;) {
    const price = lvl === 1 ? under(1) : amt(lvl), d = lvl === 3 ? pick([1, 2, 5, 10]) : pick([5, 10, 20, 30]), have = yes ? price + pick([0, d]) : price - d;
    if (have <= 0 || breakup(have, m.den).length > 8) continue;
    return { kind: 'ask', soft: true, prompt: ['affordAsk'], scene: { type: 'pic', unit: m.unit, pic: { t: 'change', set: m.set, have: shuffle(breakup(have, m.den)), good: R(0, 5), price } }, yn: true, ans: yes ? 1 : 0, opts: [1, 0], big: true, show: fmt(have, m.unit) + ' ? ' + fmt(price, m.unit) };
  }
};
// 价钱排队：三四个价钱，从便宜到贵（从贵到便宜）一个一个点
const orderM = (lvl) => {
  const m = mx(), n = lvl === 1 ? 3 : 4;
  for (;;) { const nums = Array.from({ length: n }, () => (lvl === 1 ? under(1) : amt(lvl))); if (new Set(nums).size < n) continue; if (lvl > 1 && !nums.includes(flipM(nums[0]))) nums[1] = flipM(nums[0]); if (new Set(nums).size < n || nums.some((v) => v <= 0)) continue; return { kind: 'order', nums: shuffle(nums), unit: m.unit, big: true, desc: lvl > 1 && Math.random() < 0.5, show: nums.map((v) => fmt(v, m.unit)).join(',') }; }
};
// 两笔钱中间填 > < =
const cmpM = (lvl) => {
  const m = mx(), a = lvl === 1 ? under(1) : amt(lvl), same = Math.random() < 0.2;
  let b = same ? a : Math.random() < 0.5 ? flipM(a) : a + pick([-10, 10, -1, 1, 5, -5]); if (b <= 0) b = a + 10;
  // 一样多的那一种，右边换一种说法：35 角 和 3 元 5 角，245¢ 和 $2.45
  const u = m.unit, right = b === a && same ? (CUR === 'zh' ? b + ' 角' : b + '¢') : fmt(b, u);
  return { kind: 'sym', cmp: true, la: fmt(a, u), lb: right, a, b, ans: a > b ? 0 : a < b ? 1 : 2, big: true, show: fmt(a, u) + ' ○ ' + right, lines: [['cmpSignAsk'], ['cmpSignNo'], ['seeAns']] };
};
// 两样东西的价钱。中文到第二档角要满十进一，英文到第三档美分要满一百进一
const twoPrices = (lvl) => {
  for (;;) {
    let a, b;
    if (CUR === 'zh') { a = R(1, lvl === 1 ? 4 : 8) * 10 + R(1, 9); b = R(1, lvl === 1 ? 4 : 8) * 10 + R(1, 9); if ((lvl === 1) !== ((a % 10) + (b % 10) < 10)) continue; }
    else { a = R(1, lvl === 1 ? 3 : 5) * 100 + R(1, 19) * 5; b = R(1, lvl === 1 ? 3 : 4) * 100 + R(1, 19) * 5; if ((lvl < 3) !== ((a % 100) + (b % 100) < 100)) continue; if (lvl === 1 && ((a % 100) % 10 || (b % 100) % 10)) continue; if (a + b >= 1000) continue; }
    if (a !== b) return [a, b];
  }
};
const sumWrong = (a, b) => (CUR === 'zh' ? [a + b - 10, a + b + 10, a + b + 1, Math.floor(a / 10) * 10 + Math.floor(b / 10) * 10 + ((a % 10) + (b % 10)) % 10] : [a + b - 100, a + b + 100, a + b + 10, a + b - 10]);
// 两样都买，把钱付够（一共多少要自己算）
const pay2 = (lvl) => {
  const m = mx(); let a, b; do { [a, b] = twoPrices(lvl); } while (breakup(a + b, m.den).length > 9);
  const g = shuffle([0, 1, 2, 3, 4, 5]);
  return { kind: 'pay', set: m.set, den: m.den.filter((d) => d <= Math.max(100, a + b)), tags: [[g[0], a], [g[1], b]], unit: m.unit, big: true, blind: lvl === 3, ans: a + b, opts: mOpts(a + b, sumWrong(a, b)), show: fmt(a, m.unit) + '+' + fmt(b, m.unit), lines: MONEY_LINES };
};
// 两样都买一共多少（看图选一个）；只写算式的一种；少一笔的一种
const sumQ = (lvl) => { const m = mx(), [a, b] = twoPrices(lvl), g = shuffle([0, 1, 2, 3, 4, 5]); return { kind: 'ask', soft: true, prompt: ['shopSum'], scene: { type: 'pic', pic: { t: 'tags', set: m.set, goods: [g[0], g[1]], prices: [a, b] } }, unit: m.unit, big: true, ans: a + b, opts: mOpts(a + b, sumWrong(a, b)), show: fmt(a, m.unit) + '+' + fmt(b, m.unit) }; };
const sumCard = (lvl) => { const m = mx(), [a, b] = twoPrices(lvl), u = m.unit, card = `${fmt(a, u)} + ${fmt(b, u)}`; return { sayk: ['calc'], card, unit: u, big: true, ans: a + b, opts: mOpts(a + b, sumWrong(a, b)), show: card }; };
const sumMiss = (lvl) => { const m = mx(), [a, b] = twoPrices(lvl), u = m.unit, card = `${fmt(a, u)} + ? = ${fmt(a + b, u)}`; return { sayk: ['missMAsk'], card, unit: u, big: true, ans: b, opts: mOpts(b, [b + 10, b - 10, flipM(b), a]), show: card }; };
// 自己的钱一个一个递过去，付得正好，再说还剩多少
const spendS = (lvl) => {
  const m = mx();
  for (;;) {
    const price = lvl === 1 ? under(1) : amt(lvl), left = lvl === 1 ? pick([10, 20, 30, 50]) : CUR === 'zh' ? R(1, 5) * 10 + pick([0, 5, R(1, 9)]) : R(1, 3) * 100 + R(0, 9) * 5;
    const mine = [...breakup(price, m.den), ...breakup(left, m.den)];
    if (mine.length > 8 || price === left) continue;
    return { kind: 'spend', set: m.set, unit: m.unit, mine: shuffle(mine), price, good: R(0, 5), blind: lvl === 3, big: true, ans: left, opts: mOpts(left, [left + 10, left - 10, price, left + 5]), show: fmt(price + left, m.unit) + '−' + fmt(price, m.unit), lines: [['spendSet'], ['payLess'], ['payMore'], ['spendHelp'], ['spendAsk'], ['seeAns'], ['think']] };
  }
};
// 两样都买，用自己带的钱付：先算一共多少，付得正好，再说还剩多少
const spend2 = (lvl) => {
  const m = mx();
  for (;;) {
    const [a, b] = twoPrices(lvl), price = a + b, left = lvl === 1 ? pick([10, 20, 30]) : CUR === 'zh' ? R(1, 4) * 10 + pick([0, 5, R(1, 4)]) : pick([0, 100, 200]) + R(1, 9) * 5;
    const mine = [...breakup(price, m.den), ...breakup(left, m.den)];
    if (mine.length > 8 || price === left) continue;
    const g = shuffle([0, 1, 2, 3, 4, 5]);
    return { kind: 'spend', set: m.set, unit: m.unit, mine: shuffle(mine), price, tags: [[g[0], a], [g[1], b]], blind: lvl === 3, big: true, ans: left, opts: mOpts(left, [left + 10, left - 10, left + 5, left + 20]), show: fmt(price + left, m.unit) + '−' + fmt(a, m.unit) + '−' + fmt(b, m.unit), lines: [['pay2Set'], ['payLess'], ['payMore'], ['spendHelp'], ['spendAsk'], ['seeAns'], ['think']] };
  }
};
// 两样东西价钱差多少
const diffQ = (lvl) => {
  const m = mx(), g = shuffle([0, 1, 2, 3, 4, 5]);
  for (;;) {
    let a, b;
    if (CUR === 'zh') { a = R(3, 9) * 10 + R(0, 9); b = R(1, 6) * 10 + R(0, 9); if (a <= b || (lvl < 3) !== ((a % 10) >= (b % 10))) continue; }
    else { a = R(2, 6) * 100 + R(0, 19) * 5; b = R(1, 4) * 100 + R(0, 19) * 5; if (a <= b || (lvl < 3) !== ((a % 100) >= (b % 100))) continue; }
    const ans = a - b, sw = Math.random() < 0.5;
    return { kind: 'ask', soft: true, prompt: ['diffMAsk'], scene: { type: 'pic', pic: { t: 'tags', vs: true, set: m.set, goods: [g[0], g[1]], prices: sw ? [b, a] : [a, b] } }, unit: m.unit, big: true, ans, opts: mOpts(ans, [ans + 10, ans - 10, a + b, CUR === 'zh' ? ans + 1 : ans + 100]), show: fmt(a, m.unit) + '−' + fmt(b, m.unit) };
  }
};
const subCard = (lvl) => { const m = mx(), u = m.unit; let q; do { q = leftQ(lvl); } while (false); const p = q.scene.pic, have = p.have.reduce((x, y) => x + y, 0), card = `${fmt(have, u)} − ${fmt(p.price, u)}`; return { sayk: ['calc'], card, unit: u, big: true, ans: q.ans, opts: q.opts, show: card }; };
const mTunW = (g) => (lvl) => tunnel({ ...g(lvl), wide: true });

/* ───────── 二年级下册 第 11 章：分数 ─────────
   课本这一章公开的只有每课的标题和练习册里“分数比大小”那一课：同样大的纸条各涂一份，份数越多每一份越小；几个分子是 1 的分数排大小；谁吃得少。
   比大小照这个思路做，别的题和画面是自己定的。一个分数记成一个数：分子乘 100 加分母，305 就是五分之三。分母只用 2、3、4、5、6、8、10、12。 */
const FD = [2, 3, 4, 5, 6, 8, 10, 12];
export const fr = (n, d) => n * 100 + d, frN = (v) => Math.floor(v / 100), frD = (v) => v % 100;
const denOf = (lvl) => pick(lvl === 1 ? [3, 4, 5, 6] : lvl === 2 ? [3, 5, 6, 8] : [5, 6, 8, 10, 12]);
const fracOf = (lvl, unit) => { const d = denOf(lvl); return fr(unit ? 1 : R(2, d - 1), d); };
// 备选的分数：对的一个，加上几个容易弄混的（分子分母看反、数没涂的、份数差一档）
const frOpts = (v, n = 3) => {
  const a = frN(v), d = frD(v), near = FD[Math.max(0, FD.indexOf(d) - 1)] === d ? FD[1] : FD[Math.max(0, FD.indexOf(d) - 1)], far = FD[Math.min(FD.length - 1, FD.indexOf(d) + 1)];
  const cands = [d - a !== a && d - a > 0 ? fr(d - a, d) : 0, fr(a, near), fr(a, far), a + 1 < d ? fr(a + 1, d) : 0, a > 1 ? fr(1, d) : 0, FD.includes(a) && a > 1 ? fr(1, a) : 0].filter((x) => x && x !== v && frN(x) < frD(x) && frN(x) * d !== a * frD(x));   // 和对的一样大的（2/4 和 1/2）不放进去，免得有两个对的
  const out = [v]; for (const c of shuffle(cands)) { if (out.length >= n) break; if (!out.includes(c)) out.push(c); }
  for (const dd of shuffle(FD)) { if (out.length >= n) break; const c = fr(1, dd); if (!out.includes(c) && a * dd !== d) out.push(c); }
  return shuffle(out);
};
const FRAC_LINES = [['cutSet'], ['cutNoParts'], ['cutNoPaint'], ['cutHelp'], ['cutAskN'], ['cutAskD'], ['restSet'], ['restNo'], ['restHelp'], ['restAsk'], ['seeAns'], ['think']];
// 切一切、涂一涂：一整条纸，切成牌子上分母那么多份，涂上分子那么多份
// 要动手切、动手涂的，分母最多到 8：再多，手机上一份就小得点不准
const cutDen = (lvl) => pick(lvl === 1 ? [3, 4, 5, 6] : lvl === 2 ? [3, 5, 6, 8] : [5, 6, 8]);
const cutS = (unit, only) => (lvl) => {
  const cd = only ? pick(only) : cutDen(lvl), v = fr(unit ? 1 : R(2, cd - 1), cd), n = frN(v), d = frD(v), ans = n === 1 ? d : n;
  return { kind: 'cutbar', v, big: true, ans, opts: shuffle([...new Set([ans, n === 1 ? d + 1 : d, n === 1 ? d - 1 : d - n, ans + 1])].filter((x) => x > 0).slice(0, 3)), show: '→' + n + '/' + d, lines: FRAC_LINES };
};
// 一站里切三回，三回切的份数不一样：先少后多。第一档不切八份
const cutK = (unit, k) => (lvl) => cutS(unit, (lvl === 1 ? [[3, 4], [5], [6]] : [[3, 4], [5, 6], [8]])[k])(lvl);
// 修好分数纸条：纸条切成了牌子上那么多份，可是切歪了，有的宽有的窄。一格一格挪切线，挪到每份一样宽，再涂上分子那么多份。
// n 份，每份 m 格；at 是一开始几条切线各在第几格后面。一共最多十格，再多，手机上一格就小得点不准。第三档不画格子，答错一次才画出来
const MEND_LINES = [['mendSet'], ['cutNo'], ['zoomNo2'], ['rulerHelp'], ['cutNoPaint'], ['restHelp'], ['cutAskN'], ['cutAskD'], ['seeAns'], ['think']];
const mendS = (unit) => (lvl) => {
  const [d, m] = pick(lvl === 1 ? [[3, 2], [4, 2], [3, 3]] : [[3, 3], [4, 2], [5, 2]]), n = unit ? 1 : R(2, d - 1), ans = n === 1 ? d : n, good = Array.from({ length: d - 1 }, (_, i) => (i + 1) * m), off = lvl === 1 ? 1 : 2;
  let at; do { at = good.map((v) => v + pick([0, 1, -1])); } while (at.filter((v, i) => v !== good[i]).length !== Math.min(off, d - 1) || at.some((v, i) => v <= (i ? at[i - 1] : 0) || v >= d * m));
  return { kind: 'mend', v: fr(n, d), m, at, bare: lvl === 3, big: true, soon: true, ans, opts: shuffle([...new Set([ans, n === 1 ? d + 1 : d, n === 1 ? d - 1 : d - n, ans + 1, ans + 2])].filter((x) => x > 0).slice(0, 3)), show: '→' + n + '/' + d, lines: MEND_LINES };
};
// 凑成一整条：纸条已经涂了几份，把剩下的涂上，再说后来涂的是几分之几
const restS = (lvl) => {
  const d = cutDen(lvl), k = R(1, d - 1), ans = fr(d - k, d);
  return { kind: 'cutbar', rest: true, d, k, frac: true, big: true, ans, opts: frOpts(ans), show: k + '/' + d + '+?=1', lines: FRAC_LINES };
};
// 看图说分数：涂了颜色的是几分之几（选一个）
const nameQ = (unit, only) => (lvl) => {
  const v = only ? fr(1, pick(only)) : fracOf(lvl, unit), shape = Math.random() < 0.5 ? 'bar' : 'pie';
  return { kind: 'ask', soft: true, prompt: ['fracName'], scene: { type: 'frac', shape, v, on: (lvl > 1 ? shuffle(Array.from({ length: frD(v) }, (_, i) => i)) : Array.from({ length: frD(v) }, (_, i) => i)).slice(0, frN(v)) }, frac: true, big: true, ans: v, opts: only ? shuffle([fr(1, 2), fr(1, 4), fr(1, 3)]) : frOpts(v), show: frN(v) + '/' + frD(v) + '?' };
};
// 没涂的是几分之几；牌子上少一个分数：3/5 + ? = 1
const wholeQ = (lvl) => {
  const d = denOf(lvl), k = R(1, d - 1), ans = fr(d - k, d), pic = Math.random() < 0.5;
  return { kind: 'ask', soft: true, prompt: [pic ? 'fracRest' : 'fracMiss'], scene: pic ? { type: 'frac', shape: 'bar', v: fr(k, d), on: Array.from({ length: k }, (_, i) => i) } : { type: 'fsum', v: fr(k, d) }, frac: true, big: true, ans, opts: frOpts(ans), show: k + '/' + d + '+?=1' };
};
// 哪一个涂的是牌子上的分数：三四个图里点一个。错的有涂的份数不对的、份数不对的、分得不一样大的
const readP = (unit, only) => (lvl) => {
  const rd = cutDen(lvl), v = only ? fr(1, pick(only)) : fr(unit ? 1 : R(2, rd - 1), rd), /* 三四个小图并排，分母最多到 8，再多就数不清了 */ n = frN(v), d = frD(v), shape = Math.random() < 0.5 ? 'bar' : 'pie', items = [{ v, ok: true }];
  const add = (it) => { if (items.length < (lvl === 3 ? 4 : 3) && !items.some((x) => x.v === it.v && !!x.uneven === !!it.uneven)) items.push(it); };
  if (lvl > 1 || unit) add({ v, uneven: true });   // 份数对、涂的也对，可是分得不一样大
  if (d - n !== n) add({ v: fr(d - n, d) });
  for (const dd of shuffle(FD.filter((x) => x !== d && x > n && Math.abs(x - d) <= 4))) add({ v: fr(n, dd) });
  if (n + 1 < d) add({ v: fr(n + 1, d) });
  const list = shuffle(items);
  return { kind: 'fpick', mode: 'read', shape, sign: v, items: list, ans: list.findIndex((x) => x.ok), big: true, show: '→' + n + '/' + d, lines: [['fpickRead'], ['fpickUneven'], ['think'], ['figSee']] };
};
// 分子是 1 的分数比大小：同样大的纸条（饼），各涂一份。最大的、最小的；吃得最多的、最少的
const cmpP = (mode) => (lvl, how) => {
  const n = lvl === 1 ? 3 : lvl === 2 ? 3 : 4, ds = shuffle(lvl === 1 ? [2, 3, 4, 5, 6, 8] : lvl === 2 ? [3, 4, 5, 6, 8, 10] : [3, 4, 5, 6, 8, 10, 12]).slice(0, n);
  const big = mode === 'most' || (mode !== 'least' && mode !== 'small' && (mode === 'big' || Math.random() < 0.5)), story = mode === 'most' || mode === 'least' || mode === 'eat';
  const most = story ? (mode === 'eat' ? Math.random() < 0.5 : mode === 'most') : big, want = most ? Math.min(...ds) : Math.max(...ds);
  return { kind: 'fpick', mode: story ? (most ? 'most' : 'least') : most ? 'big' : 'small', shape: story ? 'pie' : 'bar', items: ds.map((d) => ({ v: fr(1, d), ok: d === want })), ans: ds.indexOf(want), hide: lvl > 1 && !story, big: true, show: ds.map((d) => '1/' + d).join(' , '), lines: [['fpickBig'], ['fpickSmall'], ['fpickMost'], ['fpickLeast'], ['fpickShow'], ['figSee'], ['think']] };
};
// 凑成一整个：点两个分数，分母一样、分子加起来正好是分母
const pairF = (lvl) => {
  const n = lvl === 3 ? 4 : 3, nums = [], ds = lvl === 1 ? pick([[8], [10], [5, 6]]) : shuffle([4, 5, 6, 8, 10]).slice(0, lvl === 2 ? 2 : 3);
  for (let q = 0; nums.length < n * 2 && q < 200; q++) { const d = ds[q % ds.length], a = R(1, d - 1); if (a * 2 === d || nums.includes(fr(a, d)) || nums.includes(fr(d - a, d))) continue; nums.push(fr(a, d), fr(d - a, d)); }
  return { kind: 'pair', frac: true, big: true, nums: shuffle(nums), show: '→1', lines: [['pairFAsk'], ['pairFNo']] };
};
// 分子是 1 的分数排队
const orderF = (lvl) => { const n = lvl === 1 ? 3 : 4, ds = shuffle(lvl === 3 ? [2, 3, 4, 5, 6, 8, 10, 12] : [2, 3, 4, 5, 6, 8]).slice(0, n); return { kind: 'order', frac: true, big: true, nums: ds.map((d) => fr(1, d)), desc: lvl > 1 && Math.random() < 0.5, show: ds.map((d) => '1/' + d).join(',') }; };
// 两个分数中间填 > < =。第三档有分子一样的（2/4 和 2/5）
const cmpF = (lvl) => {
  let a, b;
  if (lvl === 3 && Math.random() < 0.5) { const n = pick([2, 3]), ds = shuffle(FD.filter((d) => d > n)).slice(0, 2); a = fr(n, ds[0]); b = fr(n, ds[1]); }
  else if (Math.random() < 0.15) { a = b = fr(1, pick(FD)); }
  else { const ds = shuffle(lvl === 1 ? [2, 3, 4, 5, 6] : FD).slice(0, 2); a = fr(1, ds[0]); b = fr(1, ds[1]); }
  const va = frN(a) / frD(a), vb = frN(b) / frD(b);
  return { kind: 'sym', cmp: true, frac: true, fa: a, fb: b, ans: va > vb ? 0 : va < vb ? 1 : 2, big: true, show: frN(a) + '/' + frD(a) + ' ○ ' + frN(b) + '/' + frD(b), lines: [['cmpSignAsk'], ['cmpSignNo'], ['seeAns']] };
};

/* ───────── 二年级下册 第 12 章：时间 ─────────
   课本这一章公开的只有每课的标题（看钟、过了多久、上午和下午），数和题型是自己定的。
   钟面上的时间和一年级一样，用“从 0 点起过了多少分钟”记（1:00 到 12:55）。带上午下午的时间用一天里的第几分钟记：上午 7:30 是 450，下午 2:15 是 855。 */
// 带上午下午的时间怎么写。中文：上午、中午（12 点多）、下午、晚上（6 点以后）；英文只有 a.m. 和 p.m.
export const apText = (lang, v) => { const h = Math.floor(v / 60), tm = (((h + 11) % 12) + 1) + ':' + String(v % 60).padStart(2, '0'); return lang === 'en' ? tm + (h < 12 ? ' a.m.' : ' p.m.') : (h < 12 ? '上午 ' : h === 12 ? '中午 ' : h < 18 ? '下午 ' : '晚上 ') + tm; };
// 隔 5 一个的几个选项（几分钟）
const opts5 = (ans, extra = []) => { const set = [ans]; for (const x of [...extra, ...shuffle([ans + 5, ans - 5]), ans + 10, ans - 10, ans + 15, ans + 20]) if (set.length < 3 && x > 0 && x <= 60 && x % 5 === 0 && !set.includes(x)) set.push(x); return shuffle(set); };
// 几个差不多的钟点
const optsNear = (ans, cands) => { const set = [ans]; for (const x of cands.map(t12)) if (set.length < 3 && !set.includes(x)) set.push(x); return shuffle(set); };
// 差几分几点：牌子上写着“差 10 分 8 点”，把钟拨到 7:50
const clkTo = (lvl) => {
  const left = [0, pick([5, 10]), pick([5, 10, 15, 20]), pick([10, 15, 20, 25])][lvl], m = t12(R(1, 12) * 60 - left);
  return { kind: 'clock', type: 'five', to: true, start: t12(m + left - (lvl === 1 ? 30 : 60)), unit: 'time', ans: m, opts: optsNear(m, [m + 60, m + left * 2, m - 60, m + 5]), show: '→' + fmt(m, 'time') + ' (to)' };
};
// 看钟：长针再走几分钟到 12
const toHourQ = (lvl) => { const mm = [0, pick([45, 50, 55]), pick([35, 40, 45, 50]), pick([10, 20, 25, 35, 40])][lvl], m = R(1, 12) * 60 + mm, ans = 60 - mm; return { kind: 'ask', soft: true, prompt: ['toAsk'], scene: { type: 'pic', pic: { t: 'clock', m } }, ans, opts: opts5(ans, [mm, ans + 5]), show: fmt(m, 'time') + '→:00' }; };
// 过了多久：钟从 start 走到 end。dur 是过了多少分钟；hour 是一小时一小时地走。
// mode：dur 牌子上是开车和到站的时间，拨到到站，再说过了多久；end 牌子上是开车的时间和路上要多久，往前拨这么久，再说到站是几点；back 牌子上是到站的时间和路上开了多久，往回拨，再说开车是几点
const SPAN_LINES = [['spanDurSet'], ['spanEndSet'], ['spanBackSet'], ['spanLess'], ['spanMore'], ['spanHelp'], ['spanAskMin'], ['spanAskHr'], ['spanEndAsk'], ['spanBackAsk'], ['seeAns'], ['think']];
const spanS = (mode, by) => (lvl) => {
  const hour = by === 'hour' || (by === 'mix' && Math.random() < 0.4); let start, dur;
  if (hour) { dur = 60 * [0, R(1, 3), R(2, 4), R(3, 6)][lvl]; start = R(1, 12) * 60 + (lvl === 1 ? 0 : pick([0, 30])); }
  else { dur = [0, pick([10, 15, 20]), pick([20, 25, 35, 40]), pick([25, 35, 40, 45, 50])][lvl]; start = R(1, 12) * 60 + (lvl === 3 ? pick([20, 25, 35, 40, 45, 50]) : 5 * R(0, (55 - dur) / 5)); }   // 第三档会走过整点
  const s = t12(start), e = t12(start + dur), n = hour ? dur / 60 : dur, f = (v) => fmt(v, 'time');
  const q = { kind: 'span', mode, hour, start: s, end: e, dur, adds: hour ? [60] : lvl === 1 ? [5] : [30, 5], nums: lvl === 1, blind: lvl === 3, lines: SPAN_LINES, soon: true };
  if (mode === 'dur') return { ...q, ans: n, opts: hour ? options(n, [n + 1, n - 1, n + 2], 1, 12) : opts5(n, [n + 5, n - 5, 60 - n]), show: f(s) + '→' + f(e) };
  const ans = mode === 'end' ? e : s, d = mode === 'end' ? 1 : -1;
  return { ...q, unit: 'time', ans, opts: optsNear(ans, hour ? [ans + 60, ans - 60, ans + 120] : [ans + 5 * d, ans - 5 * d, ans + 10 * d, ans + 60]), show: mode === 'end' ? f(s) + '+' + n : f(e) + '−' + n };
};
const spanBack = (lvl) => spanS(lvl === 1 ? 'end' : 'back', 'min')(lvl);
// 从上午到下午过了几个小时：牌子上的两个时间带着上午、下午
const apPair = (lvl) => { const h = [0, R(2, 3), R(3, 5), R(4, 6)][lvl], a = R(Math.max(7, 13 - h), 11) * 60 + (lvl === 1 ? 0 : pick([0, 30])); return [a, a + h * 60, h]; };
const spanAP = (lvl) => { const [a, b, h] = apPair(lvl); return { kind: 'span', mode: 'dur', hour: true, ap: [a, b], start: t12(a), end: t12(b), dur: h * 60, adds: [60], nums: lvl === 1, blind: lvl === 3, lines: SPAN_LINES, soon: true, ans: h, opts: options(h, [h + 1, h - 1, 12 - h], 1, 12), show: apText(CUR, a) + '→' + apText(CUR, b) }; };
const apHrsQ = (lvl) => { const [a, b, h] = apPair(lvl); return { sayk: ['apHrs'], pic: { t: 'ap2', a, b }, ans: h, opts: options(h, [h + 1, h - 1, 12 - h], 1, 12), show: apText(CUR, a) + '→' + apText(CUR, b) }; };
// 两个钟：左边开车，右边到站，过了多久
const clk2Q = (by) => (lvl) => { const q = spanS('dur', by)(lvl); return { sayk: [q.hour ? 'clk2Hr' : 'clk2Min'], pic: { t: 'clk2', a: q.start, b: q.end }, ans: q.ans, opts: q.opts, show: q.show }; };
// 钟上是现在的时间，牌子上写着再过多久：到时候是几点
const endQ = (lvl) => { const q = spanS('end', lvl === 1 ? 'min' : 'mix')(lvl); return { sayk: ['endAsk'], pic: { t: 'end', m: q.start, d: q.hour ? q.dur / 60 : q.dur, hour: q.hour }, unit: 'time', ans: q.ans, opts: q.opts, show: q.show }; };
const asAsk = (g) => (lvl) => { const { sayk, pic, ...q } = g(lvl); return { kind: 'ask', soft: true, prompt: sayk, scene: { type: 'pic', pic }, ...q }; };
// 一天里的几个时间，从早到晚排。第一档整点和半点；后面有一刻、三刻，第三档五分五分的，还有中午和晚上
const orderAP = (lvl) => {
  const n = lvl === 1 ? 3 : 4, mins = lvl === 1 ? [0, 30] : lvl === 2 ? [0, 15, 30, 45] : [0, 5, 10, 20, 25, 35, 40, 50, 55];
  for (;;) {
    const am = () => R(6, 11) * 60 + pick(mins), pm = () => R(13, 17) * 60 + pick(mins), k = lvl === 1 ? R(1, 2) : 2;
    const nums = [...Array.from({ length: k }, am), ...Array.from({ length: n - k }, pm)];
    if (new Set(nums).size < n) continue;   /* 十二点多和傍晚以后的不出：中文要说“中午”“晚上”，这一课只教上午和下午；英文的 12:00 p.m. 也容易弄混 */
    // 后两档要有一个下午的钟点比上午的小（下午 2:00 比上午 9:00 晚），光看数字会排错
    const c = (v) => t12(v); if (lvl > 1 && !nums.some((p) => p >= 720 && nums.some((a) => a < 720 && c(p) < c(a)))) continue;
    return { kind: 'order', nums: shuffle(nums), unit: 'ap', day: true, big: true, desc: false, show: nums.map((v) => apText(CUR, v)).join(',') };
  }
};

/* ───────── 二年级下册 第 13 章：容量 ─────────
   课本这一章公开的只有每课的标题（比谁装得多、容量的单位），数和题型是自己定的。单位只用升。 */
// 倒水比一比：两三样东西都装满了水，一杯一杯倒出来，看谁倒满的杯子多。caps 是各能倒几杯，cs 是画成什么样子
const VES = ['jug', 'bottle', 'pot', 'vase'];
const POUR_LINES = [['pourSet'], ['pourLSet'], ['pourMost'], ['pourLeast'], ['pourDiff'], ['pourLAsk'], ['seeAns'], ['think']];
const capsOf = (n, lo, hi) => { for (;;) { const c = Array.from({ length: n }, () => R(lo, hi)); if (new Set(c).size === n) return c; } };
// which：0 两样、点装得多的；1 三样、点装得最少的；2 三样、最多最少随便问一个
const pourPick = (which) => (lvl) => {
  const n = which === 0 ? 2 : 3, most = which === 0 ? true : which === 1 ? false : Math.random() < 0.5, caps = capsOf(n, 2, [0, 5, 6, 8][lvl]), want = most ? Math.max(...caps) : Math.min(...caps);
  return { kind: 'pour', mode: most ? 'most' : 'least', caps, cs: shuffle(VES).slice(0, n), key: caps.indexOf(want), lines: POUR_LINES, soon: true, show: (most ? 'max ' : 'min ') + caps.join(',') };
};
// 红的比蓝的多装几杯
// 谁装得多那一站借线段图的时候用的数：几杯和多几杯，都是这一章数得出来的大小
const cupNums = (lvl) => [R(lvl === 1 ? 3 : 6, lvl === 1 ? 9 : 20), R(2, lvl === 1 ? 5 : 9)];
const pourDiff = (lvl) => { const d = [0, R(1, 2), R(2, 3), R(2, 4)][lvl], b = [0, R(2, 3), R(2, 4), R(3, 4)][lvl], a = b + d; return { kind: 'pour', mode: 'diff', caps: [a, b], cs: shuffle(VES).slice(0, 2), ans: d, opts: options(d, [a, b, d + 1], 1, 12), lines: POUR_LINES, soon: true, show: a + '−' + b + ' cups' }; };
// 一桶水一升一升倒进量杯：这个桶能装几升
const pourL = (lvl) => { const n = [0, R(3, 4), R(4, 6), R(6, 8)][lvl]; return { kind: 'pour', mode: 'litre', caps: [n], cs: ['bucket'], ans: n, opts: options(n, [n + 1, n - 1], 1, 12), lines: POUR_LINES, soon: true, show: n + ' L' }; };
// 看图：两样东西的水都倒进了杯子，红的比蓝的多装几杯
const cupsQ = (lvl) => { const q = pourDiff(lvl); return { sayk: ['cupsDiff'], pic: { t: 'cups', a: q.caps[0], b: q.caps[1], cs: q.cs }, ans: q.ans, opts: q.opts, show: q.show }; };
// 水箱：一格 1 升。to 加到牌子上写的那么多；add 本来有一些，再倒进去 d 升，说现在有几升；out 放掉 d 升，说还剩几升
const TANK_LINES = [['tankSet'], ['tankAddSet'], ['tankOutSet'], ['tankLess'], ['tankOver'], ['tankOutLess'], ['tankOutOver'], ['tankHelp'], ['tankAsk'], ['seeAns'], ['think']];
const tankS = (mode) => (lvl) => {
  const max = lvl === 1 ? 10 : 20, adds = lvl === 1 ? [1] : [5, 1]; let from = 0, v, d = 0;
  if (mode === 'to') v = [0, R(3, 9), R(6, 14), R(11, 19)][lvl];
  else if (mode === 'add') { from = [0, R(2, 5), R(4, 9), R(6, 11)][lvl]; d = [0, R(2, 4), R(3, 6), R(5, 8)][lvl]; v = from + d; }
  else { from = [0, R(6, 9), R(9, 15), R(12, 19)][lvl]; d = [0, R(2, 4), R(3, 6), R(5, 8)][lvl]; v = from - d; }
  return { kind: 'tank', mode, max, adds, from, d, v, blind: lvl === 3, ans: v, opts: options(v, mode === 'to' ? [v + 1, v - 1] : [mode === 'add' ? from - d : from + d, v + 1, v - 1].filter((x) => x > 0), 1, max), lines: TANK_LINES, soon: true, show: mode === 'to' ? '→ ' + v + ' L' : from + (mode === 'add' ? '+' : '−') + d + ' L' };
};
// 看图：水箱里有几升水。第三档只隔 5 写一个数，中间的要自己数
/* 图里的水箱小，都用 10 升的：20 升的一格在手机上只有四五个像素，数不清。第三档只在 0、5、10 写数 */
const tankQ = (lvl) => { const max = 10, v = [0, R(2, 9), R(1, 9), pick([3, 4, 6, 7, 8, 9])][lvl]; return { sayk: ['tankRead'], pic: { t: 'tank', max, v, sparse: lvl === 3 }, ans: v, show: '🚰 ' + v + ' L', mk: (k) => optsN(v, [v + 1, v - 1, v + 2, v - 2], k, [0], max) }; };
// 两个桶上挂着牌子：一共几升，红桶比蓝桶多几升
const twoL = (op) => (lvl) => {
  let a, b;
  if (op === '-') { b = [0, R(2, 5), R(4, 9), R(12, 35)][lvl]; a = b + [0, R(1, 4), R(3, 9), R(11, 38)][lvl]; } else { a = [0, R(3, 5), R(6, 9), R(25, 48)][lvl]; b = [0, R(2, 4), R(5, 9), R(12, 45)][lvl]; if (a < b) [a, b] = [b, a]; }
  const ans = op === '-' ? a - b : a + b;
  return { sayk: [op === '-' ? 'twoDiffL' : 'twoSumL'], pic: { t: 'two', u: 'L', a, b }, ans, show: a + ' L' + (op === '-' ? ' − ' : ' + ') + b + ' L', mk: (k) => optsN(ans, [op === '-' ? a + b : a - b, ans + 10, ans - 10].filter((x) => x > 0), k, [a, b], 99) };
};
const twoAsk = (op) => (lvl) => { const { mk, sayk, pic, ...q } = twoL(op)(lvl); return { kind: 'ask', soft: true, prompt: sayk, scene: { type: 'pic', pic }, ...q, opts: mk(3) }; };

/* ───────── 二年级下册 第 14 章：图表 ─────────
   课本这一章公开的只有每课的标题（象形图、条形图），数和题型是自己定的。
   象形图一个笑脸代表 2、5、10 位乘客；条形图一格是 1、2、5、10。四样东西是乘客各自喜欢的。 */
const GR2_ASK = { n: 'gr2N', more: 'gr2More', sum: 'gr2Sum', all: 'gr2All' };
const sumOf = (a) => a.reduce((x, y) => x + y, 0);
// style：pic 象形图，bar 条形图。ask：n 一列是多少，more 多几位，sum 两列一共，all 全部一共，fix 有一列画错了、改对，null 只画不问。
// o.build 先照着左边自己贴（画）出来；o.src 左边摆的是什么：table 一张表，pic 一张象形图；o.per 三档各用哪几种“一格几位”
const gr2 = (style, ask, o = {}) => (lvl) => {
  const build = !!o.build, fix = ask === 'fix', pers = o.per || (style === 'pic' ? [[2], [2, 5], [5, 10]] : [[1, 2], [2, 5], [5, 10]]), per = pick(pers[lvl - 1]);
  const K = build || fix ? (lvl === 3 ? 4 : 3) : lvl === 1 ? 3 : 4; let st;
  do st = Array.from({ length: K }, () => R(1, 5)); while (new Set(st).size < K || (build && sumOf(st) > 13));
  const c = st.map((v) => v * per), q = fix || !ask ? 'n' : ask;   // 只画不问、改错的两种，帮着弄好以后也问一句“这一列是多少”
  const sp = { kind: 'gr2', style, per, st, c, ico: shuffle([0, 1, 2, 3]).slice(0, K), build, fix, only: build && !ask, direct: !build && !fix, src: o.src || (build || fix ? 'table' : null), qk: GR2_ASK[q], soon: true };
  let ans, extra;
  if (q === 'n') {
    const k = R(0, K - 1); sp.hl = [k];
    if (style === 'bar' && lvl === 3 && sp.direct && per % 2 === 0) { sp.half = k; c[k] -= per / 2; }   // 第三档：条画在两格中间，要自己想是多少
    ans = c[k]; extra = [sp.half != null ? ans + per / 2 : st[k], sp.half != null ? ans - per / 2 : ans + per, ans - per, ans + per];
  } else if (q === 'all') { ans = sumOf(c); extra = [sumOf(st), ans + per, ans - per, ans + 2 * per]; }
  else { const [i, j] = shuffle(c.map((_, k) => k)).slice(0, 2); sp.hl = [i, j]; ans = q === 'more' ? Math.abs(c[i] - c[j]) : c[i] + c[j]; extra = q === 'more' ? [Math.abs(st[i] - st[j]), Math.max(c[i], c[j]), Math.min(c[i], c[j]), ans + per] : [st[i] + st[j], Math.abs(c[i] - c[j]), ans + per, ans - per]; }
  sp.ans = ans; sp.opts = optsN(ans, extra.filter((x) => x > 0 && x !== ans), 3, [], 200);
  if (fix) { const k = R(0, K - 1), d = st[k] === 5 ? -1 : st[k] === 1 ? 1 : pick([1, -1]); sp.shown = st.map((v, i) => (i === k ? v + d : v)); sp.badK = k; }
  const key = style === 'pic' ? [['gr2Key', { n: per }]] : [];
  sp.lines = [...(build ? [[style === 'pic' ? 'gr2PicSet' : o.src === 'pic' ? 'gr2FromPic' : 'gr2BarSet', { n: per }], [style === 'pic' ? 'gr2PicNo' : 'gr2BarNo', { n: per }], ['tankHelp']] : fix ? [...key, ['gr2Fix'], ['gr2FixNo'], ['gr2FixPick'], ['tankHelp']] : key), [sp.qk], ['think'], ['isN', { n: ans }]];
  sp.show = (style === 'pic' ? '☺×' : '▮') + per + ' ' + c.join(' ') + (ask ? ' ' + ask : '');
  return sp;
};
// 图表的站借线段图的时候用的数：图上两列的人数，都是一格几位的整倍数
const grNums = (lvl) => { const per = pick([[2], [2, 5], [5, 10]][lvl - 1]), a = R(1, 5); let b; do b = R(1, 5); while (b === a); return [a * per, b * per]; };
// 看图：一张小的条形图，三条。亮起来的一条是多少，亮起来的两条差多少
const gr2Q = (ask) => (lvl) => {
  const per = [0, pick([1, 2]), pick([2, 5]), pick([5, 10])][lvl]; let st; do st = Array.from({ length: 3 }, () => R(1, 4)); while (new Set(st).size < 3);
  const c = st.map((v) => v * per), [i, j] = shuffle([0, 1, 2]).slice(0, 2), ans = ask === 'n' ? c[i] : Math.abs(c[i] - c[j]);
  return { sayk: [GR2_ASK[ask]], pic: { t: 'gr2', c, per, ico: shuffle([0, 1, 2, 3]).slice(0, 3), hl: ask === 'n' ? [i] : [i, j] }, ans, show: '▮' + per + ' ' + c.join(' ') + ' ' + ask, mk: (k) => optsN(ans, (ask === 'n' ? [ans + per, ans - per, st[i], ans + 2 * per] : [Math.max(c[i], c[j]), Math.min(c[i], c[j]), ans + per, Math.abs(st[i] - st[j])]).filter((x) => x > 0 && x !== ans), k, [], 99) };
};

/* ───────── 二年级下册 第 15 章：图形 ─────────
   课本这一章公开的只有每课的标题（直边和弯边、多边形、半圆和四分之一圆、规律、立体图形）。图形和题型是自己定的。 */
const SIDE_SET = { st: 'sidesSt', all: 'sidesAll', co: 'sidesCo' }, SIDE_ASK = { st: 'shStAsk', all: 'shAllAsk', co: 'shCoAsk' };
// 点一点每一条直的边（每一条边、每一个角），点完了再说有几条
const sidesS = (mode) => (lvl) => {
  const pool = mode === 'st' ? [[], ['semi', 'quart', 'tri', 'sq'], ['semi', 'quart', 'arch', 'pac', 'rect', 'trap'], ['arch', 'pac', 'quart', 'house', 'lsh', 'quad']][lvl] : [[], ['tri', 'sq', 'rect', 'rtri'], ['para', 'trap', 'pent', 'house', 'quad', 'rhom'], ['hex', 'lsh', 'house', 'pent', 'quad', 'ttri']][lvl];
  const sh = pick(pool), ans = mode === 'st' ? stOf(sh) : mode === 'co' ? SH2[sh].vs.length : SH2[sh].e.length;
  return { kind: 'sides', mode, sh, ci: R(0, 4), nolab: lvl === 3, ans, opts: options(ans, [ans + 1, ans - 1, ans + 2], 0, 9), lines: [[SIDE_SET[mode]], ['sidesCv'], ['sidesHelp'], [SIDE_ASK[mode]], ['think'], ['isN', { n: ans }]], soon: true, show: sh + ' ' + mode };
};
// 看图：一个图形，有几条直的边（几条边、几个角）
const shQ = (mode) => (lvl) => {
  const pool = mode === 'st' ? [[], ['circle', 'semi', 'quart', 'tri', 'sq'], ['circle', 'oval', 'semi', 'quart', 'arch', 'pac', 'tri', 'pent'], [...CURVY, 'hex', 'quad']][lvl] : [[], ['tri', 'sq', 'rect', 'rtri'], POLY, POLY][lvl];
  const sh = pick(pool), ans = mode === 'st' ? stOf(sh) : SH2[sh].e.length;
  return { sayk: [SIDE_ASK[mode]], pic: { t: 'sh', sh, ci: R(0, 4), rot: lvl > 1 && mode !== 'st' ? pick([0, 90, 180, 270]) : 0 }, ans, show: sh + ' ' + mode, mk: (k) => optsN(ans, [ans + 1, ans - 1, ans + 2, ans + 3], k, [], 9) };
};
// 把对的都点出来：rule 是要找的那一种
const SHP_OK = { straight: (k) => !cvOf(k), curved: (k) => cvOf(k) > 0, tri: (k) => nameOf(k) === 'tri', quad: (k) => nameOf(k) === 'quad', pent: (k) => nameOf(k) === 'pent', hex: (k) => nameOf(k) === 'hex', semi: (k) => k === 'semi', quart: (k) => k === 'quart' };
const SHP_NO = { semi: ['circle', 'quart', 'oval', 'arch', 'moon', 'pac', 'tri'], quart: ['semi', 'pac', 'circle', 'rtri', 'oval', 'tri', 'sq'], tri: ['sq', 'rect', 'para', 'trap', 'quad', 'pent', 'house', 'hex', 'semi', 'rhom'], quad: ['tri', 'rtri', 'ttri', 'pent', 'house', 'hex', 'lsh', 'circle', 'semi'], pent: ['tri', 'sq', 'rect', 'trap', 'hex', 'lsh', 'quad', 'rhom', 'oval'], hex: ['tri', 'sq', 'pent', 'house', 'quad', 'para', 'rhom', 'circle'] };
const SHP_KEY = { straight: 'shpStraight', curved: 'shpCurved', tri: 'shpTri', quad: 'shpQuad', pent: 'shpPent', hex: 'shpHex', semi: 'shpSemi', quart: 'shpQuart' };
export const shpNo = (rule, it) => (FLAT_BAD[rule] ? FLAT_BAD[rule] : rule === 'straight' ? 'shpNoSt' : rule === 'curved' ? 'shpNoCv' : rule === 'semi' ? 'shpNoSemi' : rule === 'quart' ? 'shpNoQuart' : cvOf(it.sh) ? 'shpNoSt' : 'shpCount');
const shpS = (rule) => (lvl) => {
  const rl = Array.isArray(rule) ? pick(rule) : rule, n = lvl === 1 ? 6 : 8, ok = SHP_OK[rl], all = [...POLY, ...CURVY];
  const yes = shuffle(all.filter(ok)), no = shuffle(SHP_NO[rl] || all.filter((k) => !ok(k))), ny = R(2, lvl === 1 ? 3 : 4), rots = shuffle([0, 90, 180, 270]), turn = lvl === 3 ? [0, 45, 90, 135, 180, 270] : [0, 90, 180, 270];
  const items = shuffle([...Array.from({ length: ny }, (_, i) => ({ sh: yes[i % yes.length], ok: true, rot: ny > yes.length ? rots[i % 4] : lvl === 1 ? 0 : pick(turn) })), ...no.slice(0, n - ny).map((sh) => ({ sh, ok: false, rot: lvl === 1 ? 0 : pick(turn) }))]).map((it) => ({ ...it, ci: R(0, 4), z: lvl === 3 ? pick([0.82, 1, 1.12]) : 1 }));
  return { kind: 'shp', rule: rl, pk: SHP_KEY[rl], items, lines: [[SHP_KEY[rl]], ['shpNoSt'], ['shpNoCv'], ['shpCount'], ['shpNoSemi'], ['shpNoQuart'], ['shpSee']].filter(([k]) => k === SHP_KEY[rl] || k === 'shpSee' || items.some((it) => !it.ok && shpNo(rl, it) === k)), soon: true, show: rl + ' ' + items.map((it) => it.sh).join(',') };
};
// 看图数一数：这一排里有几个半圆（四分之一圆）
const shCount = (lvl) => {
  const want = pick(['semi', 'quart']), n = [0, R(1, 2), R(2, 3), R(2, 4)][lvl], tot = 6, no = shuffle(SHP_NO[want]).slice(0, tot - n), rots = [0, 90, 180, 270];
  const items = shuffle([...Array.from({ length: n }, (_, i) => ({ sh: want, rot: rots[(i + R(0, 3)) % 4] })), ...no.map((sh) => ({ sh, rot: lvl === 1 ? 0 : pick(rots) }))]).map((it) => ({ ...it, ci: R(0, 4) }));
  return { sayk: [want === 'semi' ? 'shCountSemi' : 'shCountQuart'], pic: { t: 'shs', items }, ans: n, show: want + '×' + n, mk: (k) => optsN(n, [n + 1, n - 1, n + 2, n + 3], k, [], 6) };
};
// 几个半圆（四分之一圆）拼成一个圆
const joinC = (n) => () => { const ask = n === 2 ? 'joinSemi' : 'joinQuart'; return { kind: 'join', shape: 'circle', cut: n === 2 ? pick(['V0', 'H0']) : 'X', ask, ans: n, opts: [2, 3, 4], show: (n === 2 ? '◗' : '◔') + '×' + n, lines: [[ask], ['think'], ['isN', { n }]] }; };
// 接着摆：一排图形照着一个规律排。by：shape 形状在换，color 颜色在换，size 大小在换，turn 一个图形在转，both 形状和颜色一起换。
// mode：fill 后面空着（holes 个），从下面的牌子里一个一个摆上去；spot 有一个摆错了，点出来
const elKey = (e) => [e.sh, e.ci, e.z || 1, e.rot || 0].join('|');
// 一排东西只动一个，能不能变成几个一组一直重复：返回动哪一个都行的那些位置
export const fixable = (keys) => {
  const out = [];
  for (let i = 0; i < keys.length; i++) for (let p = 1; p <= 4 && p * 2 <= keys.length; p++) {
    // 按 p 个一组来看，除了第 i 个，别的都要和同一组位置上的对得上
    let good = true; for (let a = 0; a < keys.length && good; a++) for (let b = a + p; b < keys.length; b += p) if (a !== i && b !== i && keys[a] !== keys[b]) { good = false; break; }
    const same = []; for (let b = i % p; b < keys.length; b += p) if (b !== i) same.push(keys[b]);
    if (good && same.length && same.every((x) => x === same[0]) && same[0] !== keys[i] && !out.includes(i)) out.push(i);
  }
  return out;
};
const nxtS = (mode, by, holes = 3) => (lvl) => {
  const shs = shuffle(['circle', 'sq', 'tri', 'hex', 'semi', 'rhom', 'pent']), cs = shuffle([0, 1, 2, 3, 4]), three = lvl > 1 && by !== 'size' && Math.random() < 0.5;
  let els, unit;
  if (by === 'turn') { const sh = pick(['rtri', 'semi', 'quart', 'house']); els = [0, 90, 180, 270].map((rot) => ({ sh, ci: cs[0], rot })); unit = [0, 1, 2, 3]; }
  else {
    els = (three ? [0, 1, 2] : [0, 1]).map((i) => (by === 'shape' ? { sh: shs[i], ci: cs[0] } : by === 'color' ? { sh: shs[0], ci: cs[i] } : by === 'size' ? { sh: shs[0], ci: cs[0], z: i ? 0.5 : 1 } : { sh: shs[i], ci: cs[i] }));
    unit = three ? [0, 1, 2] : lvl === 1 ? [0, 1] : pick([[0, 0, 1], [0, 1, 1], [0, 1]]);
  }
  const L = unit.length, base = { kind: 'nxt', mode, els, soon: true };
  if (mode === 'spot') {
    for (;;) {
      const N = Math.min(9, 2 * L + R(2, 3)), seq = Array.from({ length: N }, (_, i) => unit[i % L]), w = R(1, N - 1);
      // 摆错的那一个：第一档换成一个别处没有的，后两档换成这一排里另外的一种
      const other = by === 'turn' || lvl > 1 ? pick(els.map((_, i) => i).filter((i) => i !== seq[w])) : els.length;
      const all = lvl > 1 || by === 'turn' ? els : [...els, by === 'color' ? { sh: shs[0], ci: cs[3] } : by === 'size' ? { sh: shs[1], ci: cs[0], z: 1 } : { sh: shs[4], ci: by === 'both' ? cs[3] : cs[0] }];
      const row = seq.map((v, i) => (i === w ? other : v)), bad = fixable(row.map((v) => elKey(all[v])));
      if (bad.length === 1 && bad[0] === w) return { ...base, els: all, row, wrong: w, fixv: seq[w], lines: [['nxtSpot'], ['nxtSpotNo'], ['figSee']], show: by + ' spot ' + row.join('') };
    }
  }
  const shown = by === 'turn' ? R(5, 7) : Math.max(2 * L, 5), n = by === 'turn' ? 1 : holes, row = Array.from({ length: shown + n }, (_, i) => unit[i % L]);
  // 下面的牌子：这一排里有的几种，不够三张再添一张别的
  let all = els, bank = els.map((_, i) => i);
  if (by === 'turn') bank = shuffle([row[shown], ...shuffle([0, 1, 2, 3].filter((i) => i !== row[shown])).slice(0, 2)]);
  else { if (els.length < 3) { all = [...els, by === 'color' ? { sh: shs[0], ci: cs[3] } : by === 'size' ? { sh: shs[1], ci: cs[0], z: 1 } : { sh: shs[4], ci: by === 'both' ? cs[3] : cs[0] }]; bank = [0, 1, 2]; } bank = shuffle(bank); }
  return { ...base, els: all, row, shown, bank, lines: [[n === 1 ? 'nxtOne' : 'nxtFill'], ['nxtNo'], ['figSee']], show: by + ' ' + row.slice(0, shown).join('') + '→' + row.slice(shown).join('') };
};
// 立体图形。把对的都点出来：roll 能滚的，flat 每一面都是平的，like 形状和某一种一样的东西
const objsOf = (b) => Object.keys(OBJ).filter((k) => OBJ[k] === b);
const solS = (rule) => (lvl) => {
  const rl = Array.isArray(rule) ? pick(rule) : rule;
  if (rl === 'like') {
    const v = R(0, 4), yes = [...objsOf(v), ...(lvl > 1 && Math.random() < 0.5 ? [v] : [])].slice(0, lvl === 1 ? 2 : 3);
    // 问长方体的时候不放正方体的东西：正方体也算一种长方体，孩子点了不能算错
    const no = shuffle([0, 1, 2, 3, 4, 5].filter((b) => b !== v && !(v === 1 && b === 0))).slice(0, lvl === 1 ? 3 : 4).map((b) => (lvl > 1 && Math.random() < 0.4 ? b : pick(objsOf(b))));
    const items = shuffle([...yes.map((so) => ({ so, ok: true })), ...no.map((so) => ({ so, ok: false }))]).map((it) => ({ ...it, ci: R(0, 4) }));
    return { kind: 'shp', rule: 'like', pk: 'soLike' + v, v, items, lines: [['soLike' + v], ['soLikeNo' + v], ['shpSee']], soon: true, show: 'like ' + SOLIDS[v] };
  }
  let items = shuffle([0, 1, 2, 3, 4, 5].map((b) => (lvl === 1 || Math.random() < 0.4 ? b : pick(objsOf(b))))); if (Math.random() < 0.5) items = items.slice(1);
  if (rl === 'roll' ? !items.some((so) => ROLLS.includes(baseOf(so))) : !items.some((so) => !ROLLS.includes(baseOf(so)))) items.push(rl === 'roll' ? 4 : 0);
  items = items.map((so) => ({ so, ci: R(0, 4), ok: ROLLS.includes(baseOf(so)) === (rl === 'roll') }));
  return { kind: 'shp', rule: rl, pk: rl === 'roll' ? 'soRoll' : 'soFlat', items, lines: [[rl === 'roll' ? 'soRoll' : 'soFlat'], [rl === 'roll' ? 'soRollNo' : 'soFlatNo'], ['shpSee']], soon: true, show: rl + ' ' + items.map((it) => it.so).join(',') };
};
// 这是什么形状：obj 为真时画的是一样东西（骰子、罐头），不然就是图形自己
const soName = (obj) => (lvl) => {
  const v = R(0, 4), it = obj ? pick(objsOf(v)) : v;
  // 正方体那一题不给“长方体”当选项
  return { kind: 'ask', soft: true, unit: 'so', prompt: [obj ? 'soObj' : 'soWhat'], scene: { type: 'pic', pic: { t: 'so', it, ci: R(0, 4) } }, ans: v, opts: shuffle([v, ...shuffle([0, 1, 2, 3, 4].filter((x) => x !== v && !(v === 0 && x === 1))).slice(0, 2)]), lines: [['soIs' + v]], show: '◆ ' + it };
};
// 看图数一数：这一排东西里有几个是圆柱（正方体……）的形状
const soCount = (lvl) => {
  const v = R(0, 4), n = [0, R(1, 2), R(2, 3), R(2, 4)][lvl], tot = lvl === 1 ? 5 : 6, mine = [v, ...objsOf(v)], others = [0, 1, 2, 3, 4, 5].filter((b) => b !== v && !(v + b === 1));
  const items = shuffle([...Array.from({ length: n }, (_, i) => (lvl === 1 ? v : mine[(i + R(0, 2)) % mine.length])), ...Array.from({ length: tot - n }, () => { const b = pick(others); return lvl === 1 ? b : pick([b, ...objsOf(b)]); })]).map((so) => ({ so, ci: R(0, 4) }));
  return { sayk: ['soCount' + v], pic: { t: 'sos', items }, ans: n, show: SOLIDS[v] + '×' + n, mk: (k) => optsN(n, [n + 1, n - 1, n + 2, n + 3], k, [], 6) };
};

export const V1_IDS = [[12, 5], [13, 8], [14, 4], [15, 3], [16, 5], [17, 10], [18, 4], [19, 5]].flatMap(([c, n]) => Array.from({ length: n }, (_, k) => `1B${c}-${k + 1}`));
export const BOOKS = [1, 10, 20, 27];   // 每一册的第一段是第几段：一年级上册从第 1 段起，一年级下册从第 10 段起，二年级上册从第 20 段起，二年级下册从第 27 段起
export const partNo = (unit) => unit - BOOKS[bookOf(unit)] + 1;   // 这一册里的第几段
export const bookOf = (unit) => { let k = 0; BOOKS.forEach((first, i) => { if (unit >= first) k = i; }); return k; };
/* ───────── 一年级上册 第 1 到 4 章：10 以内的数、数的分与合、加法、减法 ─────────
   出版社公开的是这一册每课的标题，和第 5、6、7 章的十页样章。这四章的题型是自己定的，数都在 10 以内。
   这一册排在最前面：数乘客、上车、下车这几种玩法，孩子是在这里第一次见到的。 */
const N10 = (lvl) => [0, R(1, 5), R(4, 8), R(6, 10)][lvl];
const opts10 = (ans, extra = [], n = 3, skip = []) => { const set = [ans]; for (const x of [...extra, ...shuffle([ans + 1, ans - 1]), ans + 2, ans - 2, ans + 3, ans - 3, ...shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10])]) if (set.length < n && x >= 0 && x <= 10 && !set.includes(x) && !skip.includes(x)) set.push(x); return shuffle(set); };
// 数一数：一位一位点上车，再说车上有几位
const cnt10 = (lvl) => { const n = N10(lvl); return { kind: 'count', n, loose: true, tiny: true, badge: false, labels: false, ans: n, opts: opts10(n), show: String(n) }; };
// 看一眼车上有几位。zero：常常一位也没有
const see10 = (zero) => (lvl) => { const n = zero ? pick([0, 0, R(1, 3)]) : N10(lvl); return { kind: 'ask', tiny: true, scene: { type: 'train', n }, prompt: ['countAsk'], ans: n, opts: opts10(n), show: String(n) }; };
// 这节车厢有 10 个座位，还空着几个
const seat10 = (lvl) => { const n = [0, R(6, 9), R(3, 8), R(1, 6)][lvl]; return { kind: 'ask', soft: true, scene: { type: 'train', n }, prompt: ['seatAsk'], ans: 10 - n, opts: opts10(10 - n, [n]), show: n + ' + ? = 10' }; };
// 修铁轨：0 到 10 里连着的五个数，缺一个。第三档有时候倒着数
const fix10 = (zero) => (lvl) => {
  const up = lvl < 3 || Math.random() < 0.4, s = zero ? 0 : R(lvl === 1 ? 1 : 0, 6), seq = Array.from({ length: 5 }, (_, i) => (up ? s + i : s + 4 - i));
  const gap = zero && Math.random() < 0.5 ? seq.indexOf(0) : lvl === 1 ? R(1, 3) : R(0, 4), ans = seq[gap];
  return { kind: 'fix', seq, gap, ans, opts: opts10(ans, [], 3, seq.filter((v) => v !== ans)), show: seq.map((v, k) => (k === gap ? '?' : v)).join(' ') };
};
const some10 = (k, zero) => { const a = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, zero ? k - 1 : k); return shuffle(zero ? [0, ...a] : a); };
// 排大小：第一档三个数，后面四个
const order10 = (zero) => (lvl) => { const nums = some10(lvl === 1 ? 3 : 4, zero); return { kind: 'order', nums, desc: lvl === 3 && Math.random() < 0.5, show: nums.join(',') }; };
// 哪列车上的乘客多（少）。第一档差得多，第二档只差一两位，第三档车盖起来只看数
const cmp10 = (zero) => (lvl) => {
  let x, y; do { x = zero ? 0 : R(1, 10); y = R(zero ? 1 : 0, 10); } while (x === y || (!zero && (lvl === 1 ? Math.abs(x - y) < 3 : lvl === 2 ? Math.abs(x - y) > 2 : false)));
  if (Math.random() < 0.5) [x, y] = [y, x];
  return { kind: 'compare', tiny: true, x, y, ask: lvl === 1 && !zero ? 'more' : pick(['more', 'less']), hidden: lvl === 3, show: x + ' ? ' + y };
};
// 点星星：找到这个数；第二档起问比它多 1、少 1 的数
const find10 = (lvl) => {
  if (lvl === 1) { const n = R(0, 10); return fish({ sayk: ['findN', { n }], card: null, ans: n, show: String(n), opts: opts10(n, [], 4) }); }
  const up = Math.random() < 0.5, n = up ? R(0, 9) : R(1, 10), ans = up ? n + 1 : n - 1;
  return fish({ sayk: [up ? 'more1' : 'less1', { n }], card: null, ans, show: n + (up ? '+1' : '−1'), opts: opts10(ans, [n, up ? n - 1 : n + 1], 4) });
};
const big10 = (lvl) => { const nums = some10(4, lvl === 3), most = lvl === 1 || Math.random() < 0.5; return fish({ sayk: [most ? 'fishMost' : 'fishLeast'], card: null, ans: most ? Math.max(...nums) : Math.min(...nums), opts: nums, show: nums.join(',') }); };
// 0 到 10 的线路上一站一站往前开
const hop10 = (lvl) => { const b = [0, R(3, 6), R(5, 9), R(7, 10)][lvl], a = b - [0, R(2, 3), R(2, 5), R(3, 6)][lvl]; return { kind: 'hop', a, b, fuel: null, tensOnly: false, onesOnly: true, max: 10, show: a + '→' + b }; };
// 开到 10 号站，到了再问一共开了几站（凑成十）
const hopTen = (lvl) => { const a = [0, R(6, 8), R(3, 7), R(1, 5)][lvl], ans = 10 - a; return { kind: 'hop', a, b: 10, far: true, max: 10, onesOnly: true, fuel: null, tensOnly: false, ans, soon: true, opts: opts10(ans, [a]), show: `${a} + ? = 10`, lines: [['hop', { a, b: 10 }], ['hopFarAsk'], ['hopOver'], ['think'], ['isN', { n: ans }]] }; };

/* 数的分与合：n 位乘客分坐红车和蓝车。牌子上写着红车坐几位，孩子点一位乘客，从头到这一位坐红车，后面的坐蓝车；分好了再说蓝车坐几位。
   第一档两节车上坐了几位一直写着；第二、三档不写，自己数。 */
const partsS = (ns) => (lvl) => {
  const n = Array.isArray(ns) ? pick(ns) : ns, a = R(1, n - 1), ans = n - a;
  return { kind: 'parts', tiny: true, n, a, live: lvl === 1, ans, opts: opts10(ans, [a]), show: `${n} → ${a} , ?`, soon: true, lines: [['partsTell', { n }], ['partsSet', { a }], ['partsTap'], ['partsNo', { a }], ['adjHelp'], ['partsAsk'], ['think'], ['isN', { n: ans }]] };
};
// 凑成 n：几对数，两个两个凑。凑成十的用原来的 pairQ
const pairN = (ns) => (lvl) => {
  const sum = Array.isArray(ns) ? pick(ns) : ns, firsts = shuffle(Array.from({ length: Math.floor(sum / 2) }, (_, i) => i + 1)).slice(0, lvl === 1 ? 3 : 4);
  return { kind: 'pair', nums: shuffle(firsts.flatMap((a) => [a, sum - a])), sum, show: '→' + sum + ' ' + firsts.join(',') };
};
// 点星星：3 和几凑成 7
const bondQ = (ns) => (lvl) => { const n = Array.isArray(ns) ? pick(ns) : ns, a = R(1, n - 1), ans = n - a; return fish({ sayk: ['bondN', { a, n }], card: null, ans, show: `${a} , ? → ${n}`, opts: opts10(ans, [a, n], 4) }); };

// 合起来：两队乘客都上车，一共几位
const sum10 = (lvl, zero) => { const hi = [0, 5, 8, 10][lvl], a = R(zero ? 0 : 1, hi - 1), b = R(zero && a ? 0 : 1, hi - a); return zero && a && b && Math.random() < 0.7 ? (Math.random() < 0.5 ? { a: 0, b: a } : { a, b: 0 }) : { a, b }; };
const tog2 = (lvl) => { const { a, b } = sum10(lvl); return { kind: 'three', tiny: true, g: [a, b], ans: a + b, opts: opts10(a + b, [a, b]), show: a + '+' + b }; };
// 又上来几位
const brd10 = (lvl) => { const { a, b } = sum10(lvl); return { kind: 'board', tiny: true, a, b, twins: false, fillAsk: false, ans: a + b, opts: opts10(a + b, [a, b]), show: a + '+' + b }; };
// 下车。all：有时候全下车
const diff10 = (lvl, zero) => { const a = [0, R(2, 5), R(4, 8), R(6, 10)][lvl], b = zero ? pick([0, a, a, R(1, a)]) : R(1, a - 1); return { a, b }; };
const off10 = (all) => (lvl) => { const a = [0, R(2, 5), R(4, 8), R(6, 10)][lvl], b = all && a < 10 && Math.random() < 0.5 ? a : R(1, a - 1); return { kind: 'alight', tiny: true, a, b, ans: a - b, opts: opts10(a - b, [b]), show: a + '−' + b }; };
// 算式卡：车上坐着 a 位，牌子上写 a + b = ?。zero：加 0、减 0、减光
const fact10 = (op, zero) => (lvl) => { const o = op === 'mix' ? pick(['+', '-']) : op, { a, b } = o === '+' ? sum10(lvl, zero) : diff10(lvl, zero), ans = o === '+' ? a + b : a - b; return { kind: 'fact', tiny: true, a, b, op: o, tip: false, ans, opts: opts10(ans, o === '+' ? [Math.abs(a - b)] : [a + b > 10 ? b : a + b]), show: a + (o === '+' ? '+' : '−') + b }; };
// 接着数、往回数：在 a 号站，往前（往回）开 k 站，到几号站
const hopK = (op) => (lvl) => { const k = [0, R(1, 2), R(2, 3), R(2, 4)][lvl], a = op === '+' ? R(lvl === 1 ? 2 : 3, 10 - k) : R(k + 1, 10), b = op === '+' ? a + k : a - k; return { kind: 'hop', a, b, k, steps: true, op, fuel: null, tensOnly: false, onesOnly: true, max: 10, ans: b, show: a + (op === '+' ? '+' : '−') + k, soon: true, lines: [[op === '+' ? 'hopFwd' : 'hopBack', { a, k }], ['hopStepsNo']] }; };
// 检票：车要开到 n 号站，票上算出来是 n 的乘客才上车
const ticket10 = (mode) => (lvl) => {
  for (;;) {
    const n = [0, R(3, 5), R(4, 8), R(5, 10)][lvl], good = [], bad = [], seen = new Set(), add = (list, a, b, op) => { const label = `${a} ${SIGN(op)} ${b}`; if (a >= 0 && b >= 0 && a <= 10 && !seen.has(label)) { seen.add(label); list.push({ label, ok: list === good }); } };
    for (const b of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
      const plus = mode === '+' || (mode === 'mix' && b % 2 === 0);
      if (plus ? b < n : n + b <= 10) { if (good.length < 3) add(good, plus ? n - b : n + b, b, plus ? '+' : '-'); }
      const d = pick([1, -1]), x = plus ? n - b + d : n + b + d;
      if (x >= 1 && x <= 10 && (plus ? x + b : x - b) !== n && (plus ? x + b <= 10 : x - b >= 0)) add(bad, x, b, plus ? '+' : '-');
    }
    const ng = Math.min(good.length, lvl === 1 ? 2 : R(2, 3)), total = lvl === 1 ? 4 : 5;
    if (ng < 2 || bad.length < total - ng) continue;
    return { kind: 'ticket', n, tix: shuffle([...good.slice(0, ng), ...bad.slice(0, total - ng)]), show: '→' + n };
  }
};
// 牌子上的算式（选隧道、点星星用）。miss：少一个数
const calc10 = (op, zero) => (lvl) => { const o = op === 'mix' ? pick(['+', '-']) : op, { a, b } = o === '+' ? sum10(lvl, zero) : diff10(lvl, zero), ans = o === '+' ? a + b : a - b, card = `${a} ${SIGN(o)} ${b}`; return { sayk: ['calc'], card, ans, show: card, hi: 10, mk: (k) => opts10(ans, [o === '+' ? Math.abs(a - b) : a + b], k) }; };
const miss10 = (op) => (lvl) => { const o = op === 'mix' ? pick(['+', '-']) : op; let a, b; do ({ a, b } = o === '+' ? sum10(lvl) : diff10(lvl)); while (o === '-' && a - b === b); const res = o === '+' ? a + b : a - b, card = `${a} ${SIGN(o)} ? = ${res}`; return { sayk: ['missAsk'], card, ans: b, show: card, hi: 10, mk: (k) => opts10(b, [res, a], k) }; };
const tun10 = (g) => (lvl) => { const { mk, ...q } = g(lvl); return tunnel({ ...q, opts: mk(3) }); };
const fish10 = (g) => (lvl) => { const { mk, ...q } = g(lvl); return fish({ ...q, opts: mk(4) }); };
const fp10 = (g) => (lvl) => { const { mk, ...q } = g(lvl); return lvl >= 3 ? pad(q) : fish({ ...q, opts: mk(4) }); };
// 一张图能写出哪几道算式：两部分合起来不超过 10
const fam10 = (lvl) => {
  let a, b; do { a = R(1, 8); b = R(1, [0, 6, 8, 10][lvl] - a > 0 ? Math.min(9, [0, 6, 8, 10][lvl] - a) : 1); } while (a === b || a + b > 10);
  const w = a + b, good = shuffle([`${a} + ${b} = ${w}`, `${b} + ${a} = ${w}`, `${w} − ${a} = ${b}`, `${w} − ${b} = ${a}`]).slice(0, 3), bad = shuffle([`${w} + ${a} = ${b}`, `${a} − ${b} = ${w}`, `${w} − ${a} = ${a}`, `${b} + ${w} = ${a}`]).slice(0, lvl === 1 ? 1 : 2);
  return { kind: 'fam', pic: { t: 'pw', a, b, w }, nums: [a, b, w], tix: shuffle([...good.map((label) => ({ label, ok: true })), ...bad.map((label) => ({ label, ok: false }))]), soon: true, show: `${a} , ${b} , ${w}`, lines: FAM_LINES };
};
// 小故事：红队蓝队、上车下车，数都在 10 以内。先选用加法还是减法，再算
const story10 = (lvl) => {
  let a, b; do { a = R(1, 8); b = R(1, 9); } while (a === b || a + b > 10);
  const kind = pick(STORY_KINDS.pw[lvl - 1]), q = STORY[kind](a, b), ans = q.op === '+' ? q.x + q.y : q.x - q.y;   // 这一册还没学过挑线段图：图一直摆着，第三档才收起来
  return { kind: 'bar', ...q, tale: kind, ans, models: null, good: -1, blind: lvl >= 3, soon: true, show: `${q.x} ${SIGN(q.op)} ${q.y}`, opts: opts10(ans, [q.op === '+' ? Math.abs(q.x - q.y) : q.x + q.y > 10 ? q.y : q.x + q.y]), lines: [...q.story, ...STORY_LINES] };
};

/* ───────── 一年级上册 第 5 到 9 章：20 以内的数，20 以内的加法和减法，图形，第几个 ─────────
   出版社公开的是每课的标题，和第 5、6、7 章的十页样章：11 到 20 写成“10 和几”；9 + 4 把 4 拆成 1 和 3，先凑成十；
   12 − 7 先从 10 里减 7，再加上 2；12 − 5 也可以先减 2 到 10，再减 3。题是自己出的。 */
const N20 = (lvl) => [0, R(11, 14), R(12, 18), R(15, 20)][lvl];
const o20 = (ans, extra = [], n = 3, skip = []) => optsN(ans, [...extra, ...shuffle([ans + 1, ans - 1, ans + 2, ans - 2])], n, skip, 20);
// 十位一组、一位一位上车，数到 20
const cnt20 = (lvl, scaf) => { const n = N20(lvl); return { kind: 'count', n, badge: lvl === 1 || !!scaf, labels: !!scaf, ans: n, opts: o20(n), show: String(n) }; };
// 照牌子上的数安排乘客：一节车厢十位，再加几位
const bld20 = (lvl) => { const n = N20(lvl); return { kind: 'build', n, show: String(n) }; };
const fix20 = (lvl) => { const up = lvl < 3 || Math.random() < 0.4, s = R(lvl === 1 ? 9 : 7, 16), seq = Array.from({ length: 5 }, (_, i) => (up ? s + i : s + 4 - i)), gap = lvl === 1 ? R(1, 3) : R(0, 4), ans = seq[gap]; return { kind: 'fix', seq, gap, ans, opts: o20(ans, [ans + 10 <= 20 ? ans + 10 : ans - 10], 3, seq.filter((v) => v !== ans)), show: seq.map((v, k) => (k === gap ? '?' : v)).join(' ') }; };
const some20 = (k) => shuffle([8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]).slice(0, k);
const order20 = (lvl) => { const nums = some20(lvl === 1 ? 3 : 4); return { kind: 'order', nums, desc: lvl === 3 && Math.random() < 0.5, show: nums.join(',') }; };
const cmp20 = (lvl) => { let x, y; do { x = R(9, 20); y = R(9, 20); } while (x === y || (lvl === 1 ? Math.abs(x - y) < 3 : lvl === 2 ? Math.abs(x - y) > 2 : false)); return { kind: 'compare', x, y, ask: lvl === 1 ? 'more' : pick(['more', 'less']), hidden: lvl === 3, show: x + ' ? ' + y }; };
const find20 = (lvl) => {
  if (lvl === 1) { const n = R(11, 20); return fish({ sayk: ['findN', { n }], card: null, ans: n, show: String(n), opts: o20(n, [n - 10], 4) }); }
  const up = Math.random() < 0.5, n = up ? R(10, 19) : R(11, 20), ans = up ? n + 1 : n - 1;
  return fish({ sayk: [up ? 'more1' : 'less1', { n }], card: null, ans, show: n + (up ? '+1' : '−1'), opts: o20(ans, [n, up ? n - 1 : n + 1], 4) });
};
const big20 = (lvl) => { const nums = some20(4), most = lvl === 1 || Math.random() < 0.5; return fish({ sayk: [most ? 'fishMost' : 'fishLeast'], card: null, ans: most ? Math.max(...nums) : Math.min(...nums), opts: nums, show: nums.join(',') }); };
// 0 到 20 的线路上一站一站往前开
const hop20 = (lvl) => { const b = [0, R(11, 14), R(12, 18), R(15, 20)][lvl], a = b - [0, R(2, 3), R(3, 5), R(4, 6)][lvl]; return { kind: 'hop', a, b, fuel: null, tensOnly: false, onesOnly: true, max: 20, show: a + '→' + b }; };
// 十和几：10 + 4、4 + 10、14 − 4、14 − 10
const tenAnd = (lvl) => { const k = R(1, 9), [a, b, op] = pick(lvl === 1 ? [[10, k, '+'], [10 + k, k, '-']] : [[10, k, '+'], [k, 10, '+'], [10 + k, k, '-'], [10 + k, 10, '-']]), ans = op === '+' ? a + b : a - b; return { kind: 'fact', a, b, op, tip: false, ans, opts: o20(ans, [op === '+' ? k : 10 + k]), show: a + (op === '+' ? '+' : '−') + b }; };
// 不用凑十的加和减：12 + 3、17 − 4
const plain20 = (op) => { if (op === '+') { const a = R(11, 17), b = R(1, Math.min(6, 19 - a)); return { a, b }; } const a = R(13, 19), b = R(1, Math.min(6, a - 11)); return { a, b }; };
const brd20 = (lvl) => { const { a, b } = plain20('+'); return { kind: 'board', a, b, twins: false, fillAsk: false, ans: a + b, opts: o20(a + b, [a + b - 10]), show: a + '+' + b }; };
const off20 = (lvl) => { const { a, b } = plain20('-'); return { kind: 'alight', a, b, ans: a - b, opts: o20(a - b, [a - b - 10]), show: a + '−' + b }; };
const factP20 = (op) => (lvl) => { const o = op === 'mix' ? pick(['+', '-']) : op, { a, b } = plain20(o), ans = o === '+' ? a + b : a - b; return { kind: 'fact', a, b, op: o, tip: false, ans, opts: o20(ans, [o === '+' ? ans - 10 : a + b <= 20 ? a + b : ans + 1]), show: a + (o === '+' ? '+' : '−') + b }; };
const calcP20 = (op) => (lvl) => { const o = op === 'mix' ? pick(['+', '-']) : op, { a, b } = plain20(o), ans = o === '+' ? a + b : a - b, card = `${a} ${SIGN(o)} ${b}`; return { sayk: ['calc'], card, ans, show: card, hi: 20, mk: (k) => o20(ans, [o === '+' ? ans - 10 : ans + 10 <= 20 ? ans + 10 : ans - 10], k) }; };
// 检票：牌子上是十几，票上是十几加几、十几减几，都不用凑十
const ticketP20 = (mode) => (lvl) => {
  for (;;) {
    const plus = mode === 'mix' ? Math.random() < 0.5 : mode === '+', n = plus ? R(13, 19) : R(11, 16), good = [], bad = [];
    for (const b of shuffle([1, 2, 3, 4, 5, 6])) {
      const a = plus ? n - b : n + b; if (a >= 11 && a <= 19 && (plus ? (a % 10) + b <= 9 : (a % 10) >= b) && good.length < 3) good.push({ label: `${a} ${plus ? '+' : '−'} ${b}`, ok: true });
      const a2 = a + pick([1, -1]); if (a2 >= 11 && a2 <= 19 && (plus ? (a2 % 10) + b <= 9 : (a2 % 10) >= b)) bad.push({ label: `${a2} ${plus ? '+' : '−'} ${b}`, ok: false });
    }
    const ng = Math.min(good.length, lvl === 1 ? 2 : 3), total = lvl === 1 ? 4 : 5;
    if (ng < 2 || bad.length < total - ng) continue;
    return { kind: 'ticket', n, tix: shuffle([...good.slice(0, ng), ...bad.slice(0, total - ng)]), show: '→' + n };
  }
};
// 接着数、往回数，线路是 0 到 20。cross：往回数要开过 10 号站（12 − 5：先到 10，再退 3 站）
const hopK20 = (op, cross) => (lvl) => {
  let a, k;
  if (cross) { const o = [0, R(1, 2), R(1, 3), R(2, 3)][lvl]; a = 10 + o; k = o + [0, R(1, 2), R(1, 3), R(2, 3)][lvl]; }   // 最多开 6 站
  else { k = [0, R(1, 2), R(2, 3), R(2, 4)][lvl]; a = op === '+' ? R(11, 19 - k) : R(11 + k, 19); }
  const b = op === '+' ? a + k : a - k;
  return { kind: 'hop', a, b, k, steps: true, op, fuel: null, tensOnly: false, onesOnly: true, max: 20, ans: b, show: a + (op === '+' ? '+' : '−') + k, soon: true, lines: [[op === '+' ? 'hopFwd' : 'hopBack', { a, k }], ['hopStepsNo']] };
};

// 凑成十再加。先坐满这节车厢：车上有 9 位，又来了 4 位，先问这节还有几个空座，再让他们上车
const brdF = (as) => (lvl) => { const a = pick(as), b = R(11 - a, lvl === 1 ? Math.min(9, 13 - a) : 9); return { kind: 'board', a, b, twins: false, fillAsk: true, ans: a + b, opts: o20(a + b, [a + b - 10]), show: a + '+' + b }; };
// 算式卡：要凑十的加法、要用到十的减法（车上坐着 a 位）
const factC20 = (op) => (lvl) => { const o = op === 'mix' ? pick(['+', '-']) : op, { a, b } = fact20(o), ans = o === '+' ? a + b : a - b; return { kind: 'fact', a, b, op: o, tip: false, ans, opts: opts20(ans, 3), show: a + (o === '+' ? '+' : '−') + b }; };
// 三队乘客，有两队正好凑成十：先点这两队
const thr20 = (lvl) => { const x = R(1, 9), y = R(lvl === 1 ? 1 : 2, lvl === 1 ? 5 : 9), g = shuffle([x, 10 - x, y]); return { kind: 'three', g, ans: 10 + y, opts: o20(10 + y, [y]), show: g.join('+') }; };

// 从十里减。车上有一节坐满的车厢和几位：12 位里有 7 位要下车，都从坐满的那一节下，剩下 3 位和 2 位
const offT = (lvl) => { const o = [0, R(1, 3), R(1, 5), R(2, 8)][lvl], b = R(Math.max(o + 1, lvl === 1 ? 7 : 4), 9), a = 10 + o; return { kind: 'alight', a, b, fromTen: true, ans: a - b, opts: opts20(a - b, 3), show: a + '−' + b }; };
// 先减个位。下车的先是后一节的几位，不够再从坐满的那一节下
const offO = (lvl) => { const o = [0, R(1, 3), R(2, 5), R(2, 7)][lvl], b = R(o + 1, Math.min(9, o + (lvl === 1 ? 3 : 6))), a = 10 + o; return { kind: 'alight', a, b, ans: a - b, opts: opts20(a - b, 3), show: a + '−' + b }; };
// 小故事：20 以内，要用到十；图一直摆着，第三档才收起来
const story20 = (lvl) => {
  let a, b; do { a = R(2, 9); b = R(Math.max(2, 11 - a), 9); } while (a === b);
  const kind = pick(STORY_KINDS.pw[lvl - 1]), q = STORY[kind](a, b), ans = q.op === '+' ? q.x + q.y : q.x - q.y;
  return { kind: 'bar', ...q, tale: kind, ans, models: null, good: -1, blind: lvl >= 3, soon: true, show: `${q.x} ${SIGN(q.op)} ${q.y}`, opts: opts20(ans, 3), lines: [...q.story, ...STORY_LINES] };
};

// 平面图形：把圆（正方形、长方形）都点出来。颜色、大小、朝向都不一样，形状一样就算
const FLAT_NO = { circle: ['oval', 'semi', 'sq', 'tri', 'pent', 'hex', 'rect', 'moon'], sq: ['rect', 'tri', 'circle', 'para', 'trap', 'pent', 'rtri', 'oval'], rect: ['tri', 'circle', 'para', 'trap', 'oval', 'pent', 'rtri', 'hex'] };
const FLAT_KEY = { circle: 'shpCircle', sq: 'shpSq', rect: 'shpRect' }, FLAT_BAD = { circle: 'shpNoCircle', sq: 'shpNoSq', rect: 'shpNoRect' };
const flatS = (rule) => (lvl) => {
  const rl = Array.isArray(rule) ? pick(rule) : rule, n = lvl === 1 ? 6 : 8, ny = R(2, lvl === 1 ? 3 : 4), zs = lvl === 1 ? [1] : [0.72, 1, 1.12];
  const items = shuffle([...Array.from({ length: ny }, () => ({ sh: rl, ok: true, rot: rl === 'rect' && lvl > 1 ? pick([0, 90]) : 0 })), ...shuffle(FLAT_NO[rl]).slice(0, n - ny).map((sh) => ({ sh, ok: false, rot: lvl === 1 ? 0 : pick([0, 90, 180, 270]) }))]).map((it) => ({ ...it, ci: R(0, 4), z: pick(zs) }));
  return { kind: 'shp', rule: rl, pk: FLAT_KEY[rl], items, lines: [[FLAT_KEY[rl]], [FLAT_BAD[rl]], ['shpSee']], soon: true, show: rl + ' ' + items.map((it) => it.sh).join(',') };
};
/* 拼图形：上面是一个图形的轮廓，下面四块，点出能拼成它的两块。
   want：要的两块；pool：另外两块从这里挑，和要的两块怎么配都拼不成上面的图形 */
const MAKES = {
  rect: { want: ['sq', 'sq'], pool: ['rtri', 'circle', 'semi', 'roof'] },       // 两个正方形拼成长方形
  sq: { want: ['rtri', 'rtri'], pool: ['circle', 'semi', 'roof', 'tall'] },     // 两个三角形拼成正方形
  sq2: { want: ['tall', 'tall'], pool: ['rtri', 'circle', 'roof', 'semi'] },    // 两个长方形拼成正方形
  house: { want: ['sq', 'roof'], pool: ['circle', 'semi', 'tall', 'rtri'] },    // 正方形和三角形拼成小房子
  tri: { want: ['rtri', 'rtri2'], pool: ['sq', 'circle', 'tall', 'semi'] },     // 两个三角形拼成大三角形
  circle: { want: ['semi', 'semi'], pool: ['sq', 'rtri', 'roof', 'tall'] },     // 两个半圆拼成圆
};
const makeS = (lvl) => {
  const to = pick(lvl === 1 ? ['rect', 'sq2', 'circle'] : lvl === 2 ? ['rect', 'sq', 'sq2', 'house', 'circle'] : ['sq', 'house', 'tri', 'sq2']), m = MAKES[to];
  const pcs = shuffle([...m.want, ...shuffle(m.pool).slice(0, 2)]).map((sh) => ({ sh, ci: R(0, 4) }));
  return { kind: 'make', to, pcs, want: m.want, soon: true, show: to + ' ← ' + pcs.map((x) => x.sh).join(','), lines: [['makeAsk'], ['makeNo'], ['makeSee']] };
};

/* 第几个：乘客排成一队等着上车，车门在队伍的最前面。点出从前面（后面）数第几位。
   nthAsk：队伍里有一位头上有星星，问他排第几、前面有几位、后面有几位 */
const nthS = (mode) => (lvl) => {
  const n = [0, R(5, 6), R(6, 7), R(7, 8)][lvl], from = mode === 'fb' ? pick(['f', 'b']) : mode, k = R(lvl === 1 ? 1 : 2, lvl === 3 ? n - 1 : Math.min(n, 5));
  return { kind: 'nth', n, k, from, soon: true, show: `${from === 'f' ? '前' : '后'}${k}/${n}`, lines: [[(from === 'f' ? 'nthF' : 'nthB') + k], ['nthNo'], ['nthSee']] };
};
const nthAsk = (what) => (lvl) => {
  const n = [0, R(5, 6), R(6, 8), R(7, 10)][lvl], k = R(2, n - 1), w = Array.isArray(what) ? pick(what) : what, ans = w === 'pos' ? k : w === 'before' ? k - 1 : n - k;
  return { kind: 'ask', soft: true, scene: { type: 'queue', n, k }, prompt: [{ pos: 'nthPos', before: 'nthBefore', after: 'nthAfter' }[w]], ans, opts: opts10(ans, w === 'pos' ? [k - 1, n - k + 1] : [k, w === 'before' ? n - k : k - 1]), show: `★${k}/${n} ${w}` };
};

export const STATIONS = [
  // 一年级上册第 1 章：认识 10 以内的数
  { id: '1A1-1', unit: 1, rounds: 6, gen: seqOf([cnt10, see10(false), cnt10, fix10(false), cnt10, find10]), quick: see10(false) },
  { id: '1A1-2', unit: 1, rounds: 6, gen: seqOf([cnt10, see10(true), order10(true), fix10(true), cmp10(true), cnt10]), quick: see10(true) },
  { id: '1A1-3', unit: 1, rounds: 6, gen: seqOf([order10(false), fix10(false), hop10, order10(false), find10, hop10]), quick: fix10(false) },
  { id: '1A1-4', unit: 1, rounds: 6, gen: seqOf([cmp10(false), cnt10, cmp10(false), order10(false), hop10, cmp10(false)]), quick: big10 },
  { id: '1A1-5', unit: 1, rounds: 10, big: true, gen: seqOf([cnt10, order10(false), cmp10(false), see10(true), hop10, fix10(false), cnt10, find10, order10(true), cmp10(false)]) },
  // 第 2 章：数的分与合
  { id: '1A2-1', unit: 2, rounds: 6, gen: seqOf([partsS([6, 7]), pairN([6, 7]), partsS([6, 7]), cnt10, bondQ([6, 7]), partsS([6, 7])]), quick: bondQ([6, 7]) },
  { id: '1A2-2', unit: 2, rounds: 6, gen: seqOf([partsS([8, 9]), order10(false), pairN([8, 9]), bondQ([8, 9]), cmp10(false), partsS([8, 9])]), quick: bondQ([8, 9]) },
  { id: '1A2-3', unit: 2, rounds: 6, gen: seqOf([partsS(10), pairQ, hopTen, partsS(10), pairQ, bondQ(10)]), quick: bondQ(10) },
  { id: '1A2-4', unit: 2, rounds: 6, gen: seqOf([pairQ, seat10, partsS(10), hopTen, seat10, partsS(10)]), quick: seat10 },
  { id: '1A2-5', unit: 2, rounds: 10, big: true, gen: seqOf([partsS([6, 7, 8, 9]), pairN([6, 7, 8, 9]), cnt10, seat10, bondQ([6, 7, 8, 9, 10]), order10(false), pairQ, cmp10(false), partsS(10), hopTen]) },
  // 第 3 章：10 以内的加法
  { id: '1A3-1', unit: 3, rounds: 6, gen: seqOf([tog2, cnt10, tog2, fish10(calc10('+')), partsS([5, 6, 7, 8]), tog2]), quick: tun10(calc10('+')) },
  { id: '1A3-2', unit: 3, rounds: 6, gen: seqOf([brd10, fact10('+'), brd10, ticket10('+'), tog2, brd10]), quick: tun10(calc10('+')) },
  { id: '1A3-3', unit: 3, rounds: 6, gen: seqOf([brd10, fact10('+', true), partsS([6, 7, 8, 9]), tun10(calc10('+', true)), fact10('+', true), tog2]), quick: tun10(calc10('+', true)) },
  { id: '1A3-4', unit: 3, rounds: 6, gen: seqOf([hopK('+'), brd10, hopK('+'), fix10(false), hopK('+'), fish10(calc10('+'))]), quick: tun10(calc10('+')) },
  { id: '1A3-5', unit: 3, rounds: 6, gen: seqOf([brd10, ticket10('+'), tog2, hopK('+'), ticket10('+'), brd10]), quick: tun10(miss10('+')) },
  { id: '1A3-6', unit: 3, rounds: 6, gen: seqOf([ticket10('+'), fact10('+'), brd10, fact10('+', true), hopK('+'), fp10(calc10('+'))]), quick: tun10(calc10('+')) },
  { id: '1A3-7', unit: 3, rounds: 10, big: true, gen: seqOf([brd10, tog2, fact10('+'), hopK('+'), ticket10('+'), partsS([7, 8, 9, 10]), tun10(miss10('+')), brd10, fact10('+', true), fp10(calc10('+'))]) },
  // 第 4 章：10 以内的减法
  { id: '1A4-1', unit: 4, rounds: 6, gen: seqOf([off10(false), fact10('-'), off10(false), fish10(calc10('-')), brd10, off10(false)]), quick: tun10(calc10('-')) },
  { id: '1A4-2', unit: 4, rounds: 6, gen: seqOf([partsS([6, 7, 8, 9, 10]), off10(false), partsS([6, 7, 8, 9, 10]), ticket10('-'), tun10(miss10('-')), off10(false)]), quick: tun10(miss10('-')) },
  { id: '1A4-3', unit: 4, rounds: 6, gen: seqOf([hopK('-'), off10(false), hopK('-'), fix10(false), hopK('-'), fact10('-')]), quick: tun10(calc10('-')) },
  { id: '1A4-4', unit: 4, rounds: 6, gen: seqOf([off10(true), fact10('-', true), tog2, fact10('-', true), off10(true), fish10(calc10('-', true))]), quick: tun10(calc10('-', true)) },
  { id: '1A4-5', unit: 4, rounds: 6, gen: seqOf([partsS([7, 8, 9, 10]), off10(false), tun10(miss10('-')), partsS([7, 8, 9, 10]), fact10('-'), off10(false)]), quick: tun10(miss10('-')) },
  { id: '1A4-6', unit: 4, rounds: 6, gen: seqOf([fam10, brd10, fam10, off10(false), fish10(calc10('mix')), fam10]), quick: tun10(calc10('mix')) },
  { id: '1A4-7', unit: 4, rounds: 6, gen: seqOf([story10, off10(false), story10, hopK('-'), story10, fp10(calc10('mix'))]), quick: tun10(calc10('mix')) },
  { id: '1A4-8', unit: 4, rounds: 6, gen: seqOf([ticket10('-'), fact10('-'), fam10, fp10(calc10('-')), fact10('-', true), hopK('-')]), quick: tun10(calc10('-')) },
  { id: '1A4-9', unit: 4, rounds: 10, big: true, gen: seqOf([off10(false), fam10, fact10('-'), hopK('-'), ticket10('mix'), partsS([7, 8, 9, 10]), tun10(miss10('mix')), story10, brd10, fp10(calc10('mix'))]) },
  // 第 5 章：认识 20 以内的数
  { id: '1A5-1', unit: 5, rounds: 6, gen: seqOf([cnt20, bld20, cnt20, fix20, bld20, find20]), quick: find20 },
  { id: '1A5-2', unit: 5, rounds: 6, gen: seqOf([bld20, tenAnd, cnt20, tenAnd, bld20, ticketP20('+')]), quick: fish20(calcP20('mix')) },
  { id: '1A5-3', unit: 5, rounds: 6, gen: seqOf([order20, fix20, hop20, order20, bld20, hop20]), quick: fix20 },
  { id: '1A5-4', unit: 5, rounds: 6, gen: seqOf([cmp20, cnt20, cmp20, order20, big20, cmp20]), quick: big20 },
  { id: '1A5-5', unit: 5, rounds: 6, gen: seqOf([brd20, hopK20('+'), brd20, factP20('+'), ticketP20('+'), brd20]), quick: tun20(calcP20('+')) },
  { id: '1A5-6', unit: 5, rounds: 6, gen: seqOf([off20, hopK20('-'), off20, factP20('-'), tun20(calcP20('-')), off20]), quick: tun20(calcP20('-')) },
  { id: '1A5-7', unit: 5, rounds: 10, big: true, gen: seqOf([bld20, cmp20, brd20, fix20, off20, order20, hopK20('+'), cnt20, ticketP20('mix'), fp20(calcP20('mix'))]) },
  // 第 6 章：20 以内的加法
  { id: '1A6-1', unit: 6, rounds: 6, gen: seqOf([brdF([8, 9]), pairQ, brdF([8, 9]), seat10, brdF([8, 9]), fish20(calc20('+'))]), quick: tun20(calc20('+')) },
  { id: '1A6-2', unit: 6, rounds: 6, gen: seqOf([brdF([6, 7]), partsS(10), brdF([6, 7]), bond2('+'), thr20, brdF([6, 7])]), quick: tun20(calc20('+')) },
  { id: '1A6-3', unit: 6, rounds: 6, gen: seqOf([bond2('+'), brdF([6, 7, 8, 9]), bond2('+'), ticket20('+'), thr20, bond2('+')]), quick: tun20(calc20('+')) },
  { id: '1A6-4', unit: 6, rounds: 6, gen: seqOf([ticket20('+'), factC20('+'), brdF([6, 7, 8, 9]), factC20('+'), bond2('+'), fp20(calc20('+'))]), quick: tun20(calc20('+')) },
  { id: '1A6-5', unit: 6, rounds: 10, big: true, gen: seqOf([brdF([6, 7, 8, 9]), bond2('+'), thr20, factC20('+'), ticket20('+'), bld20, brdF([6, 7, 8, 9]), hopK20('+'), bond2('+'), fp20(calc20('+'))]) },
  // 第 7 章：20 以内的减法
  { id: '1A7-1', unit: 7, rounds: 6, gen: seqOf([offT, seat10, offT, factC20('-'), partsS(10), offT]), quick: tun20(calc20('-')) },
  { id: '1A7-2', unit: 7, rounds: 6, gen: seqOf([offT, bond2('-'), offT, ticket20('-'), bond2('-'), fish20(calc20('-'))]), quick: tun20(calc20('-')) },
  { id: '1A7-3', unit: 7, rounds: 6, gen: seqOf([offO, hopK20('-', true), offO, fix20, hopK20('-', true), tun20(calc20('-'))]), quick: tun20(calc20('-')) },
  { id: '1A7-4', unit: 7, rounds: 6, gen: seqOf([story20, offT, story20, hopK20('-', true), story20, brdF([6, 7, 8, 9])]), quick: tun20(calc20('mix')) },
  { id: '1A7-5', unit: 7, rounds: 6, gen: seqOf([ticket20('-'), factC20('-'), bond2('-'), fp20(calc20('-')), factC20('-'), offO]), quick: tun20(calc20('-')) },
  { id: '1A7-6', unit: 7, rounds: 10, big: true, gen: seqOf([offT, bond2('-'), factC20('-'), hopK20('-', true), ticket20('mix'), story20, offO, brdF([6, 7, 8, 9]), tun20(miss20), fp20(calc20('mix'))]) },
  // 第 8 章：图形
  { id: '1A8-1', unit: 8, rounds: 6, gen: seqOf([solS('like'), soName(false), bld20, soName(true), solS('roll'), (l) => fish3(soCount(l))]), quick: soName(false) },
  { id: '1A8-2', unit: 8, rounds: 6, gen: seqOf([flatS('circle'), sidesS('all'), shpS('tri'), (l) => tun3(shQ('all')(l)), sidesS('co'), flatS(['sq', 'rect'])]), quick: (l) => tun3(shQ('all')(l)) },
  { id: '1A8-3', unit: 8, rounds: 6, gen: seqOf([makeS, flatS(['circle', 'sq', 'rect']), makeS, (l) => tun3(shQ('all')(l)), thr20, makeS]), quick: soName(true) },
  { id: '1A8-4', unit: 8, rounds: 10, big: true, gen: seqOf([solS('like'), flatS(['circle', 'sq', 'rect']), makeS, soName(true), sidesS('all'), makeS, shpS('tri'), offT, bld20, (l) => fish3(soCount(l))]) },
  // 第 9 章：第几个
  { id: '1A9-1', unit: 9, rounds: 6, gen: seqOf([nthS('f'), nthAsk('pos'), nthS('f'), order20, nthS('b'), find20]), quick: nthAsk('pos') },
  { id: '1A9-2', unit: 9, rounds: 6, gen: seqOf([nthAsk('before'), nthS('fb'), nthAsk('after'), brdF([6, 7, 8, 9]), nthS('fb'), nthAsk(['pos', 'before', 'after'])]), quick: nthAsk(['before', 'after']) },
  { id: '1A9-3', unit: 9, rounds: 10, big: true, gen: seqOf([nthS('fb'), brdF([6, 7, 8, 9]), offT, makeS, nthAsk(['pos', 'before', 'after']), bld20, partsS(10), solS('like'), nthS('fb'), fp20(calc20('mix'))]) },
  // 第 10 章：长度。这八站是后来补在最前面的
  { id: '1B10-1', unit: 10, rounds: 6, gen: seqOf([lenPick, cmp20, lenOrder, bld20, lenGap, order20]), quick: lenPick },   // 挑一条、排一排、补一块各一道；另外三道是一年级上册学过的：两列车比多少、凑出十几、从小排到大
  { id: '1B10-2', unit: 10, rounds: 6, gen: seqOf([rope, lenGap, rope, lenOrder, rope, () => lenPick(3)]), quick: rope },
  { id: '1B10-3', unit: 10, rounds: 6, gen: seqOf([unitsS, (l) => tunnel(barQ(l)), unitsS, rope, barDiff, unitsS]), quick: (l) => tunnel(barQ(l)) },
  { id: '1B10-4', unit: 10, rounds: 10, big: true, gen: seqOf([lenOrder, (l) => tunnel(barQ(l)), rope, unitsS, rope, unitsS, rope, unitsS, barDiff, (l) => fp(barQ(l), l)]) },
  // 第 11 章：比多少、看图表
  { id: '1B11-1', unit: 11, rounds: 6, gen: seqOf([matchS, barDiff, matchS, (l) => tunnel(model('more')(l)), lenOrder, matchQ]), quick: (l) => tunnel(model('more')(l)) },
  { id: '1B11-2', unit: 11, rounds: 6, gen: seqOf([fillS, barDiff, fillS, lenGap, fillQ, (l) => fp(model('mix')(l), l)]), quick: (l) => fish(model('few')(l)) },
  { id: '1B11-3', unit: 11, rounds: 6, gen: seqOf([graphS('n', true), (l) => graphS(pick(['most', 'least']))(l), matchS, graphS('more', true), barDiff, lenOrder]), quick: graphS('n') },
  { id: '1B11-4', unit: 11, rounds: 10, big: true, gen: seqOf([matchS, (l) => tunnel(model('more')(l)), graphS('most'), fillS, rope, graphS('more', true), lenPick, (l) => fp(model('mix')(l), l), unitsS, graphS('least')]) },
  // 第 12 章：40 以内的数
  { id: '1B12-1', unit: 12, rounds: 6, gen: seqOf([cnt, cnt, (l) => fix(l, false), (l) => fish(qFindUp(l)), cnt, (l) => fix(l, false)]), quick: (l) => fish(qFindUp(l)) },
  { id: '1B12-2', unit: 12, rounds: 6, gen: seqOf([bld, (l) => ticket('tens', l), bld, (l) => fp(qTensQ(l), l), bld, (l) => ticket('tens', l)]), quick: (l) => fish(qTensQ(l)) },
  { id: '1B12-3', unit: 12, rounds: 6, gen: seqOf([hopQ, hopQ, (l) => fix(l, true), bld, hopQ, (l) => (l > 1 ? fish(qNear(l)) : fix(l, true))]), quick: (l) => tunnel(qHopQ(l)) },
  { id: '1B12-4', unit: 12, rounds: 6, gen: seqOf([cmp, order, cmp, (l) => fish(qBig(l)), order, cmp]), quick: cmp },
  { id: '1B12-5', unit: 12, rounds: 10, big: true, gen: seqOf([(l) => fix(l, false), (l) => ticket('tens', l), hopQ, order, (l) => fp(qTensQ(l), l), (l) => fix(l, true), bld, cmp, (l) => ticket('tens', l), (l) => fish(qBig(l))]) },
  { id: '1B13-1', unit: 13, rounds: 6, gen: seqOf([brd, brd, ticketG(addNo, '+'), brd, hopQ, (l) => fp(fAdd(addNo)(l), l)]), quick: (l) => tunnel(fAdd(addNo)(l)) },
  { id: '1B13-2', unit: 13, rounds: 6, gen: seqOf([off, off, (l) => fish(fSub(subNo)(l)), off, (l) => fix(l, false), (l) => ticket('sub', l)]), quick: (l) => fish(fSub(subNo)(l)) },
  { id: '1B13-3', unit: 13, rounds: 6, gen: seqOf([pairQ, brdFill, brdFill, (l) => ticket('add', l), brdFill, (l) => fp(fAdd(addCross)(l), l)]), quick: (l) => tunnel(fAdd(addCross)(l)) },
  { id: '1B13-4', unit: 13, rounds: 6, gen: seqOf([chainFact('+'), chainFact('+'), chainFact('+'), (l) => ticket('add', l), brdFill, (l) => fp(fAdd(chainAdd)(l), l)]), quick: (l) => fish(fAdd(addCross)(l)) },
  { id: '1B13-5', unit: 13, rounds: 6, gen: seqOf([pairQ, offTen, offTen, (l) => tunnel(fSub(subTen)(l)), offTen, (l) => ticket('sub', l)]), quick: (l) => fish(fSub(subTen)(l)) },
  { id: '1B13-6', unit: 13, rounds: 6, gen: seqOf([chainFact('-'), chainFact('-'), chainFact('-'), (l) => ticket('mix', l), offTen, (l) => fp(fSub(chainSub)(l), l)]), quick: (l) => tunnel(fSub(subTen)(l)) },
  { id: '1B13-7', unit: 13, rounds: 6, gen: seqOf([thr, thr, pairQ, (l) => tunnel(q3t(l)), thr, (l) => ticket('add', l)]), quick: q3 },
  { id: '1B13-8', unit: 13, rounds: 10, big: true, gen: seqOf([brd, (l) => ticket('mix', l), offTen, pairQ, (l) => tunnel(fAdd(addCross)(l)), off, (l) => ticket('add', l), thr, brdFill, (l) => fp(fSub(chainSub)(l), l)]) },
  // 第 14 章：分组和平分
  { id: '1B14-1', unit: 14, rounds: 6, gen: seqOf([eqS, eqS, (l) => tunnel(eqQ(l)), eqS, ticketEq, thr]), quick: (l) => tunnel(eqQ(l)) },
  { id: '1B14-2', unit: 14, rounds: 6, gen: seqOf([shareS, shareS, ticketEq, (l) => shareS(l, 'ask'), eqS, (l) => tunnel(eqQ(l))]), quick: (l) => shareS(l, 'ask') },
  { id: '1B14-3', unit: 14, rounds: 6, gen: seqOf([grpS, grpS, shareS, (l) => grpS(l, 'ask'), ticketEq, eqS]), quick: (l) => grpS(l, 'ask') },
  { id: '1B14-4', unit: 14, rounds: 10, big: true, gen: seqOf([eqS, (l) => shareS(l, 'ask'), grpS, ticketEq, (l) => tunnel(eqQ(l)), shareS, (l) => grpS(l, 'ask'), ticketEq, (l) => eqS(l, 'ask'), (l) => fp(eqQ(l), l)]) },
  // 第 15 章：一半和四分之一
  { id: '1B15-1', unit: 15, rounds: 6, gen: seqOf([(l) => paintS(2, l, true), (l) => cutPick(2, l), (l) => paintS(2, l), (l) => shadePick(2, l), (l) => cutPick(2, l), () => joinS(2)]), quick: (l) => cutPick(2, l) },
  { id: '1B15-2', unit: 15, rounds: 6, gen: seqOf([(l) => paintS(4, l, true), (l) => cutPick(4, l), (l) => paintS(4, l), (l) => shadePick(4, l), shareS, () => joinS(4)]), quick: (l) => cutPick(4, l) },
  { id: '1B15-3', unit: 15, rounds: 10, big: true, gen: seqOf([(l) => cutPick(2, l), (l) => shadePick(2, l), (l) => paintS(4, l), (l) => cutPick(4, l), (l) => tunnel(eqQ(l)), (l) => shadePick(4, l), (l) => shareS(l, 'ask'), (l) => paintS(2, Math.max(l, 3)), () => joinS(4), (l) => paintS(4, l)]) },
  // 第 16 章：100 以内的数
  { id: '1B16-1', unit: 16, rounds: 6, gen: seqOf([bldT, (l) => fix100(l, 'tens'), hopT, (l) => fish(qFindT(l)), bldT, (l) => fix100(l, 'tens')]), quick: (l) => fix100(l, 'tens') },
  { id: '1B16-2', unit: 16, rounds: 6, gen: seqOf([bld100, ticketT, bld100, (l) => fp(qTens100(l), l), bld100, ticketT]), quick: (l) => fish(qTens100(l)) },
  { id: '1B16-3', unit: 16, rounds: 6, gen: seqOf([chartQ, (l) => fix100(l, 'ones'), chartQ, hopT, chartQ, (l) => fix100(l, l > 1 ? 'skip' : 'ones')]), quick: chartQ },
  { id: '1B16-4', unit: 16, rounds: 6, gen: seqOf([cmp100, order100, cmp100, (l) => fish(qBig100(l)), order100, cmp100]), quick: cmp100 },
  { id: '1B16-5', unit: 16, rounds: 10, big: true, gen: seqOf([(l) => fix100(l, 'tens'), ticketT, chartQ, order100, (l) => fp(qTens100(l), l), (l) => fix100(l, 'skip'), cmp100, hopT, (l) => fish(qBig100(l)), chartQ]) },
  // 第 17 章：100 以内的加和减
  { id: '1B17-1', unit: 17, rounds: 6, gen: seqOf([brd100, brd100, (l) => tunnel(calc(P.addOnes)(l)), brd100, (l) => pad(calc(P.addOnes)(l)), ticketG(P.addOnes, '+')]), quick: (l) => tunnel(calc(P.addOnes)(l)) },
  { id: '1B17-2', unit: 17, rounds: 6, gen: seqOf([adj(P.addTens), hopT, adj(P.addTens), ticketG(P.addTens, '+'), adj(P.addTens), (l) => fp(calc(P.addTens)(l), l)]), quick: (l) => fish(calc(P.addTens)(l)) },
  { id: '1B17-3', unit: 17, rounds: 6, gen: seqOf([pairQ, brdFill100, brdFill100, ticketC('+'), brdFill100, (l) => fp(calc(P.addCross)(l), l)]), quick: (l) => tunnel(calc(P.addCross)(l)) },
  { id: '1B17-4', unit: 17, rounds: 6, gen: seqOf([adj(P.addTwo), adj(P.addTwo), ticketC('+'), (l) => tunnel(calc(P.addTwo)(l)), adj(P.addTwo), brdFill100]), quick: (l) => tunnel(calc(P.addTwo)(l)) },
  { id: '1B17-5', unit: 17, rounds: 6, gen: seqOf([off100(P.subOnes), off100(P.subOnes), order100, off100(P.subOnes), () => fix100(3, 'ones'), (l) => fp(calc(P.subOnes)(l), l)]), quick: (l) => fish(calc(P.subOnes)(l)) },
  { id: '1B17-6', unit: 17, rounds: 6, gen: seqOf([pairQ, off100(P.subFromTens), off100(P.subFromTens), (l) => tunnel(calc(P.subFromTens)(l)), off100(P.subFromTens), hopT]), quick: (l) => tunnel(calc(P.subFromTens)(l)) },
  { id: '1B17-7', unit: 17, rounds: 6, gen: seqOf([off100(P.subCross), off100(P.subCross), (l) => fish(calc(P.subCross)(l)), off100(P.subCross), (l) => pad(calc(P.subCross)(l)), ticketG(P.subCross, '-')]), quick: (l) => fish(calc(P.subCross)(l)) },
  { id: '1B17-8', unit: 17, rounds: 6, gen: seqOf([adj(P.subTens), adj(P.subTens), () => fix100(3, 'skip'), ticketG(P.subTens, '-'), adj(P.subTens), (l) => fp(calc(P.subTens)(l), l)]), quick: (l) => tunnel(calc(P.subTens)(l)) },
  { id: '1B17-9', unit: 17, rounds: 6, gen: seqOf([adj(P.subTwo), adj(P.subTwo), ticketC('mix'), (l) => fish(calc(P.subTwo)(l)), adj(P.subTwo), off100(P.subCross)]), quick: (l) => fish(calc(P.subTwo)(l)) },
  { id: '1B17-10', unit: 17, rounds: 10, big: true, gen: seqOf([brd100, (l) => fp(calc(P.subOnes)(l), l), ticketC('mix'), hopT, off100(P.subFromTens), adj(P.addTwo), ticketG(P.addCross, '+'), off100(P.subCross), (l) => tunnel(calc(P.subTens)(l)), adj(P.subTwo)]) },
  // 第 18 章：认钟表
  { id: '1B18-1', unit: 18, rounds: 6, gen: seqOf([clkSet('hour'), clkPick('hour'), clkSet('hour'), ticketC('mix'), order100, clkTun('hour')]), quick: clkTun('hour') },
  { id: '1B18-2', unit: 18, rounds: 6, gen: seqOf([clkSet('half'), clkTun('half'), clkSet('half'), adj(P.addTwo), (l) => paintS(2, l), clkPick('half')]), quick: clkFish('half') },
  { id: '1B18-3', unit: 18, rounds: 6, gen: seqOf([clkSet('five'), clkFish('five'), eqS, clkPick('five'), off100(P.subCross), clkSet('five')]), quick: clkTun('five') },
  { id: '1B18-4', unit: 18, rounds: 10, big: true, gen: seqOf([clkTun('hour'), clkSet('half'), adj(P.subTwo), clkPick('five'), clkSet('five'), ticketC('mix'), clkFish('half'), hopT, brdFill100, clkSet('mix')]) },
  // 第 19 章：认钱。中文用人民币，英文用美元
  { id: '1B19-1', unit: 19, rounds: 6, gen: seqOf([coinPick, pay('coin'), clkSet('five'), pay('coin'), mTun(moneyQ('coin')), pay('coin')]), quick: coinVal('tunnel') },
  { id: '1B19-2', unit: 19, rounds: 6, gen: seqOf([pay('count'), mTun(moneyQ('count')), pileS('count'), clkSet('half'), pay('count'), mFp(moneyQ('count'))]), quick: mTun(moneyQ('count')) },
  { id: '1B19-3', unit: 19, rounds: 6, gen: seqOf([pay('bill'), mFish(moneyQ('bill')), pileS('bill'), ticketC('mix'), mFp(moneyQ('bill')), pay('bill')]), quick: mFish(moneyQ('bill')) },
  { id: '1B19-4', unit: 19, rounds: 6, gen: seqOf([pay('shop'), mTun(sum2), pay('shop'), adj(P.addTwo), pileS('bill'), mTun(change)]), quick: mTun(sum2) },
  { id: '1B19-5', unit: 19, rounds: 10, big: true, gen: seqOf([clkTun('five'), pay('count'), clkSet('half'), mTun(sum2), pileS('bill'), ticketC('mix'), clkSet('five'), cost, adj(P.subTwo), pay('shop')]) },
  // ── 二年级上册 ──
  // 第 1 章：1000 以内的数
  { id: '2A1-1', unit: 20, rounds: 6, gen: seqOf([dialS('blocks'), (l) => tun3(htoQ(l)), fix3('hundreds'), dialS('blocks'), ticketC('mix'), dialS('blocks')]), quick: (l) => tun3(htoQ(l)) },
  { id: '2A1-2', unit: 20, rounds: 6, gen: seqOf([dialS('expand'), dialS('hear'), fix3('hundreds'), dialS('words'), hopT, (l) => fp3(htoQ(l), l)]), quick: (l) => fish3(htoQ(l)) },
  { id: '2A1-3', unit: 20, rounds: 6, gen: seqOf([splitS, (l) => tun3(digitQ(l)), splitS, ticketC('+'), dialS('words'), splitS]), quick: (l) => tun3(digitQ(l)) },
  { id: '2A1-4', unit: 20, rounds: 6, gen: seqOf([cmpS, order3, cmpS, (l) => fish(big3Q(l)), cmpS, order3]), quick: (l) => fish(big3Q(l)) },
  { id: '2A1-5', unit: 20, rounds: 6, gen: seqOf([zoomS, fix3('tens'), zoomS, (l) => tun3(nearQ(l)), zoomS, fix3('ones')]), quick: (l) => tun3(nearQ(l)) },
  { id: '2A1-6', unit: 20, rounds: 10, big: true, gen: seqOf([dialS('blocks'), splitS, cmpS, zoomS, dialS('hear'), (l) => fish3(digitQ(l)), order3, fix3('tens'), dialS('words'), (l) => fp3(nearQ(l), l)]) },
  // 第 2 章：加法和减法（一）：凑整十的算法，线段图
  { id: '2A2-1', unit: 21, rounds: 6, gen: seqOf([bond2('+'), ticket20('+'), bond2('+'), pairQ, bond2('+'), fp20(calc20('+'))]), quick: fish20(calc20('+')) },
  { id: '2A2-2', unit: 21, rounds: 6, gen: seqOf([bond2('-'), ticket20('-'), bond2('-'), tun20(calc20('-')), bond2('-'), ticket20('mix')]), quick: tun20(calc20('-')) },
  { id: '2A2-3', unit: 21, rounds: 6, gen: seqOf([story('pw'), story('pw'), fam('pw'), bond2('-'), tun20(miss20), story('pw')]), quick: tun20(miss20) },
  { id: '2A2-4', unit: 21, rounds: 6, gen: seqOf([story('cmp'), story('cmp'), fam('cmp'), bond2('+'), fish20(calc20('mix')), story('cmp')]), quick: fish20(calc20('-')) },
  { id: '2A2-5', unit: 21, rounds: 10, big: true, gen: seqOf([bond2('+'), story('pw'), ticket20('mix'), bond2('-'), story('cmp'), fam('pw'), tun20(calc20('-')), pairQ, fam('cmp'), fp20(calc20('mix'))]) },
  // 第 3 章：加法和减法（二）：三位数的竖式，进位和退位
  { id: '2A3-1', unit: 22, rounds: 6, gen: seqOf([colS('+', 'n'), colS('-', 'n'), barS('pw', carry0), colS('+', 'n'), barS('cmp', carry0), cP('-', 'n')]), quick: cT('+', 'n') },
  { id: '2A3-2', unit: 22, rounds: 6, gen: seqOf([rgS('+', 'o'), colS('+', 'o'), cT('+', 'o'), rgS('+', 'o'), colS('+', 'o'), cfS('+', 'o')]), quick: cT('+', 'o') },
  { id: '2A3-3', unit: 22, rounds: 6, gen: seqOf([rgS('+', 't'), colS('+', 't'), cF('+', 't'), cfS('+', 't'), colS('+', 't'), rgS('+', 't')]), quick: cF('+', 't') },
  { id: '2A3-4', unit: 22, rounds: 6, gen: seqOf([rgS('+', 'ot'), colS('+', 'ot'), cfS('+', 'ot'), rgS('+', 'ot'), colS('+', 'ot'), cP('+', 'ot')]), quick: cT('+', 'ot') },
  { id: '2A3-5', unit: 22, rounds: 6, gen: seqOf([rgS('-', 'o'), colS('-', 'o'), cT('-', 'o'), rgS('-', 'o'), colS('-', 'o'), cfS('-', 'o')]), quick: cT('-', 'o') },
  { id: '2A3-6', unit: 22, rounds: 6, gen: seqOf([rgS('-', 't'), colS('-', 't'), cfS('-', 't'), rgS('-', 't'), colS('-', 't'), cP('-', 't')]), quick: cF('-', 't') },
  { id: '2A3-7', unit: 22, rounds: 6, gen: seqOf([rgS('-', 'ot'), colS('-', 'ot'), cfS('-', 'ot'), cT('-', 'ot'), colS('-', 'ot'), rgS('-', 'ot')]), quick: cT('-', 'ot') },
  { id: '2A3-8', unit: 22, rounds: 6, gen: seqOf([rgS('-', 'z'), colS('-', 'z'), cfS('-', 'z'), colS('-', 'z'), rgS('-', 'z'), cP('-', 'z')]), quick: cF('-', 'z') },
  { id: '2A3-9', unit: 22, rounds: 10, big: true, gen: seqOf([colS('+', 'ot'), rgS('-', 'o'), barS('pw', carry2), cfS('+', 't'), colS('-', 'ot'), cT('+', 'o'), barS('cmp', carry2), colS('-', 'z'), rgS('-', 't'), cP('+', 'ot')]) },
  // 二年级上册第 4 章：长度（厘米和米）
  { id: '2A4-1', unit: 23, rounds: 6, gen: seqOf([rulerS, (l) => tun3(rulerQ(l)), rulerS, lenGap, rulerS, lenOrder]), quick: (l) => tun3(rulerQ(l)) },
  { id: '2A4-2', unit: 23, rounds: 6, gen: seqOf([estT('cm'), rulerS, lenOrder, estF('cm'), rulerS, unitsS]), quick: estT('cm') },
  { id: '2A4-3', unit: 23, rounds: 6, gen: seqOf([unitsM, estT('m'), unitsM, senseS('len'), unitsM, rulerS]), quick: estT('m') },
  { id: '2A4-4', unit: 23, rounds: 6, gen: seqOf([senseS('len'), unitsM, senseS('len'), rulerS, senseS('len'), (l) => fpm(twoQ('m', '-')(l), l)]), quick: (l) => tun3(twoQ('m', '-')(l)) },
  { id: '2A4-5', unit: 23, rounds: 10, big: true, gen: seqOf([rulerS, senseS('len'), unitsM, (l) => fish3(rcmpQ(l)), lenGap, senseS('len'), unitsM, lenOrder, rulerS, (l) => fpm(pick([rulerQ, twoQ('m', '+')])(l), l)]) },
  // 第 5 章：重量（克和千克）
  { id: '2A5-1', unit: 24, rounds: 6, gen: seqOf([balS('g'), scT('g'), scaleS('g'), balS('g'), rulerS, scaleS('g')]), quick: scT('g') },
  { id: '2A5-2', unit: 24, rounds: 6, gen: seqOf([balS('kg'), scaleS('kg'), senseS('wt'), balS('kg'), scaleS('kg'), scF('kg')]), quick: scT('kg') },
  { id: '2A5-3', unit: 24, rounds: 6, gen: seqOf([heavyS, (l) => tun3(twoQ('kg', '-')(l)), senseS('wt'), heavyS, scaleS('g'), balS('kg')]), quick: (l) => tun3(twoQ('kg', '-')(l)) },
  { id: '2A5-4', unit: 24, rounds: 10, big: true, gen: seqOf([balS('g'), heavyS, (l) => tun3(twoQ('g', pick(['+', '-']))(l)), senseS('wt'), scaleS('g'), heavyS, balS('kg'), senseS('wt'), scaleS('kg'), (l) => fpm(twoQ('kg', pick(['+', '-']))(l), l)]) },
  // 第 6 章：乘法和除法。几个几写成乘法，排成几行几列，平均分和几个一份写成除法
  { id: '2A6-1', unit: 25, rounds: 6, gen: seqOf([eqM(), sentS(null, ['mul']), eqM(), tunM(calcM(null, ['mul'])), eqM(), ticketEq]), quick: tunM(calcM(null, ['mul'])) },
  { id: '2A6-2', unit: 25, rounds: 6, gen: seqOf([arrS(), arrS(null, 'col'), famM(null, 'mul'), sentS(null, ['mul']), tunM(calcM(null, ['mul'])), arrS(null, 'col')]), quick: fishM(calcM(null, ['mul'])) },
  { id: '2A6-3', unit: 25, rounds: 6, gen: seqOf([shareD(), shareD(), sentS(null, ['share']), (l) => shareD()(l, 'ask'), tunM(calcM(null, ['miss'])), arrS()]), quick: (l) => shareD()(l, 'ask') },
  { id: '2A6-4', unit: 25, rounds: 6, gen: seqOf([grpD(), grpD(), sentS(null, ['grp']), (l) => grpD()(l, 'ask'), fishM(calcM(null, ['miss'])), shareD()]), quick: (l) => grpD()(l, 'ask') },
  { id: '2A6-5', unit: 25, rounds: 6, gen: seqOf([famM(null, 'both'), sentS(null, ['mul', 'share', 'grp']), famM(null, 'both'), tunM(calcM(null, ['mul', 'div'])), sentS(null, ['mul', 'share', 'grp', 'row']), arrS()]), quick: tunM(calcM(null, ['mul', 'div'])) },
  { id: '2A6-6', unit: 25, rounds: 10, big: true, gen: seqOf([eqM(), arrS(null, 'col'), shareD(), sentS(null, ['mul', 'share', 'grp']), famM(null, 'both'), grpD(), tunM(calcM(null, ['mul', 'miss'])), sentS(null, ['share', 'grp', 'row']), arrS(), fpM(calcM(null, ['mul', 'div']))]) },
  // 第 7 章：2、5、10 的乘法表和除法。先几个几个地数，再背得出来，再反过来除
  { id: '2A7-1', unit: 26, rounds: 6, gen: seqOf([eqM(5), skipS(5), eqM(5), ticketEq, skipS(5), fpM(calcM(5, ['mul']))]), quick: fishM(calcM(5, ['mul'])) },
  { id: '2A7-2', unit: 26, rounds: 6, gen: seqOf([arrS(5), arrS(5, 'col'), famM(5, 'mul'), tunM(calcM(5, ['miss', 'mul'])), sentS(5, ['mul', 'row']), eqM(5)]), quick: tunM(calcM(5, ['mul'])) },
  { id: '2A7-3', unit: 26, rounds: 6, gen: seqOf([eqM(2), skipS(2), eqM(2), famM(5, 'mul'), skipS(2), fpM(calcM(2, ['mul']))]), quick: tunM(calcM(2, ['mul'])) },
  { id: '2A7-4', unit: 26, rounds: 6, gen: seqOf([arrS(2), arrS(2, 'col'), famM(2, 'mul'), fishM(calcM([2, 5], ['miss', 'mul'])), sentS(2, ['mul', 'row']), eqM([2, 5])]), quick: fishM(calcM([2, 5], ['mul'])) },
  { id: '2A7-5', unit: 26, rounds: 6, gen: seqOf([eqM(10), skipS(10), arrS(10), famM(10, 'mul'), sentS(10, ['mul']), fpM(calcM([2, 5, 10], ['mul']))]), quick: tunM(calcM([2, 5, 10], ['mul'])) },
  { id: '2A7-6', unit: 26, rounds: 6, gen: seqOf([shareD(2), grpD(2), sentS(2, ['share', 'grp']), fishM(calcM(2, ['div', 'miss'])), famM(2, 'both'), shareD(2)]), quick: fishM(calcM(2, ['div'])) },
  { id: '2A7-7', unit: 26, rounds: 6, gen: seqOf([grpD(5), grpD(10), sentS([5, 10], ['share', 'grp']), arrS([5, 10]), famM([5, 10], 'both'), fpM(calcM([5, 10], ['div', 'miss']))]), quick: tunM(calcM([5, 10], ['div'])) },
  { id: '2A7-8', unit: 26, rounds: 6, gen: seqOf([sentS([2, 5, 10], ['mul']), sentS([2, 5, 10], ['share']), famM([2, 5], 'both'), grpD([2, 5, 10]), fpM(calcM([2, 5, 10], ['mul', 'div', 'miss'])), sentS([2, 5, 10], ['mul', 'share', 'grp', 'row'])]), quick: fishM(calcM([2, 5, 10], ['mul', 'div'])) },
  { id: '2A7-9', unit: 26, rounds: 10, big: true, gen: seqOf([eqM([2, 5, 10]), skipS([2, 5, 10]), sentS([2, 5, 10], ['mul', 'share', 'grp']), arrS([2, 5], 'col'), grpD([2, 5, 10]), famM([2, 5, 10], 'both'), tunM(calcM([2, 5, 10], ['mul', 'div'])), sentS([2, 5, 10], ['share', 'grp', 'row']), shareD(2), fpM(calcM([2, 5, 10], ['mul', 'div', 'miss']))]) },
  // 二年级下册 第 8 章：心算。一站里选隧道、点星星、按数字加起来不超过两题
  { id: '2B8-1', unit: 27, rounds: 6, gen: seqOf([bondM('+', 1), fix3('tens'), bondM('+', 1), ticketMen(['o+']), bondM('+', 1), fpC(calcMen(['o+e', 'o+']))]), quick: tunC(calcMen(['o+'])) },
  { id: '2B8-2', unit: 27, rounds: 6, gen: seqOf([bondM('+', 10), fixT(false), bondM('+', 10), fishC(calcMen(['t+e', 't+'])), ticketMen(['t+']), bondM('+', 10)]), quick: fishC(calcMen(['t+'])) },
  { id: '2B8-3', unit: 27, rounds: 6, gen: seqOf([pair100, hopFar, pair100, tunC(miss100), ticket100, hopFar]), quick: tunC(miss100) },
  { id: '2B8-4', unit: 27, rounds: 6, gen: seqOf([nearS('+'), nearS('+'), pair100, nearS('+'), ticketMen(['n+']), fpC(calcMen(['n+']))]), quick: tunC(calcMen(['n+'])) },
  { id: '2B8-5', unit: 27, rounds: 6, gen: seqOf([bondM('-', 1), bondM('-', 1), ticketMen(['o-']), fishC(calcMen(['o-e', 'o-'])), bondM('-', 1), hopFar]), quick: fishC(calcMen(['o-'])) },
  { id: '2B8-6', unit: 27, rounds: 6, gen: seqOf([bondM('-', 10), fixT(true), bondM('-', 10), pair100, ticketMen(['t-']), fpC(calcMen(['t-e', 't-']))]), quick: tunC(calcMen(['t-'])) },
  { id: '2B8-7', unit: 27, rounds: 6, gen: seqOf([nearS('-'), nearS('-'), fishC(calcMen(['n-'])), nearS('-'), fixT(true), ticketMen(['n-'])]), quick: fishC(calcMen(['n-'])) },
  { id: '2B8-8', unit: 27, rounds: 10, big: true, gen: seqOf([bondM('+', 1), nearS('+'), pair100, bondM('-', 10), ticketMen(['o+', 'o-']), hopFar, nearS('-'), bondM('+', 10), tunC(calcMen(['o-', 't-', 't+'])), fpC(calcMen(['o+', 't+', 'n+', 'o-', 't-', 'n-']))]) },
  // 第 9 章：3 和 4 的乘法、除法
  { id: '2B9-1', unit: 28, rounds: 6, gen: seqOf([eqM(3), skipS(3), hookS(3), skipS(3), nextM(3), famM([2, 5], 'mul')]), quick: tunM(calcM(3, ['mul'])) },
  { id: '2B9-2', unit: 28, rounds: 6, gen: seqOf([arrS(3), arrS(3, 'col'), famM(3, 'mul'), tunM(swapM(3)), sentS(3, ['mul', 'row']), eqM(3)]), quick: fishM(calcM(3, ['mul'])) },
  { id: '2B9-3', unit: 28, rounds: 6, gen: seqOf([shareD(3), grpD(3), sentS(3, ['share', 'grp']), symS(3), famM(3, 'both'), fpM(calcM(3, ['div', 'miss']))]), quick: tunM(calcM(3, ['div'])) },
  { id: '2B9-4', unit: 28, rounds: 6, gen: seqOf([eqM(4), skipS(4), hookS(4), skipS(4), nextM(4), famM(3, 'both')]), quick: fishM(calcM(4, ['mul'])) },
  { id: '2B9-5', unit: 28, rounds: 6, gen: seqOf([arrS(4), arrS(4, 'col'), famM(4, 'mul'), fishM(swapM(4)), sentS(4, ['mul', 'row']), eqM([3, 4])]), quick: tunM(calcM([3, 4], ['mul'])) },
  { id: '2B9-6', unit: 28, rounds: 6, gen: seqOf([shareD(4), grpD(4), sentS(4, ['share', 'grp']), symS(4), famM(4, 'both'), fpM(calcM(4, ['div', 'miss']))]), quick: fishM(calcM(4, ['div'])) },
  { id: '2B9-7', unit: 28, rounds: 10, big: true, gen: seqOf([eqM([3, 4]), hookS([3, 4]), sentS([3, 4], ['mul', 'share', 'grp']), arrS([3, 4], 'col'), grpD([3, 4]), symS([2, 3, 4, 5]), famM([3, 4], 'both'), sentS([2, 3, 4, 5, 10], ['share', 'grp', 'row']), shareD([3, 4]), fpM(calcM([2, 3, 4, 5, 10], ['mul', 'div', 'miss']))]) },
  // 二年级下册第 10 章：认钱。中文用元和角，英文用美元和美分；选隧道每站最多一道，点一下就完的一站不超过一半，别的都要动手
  { id: '2B10-1', unit: 29, rounds: 6, gen: seqOf([pairM, topUp, mTunW(missM), topUp, pairM, topUp]), quick: mTunW(missM) },
  { id: '2B10-2', unit: 29, rounds: 6, gen: seqOf([payX, pileQ, spendS, convQ, paySm, (l) => tunnel(convBack(l))]), quick: pileQ },
  { id: '2B10-3', unit: 29, rounds: 6, gen: seqOf([chgPay, leftQ, pairM, chgPay, mTunW(missM), chgPay]), quick: leftQ },
  { id: '2B10-4', unit: 29, rounds: 6, gen: seqOf([purseS, orderM, afford, cmpM, purseS, orderM]), quick: afford },
  { id: '2B10-5', unit: 29, rounds: 6, gen: seqOf([pay2, sumQ, spend2, mTunW((l) => pick([sumCard, sumMiss])(l)), pay2, spend2]), quick: sumQ },
  { id: '2B10-6', unit: 29, rounds: 6, gen: seqOf([spendS, diffQ, chgPay, spendS, mTunW(subCard), chgPay]), quick: diffQ },
  { id: '2B10-7', unit: 29, rounds: 10, big: true, gen: seqOf([pairM, pileQ, chgPay, purseS, spend2, orderM, pay2, (l) => tunnel(convBack(l)), paySm, cmpM]) },
  // 二年级下册第 11 章：分数
  { id: '2B11-1', unit: 30, rounds: 6, gen: seqOf([(l) => paintS(2, Math.max(l, 2)), nameQ(true, [2, 4]), cutS(true, [2, 4]), (l) => shadePick(4, Math.max(l, 2)), readP(true, [2, 4]), () => joinS(4)]), quick: nameQ(true, [2, 4]) },
  { id: '2B11-2', unit: 30, rounds: 6, gen: seqOf([cutK(true, 0), nameQ(true), (l) => paintS(4, Math.max(l, 2)), cutK(true, 1), readP(true), mendS(true)]), quick: nameQ(true) },
  { id: '2B11-3', unit: 30, rounds: 6, gen: seqOf([cutK(false, 0), nameQ(false), mendS(false), readP(false), cutK(false, 2), nameQ(false)]), quick: nameQ(false) },
  { id: '2B11-4', unit: 30, rounds: 6, gen: seqOf([restS, pairF, wholeQ, restS, pairF, wholeQ]), quick: wholeQ },
  { id: '2B11-5', unit: 30, rounds: 6, gen: seqOf([cmpP('big'), orderF, cmpP('small'), cmpF, orderF, cmpP('eat')]), quick: cmpP('any') },
  { id: '2B11-6', unit: 30, rounds: 10, big: true, gen: seqOf([cutS(false), nameQ(false), pairF, readP(false), restS, orderF, (l) => cmpP(pick(['any', 'eat']))(l), mendS(false), wholeQ, cmpF]) },
  // 二年级下册第 12 章：时间。看钟接着一年级的五分五分地看，多了“差几分几点”；过了多久、过一会儿是几点都是自己拨钟；上午和下午
  // 同一种玩法一站最多一半：拨钟、拨一圈每站最多三道，空出来的位置配前面几章动手的玩法（五个五个数、加减几个十、修分数纸条、比多少的线段图、看秤）
  { id: '2B12-1', unit: 31, rounds: 6, gen: seqOf([clkSet('five'), eqM(5), clkTo, toHourQ, clkSet('five'), clkPick('five')]), quick: clkTun('five') },
  { id: '2B12-2', unit: 31, rounds: 6, gen: seqOf([spanS('dur', 'min'), asAsk(clk2Q('min')), spanS('dur', 'hour'), bondM('-', 10), (l) => tunnel(clk2Q('mix')(l)), spanS('dur', 'mix')]), quick: (l) => tunnel(clk2Q('min')(l)) },
  { id: '2B12-3', unit: 31, rounds: 6, gen: seqOf([spanS('end', 'min'), asAsk(endQ), bondM('+', 10), spanBack, (l) => tunnel(endQ(l)), spanS('end', 'mix')]), quick: (l) => tunnel(endQ(l)) },
  { id: '2B12-4', unit: 31, rounds: 6, gen: seqOf([orderAP, senseS('ap'), spanAP, (l) => tunnel(apHrsQ(l)), senseS('ap'), orderAP]), quick: (l) => tunnel(apHrsQ(l)) },
  { id: '2B12-5', unit: 31, rounds: 10, big: true, gen: seqOf([clkTo, (l) => tunnel(clk2Q('mix')(l)), spanS('dur', 'mix'), orderAP, spanS('end', 'mix'), senseS('ap'), mendS(false), asAsk(endQ), spanBack, clkPick('five')]) },
  // 二年级下册第 13 章：容量。先一杯一杯倒出来比，再认识升，再往水箱里加水、放水
  { id: '2B13-1', unit: 32, rounds: 6, gen: seqOf([pourPick(2), asAsk(cupsQ), pourDiff, barS('cmp', cupNums), (l) => tunnel(cupsQ(l)), pourPick(2)]), quick: (l) => tunnel(cupsQ(l)) },
  { id: '2B13-2', unit: 32, rounds: 6, gen: seqOf([pourL, senseS('cap'), tankS('to'), (l) => tun3(tankQ(l)), senseS('cap'), tankS('to')]), quick: (l) => tun3(tankQ(l)) },
  { id: '2B13-3', unit: 32, rounds: 6, gen: seqOf([tankS('add'), twoAsk('+'), tankS('out'), (l) => tun3(twoL('-')(l)), scaleS('kg'), (l) => tankS(pick(['add', 'out']))(l)]), quick: (l) => tun3(twoL('+')(l)) },
  { id: '2B13-4', unit: 32, rounds: 10, big: true, gen: seqOf([pourPick(2), tankS('to'), senseS('cap'), pourDiff, tankS('add'), (l) => tun3(twoL('-')(l)), pourL, tankS('out'), asAsk(cupsQ), (l) => fish3(tankQ(l))]) },
  // 二年级下册第 14 章：图表。先照着表自己贴象形图、画条形图，再看图回答；每站有一题是把画错的一列改对
  { id: '2B14-1', unit: 33, rounds: 6, gen: seqOf([gr2('pic', 'n', { build: true }), eqM([2, 5, 10]), (l) => gr2('pic', pick(['more', 'sum']))(l), grpD([2, 5, 10]), gr2('pic', 'fix'), barS('cmp', grNums)]), quick: gr2('pic', 'n') },
  { id: '2B14-2', unit: 33, rounds: 6, gen: seqOf([gr2('bar', 'n', { build: true }), barS('cmp', grNums), (l) => fish3(gr2Q('n')(l)), eqM([2, 5, 10]), gr2('bar', 'fix'), barS('pw', grNums)]), quick: (l) => tun3(gr2Q('n')(l)) },
  { id: '2B14-3', unit: 33, rounds: 6, gen: seqOf([gr2('bar', 'sum', { build: true, src: 'pic', per: [[2], [2, 5], [5]] }), grpD([2, 5, 10]), (l) => tun3(gr2Q('more')(l)), famM([2, 5, 10], 'mul'), gr2('pic', 'all', { per: [[2], [5], [5]] }), eqM([2, 5, 10])]), quick: (l) => tun3(gr2Q('more')(l)) },
  { id: '2B14-4', unit: 33, rounds: 10, big: true, gen: seqOf([gr2('pic', 'more', { build: true }), eqM([2, 5, 10]), barS('cmp', grNums), (l) => tun3(gr2Q('more')(l)), gr2('bar', 'fix'), grpD([2, 5, 10]), barS('pw', grNums), gr2('bar', null, { build: true, src: 'pic', per: [[2], [2, 5], [5]] }), famM([2, 5, 10], 'both'), (l) => fish3(gr2Q('n')(l))]) },
  // 第 15 章：图形。直边和弯边、多边形、半圆和四分之一圆、规律、立体图形
  { id: '2B15-1', unit: 34, rounds: 6, gen: seqOf([sidesS('st'), shpS('straight'), sidesS('st'), (l) => tun3(shQ('st')(l)), shpS('curved'), sidesS('st')]), quick: (l) => tun3(shQ('st')(l)) },
  { id: '2B15-2', unit: 34, rounds: 6, gen: seqOf([sidesS('all'), shpS('quad'), sidesS('co'), (l) => fish3(shQ('all')(l)), shpS(['tri', 'pent', 'hex']), (l) => { const { mk, sayk, pic, ...q } = shQ('co')(l); return { kind: 'ask', soft: true, prompt: sayk, scene: { type: 'pic', pic }, ...q, opts: mk(3) }; }]), quick: (l) => tun3(shQ('all')(l)) },
  { id: '2B15-3', unit: 34, rounds: 6, gen: seqOf([shpS('semi'), joinC(2), shpS('quart'), joinC(4), shpS(['semi', 'quart']), (l) => tun3(shCount(l))]), quick: joinC(2) },
  { id: '2B15-4', unit: 34, rounds: 6, gen: seqOf([nxtS('fill', 'shape'), skipS([2, 3, 4, 5, 10]), (l) => nxtS('spot', pick(['color', 'shape']))(l), hookS([3, 4]), (l) => nxtS('fill', pick(['size', 'turn', 'both']))(l), hopFar]), quick: nxtS('fill', 'shape', 1) },
  { id: '2B15-5', unit: 34, rounds: 6, gen: seqOf([solS('roll'), soName(false), solS('like'), soName(true), solS('flat'), (l) => fish3(soCount(l))]), quick: soName(false) },
  { id: '2B15-6', unit: 34, rounds: 10, big: true, gen: seqOf([sidesS('st'), shpS('quad'), nxtS('fill', 'both'), solS('like'), (l) => tun3(shQ('all')(l)), shpS(['semi', 'quart']), nxtS('spot', 'turn'), soName(true), sidesS('co'), solS(['roll', 'flat'])]) },
];
