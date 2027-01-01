// 用真的出题代码，每一站、每一档各出很多题，看题目本身对不对
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { session, busiest } from '../tools/session.mjs';
import { STATIONS, V1_IDS, HEAR, numWord, setCur, fmt, breakup, SENSE, cardEq, fixable } from '../site/js/levels.js';
import { SH2, stOf, cvOf, nameOf, baseOf, ROLLS } from '../site/js/geo.js';

const value = (label) => label.split(' ').reduce((acc, tok, i, all) => (i % 2 ? acc : acc + (i && all[i - 1] !== '+' ? -1 : 1) * +tok), 0);
const KINDS = new Set(['parts', 'make', 'nth', 'gr2', 'sides', 'shp', 'nxt', 'count', 'build', 'hop', 'compare', 'board', 'alight', 'fact', 'three', 'ask', 'tunnel', 'fish', 'pad', 'fix', 'order', 'ticket', 'pair', 'eq', 'share', 'grp', 'figs', 'paint', 'join', 'adj', 'chart', 'clock', 'pay', 'len', 'rope', 'units', 'match', 'graph', 'ruler', 'sense', 'scale', 'bal', 'heavy', 'dial', 'split', 'cmp3', 'zoom', 'bond', 'bar', 'fam', 'arr', 'sent', 'col', 'colfix', 'regroup', 'near', 'sym', 'purses', 'spend', 'cutbar', 'fpick', 'hook', 'mend', 'span', 'tank', 'pour']);

// 从这些牌子里挑 m 块，加起来正好是 n，有几种挑法
const ways = (c, m, n) => (m === 0 ? +(n === 0) : c.reduce((a, v, i) => a + ways(c.slice(i + 1), m - 1, n - v), 0));
const dg3 = (n) => [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
function check(sp, where, hi = 40, carry = false) {
  assert.ok(KINDS.has(sp.kind), `${where}: 没见过的题型 ${sp.kind}`);
  if (typeof sp.ans === 'number' && !sp.frac) assert.ok(Number.isInteger(sp.ans) && sp.ans >= 0 && sp.ans <= (sp.unit === 'time' ? 775 : hi), `${where}: 答案 ${sp.ans} 出了范围`);
  if (sp.opts && typeof sp.ans === 'number') {
    assert.ok(sp.opts.includes(sp.ans), `${where}: 选项里没有答案 ${sp.ans}`);
    assert.equal(new Set(sp.opts).size, sp.opts.length, `${where}: 选项有重复 ${sp.opts}`);
    assert.ok(sp.opts.length >= (sp.yn ? 2 : 3), `${where}: 选项太少`);
  }
  if (sp.kind === 'fact') assert.equal(sp.ans, sp.op === '+' ? sp.a + sp.b : sp.a - sp.b, where);
  if (sp.kind === 'board') assert.equal(sp.ans, sp.a + sp.b, where);
  if (sp.kind === 'alight') { assert.equal(sp.ans, sp.a - sp.b, where); assert.ok(sp.b >= 1 && sp.b <= sp.a, where); }
  if (sp.kind === 'three') { assert.ok(sp.g.length === 2 || sp.g.length === 3, where); assert.equal(sp.ans, sp.g.reduce((x, y) => x + y, 0), where); }
  if (sp.kind === 'build') assert.ok(sp.n >= 10 && sp.n <= hi, where);
  if (sp.kind === 'hop' && sp.far) { assert.ok((sp.b === 100 && sp.max === 100 && sp.a >= 10 && sp.a < 100) || (sp.b === 10 && sp.max === 10 && sp.onesOnly && sp.a >= 1 && sp.a < 10), where); assert.equal(sp.ans, sp.b - sp.a, where); assert.ok(sp.opts.includes(sp.ans) && (sp.b === 10 || !sp.opts.includes(sp.a)), `${where}: 选项 ${sp.opts}`); assert.equal(sp.show, `${sp.a} + ? = ${sp.b}`, where); }
  // 接着数、往回数：从 a 号站开 k 站，停在 b 号站，都在 0 到 10 的线路上
  if (sp.kind === 'hop' && sp.steps) { assert.ok((sp.max === 10 || sp.max === 20) && sp.onesOnly && sp.k >= 1 && sp.k <= 6 && sp.a >= 0 && sp.a <= sp.max && sp.b >= 0 && sp.b <= sp.max, where); assert.equal(sp.b, sp.op === '+' ? sp.a + sp.k : sp.a - sp.k, where); assert.equal(sp.ans, sp.b, where); }
  // 数的分与合：n 位分坐两车，红车 a 位，蓝车就是 n − a 位；两车都有人
  if (sp.kind === 'parts') { assert.ok(sp.n >= 5 && sp.n <= 10 && sp.a >= 1 && sp.a < sp.n, where); assert.equal(sp.ans, sp.n - sp.a, where); assert.ok(sp.opts.every((v) => v >= 0 && v <= 10), `${where}: 选项 ${sp.opts}`); }
  if (sp.kind === 'hop' && !sp.far && !sp.steps) { assert.ok(sp.b > sp.a && sp.b <= hi, where); assert.ok(sp.a <= 40, `${where}: 数轴上出发的站太靠后`); if (sp.tensOnly) assert.equal((sp.b - sp.a) % 10, 0, where); }
  if (sp.kind === 'compare') assert.notEqual(sp.x, sp.y, where);
  if (sp.kind === 'fix') { assert.equal(sp.seq[sp.gap], sp.ans, where); for (const v of sp.seq) if (v !== sp.ans) assert.ok(!sp.opts.includes(v), `${where}: 选项里有画面上已经有的数`); }
  if (sp.kind === 'order') assert.equal(new Set(sp.nums).size, sp.nums.length, `${where}: 要排的数有重复`);
  if (sp.kind === 'ticket') {
    assert.ok(sp.tix.filter((x) => x.ok).length >= 2 && sp.tix.some((x) => !x.ok), `${where}: 对的票要有两张以上，也要有错的`);
    assert.equal(new Set(sp.tix.map((x) => x.label)).size, sp.tix.length, `${where}: 有两张一样的票`);
    for (const x of sp.tix) assert.equal(value(x.label) === sp.n, x.ok, `${where}: 票 ${x.label} 和 ${sp.n} 对不上`);
  }
  if (sp.kind === 'pair' && sp.frac) { for (const v of sp.nums) assert.equal(sp.nums.filter((w) => w !== v && w % 100 === v % 100 && Math.floor(w / 100) + Math.floor(v / 100) === v % 100).length, 1, `${where}: ${v} 能凑的不是正好一个`); }
  else if (sp.kind === 'pair') { const left = sp.nums.slice().sort((a, b) => a - b); while (left.length) assert.equal(left.shift() + left.pop(), sp.sum, `${where}: 凑不成 ${sp.sum}`); }
  if (sp.kind === 'eq') assert.equal(sp.ans, sp.g * sp.k, where);
  if (sp.kind === 'hook') { assert.equal(sp.ans, sp.to * sp.k, where); assert.ok(sp.g !== sp.to && Math.min(sp.g, sp.to) >= 2 && Math.max(sp.g, sp.to) <= 10 && Math.abs(sp.g - sp.to) <= 2, `${where}: ${sp.g} 节改成 ${sp.to} 节`); assert.ok(!sp.opts.includes(sp.g * sp.k), `${where}: 选项里有上面那道的得数`); }
  if (sp.kind === 'mend') {
    const d = sp.v % 100, N = d * sp.m, good = sp.at.map((_, i) => (i + 1) * sp.m); assert.equal(sp.at.length, d - 1, where); assert.ok(N <= 10, `${where}: 最多十格，再多手机上点不准`);
    assert.ok(sp.at.every((v, i) => v > (i ? sp.at[i - 1] : 0) && v < N), `${where}: 切线 ${sp.at} 有重叠`); assert.ok(sp.at.some((v, i) => v !== good[i]), `${where}: 一开始就是对的`);
    const at = sp.at.slice(); for (let b = 0; b < at.length; b++) while (at[b] !== good[b]) { at[b] += at[b] < good[b] ? 1 : -1; assert.ok(at[b] > (b ? at[b - 1] : 0) && at[b] < (b + 1 < at.length ? at[b + 1] : N), `${where}: 从左到右挪，中间会卡住`); }
  }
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
  if (sp.unit && sp.unit !== 'time' && sp.unit !== 'so' && typeof sp.ans === 'number' && sp.kind !== 'purses') { assert.ok(sp.ans >= 1, `${where}: 钱不能是 0`); for (const v of sp.opts || []) assert.ok(v >= 1, `${where}: 选项里有 0 或负的钱`); if (sp.unit === 'jiao') assert.ok(sp.ans <= 10, `${where}: 角只到 1 元`); }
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
  // 第 10、11 章：长度、比多少、图表
  if (sp.kind === 'len') {
    assert.equal(new Set(sp.L).size, sp.L.length, `${where}: 有两条一样长`); for (const v of sp.L) assert.ok(v >= 60 && v <= 1180, `${where}: 长度 ${v} 画不下`);
    if (sp.mode === 'gap') { assert.equal(sp.L.filter((v) => v === sp.G).length, 1, `${where}: 正好的木板要有一块`); for (const v of sp.L) if (v !== sp.G) assert.ok(Math.abs(v - sp.G) >= 60, `${where}: 木板 ${v} 和缺口 ${sp.G} 差得太少，看不出来`); }
    else for (let i = 0; i < sp.L.length; i++) { assert.ok(sp.off[i] + sp.L[i] <= 1190, `${where}: 彩带伸到板子外面了`); for (let j = 0; j < i; j++) assert.ok(Math.abs(sp.L[i] - sp.L[j]) >= 70, `${where}: 两条只差 ${Math.abs(sp.L[i] - sp.L[j])}，看不出来`); }
  }
  if (sp.kind === 'rope') { assert.ok(sp.L.length === 2 || sp.L.length === 3, where); for (let i = 0; i < sp.L.length; i++) { assert.ok(sp.L[i] >= 260 && sp.L[i] <= 540, `${where}: ${sp.L[i]} 画不下`); for (let j = 0; j < i; j++) assert.ok(Math.abs(sp.L[i] - sp.L[j]) >= 50, `${where}: 两个只差 ${Math.abs(sp.L[i] - sp.L[j])}`); } }
  if (sp.kind === 'units') { assert.equal(sp.ans, sp.n, where); assert.ok(sp.n >= 3 && sp.n <= 12, where); }
  if (sp.pic && sp.pic.t === 'bar') assert.equal(sp.pic.n, sp.ans, `${where}: 画的方块数不是答案`);
  if (sp.kind === 'ask' && sp.scene.type === 'bars2') { assert.equal(Math.abs(sp.scene.a - sp.scene.b), sp.ans, where); assert.ok(sp.ans >= 1 && Math.max(sp.scene.a, sp.scene.b) <= 10 && Math.min(sp.scene.a, sp.scene.b) >= 1, where); }
  if (sp.kind === 'match' || (sp.kind === 'ask' && sp.scene.type === 'rows')) {
    const red = sp.red ?? sp.scene.red, blue = sp.blue ?? sp.scene.blue, q = sp.q ?? sp.prompt[0];
    assert.equal(Math.abs(red - blue), sp.ans, where); assert.ok(sp.ans >= 1 && Math.max(red, blue) <= 10 && Math.min(red, blue) >= 1, `${where}: 两队 ${red}、${blue} 排不下`);
    assert.equal(q, sp.mode === 'fill' || /^few/.test(q) ? (red < blue ? 'fewRed' : 'fewBlue') : red > blue ? 'moreRed' : 'moreBlue', `${where}: 问的队和人数对不上`);
    if (sp.mode === 'fill') assert.equal(sp.tell, red < blue ? 'fillRed' : 'fillBlue', where);
  }
  if (sp.pic && sp.pic.t === 'model') {
    const { red, blue } = sp.pic, k = sp.sayk[0]; assert.equal(Math.abs(red - blue), sp.ans, where); assert.ok(sp.ans >= 1 && Math.max(red, blue) <= 20 && Math.min(red, blue) >= 2, where);
    assert.deepEqual(sp.sayk[1], { a: red, b: blue }, where); assert.equal(k, { true: red > blue ? 'cmpMoreRed' : 'cmpMoreBlue', false: red < blue ? 'cmpFewRed' : 'cmpFewBlue' }[/More/.test(k)], `${where}: 问的队和人数对不上`);
  }
  if (sp.kind === 'graph') {
    const mx = Math.max(...sp.c), mn = Math.min(...sp.c); assert.ok(sp.c.length >= 3 && sp.c.length <= 4 && mn >= 1 && mx <= 6, where); assert.equal(new Set(sp.ico).size, sp.c.length, where);
    assert.equal(sp.c.filter((v) => v === mx).length, 1, `${where}: 最多的有两种`); assert.equal(sp.c.filter((v) => v === mn).length, 1, `${where}: 最少的有两种`);
    if (sp.build) { assert.ok(sp.pile.length <= 20, `${where}: 要送 ${sp.pile.length} 个去排队，太多了`); sp.c.forEach((n, k) => assert.equal(sp.pile.filter((x) => x === k).length, n, where)); }
    if (sp.ask === 'most') assert.equal(sp.c[sp.pickK], mx, where); if (sp.ask === 'least') assert.equal(sp.c[sp.pickK], mn, where);
    if (sp.ask === 'n') assert.equal(sp.c[sp.hl[0]], sp.ans, where); if (sp.ask === 'more') { assert.equal(Math.abs(sp.c[sp.hl[0]] - sp.c[sp.hl[1]]), sp.ans, where); assert.ok(sp.ans >= 1, where); }
  }
  // 二年级：三位数
  if (sp.kind === 'dial') {
    assert.ok(Number.isInteger(sp.n) && sp.n >= 100 && sp.n <= 999, `${where}: 要拨的数 ${sp.n} 出了范围`);
    if (sp.src === 'expand') assert.equal(sp.card.split(' + ').reduce((a, b) => a + +b, 0), sp.n, `${where}: ${sp.card} 加起来不是 ${sp.n}`);
    if (sp.src === 'words') { const m = sp.card.match(/\d+/g).map(Number); assert.ok(m.length >= 1 && m.length <= 3, where); if (m.length === 1 && m[0] > 9) assert.equal(m[0] * 10, sp.n, where); }
    if (sp.src === 'hear') { assert.ok(HEAR.flat().includes(sp.n), `${where}: ${sp.n} 没有录音`); assert.ok(sp.hear === numWord(sp.n, 'zh') || sp.hear === numWord(sp.n, 'en'), where); }
    else assert.equal(sp.hear, null, where);
    if (sp.src !== 'blocks') assert.ok(sp.src === 'hear' || sp.card, `${where}: 牌子上没有字`);
  }
  if (sp.kind === 'split') {
    assert.equal(sp.parts.reduce((a, b) => a + b, 0), sp.n, where); assert.ok(sp.parts.length >= 2, `${where}: ${sp.n} 只拆得出一块`);
    assert.equal(new Set(sp.cards).size, sp.cards.length, `${where}: 有两块一样的牌子 ${sp.cards}`);
    for (const v of sp.parts) assert.ok(sp.cards.includes(v), `${where}: 牌子里没有 ${v}`);
    assert.ok(sp.cards.length > sp.parts.length && sp.cards.length <= 7, `${where}: 牌子 ${sp.cards.length} 块`);
    assert.equal(ways(sp.cards, sp.parts.length, sp.n), 1, `${where}: ${sp.n} 从 ${sp.cards} 里不止一种凑法`); assert.ok(sp.cards.length - sp.parts.length >= sp.parts.length, `${where}: 错的牌子太少 ${sp.cards}`);
  }
  if (sp.kind === 'cmp3') {
    assert.notEqual(sp.a, sp.b, where); for (const v of [sp.a, sp.b]) assert.ok(v >= 100 && v <= 999, `${where}: ${v}`);
    assert.equal(sp.ans, sp.ask === 'big' ? Math.max(sp.a, sp.b) : Math.min(sp.a, sp.b), where);
    if (sp.direct) assert.notEqual(Math.floor(sp.a / 100), Math.floor(sp.b / 100), `${where}: 直接问的题，百位要不一样`);
  }
  if (sp.kind === 'zoom') { assert.ok(sp.n > 100 && sp.n < 990, where); assert.ok(sp.depth === 2 ? sp.n % 10 === 0 && sp.n % 100 !== 0 : sp.depth === 3 && sp.n % 10 !== 0, `${where}: ${sp.n} 放大 ${sp.depth} 次找不到`); }
  if (sp.kind === 'bond') {
    assert.equal(sp.ans, sp.op === '+' ? sp.a + sp.b : sp.a - sp.b, where);
  }
  if (sp.kind === 'bond' && sp.ways) {
    // 20 以内的两种拆法：拆后面的数，或者拆前面的数。能用上十的才算对，一张牌子上的两个数加起来是被拆的那个数
    const W = sp.ways, ok = W.filter((w) => w.ok);
    assert.ok(sp.a <= 18 && sp.b >= 2 && sp.b <= 9 && sp.ans >= 2 && sp.ans <= 18, `${where}: ${sp.show} 出了 20 以内`);
    assert.ok(sp.op === '+' ? sp.a <= 9 && sp.ans >= 11 : sp.a >= 11 && sp.ans <= 9, `${where}: ${sp.show} 用不着凑十`);
    assert.ok(W.length >= 3 && W.length <= 4 && W.some((w) => !w.ok), `${where}: 要有三四种拆法，里面要有错的`);
    for (const w of W) {
      const [x, y] = w.pair, n = w.of === 'a' ? sp.a : sp.b; assert.equal(x + y, n, `${where}: ${x} 和 ${y} 合起来不是 ${n}`); assert.ok(x >= 1 && y >= 1, where);
      const ten = sp.op === '+' ? (w.of === 'b' ? sp.a + x === 10 || sp.a + y === 10 : x + sp.b === 10 || y + sp.b === 10) : w.of === 'b' ? sp.a - x === 10 || sp.a - y === 10 : x === 10 || y === 10;
      assert.equal(ten, w.ok, `${where}: ${sp.show} 的拆法 ${x} , ${y} 对错标反了`);
    }
    assert.equal(new Set(W.map((w) => w.of + w.pair.slice().sort().join())).size, W.length, `${where}: 有两种一样的拆法（3 和 1、1 和 3 算一种）`);
    assert.ok(ok.some((w) => w.of === 'b'), `${where}: 没有拆后面的数的对的拆法`);
    if (sp.two) assert.equal(ok.length, 2, `${where}: 第三档要两种对的拆法`);
  }
  if (sp.kind === 'bond' && !sp.ways) {
    assert.ok(sp.pairs.length >= 3 && sp.pairs.length <= 4, `${where}: 拆法有 ${sp.pairs.length} 张`);
    for (const [x, y] of sp.pairs) { assert.equal(x + y, sp.b, `${where}: ${x} 和 ${y} 合起来不是 ${sp.b}`); assert.ok(x >= 1 && y >= 1, where); }
    const step = sp.hund ? 100 : 10, ten = (x) => (sp.op === '+' ? sp.a + x : sp.a - x) % step === 0;   // hund：拆的是几个十，先到整百
    assert.equal(new Set(sp.pairs.map((pr) => [...pr].sort((a, b) => a - b).join())).size, sp.pairs.length, `${where}: 有两张拆法是同样两个数 ${JSON.stringify(sp.pairs)}`);
    if (sp.hund) for (const [x, y] of sp.pairs) assert.ok(x % 10 === 0 && y % 10 === 0 && sp.a % 10 === 0, where);
    assert.deepEqual(sp.pairs.map((pr, k) => (ten(pr[0]) ? k : -1)).filter((k) => k >= 0), [sp.good], `${where}: 能凑成整十的拆法要正好一种`);
    assert.equal(new Set(sp.pairs.map((pr) => pr[0])).size, sp.pairs.length, `${where}: 有两种一样的拆法`);
    assert.ok(sp.op === '+' ? (sp.a % step) + sp.b > step : sp.a % step < sp.b, `${where}: ${sp.show} 用不着凑整十`);
  }
  if (sp.kind === 'col' || sp.kind === 'colfix' || sp.kind === 'regroup') {
    assert.equal(sp.ans, sp.op === '+' ? sp.a + sp.b : sp.a - sp.b, where); assert.ok(sp.a >= 100 && sp.b >= 10 && sp.ans >= 1 && sp.ans <= 999, `${where}: ${sp.show}`);
    assert.equal(sp.show, `${sp.a} ${sp.op === '+' ? '+' : '−'} ${sp.b}`, where);
  }
  if (sp.kind === 'col') assert.ok(['auto', 'tap', 'none'].includes(sp.help), where);
  if (sp.kind === 'colfix') {
    const D = dg3(sp.ans); assert.ok(sp.ans >= 100 && sp.shown[0] >= 1, `${where}: 答案和写出来的都要是三位数`);
    assert.deepEqual(sp.shown.map((v, k) => (v !== D[k] ? k : -1)).filter((k) => k >= 0), [sp.k], `${where}: 要正好有一位是错的`);
    assert.ok(sp.shown.every((v) => Number.isInteger(v) && v >= 0 && v <= 9), where);
  }
  if (sp.kind === 'regroup') {
    const A = dg3(sp.a), B = dg3(sp.b);
    if (sp.op === '+') assert.ok(A[2] + B[2] >= 10 || A[1] + B[1] >= 10, `${where}: ${sp.show} 没有满十的，用不着换`);
    else assert.ok(A[2] < B[2] || A[1] < B[1], `${where}: ${sp.show} 都够拿，用不着拆`);
  }
  if (sp.pic && (sp.pic.t === 'pw' || sp.pic.t === 'cmpb') && sp.kind !== 'fam') {
    assert.equal(sp.ans, sp.op === '+' ? sp.x + sp.y : sp.x - sp.y, `${where}: ${sp.show}`); assert.ok(sp.ans > 0, where);
    const q = sp.pic;
    if (q.t === 'pw') { const w = q.w ?? sp.ans, b = q.b ?? sp.ans; assert.equal(q.a + b, w, `${where}: 线段图的两段加起来不是一整条`); assert.ok((q.w == null) !== (q.b == null), `${where}: 要正好有一处是问号`); }
    else { const big = q.big ?? sp.ans, small = q.small ?? sp.ans, diff = q.diff ?? sp.ans; assert.equal(small + diff, big, `${where}: 线段图的长短对不上`); assert.equal([q.big, q.small, q.diff].filter((v) => v == null).length, 1, `${where}: 要正好有一处是问号`); }
    // 第 2 章还没学进位、退位：两段相加每一位都不超过 9。第 3 章起可以进位
    const [m, k] = sp.op === '+' ? [sp.x, sp.y] : [sp.y, sp.ans];
    if (!carry && !sp.story) for (const d of [1, 10, 100]) assert.ok((Math.floor(m / d) % 10) + (Math.floor(k / d) % 10) <= 9, `${where}: ${sp.show} 要进位或退位`);
  }
  if (sp.story && sp.kind === 'bar') {
    // 带着一件事的题：20 以内，要用到十；故事里的数就是算式里的两个数；挑图的时候另一张图算出来不是这个答案
    assert.ok(hi <= 10 ? sp.x <= 10 && sp.y >= 1 && sp.ans >= 1 && sp.ans <= 10 && !sp.models : sp.x <= 18 && sp.y >= 2 && sp.ans >= 2 && sp.ans <= 18, `${where}: ${sp.show} 出了范围`);   // 一年级上册的小故事：10 以内，不挑线段图
    assert.deepEqual(sp.story.map(([, v]) => v && v.n).filter((v) => v != null).sort(), [sp.x, sp.y].sort(), `${where}: 故事里的数和算式 ${sp.show} 对不上`);
    assert.ok(sp.story.length >= 3 && sp.story.length <= 4 && /^q/.test(sp.story[sp.story.length - 1][0]), `${where}: 故事要三四句，最后一句是问句`);
    if (sp.models) {
      assert.equal(sp.models.length, 2, where); assert.equal(sp.models[sp.good], sp.pic, `${where}: 标成对的那张图不是这道题的图`);
      const m = sp.models[1 - sp.good], got = m.t === 'pw' ? (m.w == null ? m.a + m.b : m.w - m.a) : m.diff == null ? m.big - m.small : m.big == null ? m.small + m.diff : m.big - m.diff;
      assert.notEqual(got, sp.ans, `${where}: 另一张图算出来也是 ${sp.ans}`); assert.ok(got > 0, `${where}: 另一张图画不出来`);
    } else assert.ok(sp.good === -1, where);
  }
  if (sp.kind === 'fam' && sp.pic.t !== 'arr') {
    const [a, b, w] = sp.nums; assert.equal(a + b, w, where); assert.ok(a !== b && w <= 18, where);
    assert.deepEqual(sp.pic.t === 'pw' ? [sp.pic.a, sp.pic.b, sp.pic.w] : [sp.pic.small, sp.pic.diff, sp.pic.big], sp.nums, `${where}: 图上的数和算式里的数不一样`);
    assert.ok(sp.tix.filter((x) => x.ok).length === 3 && sp.tix.some((x) => !x.ok) && sp.tix.length <= 5, `${where}: 要三道对的，一两道错的`);
    assert.equal(new Set(sp.tix.map((x) => x.label)).size, sp.tix.length, `${where}: 有两道一样的算式`);
    for (const x of sp.tix) { const m = x.label.match(/^(\d+) ([+−]) (\d+) = (\d+)$/); assert.ok(m, `${where}: ${x.label}`); assert.equal((m[2] === '+' ? +m[1] + +m[3] : +m[1] - +m[3]) === +m[4], x.ok, `${where}: ${x.label} 对错标反了`); for (const v of [m[1], m[3], m[4]]) assert.ok(sp.nums.includes(+v), `${where}: ${x.label} 里有图上没有的数`); }
  }
  // 第二册的乘法和除法（第 6、7 章）
  const val = (e) => { const [l, r] = e.split(' = '), [a, op, b] = l.split(' '), v = op === '×' ? a * b : op === '÷' ? a / b : op === '+' ? +a + +b : a - b; return r == null ? v : v === +r; };
  if (sp.kind === 'eq' && sp.mul) { assert.ok(sp.g >= 2 && sp.g <= 6 && sp.k >= 2 && sp.k <= 10, `${where}: ${sp.show}`); assert.equal(sp.show, `${sp.g} × ${sp.k}`, where); }
  if ((sp.kind === 'share' || sp.kind === 'grp') && sp.sign) {
    const d = sp.kind === 'share' ? sp.g : sp.k; assert.equal(sp.show, `${sp.n} ÷ ${d}`, where);
    assert.ok(sp.ans >= 2 && sp.ans <= 10 && d >= 2 && d <= 10, `${where}: ${sp.show}`);
    assert.ok(sp.kind === 'share' ? sp.n <= 20 && sp.g <= 5 : sp.n <= 40, `${where}: ${sp.show} 站台上站不下`);   // 平均分是一位一位请上车的，不超过 20 位、5 节车
  }
  if (sp.kind === 'arr') {
    assert.ok(sp.r >= 2 && sp.r <= 5 && sp.c >= 2 && sp.c <= 10, `${where}: ${sp.r} 排 ${sp.c} 列画不下`); assert.equal(sp.ans, sp.r * sp.c, where);
    assert.deepEqual([sp.g, sp.k], sp.by === 'col' ? [sp.c, sp.r] : [sp.r, sp.c], `${where}: 一排一排数是“几排 × 每排几位”，一列一列数反过来`); assert.equal(sp.show, `${sp.g} × ${sp.k}`, where);
  }
  if (sp.kind === 'sent') {
    assert.equal(sp.sen.length, 3, where); assert.equal(new Set(sp.sen).size, 3, `${where}: 有两道一样的算式 ${sp.sen}`); assert.equal(val(sp.sen[sp.good]), sp.ans, `${where}: ${sp.sen[sp.good]} 不是 ${sp.ans}`); assert.equal(sp.show, sp.sen[sp.good], where);
    sp.sen.forEach((e, k) => { if (k !== sp.good) assert.notEqual(val(e), sp.ans, `${where}: 错的算式 ${e} 算出来也是 ${sp.ans}`); });
    assert.ok(sp.story.length === 3 && /Ask$/.test(sp.story[2][0]), `${where}: 故事要三句，最后一句是问句`);
    const said = sp.story.map(([, v]) => v && v.n).filter((v) => v != null), [a, , b] = sp.sen[sp.good].split(' ').map((x) => (/\d/.test(x) ? +x : x));
    assert.deepEqual(said.slice().sort((x, y) => x - y), [a, b].sort((x, y) => x - y), `${where}: 故事里的数和算式 ${sp.show} 对不上`); assert.ok(sp.ans <= 100 && a <= 100, where);
    for (const e of sp.sen) for (const v of e.match(/\d+/g)) assert.ok(said.includes(+v), `${where}: 选项 ${e} 里的 ${v} 故事里没有说${+v === sp.ans ? '，它就是答案' : ''}`);
  }
  if (sp.kind === 'fam' && sp.pic.t === 'arr') {
    const [a, b, w] = sp.nums; assert.equal(a * b, w, where); assert.ok(a !== b, `${where}: 行和列一样多，两道乘法是同一道`); assert.deepEqual([sp.pic.r, sp.pic.c], [a, b], where);
    assert.ok(sp.tix.filter((x) => x.ok).length >= 2 && sp.tix.some((x) => !x.ok) && sp.tix.length <= 5, `${where}: 要两三道对的，一两道错的`);
    assert.equal(new Set(sp.tix.map((x) => x.label)).size, sp.tix.length, `${where}: 有两道一样的算式`);
    for (const x of sp.tix) { assert.ok(/^\d+ [+×÷] \d+ = \d+$/.test(x.label), `${where}: ${x.label}`); assert.equal(val(x.label), x.ok, `${where}: ${x.label} 对错标反了`); if (x.ok) for (const v of x.label.match(/\d+/g)) assert.ok(sp.nums.includes(+v), `${where}: ${x.label} 里有图上没有的数`); }   // 错的里面有一道把乘当成加的（3 × 5 = 8）
  }
  // 牌子上写着乘、除的算式，算式和答案要对得上；少一个数的，把答案填进去是对的
  const swap = sp.card && /^\S+ × \S+ = \S+ × \S+$/.test(sp.card);   // 两个数换个位置：7 × ? = 3 × 7
  if (swap) { const [a, b, c, d] = sp.card.replace('?', sp.ans).match(/\d+/g).map(Number); assert.ok(a * b === c * d && a === d && b === c && a !== b, `${where}: ${sp.card} 填 ${sp.ans} 不对`); }
  else if (sp.card && /[×÷]/.test(sp.card)) assert.ok(sp.card.includes('?') ? val(sp.card.replace('?', sp.ans)) : val(sp.card) === sp.ans, `${where}: ${sp.card} 不是 ${sp.ans}`);
  // 上面一张小牌子写着知道的那一道：它自己要对，和问的那一道只差一个几
  if (sp.pre) { assert.ok(val(sp.pre), `${where}: ${sp.pre} 不对`); const [g, k, n] = sp.pre.match(/\d+/g).map(Number), [g2, k2] = sp.card.match(/\d+/g).map(Number); assert.ok(k === k2 && Math.abs(g - g2) === 1 && !sp.opts.includes(n), `${where}: ${sp.pre} → ${sp.card}，选项 ${sp.opts}`); assert.deepEqual(sp.sayk, [g2 > g ? 'nextMore' : 'nextLess', { k }], where); }
  // 加（减）九十几：先走 100，再退回（补上）k
  if (sp.kind === 'near') {
    assert.ok([97, 98, 99].includes(sp.b) && sp.k === 100 - sp.b, where); assert.equal(sp.ans, sp.op === '+' ? sp.a + sp.b : sp.a - sp.b, where); assert.equal(sp.far, sp.op === '+' ? sp.a + 100 : sp.a - 100, where);
    assert.ok(sp.ans > 0 && sp.far > 0 && sp.far <= 999 && sp.a <= 999, `${where}: ${sp.show}`); assert.ok(sp.opts.length === 3 && sp.opts.includes(sp.ans) && new Set(sp.opts).size === 3, `${where}: 选项 ${sp.opts}`);
    if (!sp.direct) assert.equal(Math.floor(sp.far / 10), Math.floor(sp.ans / 10), `${where}: 前两档退回来不过整十 ${sp.show}`);
  }
  // 圆圈里填符号：四个符号里只有一个填进去才对，标的就是它
  if (sp.kind === 'sym' && !sp.cmp) { const fits = [sp.a + sp.b === sp.c, sp.a - sp.b === sp.c, sp.a * sp.b === sp.c, sp.a / sp.b === sp.c]; assert.deepEqual(fits.map((f, k) => (f ? k : -1)).filter((k) => k >= 0), [sp.ans], `${where}: ${sp.show}`); assert.equal(sp.show, `${sp.a} ○ ${sp.b} = ${sp.c}`, where); }
  if (sp.kind === 'pair' && sp.sum === 100 && !sp.unit) { assert.ok(sp.nums.every((v) => v >= 10 && v <= 90) && new Set(sp.nums).size === sp.nums.length && !sp.nums.includes(50), `${where}: ${sp.nums}`); assert.deepEqual(sp.lines.map((x) => x[0]), ['pair100Ask', 'pair100No'], where); }
  if (sp.kind === 'ticket' && sp.plain) assert.ok(sp.n > 9 && sp.n <= 999 && sp.tix.every((x) => /^\d+ [+−] \d+$/.test(x.label)), `${where}: ${sp.show}`);
  if (sp.pic && sp.pic.t === 'hto') assert.equal(sp.pic.n, sp.ans, where);
  if (sp.pic && sp.pic.t === 'digit') { const ds = String(sp.pic.n); assert.equal(sp.ans, +ds[sp.pic.at] * [100, 10, 1][sp.pic.at], where); assert.ok(sp.ans > 0, where); }
  // 牌子上写着算式的题，算式和答案要对得上
  if (sp.kind !== 'dial' && sp.card && /^\d+ [+−] \d+$/.test(sp.card)) { const [a, op, b] = sp.card.split(' '); assert.equal(sp.ans, op === '+' ? +a + +b : +a - +b, `${where}: ${sp.card}`); }
}

test('拆数：下面的牌子只有一种凑法', () => {
  const st = STATIONS.find((x) => x.id === '2A1-3');
  for (let k = 0; k < 12000; k++) for (const lvl of [1, 2, 3]) { const sp = st.gen(lvl, 0, false); assert.equal(sp.kind, 'split'); check(sp, `拆数 第 ${lvl} 档`, 999); }
});

test('一共一百九十四站，每站六题，大站十题', () => {
  assert.equal(STATIONS.length, 194);
  for (const st of STATIONS) assert.equal(st.rounds, st.big ? 10 : 6);
});

test('每一站有一个不重样的 id，最早的四十四站的 id 都还在、先后没变', () => {
  const ids = STATIONS.map((st) => st.id);
  for (const id of ids) assert.match(String(id), /^\d[AB]\d+-\d+$/, `id 要写成“册 章-第几站”，比如 1B12-3：${id}`);
  assert.equal(new Set(ids).size, ids.length, '有两站的 id 一样');
  assert.equal(V1_IDS.length, 44); assert.equal(new Set(V1_IDS).size, 44);
  const at = V1_IDS.map((id) => ids.indexOf(id));
  for (let k = 0; k < at.length; k++) { assert.ok(at[k] >= 0, `旧存档里的 ${V1_IDS[k]} 找不到了`); if (k) assert.ok(at[k] > at[k - 1], `${V1_IDS[k]} 排到 ${V1_IDS[k - 1]} 前面去了`); }
});

test('到了第三档，“比多少”的三站也还有动手的题', () => {
  for (const [id, n] of [['1B11-1', 2], ['1B11-2', 2], ['1B11-4', 2]]) { const st = STATIONS.find((x) => x.id === id), k = Array.from({ length: st.rounds }, (_, ri) => st.gen(3, ri, false).kind); assert.equal(k.filter((x) => x === 'match').length, n, `${id} 第三档：${k}`); }
});

// 几组一样多、平分、分组、排成几排：先动手的题（direct 是 false），答错两题降了一档（scaf）以后，也还是先动手
test('答错两题降了档，原来先动手的题不会变成直接选答案', () => {
  let n = 0;
  for (const st of STATIONS) for (const lvl of [1, 2, 3]) for (let ri = 0; ri < st.rounds; ri++) {
    const asks = (scaf) => new Set(Array.from({ length: 30 }, () => { const sp = st.gen(lvl, ri, scaf); return ['eq', 'share', 'grp', 'arr', 'near'].includes(sp.kind) || sp.far ? sp.kind + (sp.direct ? ' 直接问' : ' 先动手') : ''; }));
    const plain = asks(false); if ([...plain].some((x) => / 先动手$/.test(x))) n++;
    assert.deepEqual([...asks(true)].sort(), [...plain].sort(), `${st.id} 第 ${lvl} 档 第 ${ri + 1} 题`);
  }
  assert.ok(n >= 18, `先动手的题只找到 ${n} 处`);
});

// 一站在课本的哪一册哪一章：'1B16-3' 是 1516，'2A1-1' 是 2001。前面加了一册，站的位置会变，章不会变
const chap = (st) => { const m = st.id.match(/^(\d)([AB])(\d+)-/); return +m[1] * 1000 + (m[2] === 'B' ? 500 : 0) + +m[3]; };
STATIONS.forEach((st, si) => {
  test(`第 ${si + 1} 站：三档难度出的题都对`, () => {
    // 认钱的几站，中文出人民币，英文出美元，两种都查
    for (const cur of chap(st) >= 1519 ? ['zh', 'en'] : ['zh']) for (let rep = 0; rep < 400; rep++) for (const lvl of [1, 2, 3]) for (const scaf of [false, true]) {
      setCur(cur);
      const ri = rep % st.rounds, where = `第 ${si + 1} 站 第 ${lvl} 档 第 ${ri + 1} 题${cur === 'en' ? '（美元）' : ''}`, hi = st.unit >= 29 ? 1200 : chap(st) >= 2001 ? 999 : chap(st) >= 1516 ? 100 : chap(st) < 1005 ? 10 : chap(st) < 1010 ? 20 : 40;
      check(st.gen(lvl, ri, scaf), where, hi, st.unit >= 22);
      if (st.quick) check(st.quick(lvl), where + '（热身）', hi, st.unit >= 22);
    }
  });
});

test('第 2 章照课本样章：五站都在 20 以内，选隧道、点星星这类的题一站不超过两题', () => {
  for (const id of ['2A2-1', '2A2-2', '2A2-3', '2A2-4', '2A2-5']) {
    const st = STATIONS.find((x) => x.id === id);
    for (let rep = 0; rep < 300; rep++) for (const lvl of [1, 2, 3]) for (let ri = 0; ri < st.rounds; ri++) {
      const sp = st.gen(lvl, ri, false), where = `${id} 第 ${lvl} 档 第 ${ri + 1} 题 ${sp.show}`;
      if (typeof sp.ans === 'number') assert.ok(sp.ans >= 2 && sp.ans <= 18, `${where}: 答案 ${sp.ans}`);
      for (const v of String(sp.show).match(/\d+/g) || []) assert.ok(+v <= 18, `${where}: 出现了 ${v}`);
      if (sp.kind === 'ticket') for (const x of sp.tix) for (const v of x.label.match(/\d+/g)) assert.ok(+v <= 18, `${where}: 票上有 ${v}`);
    }
    for (const lvl of [1, 2, 3]) { const kinds = Array.from({ length: st.rounds }, (_, ri) => st.gen(lvl, ri, false).kind), quick = kinds.filter((k) => ['tunnel', 'fish', 'pad'].includes(k)).length; assert.ok(quick <= (st.big ? 3 : 2), `${id} 第 ${lvl} 档：${kinds}`); }
  }
  // 三种讲法都出得来：合起来、分出来、比多少里要拐个弯的问法
  const tales = new Set(); for (const id of ['2A2-3', '2A2-4']) { const st = STATIONS.find((x) => x.id === id); for (let rep = 0; rep < 400; rep++) for (const lvl of [1, 2, 3]) for (let ri = 0; ri < 6; ri++) { const sp = st.gen(lvl, ri, false); if (sp.tale) tales.add(sp.tale); } }
  assert.deepEqual([...tales].sort(), ['bigF', 'bigM', 'both', 'came', 'first', 'gap', 'leave', 'part', 'smallF', 'smallM', 'sum', 'went']);
});

test('第 7 章：除以几都是 2、5、10，和站名对得上；“站了几排”的故事每一档都会出', () => {
  const by = { '2A7-6': [2], '2A7-7': [5, 10], '2A7-8': [2, 5, 10], '2A7-9': [2, 5, 10] };
  for (const [id, ok] of Object.entries(by)) {
    const st = STATIONS.find((x) => x.id === id), seen = new Set();
    for (const lvl of [1, 2, 3]) for (let ri = 0; ri < st.rounds; ri++) for (let i = 0; i < 80; i++) {
      const sp = st.gen(lvl, ri, false), m = sp.kind === 'fam' ? null : / ÷ (\d+)$/.exec(sp.show);   // 一张图写几道算式的，10 ÷ 5 和 10 ÷ 2 都要写，不算
      if (m) { assert.ok(ok.includes(+m[1]), `${id} 第 ${lvl} 档 第 ${ri + 1} 题：${sp.show}`); seen.add((sp.tale || sp.kind) + m[1]); }
    }
    for (const d of ok) assert.ok([...seen].some((x) => x === 'share' + d), `${id} 没有出过除以 ${d} 的平均分：${[...seen]}`);
  }
  for (const id of ['2A6-5', '2A7-2', '2A7-4']) for (const lvl of [1, 2, 3]) {
    const st = STATIONS.find((x) => x.id === id), tales = new Set(); for (let ri = 0; ri < st.rounds; ri++) for (let i = 0; i < 80; i++) tales.add(st.gen(lvl, ri, false).tale);
    assert.ok(tales.has('row'), `${id} 第 ${lvl} 档没有“站了几排”的故事`);
  }
});

test('牌子上的算式：写出来只有一个等号，把答案填进去是对的', () => {
  assert.equal(cardEq('8 + 7', '?'), '8 + 7 = ?'); assert.equal(cardEq('8 + 7', 15), '8 + 7 = 15');
  assert.equal(cardEq('13 − ? = 5', '?'), '13 − ? = 5'); assert.equal(cardEq('13 − ? = 5', 8), '13 − 8 = 5');
  let holes = 0;
  for (const st of STATIONS) for (let rep = 0; rep < 60; rep++) for (const lvl of [1, 2, 3]) for (let ri = 0; ri < st.rounds; ri++) for (const sp of [st.gen(lvl, ri, false), st.quick && st.quick(lvl)]) {
    if (!sp || typeof sp.card !== 'string' || !['tunnel', 'fish', 'pad'].includes(sp.kind) || /[元角$¢]/.test(sp.card)) continue;   // 写着钱的牌子在第 10 章的测试里查
    const open = cardEq(sp.card, '?'), done = cardEq(sp.card, sp.ans), where = `${st.id} 第 ${lvl} 档 ${sp.card}`;
    assert.ok((open.match(/=/g) || []).length <= 1 && (open.match(/\?/g) || []).length === 1, `${where}: 写出来是“${open}”`);
    if (!sp.card.includes('?')) continue; holes++;
    const sw = done.match(/^(\d+) × (\d+) = (\d+) × (\d+)$/); if (sw) { assert.equal(sw[1] * sw[2], sw[3] * sw[4], `${where}: 填上答案是“${done}”，两边不一样多`); continue; }
    const m = done.match(/^(\d+) ([+−×÷]) (\d+) = (\d+)$/); assert.ok(m, `${where}: 填上答案是“${done}”`);
    assert.equal({ '+': +m[1] + +m[3], '−': m[1] - m[3], '×': m[1] * m[3], '÷': m[1] / m[3] }[m[2]], +m[4], `${where}: 填上答案是“${done}”，算式不对`);
  }
  assert.ok(holes > 0, '没有出到少一个数的算式');
});

test('第 3 章：每一站的进位、退位和站名对得上', () => {
  const how = { '2A3-1': 'n', '2A3-2': 'o', '2A3-3': 't', '2A3-4': 'ot', '2A3-5': 'o', '2A3-6': 't', '2A3-7': 'ot', '2A3-8': 'z' };
  for (const [id, h] of Object.entries(how)) {
    const st = STATIONS.find((x) => x.id === id);
    for (let rep = 0; rep < 3000; rep++) for (const lvl of [1, 2, 3]) {
      const sp = st.gen(lvl, rep % st.rounds, false), [a, op, b] = sp.show.split(' '), A = dg3(+a), B = dg3(+b), where = `${id} 第 ${lvl} 档 ${sp.show}`;
      if (op === '+') { const cu = A[2] + B[2] >= 10, ct = A[1] + B[1] + cu >= 10; assert.equal(cu, h === 'o' || h === 'ot', where); assert.equal(ct, h === 't' || h === 'ot', where); assert.ok(+a + +b <= 999, where); }
      else { const bu = A[2] < B[2], bt = A[1] - bu < B[1]; if (h === 'z') assert.ok(A[1] === 0 && bu, where); else { assert.equal(bu, h === 'o' || h === 'ot', where); assert.equal(bt, h === 't' || h === 'ot', where); if (h === 'ot') assert.ok(A[1] > 0, where); } assert.ok(+a - +b >= 1, where); }
      if (sp.kind === 'colfix' || sp.kind === 'bar') continue;   // 找错的题、画线段图的题，三档都用三位数
      if (lvl === 1) assert.ok(+b < 100, `${where}: 第一档后面的数是两位数`); else assert.ok(+b >= 100, `${where}: 第二、三档两个都是三位数`);
    }
  }
});

test('第 4、5 章：尺子、估一估、秤、天平出的题都对，答案只有一个', () => {
  const perms = [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]], seen = new Set();
  for (const st of STATIONS.filter((x) => x.unit === 23 || x.unit === 24)) for (let rep = 0; rep < 3000; rep++) for (const lvl of [1, 2, 3]) {
    const sp = st.gen(lvl, rep % st.rounds, false), where = `${st.id} 第 ${lvl} 档 ${sp.kind} ${sp.show}`, p = sp.pic; seen.add(sp.kind + (p ? ':' + p.t : ''));
    if (typeof sp.ans === 'number') assert.equal(!!sp.big, sp.ans > 109, `${where}: 大过 109 的答案才不念出来`);
    if (sp.kind === 'ruler') { assert.ok(sp.off !== 0 && sp.off >= -4 && sp.off <= 3, `${where}: 尺子一开始要歪着，也要挪得回来`); assert.ok(sp.len >= 1 && sp.len <= 13 && sp.ans === sp.len, where); }
    else if (sp.kind === 'units') { assert.ok(sp.ans === sp.n && sp.n <= (sp.m ? 10 : 12), where); }
    else if (sp.kind === 'sense') { assert.ok(sp.us.includes(sp.u) && sp.us.length === 2, where); assert.ok(SENSE[sp.us[0] === 'cm' ? 'len' : 'wt'].some(([it, u, num]) => it === sp.it && u === sp.u && num === sp.num), where); assert.equal(sp.ans, undefined, where); }
    else if (sp.kind === 'scale') { assert.ok(sp.v > 0 && sp.v < sp.max && sp.ans === sp.v, where); assert.equal(sp.v % sp.adds[sp.adds.length - 1], 0, `${where}: 用下面的按钮加不到`); for (const o of sp.opts) assert.ok(o > 0 && o < sp.max, `${where}: 选项 ${o} 秤上指不出来`); }
    else if (sp.kind === 'bal') { let left = sp.v, n = 0; for (const w of sp.ws) while (left >= w) { left -= w; n++; } assert.equal(left, 0, `${where}: 用这几种砝码放不出来`); assert.ok(n <= 9, `${where}: 要放 ${n} 个砝码，太多了`); assert.equal(sp.ans, sp.v, where); }
    else if (sp.kind === 'heavy') {
      // 把三个包裹的轻重所有排法都试一遍：和画面上天平的高低对得上的排法里，最重（最轻）的都得是同一个
      const n = sp.cs.length, fit = (n === 2 ? [[1, 2], [2, 1]] : perms).filter((w) => sp.pairs.every(([a, b]) => (w[a] > w[b]) === (sp.w[a] > sp.w[b])));
      const keys = new Set(fit.map((w) => w.indexOf(sp.most ? Math.max(...w) : Math.min(...w))));
      assert.deepEqual([...keys], [sp.key], `${where}: 看天平定不下来是哪一个`);
      assert.equal(sp.pairs.length, n - 1, where); for (const [a, b] of sp.pairs) assert.notEqual(a, b, where);
      assert.equal(new Set(sp.cs).size, n, `${where}: 包裹的颜色有重复`);
    }
    else if (p && p.t === 'ruler') { assert.ok(p.from + p.len <= 15 && sp.ans === p.len, where); if (lvl === 3) assert.ok(p.from > 0, where); else assert.equal(p.from, 0, where); }
    else if (p && p.t === 'rcmp') { assert.ok(p.a > p.b && p.a <= 15 && sp.ans === p.a - p.b, where); }
    else if (p && p.t === 'est') { const ref = p.u === 'cm' ? 10 : 1; assert.equal(sp.ans, p.k * ref, where); if (sp.opts) for (const o of sp.opts) if (o !== sp.ans) assert.ok(o > 0 && Math.abs(o - sp.ans) >= Math.max(ref / 2, sp.ans / 3), `${where}: 选项 ${o} 和答案离得太近`); }
    else if (p && p.t === 'scale') { assert.ok(p.v > 0 && p.v < p.max && sp.ans === p.v, where); assert.equal(p.v % (p.u === 'g' ? (p.half ? 50 : 100) : 1), 0, `${where}: 指针指在两格中间`); if (sp.opts) for (const o of sp.opts) assert.ok(o > 0 && o < p.max, `${where}: 选项 ${o} 秤上指不出来`); }
    else if (p && p.t === 'two') { const sum = sp.show.includes('+'); assert.ok(p.a >= p.b && p.b > 0, where); if (!sum) assert.ok(p.a > p.b, where); assert.equal(sp.ans, sum ? p.a + p.b : p.a - p.b, where); assert.ok(sp.ans <= (p.u === 'g' ? 950 : 99), where); }
    else assert.equal(sp.kind, 'len', `${where}: 这两章不该出这种题`);   // 比长短的题从一年级下册借来，check() 查过
  }
  for (const k of ['ruler', 'units', 'sense', 'scale', 'bal', 'heavy', 'tunnel:ruler', 'fish:rcmp', 'pad:ruler', 'tunnel:est', 'fish:est', 'tunnel:scale', 'fish:scale', 'tunnel:two', 'fish:two', 'pad:two']) assert.ok(seen.has(k), `这两章里没出过 ${k}`);
});

test('每种玩法都写了多少秒以内一次答对算又快又对；没写的按 12 秒算，只有选一个数就完的几种可以不写', () => {
  const src = fs.readFileSync(new URL('../site/js/game.js', import.meta.url), 'utf8'), m = src.match(/const fast = \{([^}]*)\}/); assert.ok(m, '找不到 game.js 里的时限表');
  const has = new Set([...m[1].matchAll(/(\w+): \d+/g)].map((x) => x[1])), short = new Set(['tunnel', 'fish', 'ask', 'compare', 'fact']), miss = new Set();
  for (const st of STATIONS) for (const lvl of [1, 2, 3]) for (let ri = 0; ri < st.rounds; ri++) for (let q = 0; q < 5; q++) { const k = st.gen(lvl, ri, false).kind; if (!has.has(k) && !short.has(k)) miss.add(k); }
  assert.deepEqual([...miss], [], '这几种玩法要好几步，时限表里没写');
});

test('二年级下册第 9 章：除以几和站名对得上；“站了几排”的故事每一档都会出', () => {
  const by = { '2B9-3': [3], '2B9-6': [4], '2B9-7': [2, 3, 4, 5, 10] };
  for (const [id, ok] of Object.entries(by)) {
    const st = STATIONS.find((x) => x.id === id), seen = new Set();
    for (const lvl of [1, 2, 3]) for (let ri = 0; ri < st.rounds; ri++) for (let i = 0; i < 80; i++) {
      const sp = st.gen(lvl, ri, false), m = sp.kind === 'fam' ? null : / ÷ (\d+)$/.exec(sp.show);
      if (m) { assert.ok(ok.includes(+m[1]), `${id} 第 ${lvl} 档 第 ${ri + 1} 题：${sp.show}`); seen.add((sp.tale || sp.kind) + m[1]); }
    }
    for (const d of ok.filter((v) => v === 3 || v === 4)) assert.ok([...seen].some((x) => x === 'share' + d), `${id} 没有出过除以 ${d} 的平均分：${[...seen]}`);
  }
  for (const id of ['2B9-2', '2B9-5']) for (const lvl of [1, 2, 3]) {
    const st = STATIONS.find((x) => x.id === id), tales = new Set(); for (let ri = 0; ri < st.rounds; ri++) for (let i = 0; i < 80; i++) tales.add(st.gen(lvl, ri, false).tale);
    assert.ok(tales.has('row'), `${id} 第 ${lvl} 档没有“站了几排”的故事`);
  }
});

test('二年级下册：一站里选隧道、点星星、按数字加起来不超过两题（大站三题）', () => {
  for (const st of STATIONS.filter((x) => x.id.startsWith('2B'))) for (const lvl of [1, 2, 3]) {
    const n = Array.from({ length: st.rounds }, (_, ri) => st.gen(lvl, ri, false).kind).filter((k) => ['tunnel', 'fish', 'pad'].includes(k)).length;
    assert.ok(n <= (st.big ? 3 : 2), `${st.id} 第 ${lvl} 档有 ${n} 题`);
  }
});

test('认钱、分数、时间、容量、图表、图形：选一个答案就完的题，一站不超过一半', () => {
  // 图表里不动手、直接看图回答的，图形里拼圆、找摆错的那一个、只空着一个的，也都算选一个就完
  const one = (sp) => ['tunnel', 'ask', 'fish', 'sense', 'join'].includes(sp.kind) || (sp.kind === 'gr2' && sp.direct) || (sp.kind === 'nxt' && (sp.mode === 'spot' || sp.row.length - sp.shown === 1));
  for (const st of STATIONS.filter((x) => x.unit >= 29 && x.unit <= 34)) for (const lvl of [1, 2, 3]) {
    const n = Array.from({ length: st.rounds }, (_, ri) => st.gen(lvl, ri, false)).filter(one).length;
    assert.ok(n <= st.rounds / 2, `${st.id} 第 ${lvl} 档有 ${n} 题`);
  }
});

// 认钱：中文数的是角，英文数的是美分
test('二年级下册第 10 章：钱数对得上，要付的钱用台子上的钱付得出来，选项写出来没有重样的', () => {
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  for (const cur of ['zh', 'en']) for (const st of STATIONS.filter((x) => x.unit === 29)) for (let rep = 0; rep < 300; rep++) for (const lvl of [1, 2, 3]) for (let ri = 0; ri < st.rounds; ri++) {
    setCur(cur); const sp = st.gen(lvl, ri, false), where = `${st.id} ${cur} 第 ${lvl} 档 第 ${ri + 1} 题 ${sp.show}`, u = cur === 'zh' ? 'yj' : 'dc';
    if (sp.unit) assert.equal(sp.unit, u, `${where}: 钱的种类不对`);
    if (sp.opts && sp.unit) assert.equal(new Set(sp.opts.map((v) => fmt(v, sp.unit))).size, sp.opts.length, `${where}: 选项写出来有重样的`);
    if (sp.kind === 'pay') {
      const goal = sp.top ? sp.ans : sp.ans; let left = goal, n = 0; for (const d of sp.den) while (left >= d) { left -= d; n++; }
      assert.equal(left, 0, `${where}: 用这些钱付不出来`); assert.ok(n <= (sp.chg ? 10 : 12) - (sp.laid ? sp.laid.length : 0), `${where}: 要放 ${n} 个，台子放不下`);
      if (sp.top) assert.equal(sum(sp.laid) + sp.ans, 100, where);
      if (sp.chg) { assert.equal(sp.paid - sp.price, sp.ans, where); assert.ok(sp.ans > 0, where); }
      if (sp.tags) assert.equal(sp.tags[0][1] + sp.tags[1][1], sp.ans, where);
    }
    if (sp.price1) assert.equal(sp.price1, cur === 'zh' ? sp.ans + ' 角' : sp.ans + '¢', `${where}: 价钱牌上写的和要付的不一样多`);
    if (sp.kind === 'spend' && sp.tags) assert.equal(sp.tags[0][1] + sp.tags[1][1], sp.price, where);
    if (sp.kind === 'pair') assert.equal(sp.sum, 100, where);
    if (sp.kind === 'purses') {
      assert.deepEqual(sp.piles.map(sum), sp.vals, where); const want = sp.most ? Math.max(...sp.vals) : Math.min(...sp.vals);
      assert.equal(sp.vals.filter((v) => v === want).length, 1, `${where}: 最多（最少）的不止一堆`); assert.equal(sp.vals[sp.ans], want, where);
    }
    if (sp.kind === 'spend') { assert.equal(sum(sp.mine) - sp.price, sp.ans, where); assert.ok(sp.ans > 0 && sp.mine.length <= 8, where); let left = sp.price; for (const d of sp.mine.slice().sort((a, b) => b - a)) if (d <= left) left -= d; assert.equal(left, 0, `${where}: 自己的钱付不出正好的价钱`); }
    if (sp.kind === 'sym') { assert.ok(sp.cmp, where); assert.equal(sp.ans, sp.a > sp.b ? 0 : sp.a < sp.b ? 1 : 2, where); if (sp.a !== sp.b) assert.notEqual(sp.la, sp.lb, where); }
    if (sp.kind === 'ask' && sp.yn) { const p = sp.scene.pic; assert.equal(sp.ans, sum(p.have) >= p.price ? 1 : 0, where); assert.ok(p.have.length <= 8, where); }
    if (sp.kind === 'ask' && !sp.yn && sp.scene.type === 'pic') { const p = sp.scene.pic;
      if (p.t === 'purse') assert.equal(sum(p.items), sp.ans, where);
      if (p.t === 'change') assert.equal(sum(p.have) - p.price, sp.ans, where);
      if (p.t === 'tags') assert.equal(p.vs ? Math.abs(p.prices[0] - p.prices[1]) : p.prices[0] + p.prices[1], sp.ans, where); }
    // 牌子上写着钱的算式：把钱数读回来，算式要对
    if (typeof sp.card === 'string') {
      const val = (x) => { let m; if ((m = x.match(/^(\d+) 元(?: (\d+) 角)?$/))) return m[1] * 10 + +(m[2] || 0); if ((m = x.match(/^(\d+) 角$/))) return +m[1]; if ((m = x.match(/^\$(\d+)(?:\.(\d\d))?$/))) return m[1] * 100 + +(m[2] || 0); if ((m = x.match(/^(\d+)¢$/))) return +m[1]; assert.fail(`${where}: 牌子上的“${x}”读不出是多少钱`); };
      const filled = cardEq(sp.card, sp.unit ? fmt(sp.ans, sp.unit) : sp.ans); assert.ok(!filled.includes('?') && (filled.match(/=/g) || []).length === 1, `${where}: 填上答案是“${filled}”`);
      const [l, rr] = filled.split(' = '), parts = l.split(/ ([+−]) /);
      assert.equal(parts.length === 3 ? (parts[1] === '+' ? val(parts[0]) + val(parts[2]) : val(parts[0]) - val(parts[2])) : val(l), val(rr), `${where}: 填上答案是“${filled}”，算式不对`);
    }
    // 凑成十元、找钱这两站，和站名对得上
    if (st.id === '2B10-1') assert.ok(sp.kind === 'pair' || (sp.kind === 'pay' && sp.top) || /= (10 元|\$1)$/.test(sp.card), `${where}: 这一站都是凑成整的`);
    if (st.id === '2B10-3') assert.ok((sp.kind === 'pay' && sp.chg) || sp.kind === 'pair' || (sp.kind === 'ask' && sp.scene.pic.t === 'change') || /\?/.test(sp.card), `${where}: 这一站都是找钱`);   // 凑成十元的一对，就是价钱和要找的钱
  }
});

test('二年级下册第 11 章：分数都是真分数，对的只有一个，和它一样大的不放在选项里', () => {
  const N = (v) => Math.floor(v / 100), D = (v) => v % 100, FD = [2, 3, 4, 5, 6, 8, 10, 12], okF = (v, where) => assert.ok(FD.includes(D(v)) && N(v) >= 1 && N(v) < D(v), `${where}: ${N(v)}/${D(v)} 不是这一章的分数`);
  for (const st of STATIONS.filter((x) => x.unit === 30)) for (let rep = 0; rep < 400; rep++) for (const lvl of [1, 2, 3]) for (let ri = 0; ri < st.rounds; ri++) {
    const sp = st.gen(lvl, ri, false), where = `${st.id} 第 ${lvl} 档 第 ${ri + 1} 题 ${sp.show}`;
    if (sp.frac && sp.opts) { okF(sp.ans, where); assert.equal(sp.opts.length, 3, where); assert.ok(sp.opts.includes(sp.ans), where); for (const v of sp.opts) { okF(v, where); if (v !== sp.ans) assert.notEqual(N(v) * D(sp.ans), N(sp.ans) * D(v), `${where}: 选项 ${N(v)}/${D(v)} 和答案一样大`); } }
    if (sp.kind === 'ask' && sp.scene.type === 'frac') { okF(sp.scene.v, where); assert.equal(new Set(sp.scene.on).size, N(sp.scene.v), where); assert.equal(sp.ans, sp.prompt[0] === 'fracRest' ? (D(sp.scene.v) - N(sp.scene.v)) * 100 + D(sp.scene.v) : sp.scene.v, where); }
    if (sp.kind === 'ask' && sp.scene.type === 'fsum') { assert.equal(D(sp.scene.v), D(sp.ans), where); assert.equal(N(sp.scene.v) + N(sp.ans), D(sp.ans), where); }
    if (sp.kind === 'cutbar' && !sp.rest) { okF(sp.v, where); assert.equal(sp.ans, N(sp.v) === 1 ? D(sp.v) : N(sp.v), where); if (st.id === '2B11-1') assert.ok(N(sp.v) === 1 && [2, 4].includes(D(sp.v)), where); if (st.id === '2B11-2') assert.equal(N(sp.v), 1, where); if (st.id === '2B11-3') assert.ok(N(sp.v) > 1, `${where}: 这一站分子要比 1 大`); }
    if (sp.kind === 'mend') { okF(sp.v, where); assert.equal(sp.ans, N(sp.v) === 1 ? D(sp.v) : N(sp.v), where); if (st.id === '2B11-2') assert.equal(N(sp.v), 1, where); if (st.id === '2B11-3') assert.ok(N(sp.v) > 1, `${where}: 这一站分子要比 1 大`); }
    if (sp.kind === 'cutbar') assert.ok((sp.rest ? sp.d : D(sp.v)) <= 8, `${where}: 要动手切的，最多八份`);
    if (sp.kind === 'cutbar' && sp.rest) { assert.ok(sp.k >= 1 && sp.k < sp.d, where); assert.equal(sp.ans, (sp.d - sp.k) * 100 + sp.d, where); }
    if (sp.kind === 'fpick') {
      assert.equal(sp.items.filter((x) => x.ok).length, 1, `${where}: 对的不是正好一个`); assert.ok(sp.items[sp.ans].ok, where); assert.ok(sp.items.length >= 3 && sp.items.length <= 4, where); for (const it of sp.items) okF(it.v, where);
      if (sp.mode === 'read') { assert.ok(D(sp.sign) <= 8, `${where}: 小图并排，分母最多到 8`); assert.equal(sp.items[sp.ans].v, sp.sign, where); assert.ok(!sp.items[sp.ans].uneven, where); sp.items.forEach((it, i) => { if (i !== sp.ans && !it.uneven) assert.notEqual(N(it.v) * D(sp.sign), N(sp.sign) * D(it.v), `${where}: 有一个错的图其实一样大`); }); assert.equal(new Set(sp.items.map((x) => x.v + (x.uneven ? 'u' : ''))).size, sp.items.length, `${where}: 有两个一样的图`); }
      else { const ds = sp.items.map((x) => D(x.v)); assert.ok(sp.items.every((x) => N(x.v) === 1), where); assert.equal(new Set(ds).size, ds.length, where); assert.equal(ds[sp.ans], ['big', 'most'].includes(sp.mode) ? Math.min(...ds) : Math.max(...ds), where); }
    }
    if (sp.kind === 'order' && sp.frac) { for (const v of sp.nums) okF(v, where); assert.equal(new Set(sp.nums.map((v) => N(v) / D(v))).size, sp.nums.length, where); }
    if (sp.kind === 'sym') { assert.ok(sp.frac && sp.cmp, where); okF(sp.fa, where); okF(sp.fb, where); const a = N(sp.fa) / D(sp.fa), b = N(sp.fb) / D(sp.fb); assert.equal(sp.ans, a > b ? 0 : a < b ? 1 : 2, where); }
    if (st.id === '2B11-5') assert.ok(['fpick', 'order', 'sym'].includes(sp.kind), `${where}: 这一站都是比大小`);
  }
});

// 排站的规则写在 docs/design-spec.md 最后一节。钟、钱、估一估只有一种动手的玩法，点一个就完的可以多一道
const TAPS = (st, lvl) => Array.from({ length: st.rounds }, (_, ri) => st.gen(lvl, ri, false).kind);
test('选隧道和点星星加起来，一站最多一道，大站最多两道', () => {
  const more = new Set(['1B18-1', '1B18-2', '1B18-3', '1B18-4', '1B19-1', '1B19-2', '1B19-3', '1B19-4', '1B19-5', '2A4-2']);
  for (const st of STATIONS) for (const lvl of [1, 2, 3]) {
    const kinds = TAPS(st, lvl), n = kinds.filter((k) => k === 'tunnel' || k === 'fish').length;
    assert.ok(n <= (st.big ? 2 : 1) + (more.has(st.id) ? 1 : 0), `${st.id} 第 ${lvl} 档有 ${n} 道：${kinds}`);
  }
});

test('同一种玩法，一站不超过一半', () => {
  const skip = new Set(['1B10-1']);   // 全游戏的第一站：挑一条、排一排、补一块，三种事都用彩带和木板，孩子还没有学过别的玩法
  for (const st of STATIONS) for (const lvl of [1, 2, 3]) { const [k, n] = busiest(st, lvl); assert.ok(skip.has(st.id) || n <= st.rounds / 2, `${st.id} 第 ${lvl} 档 ${st.rounds} 题里有 ${n} 题是 ${k}，换几道别的动手玩法`); }
});

test('连着玩 12 分钟，同一种玩法不超过 10 道', () => {
  for (let i = 0; i < STATIONS.length; i++) for (const lvl of [1, 2, 3]) { const s = session(i, lvl); if (!s) continue; for (const [k, n] of Object.entries(s.kinds)) assert.ok(n <= 10.5, `从 ${STATIONS[i].id} 起玩 12 分钟（第 ${lvl} 档），${Math.round(s.n)} 题里有 ${n.toFixed(1)} 题是 ${k}`); }
});

test('不连着三站都用隧道或者点星星收尾', () => {
  let run = []; for (const st of STATIONS) { const k = TAPS(st, 2).at(-1); run = k === 'fish' || k === 'tunnel' ? [...run, st.id] : []; assert.ok(run.length < 3, `${run} 都是这样收尾`); }
});

test('到了第三档，第一题是几组一样多、平分、分组、排队的站，这一题还是先动手', () => {
  let n = 0;
  for (const st of STATIONS) { const sp = st.gen(3, 0, false); if (!['eq', 'share', 'grp', 'arr'].includes(sp.kind)) continue; n++; for (let q = 0; q < 50; q++) { const x = st.gen(3, 0, false); assert.ok(!x.direct, `${st.id} 第一题直接问了`); if (x.kind === 'share') assert.ok(x.n <= 20, `${st.id} 要一位一位分 ${x.n} 位，太多了`); } }
  assert.ok(n >= 18, `只有 ${n} 站`);
});

// 时间：钟面上的时间是从 0 点起过了多少分钟（1:00 到 12:55）；带上午下午的是一天里的第几分钟
test('二年级下册第 12、13 章：时间和容量的题都对，答案只有一个，按得出来', () => {
  const t12 = (m) => ((m - 60 + 7200) % 720) + 60, seen = new Set(), taps = (n, adds) => { let k = 0; for (const d of adds) { k += Math.floor(n / d); n %= d; } return n ? Infinity : k; };
  for (const cur of ['zh', 'en']) for (const st of STATIONS.filter((x) => x.unit === 31 || x.unit === 32)) for (let rep = 0; rep < 200; rep++) for (const lvl of [1, 2, 3]) for (let ri = 0; ri < st.rounds; ri++) {
    setCur(cur); const sp = st.gen(lvl, ri, false), pic = sp.pic || (sp.scene && sp.scene.pic), where = `${st.id} ${cur} 第 ${lvl} 档 第 ${ri + 1} 题 ${sp.show}`;
    seen.add(sp.kind + (pic ? ':' + pic.t : '') + (sp.mode ? ':' + sp.mode : ''));
    if (sp.opts) { assert.equal(new Set(sp.opts).size, sp.opts.length, `${where}: 选项有重样的`); assert.ok(sp.opts.includes(sp.ans), `${where}: 选项里没有答案`); assert.ok(sp.opts.length >= 3, where); }
    if (sp.kind === 'span') {
      assert.equal(t12(sp.start + sp.dur), sp.end, where); assert.ok(sp.dur > 0 && sp.dur % (sp.hour ? 60 : 5) === 0, where);
      assert.ok(taps(sp.dur, sp.adds) <= 11, `${where}: 要按 ${taps(sp.dur, sp.adds)} 下`);
      assert.equal(sp.ans, sp.mode === 'dur' ? (sp.hour ? sp.dur / 60 : sp.dur) : sp.mode === 'end' ? sp.end : sp.start, where);
      assert.equal(sp.unit, sp.mode === 'dur' ? undefined : 'time', where);
      if (sp.ap) assert.ok(sp.ap[0] >= 420 && sp.ap[0] < 720 && sp.ap[1] >= 780 && sp.ap[1] <= 1050 && sp.ap[1] - sp.ap[0] === sp.dur && t12(sp.ap[0]) === sp.start && t12(sp.ap[1]) === sp.end, `${where}: 上午下午的两个时间不对`);
      if (lvl === 1) assert.equal(sp.mode === 'back', false, `${where}: 第一档不往回拨`);
    } else if (sp.kind === 'clock') {
      assert.ok(sp.ans % 5 === 0 && sp.ans >= 60 && sp.ans <= 775 && sp.start !== sp.ans, where);
      if (sp.to) assert.ok(sp.ans % 60 >= 35 && taps((sp.ans - sp.start + 720) % 720, [60, 30, 5]) <= 8, `${where}: 差几分的题`);
    } else if (sp.kind === 'order') {
      assert.equal(sp.unit, 'ap', where); assert.equal(new Set(sp.nums).size, sp.nums.length, where); assert.ok(sp.nums.some((v) => v < 720) && sp.nums.some((v) => v > 720) && !sp.nums.includes(720) && !sp.desc, where);
      assert.ok(sp.nums.every((v) => v >= 360 && v < 1080 && (v < 720 || v >= 780) && v % 5 === 0), `${where}: 时间出了范围（十二点多、傍晚以后的不出）`);
      if (lvl > 1) assert.ok(sp.nums.some((p2) => p2 > 720 && sp.nums.some((a) => a < 720 && t12(p2) < t12(a))), `${where}: 光看钟点也排得对`);
    } else if (sp.kind === 'sense') {
      const set = sp.cap ? 'cap' : 'ap'; assert.ok(sp.us.includes(sp.u) && sp.us.length === 2, where); assert.ok(SENSE[set].some(([it, u]) => it === sp.it && u === sp.u), where);
      if (!sp.cap) { assert.equal(sp.u, sp.full < 720 ? 'am' : 'pm', where); assert.equal(sp.num, fmt(t12(sp.full), 'time'), where); }
    } else if (sp.kind === 'pour') {
      assert.ok(sp.caps.every((c) => c >= 1 && c <= 8) && new Set(sp.caps).size === sp.caps.length && sp.cs.length === sp.caps.length && new Set(sp.cs).size === sp.cs.length, where);
      if (sp.mode === 'most' || sp.mode === 'least') assert.equal(sp.caps[sp.key], (sp.mode === 'most' ? Math.max : Math.min)(...sp.caps), where);
      else if (sp.mode === 'diff') { assert.equal(sp.caps[0] - sp.caps[1], sp.ans, where); assert.ok(sp.ans > 0, where); }
      else assert.deepEqual([sp.caps, sp.cs], [[sp.ans], ['bucket']], where);
    } else if (sp.kind === 'tank') {
      assert.ok(sp.v >= 1 && sp.v <= sp.max && sp.from >= 0 && sp.from <= sp.max && sp.ans === sp.v, where);
      assert.equal(sp.v, sp.mode === 'to' ? sp.v : sp.mode === 'add' ? sp.from + sp.d : sp.from - sp.d, where); if (sp.mode === 'to') assert.equal(sp.from, 0, where); else assert.ok(sp.d > 0, where);
      assert.ok(taps(Math.abs(sp.v - sp.from), sp.adds) <= 10, `${where}: 要按 ${taps(Math.abs(sp.v - sp.from), sp.adds)} 下`);
    } else if (['eq', 'bond', 'mend', 'bar', 'scale'].includes(sp.kind)) {
      // 从前面几章借来的动手玩法，同一种玩法一站不超过一半空出来的位置用：几个 5、加减几个十、修分数纸条、比多少的线段图、看秤。题目本身在各自那一章查过，这里只查借的是说好的那几样
      const home = { eq: ['2B12-1'], bond: ['2B12-2', '2B12-3'], mend: ['2B12-5'], bar: ['2B13-1'], scale: ['2B13-3'] }[sp.kind]; assert.ok(home.includes(st.id), `${where}: 这一站没说要借 ${sp.kind}`);
      if (sp.kind === 'eq') assert.equal(sp.k, 5, `${where}: 看钟的站只借几个 5`);
      if (sp.kind === 'bar') assert.ok(sp.pic.t === 'cmpb' && sp.x <= 29 && sp.ans >= 2, `${where}: 谁装得多只借比多少的线段图，数是几杯几杯的大小`);
      if (sp.kind === 'bond') { assert.equal(sp.op, st.id === '2B12-2' ? '-' : '+', where); assert.equal(sp.b % 10, 0, `${where}: 只借加减几个十`); }
    } else {
      assert.ok(['ask', 'tunnel', 'fish'].includes(sp.kind) && pic, `${where}: 这两章不该出这种题`);
      if (pic.t === 'clock' && sp.kind === 'ask') assert.equal(60 - (pic.m % 60), sp.ans, where);
      else if (pic.t === 'clock' || pic.t === 'sign') assert.equal(sp.unit, 'time', where);   // 一年级的看钟、挑钟
      else if (pic.t === 'clk2') assert.ok([sp.ans, sp.ans * 60].includes((pic.b - pic.a + 720) % 720), where);
      else if (pic.t === 'end') { assert.equal(t12(pic.m + pic.d * (pic.hour ? 60 : 1)), sp.ans, where); assert.equal(sp.unit, 'time', where); }
      else if (pic.t === 'ap2') assert.ok(pic.a < 720 && pic.b > 720 && (pic.b - pic.a) / 60 === sp.ans, where);
      else if (pic.t === 'cups') assert.ok(pic.a - pic.b === sp.ans && pic.a <= 8 && pic.b >= 1, where);
      else if (pic.t === 'tank') assert.ok(pic.v === sp.ans && pic.v >= 1 && pic.v <= pic.max, where);
      else if (pic.t === 'two') { assert.equal(pic.u, 'L', where); assert.ok([pic.a + pic.b, pic.a - pic.b].includes(sp.ans) && sp.ans > 0 && sp.ans <= 99, where); }
      else assert.fail(`${where}: 没见过的图 ${pic.t}`);
    }
  }
  for (const k of ['clock', 'ask:clock', 'fish:sign', 'span:dur', 'span:end', 'span:back', 'ask:clk2', 'tunnel:clk2', 'ask:end', 'tunnel:end', 'tunnel:ap2', 'order', 'sense', 'pour:most', 'pour:least', 'pour:diff', 'pour:litre', 'ask:cups', 'tunnel:cups', 'tank:to', 'tank:add', 'tank:out', 'tunnel:tank', 'fish:tank', 'ask:two', 'tunnel:two', 'eq', 'bond', 'mend', 'bar', 'scale']) assert.ok([...seen].some((x) => x === k || x.startsWith(k + ':')), `这两章里没出过 ${k}`);
});


// 图表：st 是每一列有几格，per 是一格几位，c 是真的人数。图形：每个图形有几条直边、几个角记在 geo.js 里
test('二年级下册第 14、15 章：图表和图形的题都对，答案只有一个，点得出来', () => {
  const sum = (a) => a.reduce((x, y) => x + y, 0), seen = new Set(), look = (e) => [e.sh, e.ci, e.z || 1, e.rot || 0].join('|');
  const RULE = { straight: (k) => !cvOf(k), curved: (k) => cvOf(k) > 0, tri: (k) => nameOf(k) === 'tri', quad: (k) => nameOf(k) === 'quad', pent: (k) => nameOf(k) === 'pent', hex: (k) => nameOf(k) === 'hex', semi: (k) => k === 'semi', quart: (k) => k === 'quart' };
  for (const cur of ['zh', 'en']) for (const st of STATIONS.filter((x) => x.unit === 33 || x.unit === 34)) for (let rep = 0; rep < 200; rep++) for (const lvl of [1, 2, 3]) for (let ri = 0; ri < st.rounds; ri++) {
    setCur(cur); const sp = st.gen(lvl, ri, false), pic = sp.pic || (sp.scene && sp.scene.pic), where = `${st.id} ${cur} 第 ${lvl} 档 第 ${ri + 1} 题 ${sp.show}`;
    seen.add(sp.kind + (pic ? ':' + pic.t : '') + (sp.mode ? ':' + sp.mode : '') + (sp.kind === 'gr2' ? ':' + sp.style + (sp.build ? ':build' : sp.fix ? ':fix' : '') : '') + (sp.rule ? ':' + sp.rule : ''));
    if (sp.opts) { assert.equal(new Set(sp.opts).size, sp.opts.length, `${where}: 选项有重样的`); assert.ok(sp.opts.includes(sp.ans), `${where}: 选项里没有答案`); assert.ok(sp.opts.length >= 3, where); assert.ok(sp.opts.every((v) => Number.isInteger(v) && v >= 0), `${where}: 选项 ${sp.opts}`); }
    if (sp.kind === 'gr2') {
      const K = sp.c.length; assert.ok([1, 2, 5, 10].includes(sp.per) && (sp.style === 'bar' || sp.per > 1), where); assert.ok(K >= 3 && K <= 4 && sp.ico.length === K && new Set(sp.ico).size === K, where);
      assert.ok(sp.st.every((v) => v >= 1 && v <= 5) && new Set(sp.st).size === K, `${where}: 每一列 1 到 5 格，各不一样`);
      sp.c.forEach((v, k) => assert.equal(v, sp.st[k] * sp.per - (sp.half === k ? sp.per / 2 : 0), where));
      if (sp.half != null) assert.ok(lvl === 3 && sp.style === 'bar' && sp.direct && sp.per % 2 === 0, `${where}: 画在两格中间的只在第三档看图的题里`);
      if (sp.build) assert.ok(sum(sp.st) <= 13, `${where}: 要点 ${sum(sp.st)} 下`);
      assert.equal(sp.direct, !sp.build && !sp.fix, where); assert.equal(!!sp.src, sp.build || sp.fix, where);
      if (sp.fix) { const d = sp.shown.map((v, k) => v - sp.st[k]); assert.ok(d.filter(Boolean).length === 1 && Math.abs(d[sp.badK]) === 1 && sp.shown.every((v) => v >= 0 && v <= 5), `${where}: 只有一列画错、差一格`); }
      const h = sp.hl || [], want = sp.qk === 'gr2N' ? sp.c[h[0]] : sp.qk === 'gr2All' ? sum(sp.c) : sp.qk === 'gr2More' ? Math.abs(sp.c[h[0]] - sp.c[h[1]]) : sp.c[h[0]] + sp.c[h[1]];
      assert.equal(sp.ans, want, where); assert.ok(sp.ans > 0 && sp.ans <= 100, `${where}: 答案 ${sp.ans}`);
    } else if (['eq', 'grp', 'bar', 'fam', 'fix', 'hook', 'hop'].includes(sp.kind)) {
      // 从前面几章借来的玩法，同一种玩法一站不超过一半空出来的位置用。题目本身在各自那一章查过，这里只查借的是说好的那几样
      const home = { eq: ['2B14-1', '2B14-2', '2B14-3', '2B14-4'], grp: ['2B14-1', '2B14-3', '2B14-4'], bar: ['2B14-1', '2B14-2', '2B14-4'], fam: ['2B14-3', '2B14-4'], fix: ['2B15-4'], hook: ['2B15-4'], hop: ['2B15-4'] }[sp.kind]; assert.ok(home.includes(st.id), `${where}: 这一站没说要借 ${sp.kind}`);
      if (sp.kind === 'eq' || sp.kind === 'grp') assert.ok([2, 5, 10].includes(sp.k), `${where}: 图表的站只借 2、5、10 的乘除`);
      if (sp.kind === 'fam') assert.ok(sp.nums.slice(0, 2).some((v) => [2, 5, 10].includes(v)), `${where}: 图表的站只借 2、5、10 的乘除`);
      if (sp.kind === 'bar') assert.ok(sp.x <= 100 && [sp.x, sp.y, sp.ans].every((v) => v > 0 && (v % 2 === 0 || v % 5 === 0)), `${where}: 图表的站借线段图，数是图上几列的人数`);
      if (sp.kind === 'hook') assert.ok([3, 4].includes(sp.k), where);
      if (sp.kind === 'fix') assert.ok(sp.seq && sp.seq.length === 5 && new Set(sp.seq.slice(1).map((v, i) => v - sp.seq[i])).size === 1, `${where}: 规律的站只借隔几个数一数的数列`);
      if (sp.kind === 'hop') assert.ok(sp.far && sp.b === 100, where);
    } else if (pic && pic.t === 'gr2') {
      assert.ok(pic.c.every((v) => v % pic.per === 0 && v / pic.per >= 1 && v / pic.per <= 4) && new Set(pic.c).size === 3, where);
      assert.equal(sp.ans, pic.hl.length === 1 ? pic.c[pic.hl[0]] : Math.abs(pic.c[pic.hl[0]] - pic.c[pic.hl[1]]), where);
    } else if (sp.kind === 'sides') {
      const g = SH2[sp.sh]; assert.equal(sp.ans, sp.mode === 'st' ? stOf(sp.sh) : sp.mode === 'co' ? g.vs.length : g.e.length, where); assert.ok(sp.ans >= 1, `${where}: 没有能点的`);
      if (sp.mode !== 'st') assert.equal(cvOf(sp.sh), 0, `${where}: 数边、数角只用多边形`);
      for (const e of g.e) assert.ok(e.cv ? e.hits.length >= 3 : e.a && e.b, `${where}: 边上没有能点的地方`);
    } else if (pic && pic.t === 'sh') {
      const q = (sp.sayk || sp.prompt)[0]; assert.equal(sp.ans, q === 'shStAsk' ? stOf(pic.sh) : SH2[pic.sh].e.length, where); if (q !== 'shStAsk') assert.equal(cvOf(pic.sh), 0, where);
    } else if (sp.kind === 'shp' && sp.items[0].so == null) {
      for (const it of sp.items) assert.equal(it.ok, RULE[sp.rule](it.sh), `${where}: ${it.sh}`);
      const no = sp.items.filter((it) => !it.ok).map((it) => it.sh), yes = sp.items.filter((it) => it.ok);
      assert.ok(yes.length >= 2 && no.length >= 2 && new Set(no).size === no.length, `${where}: 对的至少两个，不对的没有重样`); assert.equal(new Set(yes.map(look)).size, yes.length, `${where}: 有两个一模一样的`);
    } else if (sp.kind === 'shp') {
      for (const it of sp.items) assert.equal(it.ok, sp.rule === 'like' ? baseOf(it.so) === sp.v : ROLLS.includes(baseOf(it.so)) === (sp.rule === 'roll'), `${where}: ${it.so}`);
      assert.ok(sp.items.some((it) => it.ok) && sp.items.some((it) => !it.ok) && sp.items.length >= 5 && sp.items.length <= 7, where);
      if (sp.rule === 'like') { assert.ok(sp.v >= 0 && sp.v <= 4 && sp.items.filter((it) => it.ok).length >= 2, where); if (sp.v === 1) assert.ok(!sp.items.some((it) => baseOf(it.so) === 0), `${where}: 问长方体的时候不放正方体`); }
    } else if (pic && pic.t === 'shs') {
      const want = sp.sayk[0] === 'shCountSemi' ? 'semi' : 'quart'; assert.equal(sp.ans, pic.items.filter((it) => it.sh === want).length, where); assert.ok(sp.ans >= 1, where);
    } else if (sp.kind === 'join') { assert.equal(sp.shape, 'circle', where); assert.equal(sp.ans, sp.cut === 'X' ? 4 : 2, where); }
    else if (sp.kind === 'nxt') {
      const keys = sp.row.map((v) => look(sp.els[v]));
      assert.equal(new Set(sp.els.map(look)).size, sp.els.length, `${where}: 有两种长得一样`);
      if (sp.mode === 'spot') { assert.deepEqual(fixable(keys), [sp.wrong], `${where}: 摆错的不止一种说法`); assert.ok(sp.row.length <= 9 && sp.fixv !== sp.row[sp.wrong], where); }
      else {
        const n = sp.row.length - sp.shown; assert.ok((n === 1 || n === 3) && sp.row.length <= 9 && sp.bank.length === 3 && new Set(sp.bank).size === 3, where);
        let p = 1; while (!sp.row.every((v, i) => i < p || v === sp.row[i - p])) p++;
        assert.ok(p >= 2 && p <= 4 && sp.shown >= (p === 4 ? 5 : 2 * p), `${where}: 露出来的不够看出规律`);
        for (let i = sp.shown; i < sp.row.length; i++) assert.ok(sp.bank.includes(sp.row[i]), `${where}: 牌子里没有要摆的`);
      }
    } else if (pic && pic.t === 'so') {
      assert.equal(baseOf(pic.it), sp.ans, where); assert.equal(sp.unit, 'so', where); assert.ok(sp.opts.every((v) => v >= 0 && v <= 4) && !(sp.ans === 0 && sp.opts.includes(1)), `${where}: 正方体的题不给长方体当选项`);
      assert.equal(new Set(sp.opts.map((v) => fmt(v, 'so'))).size, 3, where);
    } else if (pic && pic.t === 'sos') {
      const v = +sp.sayk[0].slice(-1); assert.equal(sp.ans, pic.items.filter((it) => baseOf(it.so) === v).length, where); assert.ok(sp.ans >= 1 && !pic.items.some((it) => baseOf(it.so) + v === 1 && baseOf(it.so) !== v), `${where}: 正方体和长方体不放在一起数`);
    } else assert.fail(`${where}: 没查到的题型 ${sp.kind}`);
  }
  for (const k of ['gr2:pic:build', 'gr2:pic:fix', 'gr2:pic', 'gr2:bar:build', 'gr2:bar:fix', 'gr2:bar', 'tunnel:gr2', 'fish:gr2', 'sides:st', 'sides:all', 'sides:co', 'tunnel:sh', 'fish:sh', 'ask:sh', 'shp:straight', 'shp:curved', 'shp:tri', 'shp:quad', 'shp:pent', 'shp:hex', 'shp:semi', 'shp:quart', 'shp:roll', 'shp:flat', 'shp:like', 'tunnel:shs', 'join', 'nxt:fill', 'nxt:spot', 'ask:so', 'fish:sos', 'eq', 'grp', 'bar', 'fam', 'fix', 'hook', 'hop']) assert.ok([...seen].some((x) => x === k || x.startsWith(k + ':')), `没出过 ${k}（出过的：${[...seen].join(' ')}）`);
});

test('一年级上册第 1 到 4 章：数都在 10 以内，每一章有自己的动手动作', () => {
  // 每一章能用的玩法：前面几章的都能用，后面的不能提前用
  const OK = [['count', 'ask', 'fix', 'fish', 'order', 'compare', 'hop'], ['parts', 'pair'], ['three', 'board', 'fact', 'ticket', 'tunnel', 'pad'], ['alight', 'fam', 'bar']];
  const in10 = (v) => Number.isInteger(v) && v >= 0 && v <= 10, seen = new Set();
  for (const st of STATIONS.filter((x) => chap(x) < 1005)) {
    const ch = chap(st) - 1000, ok = new Set(OK.slice(0, ch).flat()), own = new Set();
    for (let rep = 0; rep < 300; rep++) for (const lvl of [1, 2, 3]) for (let ri = 0; ri < st.rounds; ri++) {
      const sp = st.gen(lvl, ri, false), where = `${st.id} 第 ${lvl} 档 第 ${ri + 1} 题`;
      assert.ok(ok.has(sp.kind), `${where}: 第 ${ch} 章还不能用 ${sp.kind}`);
      const nums = [sp.ans, sp.n, sp.a, sp.b, sp.x, sp.y, sp.sum, ...(sp.opts || []), ...(sp.nums || []), ...(sp.seq || []), ...(sp.g || []), ...(sp.tix || []).flatMap((t) => t.label.match(/\d+/g).map(Number)), ...(sp.card ? sp.card.match(/\d+/g).map(Number) : [])].filter((v) => v != null);
      assert.ok(nums.every(in10), `${where}: ${sp.kind} ${sp.show} 里有 10 以外的数 ${nums}`);
      if (sp.kind === 'count') assert.ok(sp.loose && sp.n >= 1, `${where}: 这一册数乘客是一位一位上车`);
      if (sp.kind === 'board') assert.ok(sp.a >= 1 && sp.b >= 1 && sp.a + sp.b <= 10 && !sp.fillAsk, where);
      if (sp.kind === 'hop') assert.ok(sp.max === 10 && sp.onesOnly && !sp.direct, `${where}: 这一册的线路是 0 到 10，一站一站开`);
      if (sp.kind === 'bar') assert.ok(sp.story && !sp.models, `${where}: 这一册的小故事不挑线段图`);
      if (sp.kind === 'pair') assert.ok(sp.nums.length >= 4 && sp.nums.length % 2 === 0 && sp.sum >= 6, where);
      if (sp.kind === 'ticket') for (const x of sp.tix) { const [p, q] = x.label.match(/\d+/g).map(Number), v = x.label.includes('+') ? p + q : p - q; assert.equal(x.ok, v === sp.n, `${where}: 票 ${x.label} 和 ${sp.n} 号站`); }
      if (sp.ans === 0 || sp.n === 0 || sp.x === 0 || sp.y === 0 || sp.b === 0 || (sp.seq || []).includes(0)) seen.add(st.id + ':0');
      // 这一章自己的动手动作
      if (ch === 1 && ['count', 'order'].includes(sp.kind)) own.add(ri);
      if (ch === 2 && sp.kind === 'parts') own.add(ri);
      if (ch === 3 && (['three', 'board'].includes(sp.kind) || (sp.kind === 'hop' && sp.steps && sp.op === '+'))) own.add(ri);
      if (ch === 4 && (['alight', 'fam'].includes(sp.kind) || (sp.kind === 'hop' && sp.steps && sp.op === '-'))) own.add(ri);
    }
    assert.ok(own.size >= 2, `${st.id}: 这一章自己的动手动作只有 ${own.size} 题`);
  }
  for (const id of ['1A1-2', '1A3-3', '1A4-4']) assert.ok(seen.has(id + ':0'), `${id} 要出到 0`);
});

test('一年级上册第 5 到 9 章：数都在 20 以内，每一章有自己的动手动作', () => {
  const OK = [['count', 'build', 'fix', 'fish', 'order', 'compare', 'hop', 'fact', 'ticket', 'board', 'alight', 'tunnel', 'pad', 'ask', 'parts', 'pair', 'three'], ['bond'], ['bar'], ['shp', 'sides', 'make'], ['nth']];
  const in20 = (v) => Number.isInteger(v) && v >= 0 && v <= 20;
  for (const st of STATIONS.filter((x) => chap(x) >= 1005 && chap(x) < 1010)) {
    const ch = chap(st) - 1000, ok = new Set(OK.slice(0, ch - 4).flat()), own = new Set();
    for (let rep = 0; rep < 300; rep++) for (const lvl of [1, 2, 3]) for (let ri = 0; ri < st.rounds; ri++) {
      const sp = st.gen(lvl, ri, false), where = `${st.id} 第 ${lvl} 档 第 ${ri + 1} 题`;
      assert.ok(ok.has(sp.kind), `${where}: 第 ${ch} 章还不能用 ${sp.kind}`);
      const nums = [sp.ans, sp.n, sp.a, sp.b, sp.x, sp.y, sp.sum, ...(sp.kind === 'shp' || sp.kind === 'make' ? [] : sp.opts || []), ...(sp.nums || []), ...(sp.seq || []), ...(sp.g || []), ...(sp.tix || []).flatMap((t) => t.label.match(/\d+/g).map(Number))].filter((v) => v != null);
      assert.ok(nums.every(in20), `${where}: ${sp.kind} ${sp.show} 里有 20 以外的数 ${nums}`);
      if (sp.kind === 'hop') assert.ok((sp.max === 20 || sp.max === 10) && sp.onesOnly, `${where}: 这一册的线路最长到 20，一站一站开`);
      if (sp.kind === 'build' || (sp.kind === 'count' && !sp.loose)) assert.ok(sp.n >= 11 && sp.n <= 20, where);
      if (sp.kind === 'board' && sp.fillAsk) assert.ok(sp.a >= 6 && sp.a <= 9 && sp.b >= 11 - sp.a && sp.b <= 9, `${where}: 凑十再加 ${sp.show}`);
      if (sp.kind === 'board' && !sp.fillAsk) assert.ok(sp.a >= 11 && (sp.a % 10) + sp.b <= 9, `${where}: 不用凑十的加法 ${sp.show}`);
      if (sp.kind === 'alight' && sp.fromTen) assert.ok(sp.a >= 11 && sp.a <= 18 && sp.b > sp.a - 10 && sp.b <= 9, `${where}: 从十里减 ${sp.show}`);
      if (sp.kind === 'bar') assert.ok(sp.story && !sp.models, `${where}: 这一册的小故事不挑线段图`);
      if (sp.kind === 'make') {   // 四块里正好有一对能拼成上面的图形
        assert.equal(sp.pcs.length, 4, where); let pairs = 0; const want = sp.want.slice().sort().join();
        for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if ([sp.pcs[i].sh, sp.pcs[j].sh].sort().join() === want) pairs++;
        assert.equal(pairs, 1, `${where}: ${sp.show} 能拼成的有 ${pairs} 对`);
      }
      if (sp.kind === 'nth') assert.ok(sp.n >= 5 && sp.n <= 8 && sp.k >= 1 && sp.k <= sp.n && ['f', 'b'].includes(sp.from), `${where}: ${sp.show}`);
      if (sp.kind === 'ask' && sp.scene.type === 'queue') { const { n, k } = sp.scene; assert.ok(n >= 5 && n <= 10 && k >= 2 && k < n, where); assert.equal(sp.ans, { nthPos: k, nthBefore: k - 1, nthAfter: n - k }[sp.prompt[0]], where); }
      // 这一章自己的动手动作
      if (ch === 5 && (['build', 'order', 'compare'].includes(sp.kind) || (sp.kind === 'count' && !sp.loose) || (sp.kind === 'board' && !sp.fillAsk) || (sp.kind === 'alight' && !sp.fromTen) || (sp.kind === 'hop' && sp.max === 20))) own.add(ri);
      if (ch === 6 && ((sp.kind === 'board' && sp.fillAsk) || (sp.kind === 'bond' && sp.op === '+') || (sp.kind === 'three' && sp.g.length === 3))) own.add(ri);
      if (ch === 7 && (sp.kind === 'alight' || (sp.kind === 'bond' && sp.op === '-') || (sp.kind === 'hop' && sp.steps && sp.op === '-'))) own.add(ri);
      if (ch === 8 && ['shp', 'sides', 'make'].includes(sp.kind)) own.add(ri);
      if (ch === 9 && (sp.kind === 'nth' || (sp.kind === 'ask' && sp.scene.type === 'queue'))) own.add(ri);
    }
    assert.ok(own.size >= 2, `${st.id}: 这一章自己的动手动作只有 ${own.size} 题`);
  }
});
