// 中文和英文的文字要一一对应：同样的条目，同样的填空
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { STR } from '../site/js/i18n.js';
import { STATIONS, BOOKS, bookOf } from '../site/js/levels.js';

const holes = (v) => [...new Set((Array.isArray(v) ? v.join(' ') : String(v)).match(/\{\w+\}/g) || [])].sort().join(' ');

test('中文有的条目英文都有，英文有的中文也有', () => {
  assert.deepEqual(Object.keys(STR.en).sort(), Object.keys(STR.zh).sort());
});

// 同一组里写了两个一样的名字，后一个会悄悄顶掉前一个：比两队人数答错，就念成了“还不够重”
test('同一组文字里没有重名的条目', () => {
  const src = fs.readFileSync(new URL('../site/js/i18n.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const open = [], twice = []; let n = 0;
  for (const m of src.matchAll(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`|\/\/[^\n]*|([A-Za-z_$][\w$]*)\s*:|([{[(])|([}\])])/g)) {
    if (m[2]) open.push(new Set()); else if (m[3]) open.pop();
    else if (m[1] && open.length) { const top = open.at(-1); n++; if (top.has(m[1])) twice.push(m[1]); top.add(m[1]); }
  }
  assert.ok(n > 2 * Object.keys(STR.zh).length, `只数到 ${n} 条，这项测试自己没读对文件`);
  assert.deepEqual(twice, []);
});

test('每一条里要填的数，中英文一样', () => {
  for (const k of Object.keys(STR.zh)) assert.equal(holes(STR.en[k]), holes(STR.zh[k]), `条目 ${k}`);
});

test('悬停提示、皮肤名、小伙伴名这几组，中英文里面的条目也一一对应', () => {
  for (const k of Object.keys(STR.zh)) {
    if (Array.isArray(STR.zh[k]) || typeof STR.zh[k] !== 'object') continue;
    assert.deepEqual(Object.keys(STR.en[k]).sort(), Object.keys(STR.zh[k]).sort(), k);
    for (const q of Object.keys(STR.zh[k])) assert.equal(holes(STR.en[k][q]), holes(STR.zh[k][q]), `${k}.${q}`);
  }
});

test('每一站都有中英文站名，每一段都有名字', () => {
  for (const lang of ['zh', 'en']) {
    assert.equal(STR[lang].names.length, STATIONS.length, lang);
    for (const st of STATIONS) assert.ok(STR[lang]['unit' + st.unit], `${lang} 第 ${st.unit} 段`);
    // 首页和线路图只写这一段讲什么，要从“第一段　认识 40 以内的数”“Part 1 · Numbers to 40”里把后半句切出来
    for (const st of STATIONS) assert.ok(STR[lang]['unit' + st.unit].split(/　| · /).length === 2, `${lang} 第 ${st.unit} 段的名字要写成“第几段　讲什么”`);
  }
});

test('每一册都有中英文名字，每一册里都有车站，段是挨着排的', () => {
  for (const lang of ['zh', 'en']) assert.equal(STR[lang].books.length, BOOKS.length, `${lang}：levels.js 的 BOOKS 有几册，i18n.js 的 books 就要有几个名字`);
  assert.equal(BOOKS[0], 1); for (let k = 1; k < BOOKS.length; k++) assert.ok(BOOKS[k] > BOOKS[k - 1], 'BOOKS 要从小到大');
  const units = STATIONS.map((st) => st.unit);
  for (let i = 1; i < units.length; i++) assert.ok(units[i] === units[i - 1] || units[i] === units[i - 1] + 1, `第 ${i + 1} 站的 unit 要和前一站一样，或者大 1`);
  BOOKS.forEach((first, k) => assert.ok(units.some((u) => bookOf(u) === k), `第 ${k + 1} 册里还没有车站`));
});
