// 中文和英文的文字要一一对应：同样的条目，同样的填空
import test from 'node:test';
import assert from 'node:assert/strict';
import { STR } from '../site/js/i18n.js';
import { STATIONS } from '../site/js/levels.js';

const holes = (v) => [...new Set((Array.isArray(v) ? v.join(' ') : String(v)).match(/\{\w+\}/g) || [])].sort().join(' ');

test('中文有的条目英文都有，英文有的中文也有', () => {
  assert.deepEqual(Object.keys(STR.en).sort(), Object.keys(STR.zh).sort());
});

test('每一条里要填的数，中英文一样', () => {
  for (const k of Object.keys(STR.zh)) assert.equal(holes(STR.en[k]), holes(STR.zh[k]), `条目 ${k}`);
});

test('每一站都有中英文站名，每一段都有名字', () => {
  for (const lang of ['zh', 'en']) {
    assert.equal(STR[lang].names.length, STATIONS.length, lang);
    for (const st of STATIONS) assert.ok(STR[lang]['unit' + st.unit], `${lang} 第 ${st.unit} 段`);
  }
});
