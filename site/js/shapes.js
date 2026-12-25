// 一半和四分之一用的图形：圆、正方形、长方形，各有几种切法。
// lines 给出切痕；parts 给出每一块（要涂色、要拼的切法才有）。
import { T, BLOB } from './art.js';

const SH = { circle: { a: 120, b: 120 }, square: { a: 108, b: 108 }, rect: { a: 152, b: 92 } };
const v = (s, u) => { const { a, b } = SH[s], h = s === 'circle' ? Math.sqrt(1 - u * u) * b : b; return [u * a, -h, u * a, h]; };
const h = (s, u) => { const { a, b } = SH[s], w = s === 'circle' ? Math.sqrt(1 - u * u) * a : a; return [-w, u * b, w, u * b]; };
const d = (s, k) => { const { a, b } = SH[s]; return s === 'circle' ? [-a * 0.7071, -b * 0.7071 * k, a * 0.7071, b * 0.7071 * k] : [-a, -b * k, a, b * k]; };
// n 是切出的块数，eq 是每块是不是一样大，on 是能用在哪几种形状上（c 圆，s 正方形，r 长方形）
export const CUTS = {
  V0: { n: 2, eq: true, on: 'csr', lines: (s) => [v(s, 0)] },
  H0: { n: 2, eq: true, on: 'csr', lines: (s) => [h(s, 0)] },
  D: { n: 2, eq: true, on: 'csr', lines: (s) => [d(s, 1)] },
  Voff: { n: 2, eq: false, on: 'csr', lines: (s) => [v(s, 0.44)] },
  Hoff: { n: 2, eq: false, on: 'csr', lines: (s) => [h(s, -0.42)] },
  Slant: { n: 2, eq: false, on: 'sr', lines: (s) => { const { a, b } = SH[s]; return [[-a * 0.6, -b, a * 0.05, b]]; } },
  X: { n: 4, eq: true, on: 'csr', lines: (s) => [v(s, 0), h(s, 0)] },
  XD: { n: 4, eq: true, on: 'cs', lines: (s) => [d(s, 1), d(s, -1)] },
  S4: { n: 4, eq: true, on: 'sr', lines: (s) => [v(s, -0.5), v(s, 0), v(s, 0.5)] },
  Xoff: { n: 4, eq: false, on: 'csr', lines: (s) => [v(s, 0.42), h(s, 0)] },
  Xoff2: { n: 4, eq: false, on: 'csr', lines: (s) => [v(s, 0), h(s, -0.44)] },
  Sbad: { n: 4, eq: false, on: 'sr', lines: (s) => [v(s, -0.62), v(s, -0.2), v(s, 0.4)] },
  S4c: { n: 4, eq: false, on: 'c', lines: (s) => [v(s, -0.5), v(s, 0), v(s, 0.5)] },
  T3: { n: 3, eq: true, on: 'sr', lines: (s) => [v(s, -1 / 3), v(s, 1 / 3)] },
};
export const LET = { circle: 'c', square: 's', rect: 'r' };
// 哪些切法能给出一块一块的形状
export const PARTS_ON = { V0: 'csr', H0: 'csr', X: 'csr', S4: 'sr', D: 'sr', XD: 's', Voff: 'sr' };
export function parts(s, cut) {
  const { a, b } = SH[s], c = s === 'circle';
  const R4 = (x, y, w, hh) => `M${x} ${y}h${w}v${hh}h${-w}z`;
  if (cut === 'V0') return c ? [`M0 ${-b}A${a} ${b} 0 0 0 0 ${b}z`, `M0 ${-b}A${a} ${b} 0 0 1 0 ${b}z`] : [R4(-a, -b, a, 2 * b), R4(0, -b, a, 2 * b)];
  if (cut === 'H0') return c ? [`M${-a} 0A${a} ${b} 0 0 1 ${a} 0z`, `M${-a} 0A${a} ${b} 0 0 0 ${a} 0z`] : [R4(-a, -b, 2 * a, b), R4(-a, 0, 2 * a, b)];
  if (cut === 'X') return c ? [`M0 0L0 ${-b}A${a} ${b} 0 0 1 ${a} 0z`, `M0 0L${a} 0A${a} ${b} 0 0 1 0 ${b}z`, `M0 0L0 ${b}A${a} ${b} 0 0 1 ${-a} 0z`, `M0 0L${-a} 0A${a} ${b} 0 0 1 0 ${-b}z`] : [R4(0, -b, a, b), R4(0, 0, a, b), R4(-a, 0, a, b), R4(-a, -b, a, b)];
  if (cut === 'S4') return [0, 1, 2, 3].map((i) => R4(-a + i * a / 2, -b, a / 2, 2 * b));
  if (cut === 'D') return [`M${-a} ${-b}L${a} ${-b}L${a} ${b}z`, `M${-a} ${-b}L${a} ${b}L${-a} ${b}z`];
  if (cut === 'XD') return [`M0 0L${-a} ${-b}L${a} ${-b}z`, `M0 0L${a} ${-b}L${a} ${b}z`, `M0 0L${a} ${b}L${-a} ${b}z`, `M0 0L${-a} ${b}L${-a} ${-b}z`];
  if (cut === 'Voff') { const x = 0.44 * a; return [R4(-a, -b, a + x, 2 * b), R4(x, -b, a - x, 2 * b)]; }
  return null;
}
// 拼图时每一块往外挪开的方向
export function apart(cut) {
  return { V0: [[-1, 0], [1, 0]], H0: [[0, -1], [0, 1]], X: [[1, -1], [1, 1], [-1, 1], [-1, -1]], S4: [[-3, 0], [-1, 0], [1, 0], [3, 0]], D: [[1, -1], [-1, 1]], XD: [[0, -1], [1, 0], [0, 1], [-1, 0]] }[cut];
}
export const outline = (s, fill = '#fff', hi = false) => (s === 'circle'
  ? `<circle r="${SH[s].a}" fill="${fill}" stroke="${hi ? '#FF6BB5' : T.frame}" stroke-width="${hi ? 18 : 8}" pointer-events="none"/>`
  : `<rect x="${-SH[s].a}" y="${-SH[s].b}" width="${2 * SH[s].a}" height="${2 * SH[s].b}" rx="6" fill="${fill}" stroke="${hi ? '#FF6BB5' : T.frame}" stroke-width="${hi ? 18 : 8}" pointer-events="none"/>`);
export const cutLines = (s, cut) => CUTS[cut].lines(s).map(([x1, y1, x2, y2]) => `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${T.frame}" stroke-width="8" stroke-linecap="round" pointer-events="none"/>`).join('');
// 一个切好的图形；shade 里是要涂上颜色的那几块
export function fig(s, cut, o = {}) {
  const ps = o.shade && parts(s, cut);
  let g = outline(s);
  if (ps) for (const i of o.shade) g += `<path d="${ps[i]}" fill="${BLOB[o.c == null ? 3 : o.c]}"/>`;
  return g + cutLines(s, cut) + outline(s, 'none', o.hi);
}
