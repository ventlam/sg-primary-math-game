// 生成录音的目录 site/voice/index-zh.json、index-en.json：每句话在哪个文件、从第几个字节起、多长，还有每一站会念到哪些句子。
// 录音加了、换了，都要重新跑一次：node tools/voice/index.mjs　　忘了跑，npm test 会报出来
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { FILES } from '../../site/js/voice.js'; import { cover } from './cover.mjs';
const VD = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'site', 'voice');
// 文件是一整行 {"句子":"base64","句子":"base64"}，每一句从它的引号算起。latin1 一个字符就是一个字节
export function positions(lang) {
  const files = {};
  for (const f of FILES) {
    const buf = fs.readFileSync(path.join(VD, `${lang}-${f}.js`)), s = buf.toString('latin1'), at = {};
    for (const m of s.matchAll(/"((?:[^"\\]|\\.)+)":"[A-Za-z0-9+/=]+"/g)) at[JSON.parse(Buffer.from(`"${m[1]}"`, 'latin1').toString())] = [m.index, m[0].length];
    files[f] = { ver: crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8), at };
  }
  return files;
}
// 每一站会念到的句子，写成 [文件, 从第几句, 到第几句]，用得多的文件排在前面。中间只隔一两句的连成一段，少发几次请求
async function needs(lang, files) {
  const home = {}, list = {}; for (const f in files) { list[f] = Object.keys(files[f].at); for (const p of list[f]) home[p] = f; }
  const real = Math.random; let x = 20261226; Math.random = () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };   // 每次抽到一样的题，结果才不会变来变去
  let used; try { used = (await cover(lang, 0.5)).used; } finally { Math.random = real; }
  return used.map((set) => {
    const by = {}; for (const p of set) if (home[p]) (by[home[p]] ||= []).push(list[home[p]].indexOf(p));
    return Object.entries(by).sort((a, b) => b[1].length - a[1].length).flatMap(([f, ks]) => {
      const runs = []; for (const k of ks.sort((a, b) => a - b)) { const r = runs.at(-1); if (r && k - r[2] <= 3) r[2] = k; else runs.push([f, k, k]); }
      return runs;
    });
  });
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) for (const lang of ['zh', 'en']) {
  const files = positions(lang), need = await needs(lang, files), out = path.join(VD, `index-${lang}.json`);
  fs.writeFileSync(out, `{"files":{\n${Object.entries(files).map(([f, v]) => `${JSON.stringify(f)}:${JSON.stringify(v)}`).join(',\n')}\n},\n"need":${JSON.stringify(need)}}\n`);
  console.log(lang, Object.values(files).reduce((a, v) => a + Object.keys(v.at).length, 0), '句，目录', (fs.statSync(out).size / 1000).toFixed(0), 'KB'); const mb = need.map((l) => l.reduce((a, [f, i, j]) => { const at = Object.values(files[f].at); return a + at[j][0] + at[j][1] - at[i][0]; }, 0) / 1e6); console.log('  每一站会念到的录音（MB）', mb.map((x, i) => `${i + 1}:${x.toFixed(1)}`).join(' '), '一共几段', need.reduce((a, l) => a + l.length, 0));
}
