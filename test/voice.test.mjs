// 游戏会念的每一句话，都要能在语音数据里找到整句的录音
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cover } from '../tools/voice/cover.mjs';
import { positions } from '../tools/voice/index.mjs';
import { FILES } from '../site/js/voice.js';
import { STR, tr, fracWords } from '../site/js/i18n.js';
import { ORDER, KEY } from '../site/js/rides.js';
import { STATIONS, bookOf, fmt } from '../site/js/levels.js';
import { WEAR } from '../site/js/pets.js';
import { TRAINS } from '../site/js/art.js';

const split = (s) => (s.replace(/\b([ap])\.(m)\./gi, '$1\u2024$2\u2024').match(/[^。！？.!?]+[。！？.!?]+/g) || [s]).map((x) => x.replace(/\u2024/g, '.').trim());
const clips = async (lang) => {
  const all = {};
  for (const f of fs.readdirSync(new URL('../site/voice/', import.meta.url))) if (f.startsWith(lang + '-')) Object.assign(all, (await import(new URL('../site/voice/' + f, import.meta.url))).default);
  return all;
};
// 不带数字、每一站都可能念到的话
const PLAIN = ['countLoad', 'countAsk', 'buildNone', 'buildFull', 'hopOver', 'hopOut', 'cmpMore', 'cmpLess', 'boardAsk', 'alightAsk', 'three', 'threeNo', 'threeLast', 'threeAsk', 'right', 'wrong1', 'wrong2', 'think', 'rideDone', 'tenTip', 'buildOff', 'resTitle', 'resGreen', 'resAgain', 'done', 'petPick', 'petEgg', 'petFeed', 'petHatch', 'petGrow', 'petMax', 'petNeed', 'petWait', 'twins'];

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

  test(`${lang}：鼠标停在每样东西上念的话都有录音`, async () => {
    const have = await clips(lang), miss = [], tips = STR[lang].tips, dot = (x) => x + (lang === 'zh' ? '。' : '.');
    const need = (s) => { for (const q of split(s)) if (!have[q]) miss.push(q); }, fill = (k, list) => list.forEach((n) => need(tips[k].replace('{n}', n)));
    for (const [k, v] of Object.entries(tips)) if (!v.includes('{n}')) need(v);
    fill('stop', STATIONS.map((st, i) => i - STATIONS.findIndex((x) => bookOf(x.unit) === bookOf(st.unit)) + 1)); /* 站牌上的号是这一册里的第几站 */ fill('cost', [...WEAR, ...TRAINS].map((x) => x.cost).filter(Boolean)); fill('named', Object.values(STR[lang].petNames));
    for (const x of [...WEAR, ...TRAINS]) assert.ok(tips[x.id], `${x.id} 没有写停在上面念什么`);
    STR[lang].names.forEach((n) => need(dot(n)));
    for (const u of new Set(STATIONS.map((st) => st.unit))) need(dot(STR[lang]['unit' + u]));   // 线路图上每一段的大站
    STR[lang].books.forEach((b) => need(dot(b)));   // 线路图上的册名
    for (let n = 0; n < 110; n++) need(dot(n));   // 题目里的数，还有车票算式里的数；加法的错选项最大到 109
    for (let h = 1; h <= 12; h++) for (let m = 0; m < 60; m += 5) need(dot(fmt(h * 60 + m, 'time')));   // 选项上的时间
    for (let v = 1; v <= 100; v++) for (const u of lang === 'zh' ? ['yuan'] : ['usd', 'cent']) need(dot(fmt(v, u)));   // 选项上的钱
    if (lang === 'zh') for (let v = 1; v <= 10; v++) need(dot(fmt(v, 'jiao')));
    for (const d of [2, 3, 4, 5, 6, 8, 10, 12]) for (let n = 1; n < d; n++) need(dot(fracWords(lang, n, d)));   // 选项上的分数
    assert.deepEqual(miss, []);
  });

  test(`${lang}：录音的目录和录音对得上`, async () => {
    const again = '录音加了、换了以后，要重新生成目录：node tools/voice/index.mjs', names = fs.readdirSync(new URL('../site/voice/', import.meta.url)).filter((f) => f.startsWith(lang + '-'));
    assert.deepEqual(names.sort(), FILES.map((f) => `${lang}-${f}.js`).sort(), 'site/js/voice.js 里的 FILES 要和 site/voice/ 里的文件一样');
    const { files, need } = JSON.parse(fs.readFileSync(new URL(`../site/voice/index-${lang}.json`, import.meta.url))), now = positions(lang);
    for (const f of FILES) assert.ok(files[f] && files[f].ver === now[f].ver && JSON.stringify(files[f].at) === JSON.stringify(now[f].at), `${lang}-${f}.js 和目录对不上。${again}`);
    assert.equal(need.length, STATIONS.length, again); for (const l of need) assert.ok(l.length > 0 && l.every(([f, a, z]) => files[f] && a >= 0 && a <= z && z < Object.keys(files[f].at).length), again);
    // 照目录从文件里切一段出来，正好是那一句
    for (const f of FILES) {
      const buf = fs.readFileSync(new URL(`../site/voice/${lang}-${f}.js`, import.meta.url)), all = (await import(new URL(`../site/voice/${lang}-${f}.js`, import.meta.url))).default;
      assert.equal(Object.keys(files[f].at).length, Object.keys(all).length, again);
      for (const [text, [from, len]] of Object.entries(files[f].at)) assert.equal(JSON.parse(`{${buf.subarray(from, from + len)}}`)[text], all[text], `${text}　${again}`);
    }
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
