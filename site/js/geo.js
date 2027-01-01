// 二年级下册第 15 章用的图形。平面图形记着每条边是直的还是弯的、角在哪里；立体图形只有画法。
// 这里只有数据和路径，不碰颜色，出题和测试也能用。
const reg = (n, r, a0 = -90) => Array.from({ length: n }, (_, i) => { const a = (a0 + i * 360 / n) * Math.PI / 180; return [Math.round(r * Math.cos(a)), Math.round(r * Math.sin(a))]; });
const poly = (pts) => ({ d: 'M' + pts.map((p) => p.join(' ')).join('L') + 'z', e: pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return { cv: false, a: p, b: q, mid: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] }; }), vs: pts });
// d 路径（中心在 0 0，大约 200 见方）；e 每条边：cv 是不是弯的，mid 边的中点，直边有两头 a、b，弯边有 hits（沿着边能点的三处，中间一处在这条边的正中）；vs 角
export const SH2 = {
  tri: poly([[0, -90], [100, 78], [-100, 78]]),
  rtri: poly([[-84, -88], [92, 80], [-84, 80]]),
  ttri: poly([[-40, -94], [96, 30], [-78, 84]]),
  sq: poly([[-84, -84], [84, -84], [84, 84], [-84, 84]]),
  rect: poly([[-106, -62], [106, -62], [106, 62], [-106, 62]]),
  para: poly([[-60, -64], [108, -64], [60, 64], [-108, 64]]),
  trap: poly([[-52, -66], [52, -66], [104, 66], [-104, 66]]),
  rhom: poly([[0, -98], [70, 0], [0, 98], [-70, 0]]),
  quad: poly([[-92, -48], [66, -86], [98, 72], [-58, 84]]),
  pent: poly(reg(5, 98)),
  house: poly([[0, -96], [88, -22], [88, 86], [-88, 86], [-88, -22]]),
  hex: poly(reg(6, 98, 0)),
  lsh: poly([[-88, -88], [0, -88], [0, 0], [88, 0], [88, 88], [-88, 88]]),
  circle: { d: 'M-92 0A92 92 0 1 0 92 0A92 92 0 1 0 -92 0z', e: [{ cv: true, mid: [0, -92] }], vs: [] },
  oval: { d: 'M-108 0A108 68 0 1 0 108 0A108 68 0 1 0 -108 0z', e: [{ cv: true, mid: [0, -68] }], vs: [] },
  semi: { cen: [0, 8], d: 'M-100 50A100 100 0 0 1 100 50z', e: [{ cv: true, mid: [0, -50], hits: [[-64, -27], [0, -50], [64, -27]] }, { cv: false, a: [-100, 50], b: [100, 50], mid: [0, 50] }], vs: [[-100, 50], [100, 50]] },
  quart: { cen: [-12, 12], d: 'M-70 70V-70A140 140 0 0 1 70 70z', e: [{ cv: false, a: [-70, 70], b: [-70, -70], mid: [-70, 0] }, { cv: true, mid: [29, -29], hits: [[-16, -59], [29, -29], [59, 16]] }, { cv: false, a: [70, 70], b: [-70, 70], mid: [0, 70] }], vs: [[-70, 70], [-70, -70], [70, 70]] },
  arch: { cen: [0, 20], d: 'M-72 90V-18A72 72 0 0 1 72 -18V90z', e: [{ cv: false, a: [-72, 90], b: [-72, -18], mid: [-72, 36] }, { cv: true, mid: [0, -90], hits: [[-51, -69], [0, -90], [51, -69]] }, { cv: false, a: [72, -18], b: [72, 90], mid: [72, 36] }, { cv: false, a: [72, 90], b: [-72, 90], mid: [0, 90] }], vs: [[-72, 90], [72, 90]] },
  pac: { cen: [-16, 16], d: 'M0 0L92 0A92 92 0 1 1 0 -92z', e: [{ cv: false, a: [0, 0], b: [92, 0], mid: [46, 0] }, { cv: true, mid: [-65, 65], hits: [[-31, 86], [-65, 65], [-86, 31]] }, { cv: false, a: [0, -92], b: [0, 0], mid: [0, -46] }], vs: [[0, 0], [92, 0], [0, -92]] },
  moon: { cen: [-50, 0], d: 'M20 -92A92 92 0 1 0 20 92A110 110 0 0 1 20 -92z', e: [{ cv: true, mid: [-72, 0] }, { cv: true, mid: [-30, 0] }], vs: [[20, -92], [20, 92]] },
};
export const POLY = ['tri', 'rtri', 'ttri', 'sq', 'rect', 'para', 'trap', 'rhom', 'quad', 'pent', 'house', 'hex', 'lsh'];
export const CURVY = ['circle', 'oval', 'semi', 'quart', 'arch', 'pac', 'moon'];
export const stOf = (k) => SH2[k].e.filter((x) => !x.cv).length;   // 直的边有几条
export const cvOf = (k) => SH2[k].e.filter((x) => x.cv).length;    // 弯的边有几条
export const nameOf = (k) => (cvOf(k) ? k : ['', '', '', 'tri', 'quad', 'pent', 'hex'][SH2[k].e.length]);   // 多边形按边数叫名字

// 立体图形：0 正方体 1 长方体 2 圆柱 3 圆锥 4 球 5 棱锥（棱锥只当“不是”的那一个，不问名字）
export const SOLIDS = ['cube', 'cuboid', 'cyl', 'cone', 'ball', 'pyr'];
// 长得像这些形状的东西：base 是哪一种立体图形
export const OBJ = { dice: 0, gift: 0, box: 1, case: 1, can: 2, drum: 2, hat: 3, cone2: 3, toy: 4, globe: 4, tent: 5 };
export const ROLLS = [2, 3, 4];   // 能滚的：有弯的面
export const baseOf = (it) => (typeof it === 'number' ? it : OBJ[it]);
