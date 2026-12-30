// 第 18、19 章用到的东西：钟、钱、小卖部里的东西、价钱牌。都是自己画的，不照真的钱和钟的样子描。
import { T, NUM } from './art.js';

const NAVY = '#232A7A', PINK = '#FF5AAB';
const rad = (deg) => (deg - 90) * Math.PI / 180;
const at = (r, deg) => [Math.cos(rad(deg)) * r, Math.sin(rad(deg)) * r];
const f1 = (n) => +n.toFixed(1);

/* ───────── 钟：m 是从 0 点起过了多少分钟。短针深蓝，长针粉红，好分清 ───────── */
export function clock(cx, cy, r, m, o = {}) {
  const hDeg = ((m / 60) % 12) * 30, mDeg = (m % 60) * 6, ring = o.hint ? '#FFC233' : T.frame;
  let s = `<g transform="translate(${cx} ${cy})"><circle r="${r}" cy="${r * 0.06}" fill="${ring}" opacity=".4"/><circle r="${r}" fill="#fff" stroke="${ring}" stroke-width="${f1(r * (o.hint ? 0.11 : 0.085))}"/><circle r="${f1(r * 0.86)}" fill="url(#gcard)"/>`;
  s += `<path d="M${f1(-r * 0.62)} ${f1(-r * 0.5)}A${f1(r * 0.8)} ${f1(r * 0.8)} 0 0 1 ${f1(-r * 0.1)} ${f1(-r * 0.79)}" fill="none" stroke="#fff" stroke-width="${f1(r * 0.05)}" stroke-linecap="round" opacity=".9"/>`;
  for (let k = 0; k < 60; k++) {
    const big = k % 5 === 0, [x1, y1] = at(r * 0.86, k * 6), [x2, y2] = at(r * (big ? 0.78 : 0.82), k * 6);
    s += `<path d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}" stroke="${big ? NAVY : '#A9B2EA'}" stroke-width="${f1(r * (big ? 0.028 : 0.014))}" stroke-linecap="round"/>`;
  }
  const hand = (deg, len, w, c) => { const [x, y] = at(r * len, deg), [bx, by] = at(-r * 0.1, deg); return `<path d="M${f1(bx)} ${f1(by)}L${f1(x)} ${f1(y)}" stroke="${c}" stroke-width="${f1(r * w)}" stroke-linecap="round"/>`; };
  s += `<g class="${o.cls || ''}">${hand(hDeg, 0.42, 0.085, NAVY)}${hand(mDeg, 0.7, 0.05, PINK)}</g><circle r="${f1(r * 0.075)}" fill="${NAVY}"/><circle r="${f1(r * 0.03)}" fill="#fff"/>`;
  // 数字画在针的上面，垫一圈白边：长针指着 12 的时候，12 还看得清（和秤一样，针从数字底下过）
  for (let k = 1; k <= 12; k++) { const [x, y] = at(r * 0.63, k * 30); s += `<text x="${f1(x)}" y="${f1(y + r * 0.075)}" text-anchor="middle" font-family="${NUM}" font-size="${f1(r * 0.215)}" font-weight="800" fill="${NAVY}" stroke="#fff" stroke-width="${f1(r * 0.05)}" stroke-linejoin="round" paint-order="stroke" pointer-events="none">${k}</text>`; }
  return s + '</g>';
}

/* ───────── 钱。四套：zc 是角（1 角、5 角、1 元硬币），zy 是元，ec 是美分硬币，eb 是美元纸币 ───────── */
export const MONEY = {
  zc: { u: 'jiao', den: [10, 5, 1] },
  zy: { u: 'yuan', den: [50, 20, 10, 5, 1] },
  ec: { u: 'cent', den: [25, 10, 5, 1] },
  eb: { u: 'usd', den: [20, 10, 5, 1] },
  // 二年级下册：元和角混在一起，数的是角（100 是十元，10 是一元硬币）；美元和美分混在一起，数的是美分（100 是一美元）
  zm: { u: 'yj', den: [100, 50, 10, 5, 1] },
  em: { u: 'dc', den: [500, 100, 25, 10, 5, 1] },
};
const MIX = { zm: (v) => (v >= 10 ? ['zy', v / 10] : ['zc', v]), em: (v) => (v >= 100 ? ['eb', v / 100] : ['ec', v]) };
const real = (set, v) => (MIX[set] ? MIX[set](v) : [set, v]);
// 硬币：半径、底色、边色、上面的字
const COIN = {
  zc: { 1: [40, '#E6EAF4', '#AEB6CC', '1角'], 5: [46, '#FFE08A', '#DDA92C', '5角'], 10: [54, '#EEF1F8', '#A4ADC6', '1元'] },
  zy: { 1: [50, '#EEF1F8', '#A4ADC6', '1元'] },
  ec: { 1: [42, '#F2B48A', '#C97E4C', '1¢'], 5: [48, '#E6EAF4', '#AEB6CC', '5¢'], 10: [38, '#EEF1F8', '#A4ADC6', '10¢'], 25: [56, '#E9EDF6', '#9FA9C4', '25¢'] },
};
// 纸币：底色、边色
const NOTE = {
  zy: { 5: ['#E9D7FF', '#A77BFF'], 10: ['#D4E6FF', '#4D9BFF'], 20: ['#FFE3C2', '#F0933A'], 50: ['#CFF5E6', '#22B58F'], 100: ['#FFD3DC', '#F0566F'] },
  eb: { 1: ['#E3F6D9', '#58B368'], 5: ['#D6F3E8', '#2FA98C'], 10: ['#DDF0C8', '#7DA83A'], 20: ['#CDEFD9', '#2E9A5C'] },
};
export const isCoin = (set0, v0) => { const [set, v] = real(set0, v0); return !!(COIN[set] && COIN[set][v]); };
// 一个钱占多宽（没放大以前）
export const moneyW = (set0, v0) => { const [set, v] = real(set0, v0); return isCoin(set, v) ? COIN[set][v][0] * 2 : 168; };
export function money(set0, v0, x, y, z = 1, o = {}) {
  const [set, v] = real(set0, v0), ring = o.hint ? '#FFC233' : null;
  if (isCoin(set, v)) {
    const [r, fill, edge, label] = COIN[set][v];
    return `<g transform="translate(${x} ${y}) scale(${z})"><circle r="${r}" cy="5" fill="${edge}" opacity=".55"/><circle r="${r}" fill="${fill}" stroke="${ring || edge}" stroke-width="${ring ? 9 : 5}"/><circle r="${r - 9}" fill="none" stroke="${edge}" stroke-width="2.5" stroke-dasharray="3 6" opacity=".8"/><path d="M${-r * 0.62} ${-r * 0.3}A${r * 0.7} ${r * 0.7} 0 0 1 ${-r * 0.1} ${-r * 0.68}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/><text y="${r * 0.26}" text-anchor="middle" font-family="${NUM}" font-size="${f1(r * (label.length > 2 ? 0.62 : 0.74))}" font-weight="800" fill="${NAVY}">${label}</text></g>`;
  }
  const [fill, edge] = NOTE[set][v], usd = set === 'eb';
  return `<g transform="translate(${x} ${y}) scale(${z})"><rect x="-84" y="-42" width="168" height="92" rx="16" fill="${edge}" opacity=".5"/><rect x="-84" y="-46" width="168" height="92" rx="16" fill="${fill}" stroke="${ring || edge}" stroke-width="${ring ? 9 : 5}"/><rect x="-72" y="-34" width="144" height="68" rx="10" fill="none" stroke="${edge}" stroke-width="2.5" stroke-dasharray="4 6" opacity=".7"/><circle cx="-52" r="15" fill="${edge}" opacity=".28"/><circle cx="52" r="15" fill="${edge}" opacity=".28"/><text y="21" text-anchor="middle" font-family="${NUM}" font-size="60" font-weight="800" fill="${NAVY}">${usd ? '$' + v : v}</text>${usd ? '' : `<text x="62" y="31" text-anchor="middle" font-family="${NUM}" font-size="24" font-weight="800" fill="${NAVY}">元</text>`}</g>`;
}
// 一排钱，整排摆在 cx 的两边；太宽就一起缩小
export function moneyRow(set, list, cx, y, maxW, z0 = 1, gap = 14) {
  const w = list.reduce((a, v) => a + moneyW(set, v) + gap, -gap), z = Math.min(z0, maxW / w);
  let x = cx - (w * z) / 2, s = '';
  for (const v of list) { const mw = moneyW(set, v) * z; s += money(set, v, f1(x + mw / 2), y, f1(z)); x += mw + gap * z; }
  return s;
}

/* ───────── 小卖部里的东西：0 机器人 1 书包 2 帽子 3 皮球 4 书 5 气球 6 车票 ───────── */
export function good(g, x, y, z = 1) {
  const body = [
    `<rect x="-44" y="-30" width="88" height="74" rx="18" fill="#7FD6FF" stroke="#2C8FD0" stroke-width="5"/><rect x="-30" y="-66" width="60" height="42" rx="14" fill="#BFEBFF" stroke="#2C8FD0" stroke-width="5"/><circle cx="-12" cy="-46" r="6" fill="${NAVY}"/><circle cx="12" cy="-46" r="6" fill="${NAVY}"/><path d="M0 -66V-80" stroke="#2C8FD0" stroke-width="5" stroke-linecap="round"/><circle cy="-84" r="6" fill="#FF6B6B"/><rect x="-22" y="-8" width="44" height="26" rx="8" fill="#fff" opacity=".8"/><path d="M-44 -6H-60V22M44 -6H60V22" fill="none" stroke="#2C8FD0" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M-20 44V56M20 44V56" stroke="#2C8FD0" stroke-width="9" stroke-linecap="round"/>`,
    `<path d="M-22 -40C-22 -70 22 -70 22 -40" fill="none" stroke="#C05A2A" stroke-width="8" stroke-linecap="round"/><rect x="-48" y="-44" width="96" height="100" rx="26" fill="#FF8A3D" stroke="#D8621A" stroke-width="5"/><rect x="-30" y="2" width="60" height="38" rx="12" fill="#FFC233" stroke="#D8621A" stroke-width="5"/><path d="M-30 16H30" stroke="#D8621A" stroke-width="4"/><path d="M-34 -22C-34 -30 -28 -34 -20 -34" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>`,
    `<path d="M-52 20C-52 -40 52 -40 52 20z" fill="#2FD3B0" stroke="#14A98B" stroke-width="5" stroke-linejoin="round"/><path d="M-56 20H74C78 20 78 34 70 34H-52C-60 34 -60 20 -56 20z" fill="#14A98B"/><circle cy="-26" r="8" fill="#14A98B"/><path d="M-34 4C-32 -10 -22 -18 -10 -20" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>`,
    `<circle r="54" fill="#4D9BFF" stroke="#2C74DE" stroke-width="5"/><path d="M-54 0C-20 -22 20 -22 54 0M-54 0C-20 22 20 22 54 0" fill="none" stroke="#fff" stroke-width="7" opacity=".9"/><path d="M-36 -24C-30 -36 -18 -44 -6 -46" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>`,
    `<path d="M-58 -40H-6C0 -40 0 -34 0 -34C0 -34 0 -40 6 -40H58V44H6C0 44 0 50 0 50C0 50 0 44 -6 44H-58z" fill="#A77BFF" stroke="#7F52E4" stroke-width="5" stroke-linejoin="round"/><path d="M0 -34V50" stroke="#7F52E4" stroke-width="5"/><path d="M-44 -20H-14M-44 0H-14M14 -20H44M14 0H44" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/>`,
    `<path d="M0 26C-44 20 -56 -20 -40 -44C-24 -68 24 -68 40 -44C56 -20 44 20 0 26z" fill="#FF8FB8" stroke="#E0569A" stroke-width="5"/><path d="M-8 26L0 38L8 26z" fill="#E0569A"/><path d="M0 38C-8 50 8 56 0 70" fill="none" stroke="#8088C0" stroke-width="4" stroke-linecap="round"/><path d="M-24 -36C-16 -48 -4 -52 6 -52" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/>`,
    `<path d="M-66 -36H66V-12A14 14 0 0 0 66 16V40H-66V16A14 14 0 0 0 -66 -12z" fill="#fff" stroke="${T.frame}" stroke-width="5" stroke-linejoin="round"/><path d="M26 -30V34" stroke="#A9B2EA" stroke-width="4" stroke-dasharray="6 7"/><rect x="-50" y="-16" width="46" height="26" rx="10" fill="#2FD3B0"/><circle cx="-40" cy="18" r="7" fill="${NAVY}"/><circle cx="-14" cy="18" r="7" fill="${NAVY}"/><path d="M-50 -24H8" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>`,
  ][g] || '';
  return `<g transform="translate(${x} ${y}) scale(${z})"><ellipse cy="62" rx="52" ry="9" fill="${NAVY}" opacity=".12"/>${body}</g>`;
}
// 价钱牌：一头有个小孔的黄牌子
export function tag(x, y, text, z = 1, o = {}) {
  const w = Math.max(190, String(text).length * 46 + 96), c = o.hint ? '#3CCB7F' : '#E8B93A';
  return `<g transform="translate(${x} ${y}) scale(${z})"><path d="M${-w / 2 + 34} -52H${w / 2 - 18}A18 18 0 0 1 ${w / 2} -34V40A18 18 0 0 1 ${w / 2 - 18} 58H${-w / 2 + 34}L${-w / 2} 3z" fill="#D9A81F" opacity=".5" transform="translate(0 8)"/><path d="M${-w / 2 + 34} -52H${w / 2 - 18}A18 18 0 0 1 ${w / 2} -34V40A18 18 0 0 1 ${w / 2 - 18} 58H${-w / 2 + 34}L${-w / 2} 3z" fill="#FFE9A8" stroke="${c}" stroke-width="${o.hint ? 10 : 6}" stroke-linejoin="round"/><circle cx="${-w / 2 + 30}" cy="3" r="9" fill="#fff" stroke="${c}" stroke-width="4"/><text x="14" y="28" text-anchor="middle" font-family="${NUM}" font-size="76" font-weight="800" fill="${NAVY}">${text}</text></g>`;
}
// 一块牌子，上面写字（开车的时间）
export function board(x, y, text, z = 1) {
  const n = [...String(text)].reduce((q, ch) => q + (/[0-9a-z']/i.test(ch) ? 0.6 : /[ :]/.test(ch) ? 0.3 : 1), 0), fs = n > 5 ? 84 : 108, w = Math.max(300, n * fs + 120);
  return `<g transform="translate(${x} ${y}) scale(${z})"><rect x="${-w / 2 - 6}" y="-86" width="${w + 12}" height="184" rx="44" fill="${T.led}" opacity=".45"/><rect x="${-w / 2}" y="-68" width="${w}" height="172" rx="40" fill="${T.dark}" opacity=".5"/><rect x="${-w / 2}" y="-80" width="${w}" height="172" rx="40" fill="${T.sign}" stroke="${T.led}" stroke-width="6"/><path d="M${-w / 2 + 34} -58H${w / 2 - 120}" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".28"/><text y="44" text-anchor="middle" font-family="${NUM}" font-size="${fs}" font-weight="800" fill="#fff">${text}</text></g>`;
}
