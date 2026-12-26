// 游戏会念的每一句话，都要能在语音数据里找到整句的录音
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cover } from '../tools/voice/cover.mjs';
import { STR, tr } from '../site/js/i18n.js';
import { ORDER, KEY } from '../site/js/rides.js';

const split = (s) => (s.match(/[^。！？.!?]+[。！？.!?]+/g) || [s]).map((x) => x.trim());
const clips = async (lang) => {
  const all = {};
  for (const f of fs.readdirSync(new URL('../site/voice/', import.meta.url))) if (f.startsWith(lang + '-')) Object.assign(all, (await import(new URL('../site/voice/' + f, import.meta.url))).default);
  return all;
};
// 不带数字、每一站都可能念到的话
const PLAIN = ['countLoad', 'countAsk', 'buildNone', 'buildFull', 'hopOver', 'hopOut', 'cmpMore', 'cmpLess', 'boardAsk', 'alightAsk', 'three', 'threeNo', 'threeLast', 'threeAsk', 'right', 'wrong1', 'wrong2', 'think', 'rideDone'];

for (const lang of ['zh', 'en']) {
  test(`${lang}：每一站出的题，要念的话都有录音`, async () => {
    const r = await cover(lang, 0.5);
    assert.deepEqual(r.missing, []);
  });

  test(`${lang}：站间小游戏和通用的话都有录音`, async () => {
    const have = await clips(lang), miss = [];
    const need = (key) => { const v = STR[lang][key]; for (const one of Array.isArray(v) ? v : [tr(lang, key)]) for (const q of split(one)) if (!have[q]) miss.push(`${key}: ${q}`); };
    for (const kind of ORDER) { need(KEY[kind]); if (STR[lang][KEY[kind] + '2']) need(KEY[kind] + '2'); if (STR[lang][KEY[kind] + '3']) need(KEY[kind] + '3'); }
    for (const key of PLAIN) need(key);
    assert.deepEqual(miss, []);
  });

  test(`${lang}：录音都是 mp3，没有空的`, async () => {
    const have = await clips(lang);
    assert.ok(Object.keys(have).length > 900);
    for (const [text, b64] of Object.entries(have)) {
      const head = Buffer.from(b64.slice(0, 8), 'base64');
      assert.ok(b64.length > 2000 && ((head[0] === 0xff && (head[1] & 0xe0) === 0xe0) || head.subarray(0, 3).toString() === 'ID3'), `这一句的录音不对：${text}`);
    }
  });
}
