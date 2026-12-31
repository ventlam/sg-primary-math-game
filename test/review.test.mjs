// 隔几天复习的排法（site/js/review.js）
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAP, dayOf, isDue, begin, attempt, slip, adopt, queue, pick, warmUp } from '../site/js/review.js';

test('第一次到站，第二天该回头看；当天不算到日子', () => {
  const rv = begin(100, false);
  assert.equal(rv.due, 101); assert.equal(isDue(rv, 100), false); assert.equal(isDue(rv, 101), true); assert.equal(isDue(rv, 105), true);
});

test('一路答对：隔 1 天、3 天、7 天，看完三次就不再排', () => {
  const rv = begin(100, false); const days = [];
  for (let d = 100; d < 140 && rv.due != null; d++) if (attempt(rv, d, true)) days.push(d);
  assert.deepEqual(days, [101, 104, 111]); assert.equal(rv.due, null); assert.equal(isDue(rv, 200), false);
});

test('到站时没亮绿灯的站，多看两次：再隔 14 天、30 天', () => {
  const rv = begin(100, true); const days = [];
  for (let d = 100; d < 200 && rv.due != null; d++) if (attempt(rv, d, true)) days.push(d);
  assert.deepEqual(days, [101, 104, 111, 125, 155]); assert.deepEqual(GAP, [1, 3, 7, 14, 30]);
});

test('回头看时答错：明天再来，以后也多看两次；同一天再答不算', () => {
  const rv = begin(100, false);
  assert.equal(attempt(rv, 101, false), true); assert.equal(rv.due, 102); assert.equal(rv.flag, true); assert.equal(rv.step, 0);
  assert.equal(attempt(rv, 101, true), false, '同一天不再算');
  assert.equal(attempt(rv, 102, true), true); assert.equal(rv.due, 105);
});

test('没到日子的练习不改日子', () => {
  const rv = begin(100, false), before = JSON.stringify(rv);
  assert.equal(attempt(rv, 100, true), false); assert.equal(JSON.stringify(rv), before);
});

test('平时再玩没亮绿灯：明天就回头看；已经看完的站也重新排上', () => {
  const a = begin(100, false); attempt(a, 101, true); slip(a, 102); assert.equal(a.due, 103); assert.equal(a.flag, true);
  const b = begin(100, false); for (const d of [101, 104, 111]) attempt(b, d, true); assert.equal(b.due, null); slip(b, 120); assert.equal(b.due, 121);
});

test('旧存档没有日子：玩过的站都排上，错得多的在前，每天五站；成绩一个数都不动，没玩过的不排', () => {
  const recs = Array.from({ length: 12 }, (_, k) => ({ plays: 1, first: k, total: 12, lvl: 2, best: 2 })).concat([{ plays: 0, first: 0, total: 0, lvl: 2, best: 0 }]);
  const before = recs.map((r) => [r.plays, r.first, r.total, r.lvl, r.best].join());
  assert.equal(adopt(recs, 500), 12);
  assert.deepEqual(recs.map((r) => [r.plays, r.first, r.total, r.lvl, r.best].join()), before);
  assert.deepEqual(recs.slice(0, 12).map((r) => r.rv.due), [500, 500, 500, 500, 500, 501, 501, 501, 501, 501, 502, 502]);
  assert.equal(recs[12].rv, undefined); assert.equal(recs[0].rv.flag, true); assert.equal(recs[11].rv.flag, false);
  assert.equal(adopt(recs, 600), 0, '排过的不再排');
});

test('到了日子的站，先到的先看；一组复习题先出今天弄混的，一站一题，最多五题', () => {
  const list = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ i, rec: { first: 6 - (i % 3), total: 6, rv: { first: 90, step: 0, due: 100 + i, flag: false, last: null } } }));
  assert.deepEqual(queue(list, 103).map((x) => x.i), [0, 1, 2, 3]);
  assert.deepEqual(pick(list, 103, [5]), [5, 0, 1, 2, 3]);
  assert.deepEqual(pick(list, 99, []).length, 5, '没有到日子的，也凑得出一组');
  assert.deepEqual(pick(list.slice(0, 1), 103, []), [0, 0, 0], '只玩过一站：同一站出三题');
  assert.deepEqual(pick([], 103, []), []);
});

test('今天弄混了五站以上，到了日子的站也轮得到：一组一组做下去，都看得完', () => {
  const list = Array.from({ length: 12 }, (_, i) => ({ i, rec: { first: 5, total: 6, rv: { first: 90, step: 0, due: i < 7 ? 120 : 100, flag: false, last: null } } })), mixed = [0, 1, 2, 3, 4, 5, 6];
  assert.deepEqual(pick(list, 100, mixed), [0, 1, 7, 8, 9]);
  let rounds = 0; while (queue(list, 100).length && rounds < 9) { rounds++; for (const i of pick(list, 100, mixed)) attempt(list[i].rec.rv, 100, false); }
  assert.equal(rounds, 2, '五站到了日子，两组就看完');
  assert.deepEqual(pick(list, 100, mixed), [0, 1, 2, 3, 4], '没有到日子的了，弄混的都排上');
});

test('一天从当地的半夜十二点算起', () => {
  const noon = new Date(2026, 11, 28, 12, 0, 0).getTime(), late = new Date(2026, 11, 28, 23, 59, 0).getTime(), next = new Date(2026, 11, 29, 0, 1, 0).getTime();
  assert.equal(dayOf(late), dayOf(noon)); assert.equal(dayOf(next), dayOf(noon) + 1);
});

test('一站开头回头看的一题：同一天不老抽同一站，先抽一次答对少的', () => {
  const list = Array.from({ length: 8 }, (_, i) => ({ i, rec: { first: i === 3 ? 3 : 6, total: 6 } })), got = [];
  for (let k = 0; k < 8; k++) { const i = warmUp(list, 100); got.push(i); list[i].rec.wd = 100; }
  assert.equal(got[0], 3); assert.equal(new Set(got).size, 8, `八站各抽一次：${got}`);
  assert.equal(warmUp(list, 100), 3, '今天都抽过了，再从头来'); assert.equal(warmUp([], 100), -1);
  assert.equal(new Set(Array.from({ length: 200 }, () => warmUp(list.filter((x) => x.i !== 3), 101))).size, 7, '一样少的，每一站都抽得到');
});
