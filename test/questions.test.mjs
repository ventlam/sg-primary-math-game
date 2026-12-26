// 用真的出题代码，每一站、每一档各出很多题，看题目本身对不对
import test from 'node:test';
import assert from 'node:assert/strict';
import { STATIONS, setCur, fmt, breakup } from '../site/js/levels.js';

const value = (label) => label.split(' ').reduce((acc, tok, i, all) => (i % 2 ? acc : acc + (i && all[i - 1] !== '+' ? -1 : 1) * +tok), 0);
const KINDS = new Set(['count', 'build', 'hop', 'compare', 'board', 'alight', 'fact', 'three', 'ask', 'tunnel', 'fish', 'pad', 'fix', 'order', 'ticket', 'pair', 'eq', 'share', 'grp', 'figs', 'paint', 'join', 'adj', 'chart', 'clock', 'pay']);

function check(sp, where, hi = 40) {
  assert.ok(KINDS.has(sp.kind), `${where}: 没见过的题型 ${sp.kind}`);
  if (typeof sp.ans === 'number') assert.ok(Number.isInteger(sp.ans) && sp.ans >= 0 && sp.ans <= (sp.unit === 'time' ? 775 : hi), `${where}: 答案 ${sp.ans} 出了范围`);
  if (sp.opts && typeof sp.ans === 'number') {
    assert.ok(sp.opts.includes(sp.ans), `${where}: 选项里没有答案 ${sp.ans}`);
    assert.equal(new Set(sp.opts).size, sp.opts.length, `${where}: 选项有重复 ${sp.opts}`);
    assert.ok(sp.opts.length >= 3, `${where}: 选项太少`);
  }
  if (sp.kind === 'fact') assert.equal(sp.ans, sp.op === '+' ? sp.a + sp.b : sp.a - sp.b, where);
  if (sp.kind === 'board') assert.equal(sp.ans, sp.a + sp.b, where);
  if (sp.kind === 'alight') { assert.equal(sp.ans, sp.a - sp.b, where); assert.ok(sp.b >= 1 && sp.b <= sp.a, where); }
  if (sp.kind === 'three') assert.equal(sp.ans, sp.g[0] + sp.g[1] + sp.g[2], where);
  if (sp.kind === 'build') assert.ok(sp.n >= 10 && sp.n <= hi, where);
  if (sp.kind === 'hop') { assert.ok(sp.b > sp.a && sp.b <= hi, where); assert.ok(sp.a <= 40, `${where}: 数轴上出发的站太靠后`); if (sp.tensOnly) assert.equal((sp.b - sp.a) % 10, 0, where); }
  if (sp.kind === 'compare') assert.notEqual(sp.x, sp.y, where);
  if (sp.kind === 'fix') { assert.equal(sp.seq[sp.gap], sp.ans, where); for (const v of sp.seq) if (v !== sp.ans) assert.ok(!sp.opts.includes(v), `${where}: 选项里有画面上已经有的数`); }
  if (sp.kind === 'order') assert.equal(new Set(sp.nums).size, sp.nums.length, `${where}: 要排的数有重复`);
  if (sp.kind === 'ticket') {
    assert.ok(sp.tix.filter((x) => x.ok).length >= 2 && sp.tix.some((x) => !x.ok), `${where}: 对的票要有两张以上，也要有错的`);
    assert.equal(new Set(sp.tix.map((x) => x.label)).size, sp.tix.length, `${where}: 有两张一样的票`);
    for (const x of sp.tix) assert.equal(value(x.label) === sp.n, x.ok, `${where}: 票 ${x.label} 和 ${sp.n} 对不上`);
  }
  if (sp.kind === 'pair') { const left = sp.nums.slice().sort((a, b) => a - b); while (left.length) assert.equal(left.shift() + left.pop(), sp.sum, `${where}: 凑不成 ${sp.sum}`); }
  if (sp.kind === 'eq') assert.equal(sp.ans, sp.g * sp.k, where);
  if (sp.kind === 'share') assert.equal(sp.n, sp.g * sp.ans, where);
  if (sp.kind === 'grp') assert.equal(sp.n, sp.k * sp.ans, where);
  if (sp.kind === 'figs') {
    assert.equal(sp.items.filter((x) => x.ok).length, 1, `${where}: 只能有一个对的图`);
    assert.equal(new Set(sp.items.map((x) => x.shape + x.cut + (x.shade || ''))).size, sp.items.length, `${where}: 有两个一样的图`);
  }
  if (sp.kind === 'paint') assert.ok(sp.need >= 1, where);
  if (sp.kind === 'join') assert.ok(sp.ans === 2 || sp.ans === 4, where);
  if (sp.kind === 'adj') { assert.equal(sp.ans, sp.op === '+' ? sp.a + sp.b : sp.a - sp.b, where); assert.ok(sp.a >= 10 && sp.b >= 10 && sp.ans >= 10 && sp.ans <= 99, `${where}: ${sp.show} 出了范围`); }
  // 第 18、19 章：带单位的答案。时间是从 0 点算起的分钟数，钱是多少个最小的钱
  if (sp.unit === 'time') {
    assert.ok(sp.ans >= 60 && sp.ans % 5 === 0, `${where}: 时间 ${sp.ans} 不在钟面上`);
    for (const v of sp.opts || []) assert.ok(v >= 60 && v <= 775 && v % 5 === 0, `${where}: 选项 ${v} 不在钟面上`);
    assert.match(fmt(sp.ans, 'time'), /^\d{1,2}:\d\d$/, where);
  }
  if (sp.unit && sp.unit !== 'time') { assert.ok(sp.ans >= 1, `${where}: 钱不能是 0`); for (const v of sp.opts || []) assert.ok(v >= 1, `${where}: 选项里有 0 或负的钱`); if (sp.unit === 'jiao') assert.ok(sp.ans <= 10, `${where}: 角只到 1 元`); }
  if (sp.kind === 'clock') {
    assert.notEqual(sp.start, sp.ans, `${where}: 钟一开始就是对的`);
    const d = (sp.ans - sp.start + 720) % 720, step = sp.type === 'hour' ? 60 : sp.type === 'half' ? 30 : 5;
    assert.equal(d % step, 0, `${where}: 用这一站的按钮拨不到 ${sp.show}`);
    assert.ok(Math.floor(d / 60) + (d % 60 >= 30 ? 1 : 0) + ((d % 60) % 30) / 5 <= 12, `${where}: 要按太多下`);
    if (sp.type === 'hour') assert.equal(sp.ans % 60, 0, where);
    if (sp.type === 'half') assert.equal(sp.ans % 60, 30, where);
  }
  if (sp.kind === 'pay') {
    const put = breakup(sp.ans, sp.den);
    assert.equal(put.reduce((x, y) => x + y, 0), sp.ans, `${where}: 用钱包里的钱凑不出 ${sp.show}`);
    assert.ok(put.length >= 1 && put.length <= 9, `${where}: 要放 ${put.length} 个钱，太多了`);
  }
  if (sp.pic && sp.pic.t === 'purse') assert.equal(sp.pic.items.reduce((x, y) => x + y, 0), sp.ans, `${where}: 画出来的钱加起来不是答案`);
  if (sp.pic && sp.pic.t === 'tags' && sp.sayk[0] === 'shopSum') assert.equal(sp.pic.prices.reduce((x, y) => x + y, 0), sp.ans, `${where}: 两个价钱加起来不是答案`);
  if (sp.pic && sp.pic.t === 'change') assert.equal(sp.pic.have.reduce((x, y) => x + y, 0) - sp.pic.price, sp.ans, `${where}: 找的钱不对`);
  if (sp.pic && sp.pic.t === 'clock') assert.equal(sp.pic.m, sp.ans, `${where}: 画的钟和答案不一样`);
  if (sp.kind === 'chart') {
    assert.equal(sp.ans, (sp.r0 + sp.row) * 10 + sp.col + 1, where); assert.ok(sp.r0 + 5 <= 10 && sp.ans >= 1 && sp.ans <= 100, where);
    assert.ok(!sp.hide.includes(sp.row * 10 + sp.col), `${where}: 问号那一格不该再藏一次`);
    const shown = (dr, dc) => { const rr = sp.row + dr, cc = sp.col + dc; return rr >= 0 && rr < 5 && cc >= 0 && cc < 10 && !sp.hide.includes(rr * 10 + cc); };
    assert.ok(shown(0, -1) || shown(0, 1) || shown(-1, 0) || shown(1, 0) || (shown(0, -sp.col) && shown(-sp.row, 0)), `${where}: 问号旁边一个数都没有，推不出来`);
    for (let i = 0; i < 50; i++) if (!sp.hide.includes(i) && i !== sp.row * 10 + sp.col) assert.ok(!sp.opts.includes(sp.r0 * 10 + i + 1), `${where}: 选项里有表上已经有的数`);
  }
  // 牌子上写着算式的题，算式和答案要对得上
  if (sp.card && /^\d+ [+−] \d+$/.test(sp.card)) { const [a, op, b] = sp.card.split(' '); assert.equal(sp.ans, op === '+' ? +a + +b : +a - +b, `${where}: ${sp.card}`); }
}

test('一共四十四站，每站六题，大站十题', () => {
  assert.equal(STATIONS.length, 44);
  for (const st of STATIONS) assert.equal(st.rounds, st.big ? 10 : 6);
});

STATIONS.forEach((st, si) => {
  test(`第 ${si + 1} 站：三档难度出的题都对`, () => {
    // 认钱的几站，中文出人民币，英文出美元，两种都查
    for (const cur of si >= 39 ? ['zh', 'en'] : ['zh']) for (let rep = 0; rep < 400; rep++) for (const lvl of [1, 2, 3]) for (const scaf of [false, true]) {
      setCur(cur);
      const ri = rep % st.rounds, where = `第 ${si + 1} 站 第 ${lvl} 档 第 ${ri + 1} 题${cur === 'en' ? '（美元）' : ''}`, hi = si >= 20 ? 100 : 40;
      check(st.gen(lvl, ri, scaf), where, hi);
      if (st.quick) check(st.quick(lvl), where + '（热身）', hi);
    }
  });
});
