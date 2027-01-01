// 整句录音按需要装。每种语言十几个文件（voice/zh-*.js），另有一份目录（voice/index-zh.json）记着每句话在哪个文件的第几个字节。
// 马上要念的几句，只取文件里的那一小段；孩子玩着的时候，再在后台把这一站和下一站会念到的一段一段装好。没玩到的站不装。
// 只取一段要服务器支持（HTTP Range）。不支持、或者取回来的不是这一句，就装整个文件。
export const FILES = ['base', 'pet', 'ride', 'lv', 'c14', 'more', 'num', 'add', 'sub', 'c16', 'c18', 'tip', 'tip2', 'map', 'c10', 'g2a', 'g2c', 'g2d', 'spec', 'gaps', 'g2e', 'g2f', 'g2g', 'g2h', 'g2i', 'g2j', 'g1a', 'g1b'];
const clips = {}, books = {}, whole = {}, piece = {};
let ranged = true, cutting = 0;
export const count = () => Object.keys(clips).length;
export const has = (p) => p in clips;
export const clip = (p) => clips[p];
const url = (name) => new URL('../voice/' + name, import.meta.url);

// 目录：{ files: 文件 → { ver 版本, at: 句子 → [从第几个字节起, 多长] }, need: 每一站会念到的句子，写成 [文件, 从第几句, 到第几句] }。
// 另外算好 say: 句子 → 在哪个文件，list: 文件 → 按先后排的句子。取不到就是 null，下次再试
export function book(lang) {
  return books[lang] ||= fetch(url(`index-${lang}.json`)).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((b) => {
    b.say = {}; b.list = {}; for (const f in b.files) { b.list[f] = Object.keys(b.files[f].at); for (const p of b.list[f]) b.say[p] = f; }
    return b;
  }).catch(() => { delete books[lang]; return null; });
}
// 整个文件
function file(lang, f) {
  const k = lang + '-' + f;
  return whole[k] ||= fetch(url(k + '.js')).then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
    .then((s) => { Object.assign(clips, JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1))); return true; })
    .catch(() => { delete whole[k]; return false; });
}
// 文件里从 a 到 z 挨着的几句，正好是 "句子":"录音","句子":"录音"，所以取回来能知道是哪几句，不会念错。地址带上版本，录音换过以后不会取到旧的
async function span(lang, { files }, f, a, z) {
  const { ver, at } = files[f], from = at[a][0], to = at[z][0] + at[z][1];
  try {
    const r = await fetch(url(`${lang}-${f}.js?r=${ver}`), { headers: { Range: `bytes=${from}-${to - 1}` } });
    if (r.status !== 206) { if (r.ok) ranged = false; if (r.body) r.body.cancel(); return; }
    Object.assign(clips, JSON.parse('{' + await r.text() + '}'));
  } catch (e) { /* 没有网，或者目录过期、取到的不是整句：装整个文件去 */ }
}
function one(lang, b, p) {
  if (!piece[p]) { cutting++; piece[p] = span(lang, b, b.say[p], p, p).then(() => { cutting--; delete piece[p]; }); }
  return piece[p];
}
// 这几句里，哪几句根本没有录音。目录取不到的时候不知道，就当都有
export async function lack(lang, parts) { const b = await book(lang); return b ? parts.filter((p) => !has(p) && !b.say[p]) : []; }
// 要一句。有了就是 true；没有录音，或者没有网取不到，是 false
export async function get(lang, p) {
  if (has(p)) return true;
  const b = await book(lang);
  if (!b) { for (const f of FILES) { await file(lang, f); if (has(p)) return true; } return false; }
  if (!b.say[p]) return false;
  for (let n = 0; n < 2 && ranged && !has(p); n++) await one(lang, b, p);   // 网络偶尔断一下，再试一次
  if (!has(p)) await file(lang, b.say[p]);
  return has(p);
}
// 等一会儿会念到的，先取来。一次最多取三句，不和马上要念的抢；取不到也不要紧，念到时还会再取
const queue = []; let busy = 0;
const early = async (lang, p) => { const b = ranged && await book(lang); if (b && b.say[p] && !has(p)) await one(lang, b, p); };
export function soon(lang, parts) { for (const p of parts) if (!has(p) && !queue.some((q) => q[1] === p)) queue.push([lang, p]); pump(); }
function pump() { while (busy < 3 && queue.length) { busy++; early(...queue.shift()).then(() => { busy--; pump(); }); } }
// 在后台装第 i 站和下一站会念到的，一段一段来，每段不超过 PART 字节，已经有的跳过；有句子正在取就先让它。换了一站，就改装新的那一站的
const PART = 150000; let turn = 0;
export async function fill(lang, i) {
  const my = ++turn, b = await book(lang); if (!b) return;
  for (const [f, a, z] of [...(b.need[i] || []), ...(b.need[i + 1] || [])]) {
    const l = b.list[f], at = b.files[f].at;
    for (let k = a, e; k <= z; k = e + 1) {
      e = k; if (has(l[k])) continue;
      while (e < z && !has(l[e + 1]) && at[l[e + 1]][0] + at[l[e + 1]][1] - at[l[k]][0] < PART) e++;
      do { await new Promise((res) => setTimeout(res, 100)); if (my !== turn) return; } while (cutting || busy || queue.length);
      await (ranged ? span(lang, b, f, l[k], l[e]) : file(lang, f));
    }
  }
}
