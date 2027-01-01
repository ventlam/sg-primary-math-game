// 用真的出题代码抽样，看每句会念到的话是不是都在清单里
// 用法：node tools/voice/cover.mjs [zh|en] [缺的句子写到哪个文件]
import { STR, tr } from '../../site/js/i18n.js';
import { STATIONS, setCur, fmt } from '../../site/js/levels.js';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const VD = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'site', 'voice');
export async function cover(LANG, scale = 1) {
const have = new Set();
for (const f of fs.readdirSync(VD)) if (f.startsWith(LANG + '-')) for (const k of Object.keys((await import(pathToFileURL(path.join(VD, f)).href)).default)) have.add(k);
const split = (s) => (s.replace(/\b([ap])\.(m)\./gi, '$1\u2024$2\u2024').match(/[^。！？.!?]+[。！？.!?]+/g) || [s]).map((x) => x.replace(/\u2024/g, '.').trim());
const miss = new Map(), used = STATIONS.map(() => new Set()); let n = 0, now = null;   // used：每一站会念到的句子
const chk = (key, vars) => { const v = STR[LANG][key]; for (let rep = 0; rep < (Array.isArray(v) ? 12 : 1); rep++) { const s = tr(LANG, key, vars); for (const q of split(s)) { n++; now.add(q); if (!have.has(q)) miss.set(q, key); } } };
const kinds = {}; setCur(LANG);   // 钱跟着语言走
STATIONS.forEach((st, si) => {
  now = used[si];
  for (let rep = 0; rep < (si > STATIONS.findIndex((x) => x.id === '1B13-8') ? 4000 : 600) * scale; rep++) for (const lvl of [1, 2, 3]) for (const scaf of [true, false]) {
    const ri = rep % st.rounds;
    for (const sp of [st.gen(lvl, ri, scaf), st.quick ? st.quick(lvl) : null]) {
      if (sp && sp.kind === 'fact') { chk(sp.op === '+' ? 'factAdd' : 'factSub', { a: sp.a, b: sp.b }); }
      if (!sp) continue; kinds[sp.kind] = (kinds[sp.kind] || 0) + 1;
      // 带单位的答案（几点、多少钱）念的是“是 3:30。”“是 25 元。”
      const isA = () => (sp.big ? chk('seeAns') : sp.unit === 'so' ? chk('soIs' + sp.ans) : sp.unit ? chk('isV', { v: fmt(sp.ans, sp.unit) }) : chk('isN', { n: sp.ans }));   // 三位数的答案不念出来，只说“圈出来的才对”
      if (sp.ans != null && !sp.unit && !sp.big) chk('wrong3', { n: sp.ans });
      if (sp.tiny) chk('wrong2s');
      if (sp.kind === 'three') { chk(sp.g.length === 2 ? 'twoGroups' : 'three'); }
      if (sp.kind === 'clock') { for (const k of ['clkSet', 'clkNo', 'clkHelp', 'clkAsk', 'think']) chk(k); isA(); }
      else if (sp.kind === 'pay') { for (const k of ['paySet', 'payLess', 'payMore', 'payFull', 'payHelp', 'payAsk', 'think']) chk(k); if (sp.lines) for (const [k, v] of sp.lines) chk(k, v); isA(); }
      if (sp.kind === 'clock' || sp.kind === 'pay') { /* 上面查过了 */ }
      else if (sp.kind === 'build') { chk('build', { n: sp.n }); if (sp.n > 40) { chk('buildFull100'); for (let m = 1; m <= 100; m++) chk('buildLess', { m }); } }
      else if (sp.kind === 'adj') { chk(sp.op === '+' ? 'adjAdd' : 'adjSub', { a: sp.a }); chk('buildFull100'); chk('adjEmpty'); chk('adjHelp'); chk('boardAsk'); chk('alightAsk'); for (let m = 0; m <= 100; m++) chk('adjNo', { m }); }
      else if (sp.kind === 'chart') { chk('chartTell'); chk('chartAsk'); chk('think'); chk('isN', { n: sp.ans }); }
      else if (sp.kind === 'hop' && sp.steps) { for (const [k, v] of sp.lines) chk(k, v); }   // 接着数、往回数
      else if (sp.kind === 'hop' && !sp.far) chk(sp.tensOnly ? 'hopTens' : 'hop', { a: sp.a, b: sp.b });
      else if (sp.kind === 'hop') { for (const [k, v] of sp.lines) chk(k, v); chk('hopFarQ'); chk('wrong3', { n: sp.ans }); }   // 凑成一百：开到 100 号站，再问一共开了多少站
      else if (sp.kind === 'board') { chk('board', { a: sp.a, b: sp.b }); if (sp.fillAsk) { chk('fillAsk', { a: sp.a }); chk('fillGo', { k: 10 - sp.a % 10, b: sp.b }); } }
      else if (sp.kind === 'alight') { chk(sp.fromTen ? 'alightTen' : 'alight', { a: sp.a, b: sp.b }); chk('alightNone', { b: sp.b }); for (let m = 1; m <= 9; m++) chk('alightWrong', { b: sp.b, m }); }
      else if (sp.kind === 'fact') chk(sp.op === '+' ? 'factAdd' : 'factSub', { a: sp.a, b: sp.b });
      else if (sp.kind === 'ask') { chk(sp.prompt[0], sp.prompt[1]); if (sp.soft) { chk('think'); isA(); } }
      else if (sp.kind === 'tunnel') { chk(sp.sayk[0], sp.sayk[1]); chk('tunnelGo'); chk('think'); isA(); }
      else if (sp.kind === 'fish') { chk(sp.sayk[0], sp.sayk[1]); chk('fishGo'); chk('think'); isA(); }
      else if (sp.lines) { for (const [k, v] of sp.lines) chk(k, v); if (sp.ans != null) isA(); }
      else if (sp.kind === 'pad') { chk(sp.sayk[0], sp.sayk[1]); chk('padGo'); chk('think'); isA(); }
      else if (sp.kind === 'fix') { chk('fixTell'); chk('fixAsk'); chk('think'); isA(); }
      else if (sp.kind === 'order' && sp.day) { chk('orderDay'); chk('orderDayNo'); }   /* 从早到晚排时间 */
      else if (sp.kind === 'order') { chk('orderUp'); chk('orderDown'); chk('orderUpNo'); chk('orderDownNo'); }
      else if (sp.kind === 'ticket') { if (!sp.plain) chk('toN', { n: sp.n }); chk('ticketAsk'); chk('ticketNo'); }
      else if (sp.kind === 'pair' && sp.sum < 10) { chk('pairNAsk', { n: sp.sum }); chk('pairNNo', { n: sp.sum }); }   // 凑成 6 到 9
      else if (sp.kind === 'pair') { chk('pairTell'); chk('pairAsk'); chk('pairNo'); }
    }
  }
});
return { checked: n, kinds, clips: have.size, missing: [...miss.keys()], used };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const LANG = process.argv[2] || 'zh', r = await cover(LANG);
  console.log('checked', r.checked, 'kinds', r.kinds, 'clips', r.clips, 'missing', r.missing.length); console.log(r.missing.slice(0, 12));
  fs.writeFileSync(process.argv[3] || 'missing-' + LANG + '.json', JSON.stringify(r.missing));
}
