// 孩子一次玩十几分钟，会连着过四五站。这里从每一站各开始一次，往后连着玩 12 分钟，数一数同一种玩法出了几道。
// 排新的站以前、以后各跑一遍：node tools/session.mjs [难度 1 到 3，默认 2] [从第几站起看，默认 1]
// 每题多久是估的，没有量过：点一个就完的 18 秒，动手的 25 秒；到站页 10 秒；隔一站一局小游戏，25 秒。开头的复习题没有算
import { STATIONS, bookOf } from '../site/js/levels.js';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ONE = new Set(['fish', 'tunnel', 'fix', 'ask', 'chart', 'sym', 'sense', 'compare', 'heavy', 'fact', 'figs', 'fpick', 'purses', 'cmp3']);
// 从第 i 站（0 起）玩 mins 分钟：{ n 一共几道, kinds: { 玩法: 几道 } }。这一册剩下的不够玩这么久，返回 null。出题有随机的，玩 reps 遍取平均
export function session(i, lvl = 2, mins = 12, reps = 8) {
  const out = { n: 0, kinds: {} }, book = bookOf(STATIONS[i].unit);
  for (let z = 0; z < reps; z++) {
    let t = 0, j = i, st = 0;
    for (; t < mins * 60 && j < STATIONS.length && bookOf(STATIONS[j].unit) === book; j++) {
      for (let r = 0; r < STATIONS[j].rounds && t < mins * 60; r++) { const sp = STATIONS[j].gen(lvl, r, false); out.n += 1 / reps; out.kinds[sp.kind] = (out.kinds[sp.kind] || 0) + 1 / reps; t += ONE.has(sp.kind) || sp.direct ? 18 : 25; }
      t += 10 + (++st % 2 ? 0 : 25);
    }
    if (t < mins * 60) return null;
  }
  return out;
}
// 一站里出得最多的一种玩法：[玩法, 几道]
export function busiest(st, lvl = 2) {
  const all = {};
  for (let r = 0; r < st.rounds; r++) { const c = {}; for (let z = 0; z < 12; z++) { const k = st.gen(lvl, r, false).kind; c[k] = (c[k] || 0) + 1; } const k = Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; all[k] = (all[k] || 0) + 1; }
  return Object.entries(all).sort((a, b) => b[1] - a[1])[0];
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const lvl = +(process.argv[2] || 2), from = +(process.argv[3] || 1) - 1;
  console.log('从哪一站起　　　　共几道　出得最多的几种（超过 10 道的前面有 !）　　这一站里最多的');
  for (let i = from; i < STATIONS.length; i++) {
    const s = session(i, lvl), [k, n] = busiest(STATIONS[i], lvl), own = `${k} ${n}/${STATIONS[i].rounds}${n > STATIONS[i].rounds / 2 ? ' !' : ''}`;
    const top = s && Object.entries(s.kinds).sort((a, b) => b[1] - a[1]).slice(0, 4);
    console.log(String(i + 1).padStart(3), STATIONS[i].id.padEnd(8), s ? `${s.n.toFixed(0)}　${top[0][1] > 10.5 ? '!' : ' '} ${top.map(([q, v]) => `${q} ${v.toFixed(1)}`).join('，')}`.padEnd(60) : '（后面不够 12 分钟）'.padEnd(54), own);
  }
}
