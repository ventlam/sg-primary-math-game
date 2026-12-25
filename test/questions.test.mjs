// 用真的出题代码，每一站、每一档各出很多题，看题目本身对不对
import test from 'node:test';
import assert from 'node:assert/strict';
import { STATIONS } from '../site/js/levels.js';

const value = (label) => label.split(' ').reduce((acc, tok, i, all) => (i % 2 ? acc : acc + (i && all[i - 1] !== '+' ? -1 : 1) * +tok), 0);
const KINDS = new Set(['count', 'build', 'hop', 'compare', 'board', 'alight', 'fact', 'three', 'ask', 'tunnel', 'fish', 'pad', 'fix', 'order', 'ticket', 'pair', 'eq', 'share', 'grp', 'figs', 'paint', 'join']);

function check(sp, where) {
  assert.ok(KINDS.has(sp.kind), `${where}: 没见过的题型 ${sp.kind}`);
  if (typeof sp.ans === 'number') assert.ok(Number.isInteger(sp.ans) && sp.ans >= 0 && sp.ans <= 40, `${where}: 答案 ${sp.ans} 出了范围`);
  if (sp.opts && typeof sp.ans === 'number') {
    assert.ok(sp.opts.includes(sp.ans), `${where}: 选项里没有答案 ${sp.ans}`);
    assert.equal(new Set(sp.opts).size, sp.opts.length, `${where}: 选项有重复 ${sp.opts}`);
    assert.ok(sp.opts.length >= 3, `${where}: 选项太少`);
  }
  if (sp.kind === 'fact') assert.equal(sp.ans, sp.op === '+' ? sp.a + sp.b : sp.a - sp.b, where);
  if (sp.kind === 'board') assert.equal(sp.ans, sp.a + sp.b, where);
  if (sp.kind === 'alight') { assert.equal(sp.ans, sp.a - sp.b, where); assert.ok(sp.b >= 1 && sp.b <= sp.a, where); }
  if (sp.kind === 'three') assert.equal(sp.ans, sp.g[0] + sp.g[1] + sp.g[2], where);
  if (sp.kind === 'build') assert.ok(sp.n >= 10 && sp.n <= 40, where);
  if (sp.kind === 'hop') { assert.ok(sp.b > sp.a && sp.b <= 40, where); if (sp.tensOnly) assert.equal((sp.b - sp.a) % 10, 0, where); }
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
}

test('一共二十站，每站六题，大站十题', () => {
  assert.equal(STATIONS.length, 20);
  for (const st of STATIONS) assert.equal(st.rounds, st.big ? 10 : 6);
});

STATIONS.forEach((st, si) => {
  test(`第 ${si + 1} 站：三档难度出的题都对`, () => {
    for (let rep = 0; rep < 400; rep++) for (const lvl of [1, 2, 3]) for (const scaf of [false, true]) {
      const ri = rep % st.rounds, where = `第 ${si + 1} 站 第 ${lvl} 档 第 ${ri + 1} 题`;
      check(st.gen(lvl, ri, scaf), where);
      if (st.quick) check(st.quick(lvl), where + '（热身）');
    }
  });
});
