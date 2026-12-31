// 隔几天复习。一站到站以后记下日子：隔 1 天、3 天、7 天各回头看一次；到站时没亮绿灯、或者回头看时答错过的站，再加隔 14 天、30 天两次。
// 答错了，第二天再来。每一站每天最多往前走一步；还没到日子的练习不改日子。
// 每一站的记录里多一项 rv：{ first 第一次到站是哪天（旧存档不知道，是 null）, step 回头看对了几次, due 哪天该再看（null 是看完了）, flag 要不要多看两次, last 上一次算数的是哪天 }
export const GAP = [1, 3, 7, 14, 30];
// 第几天：照这台设备的当地时间算，半夜十二点换一天
export const dayOf = (ms) => Math.floor((ms - new Date(ms).getTimezoneOffset() * 60000) / 86400000);
export const isDue = (rv, day) => !!rv && rv.due != null && rv.due <= day;
// 第一次到站
export const begin = (day, weak) => ({ first: day, step: 0, due: day + GAP[0], flag: !!weak, last: null });
// 到了日子的一次回头看：答对往后排，答错明天再来。没到日子、今天已经算过一次，都不动（返回 false）
export function attempt(rv, day, ok) {
  if (!isDue(rv, day) || rv.last === day) return false; rv.last = day;
  if (ok) { rv.step++; rv.due = rv.step >= (rv.flag ? 5 : 3) ? null : day + GAP[rv.step]; } else { rv.flag = true; rv.due = day + 1; }
  return true;
}
// 平时又玩了这一站，没亮绿灯：不等到日子，明天就回头看，以后多看两次
export function slip(rv, day) { rv.flag = true; if (rv.step > 4) rv.step = 4; rv.due = rv.due == null ? day + 1 : Math.min(rv.due, day + 1); }
// 旧存档没有记日子：玩过的站从今天起排，以前一次答对最少的排在最前面，每天排 per 站，免得一下子全到期
export function adopt(recs, day, per = 5) {
  const old = recs.filter((r) => r.total && !r.rv).sort((a, b) => a.first / a.total - b.first / b.total);
  old.forEach((r, k) => { r.rv = { first: null, step: 0, due: day + Math.floor(k / per), flag: r.first / r.total < 2 / 3, last: null }; });
  return old.length;
}
// 到了日子的站，按该看的日子排，同一天的把一次答对少的排前面。list 里每一项是 { i, rec }
export const queue = (list, day) => list.filter((x) => isDue(x.rec.rv, day)).sort((a, b) => a.rec.rv.due - b.rec.rv.due || a.rec.first / a.rec.total - b.rec.first / b.rec.total || a.i - b.i);
// 一站开头回头看的一题，没有到日子的站时抽哪一站：今天还没抽过的先来，里面挑一次答对最少的，一样少的随便挑一个。一站都没有是 -1
export function warmUp(list, day, rnd = Math.random) {
  const rest = list.filter((x) => x.rec.wd !== day), from = rest.length ? rest : list; if (!from.length) return -1;
  const acc = (x) => x.rec.first / x.rec.total, low = Math.min(...from.map(acc)), ties = from.filter((x) => acc(x) === low);
  return ties[Math.floor(rnd() * ties.length)].i;
}
// 一组复习题出哪几站：先出今天刚弄混的两站，再出到了日子的，还不够就出今天弄混的别的站、以前一次答对少的站。一站最多出一题，除非玩过的站不够。
// 弄混的只占前两题：要是全排在前面，今天弄混了五站以上，“再来一组”就一直是同样五题，到了日子的站再也轮不到
export function pick(list, day, mixed, n = 5) {
  const due = queue(list, day), seenI = new Set(), out = [];
  const add = (x) => { if (x && !seenI.has(x.i) && out.length < n) { seenI.add(x.i); out.push(x.i); } };
  const mix = mixed.map((i) => list.find((x) => x.i === i)).filter(Boolean);
  mix.slice(0, 2).forEach(add);
  due.forEach(add);
  mix.forEach(add);
  list.slice().sort((a, b) => a.rec.first / a.rec.total - b.rec.first / b.rec.total || a.i - b.i).forEach(add);
  for (let k = 0; out.length && out.length < Math.min(n, 3); k++) out.push(out[k]);   // 只玩过一两站：同一站多出一题，凑够三题
  return out;
}
