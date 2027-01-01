// 列出数字列车会念到的每一句中文（带数字的句子，每个数一句）
import { STR, tr } from '/home/user/math-train-directions/game/js/i18n.js';
import fs from 'node:fs';
const LANG = process.argv[2] || 'zh';
const out = new Map(); // 句子 -> 分组
const split = (s) => (s.replace(/\b([ap])\.(m)\./gi, '$1\u2024$2\u2024').match(/[^。！？.!?]+[。！？.!?]+/g) || [s]).map((x) => x.replace(/\u2024/g, '.'));
const add = (grp, key, vars) => { let v = STR[LANG][key]; const list = Array.isArray(v) ? v.map((_, i) => i) : [0]; for (const i of list) { let s; do { s = tr(LANG, key, vars); } while (Array.isArray(v) && s !== (() => { let x = v[i]; if (vars) for (const k in vars) x = x.split('{' + k + '}').join(vars[k]); return x; })()); for (const q of split(s)) if (!out.has(q.trim())) out.set(q.trim(), grp); } };
const rng = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
for (const k of ['countLoad', 'countAsk', 'buildNone', 'buildFull', 'hopOver', 'hopOut', 'cmpMore', 'cmpLess', 'boardAsk', 'twins', 'alightAsk', 'factTip', 'three', 'threeTen', 'threeNo', 'threeLast', 'threeAsk', 'right', 'wrong1', 'wrong2', 'cmpWrong', 'ride', 'rideDone', 'resTitle', 'resGreen', 'resAgain', 'done', 'expressTip']) add('base', k);
for (const n of rng(10, 40)) add('base', 'build', { n });
for (const m of rng(1, 40)) { add('num', 'buildLess', { m }); add('num', 'buildMore', { m }); }
for (const a of rng(0, 20)) for (const b of [11]) add('num', 'hopTens', { a, b });
for (const b of rng(11, 40)) add('num', 'hop', { a: 0, b });
for (const a of rng(10, 40)) { add('num', 'board', { a, b: 1 }); add('num', 'fillAsk', { a }); add('num', 'alight', { a, b: 2 }); }
for (const b of rng(1, 9)) { add('base', 'board', { a: 10, b }); add('base', 'alight', { a: 10, b }); add('base', 'alightNone', { b }); for (const m of rng(1, 9)) add('base', 'alightWrong', { b, m }); }
for (const k of rng(1, 4)) add('base', 'fillGo', { k, b: 1 });
for (const n of [10, 20, 30, 40]) add('base', 'full', { n });
for (const t of rng(1, 3)) for (const u of rng(1, 9)) add('base', 'qTens', { t, u });
for (const a of [...rng(1, 9), ...rng(11, 19), ...rng(21, 29)]) add('base', 'qHop', { a });
for (const n of rng(0, 40)) add('num', 'wrong3', { n });
for (const k of ['tunnelGo', 'fishGo', 'fishMost', 'fishLeast', 'fixTell', 'fixAsk', 'orderUp', 'orderDown', 'orderUpNo', 'orderDownNo', 'ticketAsk', 'ticketNo', 'pairTell', 'pairAsk', 'pairNo', 'sum3', 'think']) add('more', k);
for (const n of rng(11, 40)) add('more', 'findN', { n });
for (const n of rng(10, 40)) add('more', 'toN', { n });
for (const n of rng(0, 49)) add('more', 'isN', { n });
// 加减法：照 levels.js 的范围全列出来
const addP = new Set(), subP = new Set();
for (const [lo, hi, bmin, bmax] of [[11, 16, 1, 3], [21, 26, 2, 5], [31, 35, 2, 8]]) for (const a of rng(lo, hi)) for (const b of rng(bmin, Math.min(bmax, 9 - a % 10))) addP.add(a + ',' + b);
for (const [lo, hi, cap] of [[16, 19, 7], [26, 29, 9]]) for (const a of rng(lo, hi)) for (const b of rng(11 - a % 10, Math.min(cap, 40 - a))) addP.add(a + ',' + b);
for (const p of rng(6, 9)) for (const q of rng(Math.max(3, 11 - p), 8)) for (const k of [0, 10, 20]) addP.add((p + k) + ',' + q);
for (const [lo, hi, bmin, bmax] of [[13, 19, 1, 3], [24, 29, 1, 5], [35, 39, 1, 7]]) for (const a of rng(lo, hi)) for (const b of rng(bmin, Math.min(bmax, a % 10))) subP.add(a + ',' + b);
for (const [a, lo, hi] of [[20, 1, 4], [30, 3, 9], [40, 5, 9]]) for (const b of rng(lo, hi)) subP.add(a + ',' + b);
for (const m of rng(11, 17)) for (const q of rng(m - 9, 9)) for (const k of [0, 10, 20]) subP.add((m + k) + ',' + q);
for (const x of addP) { const [a, b] = x.split(','); add('add', 'factAdd', { a, b }); }
for (const x of subP) { const [a, b] = x.split(','); add('sub', 'factSub', { a, b }); }
const list = [...out].map(([t, g]) => ({ t, g }));
fs.writeFileSync(LANG === 'zh' ? '/home/user/zw/dl/lines.json' : '/home/user/zw/dl/lines-en.json', JSON.stringify(list, null, 0));
const by = {}; for (const x of list) by[x.g] = (by[x.g] || 0) + 1;
console.log(list.length, by); console.log(list.filter((x) => x.g === 'base').map((x) => x.t).join(' | ').slice(0, 2500));
