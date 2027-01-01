// 画面：四套可以切换的皮肤（白天星际、云上磁浮、未来城、星际夜空）。全部是代码画的矢量图。
export const INK = '#1D2340';
// 背景往两边多画的范围：设计稿是 0 到 1600，窗口再宽也够用
export const WX = -1400, WW = 4400;
export const BLOB = ['#FF6B6B', '#FFC233', '#2FD3B0', '#4D9BFF', '#A77BFF'];
export const BLOB_D = ['#E0464F', '#EE9A0A', '#14A98B', '#2C74DE', '#7F52E4'];
export const mix = (i) => { const k = ((i % 10) + 10) % 10; return (k * 2 + (k > 4 ? 1 : 0)) % 5; };
export const NUM = `'Arial Rounded MT Bold','Nunito','Baloo 2','Varela Round','Helvetica Neue','PingFang SC',Arial,sans-serif`;
// 四套皮肤的配色。ink 是直接写在天空上的字，title 是首页大标题，plat 是站台
export const SKINS = {
  space: { frame: '#3B3F9E', lit: '#DDFBFF', dim: '#A9B4EE', seat: '#8794DC', led: '#7FF4FF', rail: '#3FD9F0', railSoft: '#BFF3FB', dark: '#2A2E78', sign: '#232A7A', edge: '#AEB6EC', railD: '#17A3CC', shade: '#D3DCF8', far: '#BCD2FB', far2: '#D9E6FF', ink: '#232A7A', inkSoft: '#5A64A8', plat1: '#FFFFFF', plat2: '#E3E4FF', platTop: 1, sky: ['#79BEFF', '#BFE2FF', '#FFE6F2'] },
  cloud: { frame: '#3E63C9', lit: '#DDF3FF', dim: '#8FB4E8', seat: '#6E96D6', led: '#7FF4FF', rail: '#45C4F0', railSoft: '#BDF4FF', dark: '#2B3A78', sign: '#2B3F8F', edge: '#9DBDEB', railD: '#1E93C9', shade: '#D6E2F8', far: '', far2: '', ink: '#2B3F8F', inkSoft: '#4F6BAE', plat1: '#FFFFFF', plat2: '#E3F1FF', platTop: 1, sky: ['#6FC3FF', '#BDEBFF', '#FFF3D9'] },
  city: { frame: '#5B3FA8', lit: '#FFF1D6', dim: '#9E86D9', seat: '#8266C9', led: '#FFE28A', rail: '#FFD46B', railSoft: '#FFE9B0', dark: '#3A2A78', sign: '#43308F', edge: '#D49CC8', railD: '#E0A12E', shade: '#E6D9F7', far: '', far2: '', ink: '#43308F', inkSoft: '#644DA4', plat1: '#FFF4EC', plat2: '#F6D9E6', platTop: 1, sky: ['#6A5AE0', '#C774E0', '#FFB89A'] },
  night: { frame: '#2A2A7C', lit: '#D9FBFF', dim: '#5C63C7', seat: '#4A50B0', led: '#7FF4FF', rail: '#63F0FF', railSoft: '#63F0FF', dark: '#17174F', sign: '#1B1B5E', edge: '#7C78E0', railD: '#22B5D6', shade: '#D3DBF8', far: '#34329A', far2: '#4644B4', ink: '#FFFFFF', inkSoft: '#DDE2FF', plat1: '#4B49B8', plat2: '#2F2D86', platTop: 0.35, sky: ['#1B1C66', '#3C2C96', '#7B49BE'] },
};
export const SKIN_IDS = ['space', 'cloud', 'city', 'night'];
export const T = Object.assign({ id: 'space' }, SKINS.space);
export function setSkin(id) { if (!SKINS[id]) id = 'space'; Object.assign(T, SKINS[id], { id }); return id; }
export const TRAINS = [
  { id: 'mint', accent: '#2FD3B0', accent2: '#FF6BB5', cost: 0 },
  { id: 'coral', accent: '#FF6B6B', accent2: '#4D9BFF', cost: 30 },
  { id: 'violet', accent: '#A77BFF', accent2: '#FFC233', cost: 60 },
  { id: 'orange', accent: '#FF9838', accent2: '#2FB8D3', cost: 100 },
  { id: 'rainbow', accent: '#FF8FB8', accent2: '#7FDDFB', cost: 150, deco: 'rainbow' },
  { id: 'starry', accent: '#3A3F9F', accent2: '#4B50BE', cost: 200, deco: 'star' },
];

const ENGINE_BODY = 'M850 504A74 74 0 0 1 924 430H1130C1270 430 1342 560 1342 664V692A60 60 0 0 1 1282 752H924A74 74 0 0 1 850 678z';
export function defs() {
  return `<clipPath id="cw"><rect width="108" height="108" rx="34"/></clipPath><clipPath id="ct"><rect x="-200" width="3000" height="700"/></clipPath><clipPath id="cd"><rect x="900" y="300" width="300" height="136"/></clipPath><clipPath id="cdm"><circle cx="1040" cy="436" r="103"/></clipPath><linearGradient id="grb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FF8FA9"/><stop offset=".25" stop-color="#FFC85E"/><stop offset=".5" stop-color="#8BE3A8"/><stop offset=".75" stop-color="#6FCBFF"/><stop offset="1" stop-color="#B79BFF"/></linearGradient><clipPath id="cbody"><rect x="0" y="430" width="690" height="322" rx="74"/></clipPath><clipPath id="cbodyc"><rect x="0" y="430" width="296" height="322" rx="62"/></clipPath><clipPath id="ceng"><path d="${ENGINE_BODY}"/></clipPath>
  <linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${T.shade}"/></linearGradient>
  <linearGradient id="gsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.sky[0]}"/><stop offset="${T.id === 'city' ? 0.5 : 0.55}" stop-color="${T.sky[1]}"/><stop offset="1" stop-color="${T.sky[2]}"/></linearGradient>
  <linearGradient id="gpl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE3BD"/><stop offset="1" stop-color="#FFA5C0"/></linearGradient>
  <linearGradient id="gplat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.plat1}"/><stop offset="1" stop-color="${T.plat2}"/></linearGradient>
  <clipPath id="cpl"><circle cx="0" cy="0" r="190"/></clipPath>
  <linearGradient id="gcard" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#E6EAFF"/></linearGradient>
  <radialGradient id="gn1"><stop offset="0" stop-color="${T.id === 'night' ? '#FF7AC8' : '#FFB6DC'}" stop-opacity="${T.id === 'night' ? 0.5 : 0.42}"/><stop offset="1" stop-color="#FFB6DC" stop-opacity="0"/></radialGradient><radialGradient id="gn2"><stop offset="0" stop-color="${T.id === 'night' ? '#5CE6FF' : '#8FF0FF'}" stop-opacity=".4"/><stop offset="1" stop-color="#8FF0FF" stop-opacity="0"/></radialGradient>
  <radialGradient id="gsun"><stop offset="0" stop-color="#FFF7CF" stop-opacity=".75"/><stop offset="1" stop-color="#FFF7CF" stop-opacity="0"/></radialGradient>`;
}

// 小乘客：圆身子、大眼睛，三种天线
export function blob(cx, cy, r, i, o = {}) {
  const c = BLOB[mix(i)], d = BLOB_D[mix(i)];
  let s = '';
  if (o.feet) s += `<ellipse cx="${cx}" cy="${cy + r * 1.08}" rx="${r * 0.86}" ry="${r * 0.13}" fill="#232A7A" opacity=".13"/>`;
  if (o.feet) s += `<ellipse cx="${cx - r * 0.42}" cy="${cy + r * 0.95}" rx="${r * 0.27}" ry="${r * 0.15}" fill="${d}"/><ellipse cx="${cx + r * 0.42}" cy="${cy + r * 0.95}" rx="${r * 0.27}" ry="${r * 0.15}" fill="${d}"/>`;
  const a = ((i % 3) + 3) % 3;
  if (o.cap) { /* 车长戴帽子，不画天线 */ }
  else if (a === 0) s += `<path d="M${cx} ${cy - r * 0.85}V${cy - r * 1.3}" stroke="${d}" stroke-width="${r * 0.11}" stroke-linecap="round"/><circle cx="${cx}" cy="${cy - r * 1.36}" r="${r * 0.15}" fill="#FFE066"/>`;
  else if (a === 1) s += `<circle cx="${cx - r * 0.62}" cy="${cy - r * 0.76}" r="${r * 0.26}" fill="${c}"/><circle cx="${cx + r * 0.62}" cy="${cy - r * 0.76}" r="${r * 0.26}" fill="${c}"/><circle cx="${cx - r * 0.62}" cy="${cy - r * 0.76}" r="${r * 0.12}" fill="${d}"/><circle cx="${cx + r * 0.62}" cy="${cy - r * 0.76}" r="${r * 0.12}" fill="${d}"/>`;
  else s += `<path d="M${cx - r * 0.3} ${cy - r * 0.85}L${cx - r * 0.5} ${cy - r * 1.22}M${cx + r * 0.3} ${cy - r * 0.85}L${cx + r * 0.5} ${cy - r * 1.22}" stroke="${d}" stroke-width="${r * 0.1}" stroke-linecap="round"/><circle cx="${cx - r * 0.52}" cy="${cy - r * 1.26}" r="${r * 0.12}" fill="#FF8FB8"/><circle cx="${cx + r * 0.52}" cy="${cy - r * 1.26}" r="${r * 0.12}" fill="#FF8FB8"/>`;
  s += `<rect x="${cx - r}" y="${cy - r * 0.95}" width="${r * 2}" height="${r * 1.9}" rx="${r * 0.86}" fill="${d}"/><rect x="${cx - r}" y="${cy - r * 0.95}" width="${r * 2}" height="${r * 1.78}" rx="${r * 0.86}" fill="${c}"/>`;
  s += `<ellipse cx="${cx}" cy="${cy + r * 0.42}" rx="${r * 0.56}" ry="${r * 0.36}" fill="#fff" opacity=".26"/>`;
  s += `<ellipse cx="${cx - r * 0.42}" cy="${cy - r * 0.62}" rx="${r * 0.26}" ry="${r * 0.12}" fill="#fff" opacity=".55" transform="rotate(-24 ${cx - r * 0.42} ${cy - r * 0.62})"/>`;
  for (const sx of [-1, 1]) {
    const ex = cx + sx * r * 0.37, ey = cy - r * 0.1;
    s += `<circle cx="${ex}" cy="${ey}" r="${r * 0.3}" fill="#fff"/><circle cx="${ex + r * 0.05}" cy="${ey + r * 0.03}" r="${r * 0.17}" fill="${INK}"/><circle cx="${ex + r * 0.11}" cy="${ey - r * 0.05}" r="${r * 0.06}" fill="#fff"/>`;
    s += `<circle cx="${cx + sx * r * 0.7}" cy="${cy + r * 0.24}" r="${r * 0.12}" fill="#FF7A9A" opacity=".65"/>`;
  }
  s += `<path d="M${cx - r * 0.17} ${cy + r * 0.3}q${r * 0.17} ${r * 0.2} ${r * 0.34} 0" fill="none" stroke="${INK}" stroke-width="${r * 0.085}" stroke-linecap="round"/>`;
  if (o.cap) s += `<path d="M${cx - r * 0.86} ${cy - r * 0.6}a${r * 0.86} ${r * 0.8} 0 0 1 ${r * 1.72} 0z" fill="${INK}"/><rect x="${cx - r * 0.95}" y="${cy - r * 0.68}" width="${r * 1.9}" height="${r * 0.2}" rx="${r * 0.1}" fill="#FFD23F"/><circle cx="${cx}" cy="${cy - r * 1.02}" r="${r * 0.14}" fill="#FFD23F"/>`;
  return s;
}
// 小号乘客，画在十人小队和分组里
export function mini(cx, cy, r, i) {
  const c = BLOB[mix(i)], d = BLOB_D[mix(i)];
  return `<rect x="${cx - r}" y="${cy - r * 0.95}" width="${r * 2}" height="${r * 1.9}" rx="${r * 0.86}" fill="${d}"/><rect x="${cx - r}" y="${cy - r * 0.95}" width="${r * 2}" height="${r * 1.74}" rx="${r * 0.86}" fill="${c}"/><circle cx="${cx - r * 0.36}" cy="${cy - r * 0.1}" r="${r * 0.28}" fill="#fff"/><circle cx="${cx + r * 0.36}" cy="${cy - r * 0.1}" r="${r * 0.28}" fill="#fff"/><circle cx="${cx - r * 0.3}" cy="${cy - r * 0.06}" r="${r * 0.15}" fill="${INK}"/><circle cx="${cx + r * 0.42}" cy="${cy - r * 0.06}" r="${r * 0.15}" fill="${INK}"/>`;
}

// 一节车厢：十个座，上下各五个。filled 是坐了几位，从左上开始坐
// who：每个座位上坐的是哪一位乘客（没给就按座位的号画）。站台上是谁，坐下来还是谁
// glow：这一节刚坐满，窗一起亮一下；数是已经亮了多少毫秒（重画的时候接着亮，不从头来），不亮就是 -1
export function carriage(tr, x0, filled, base = 0, popFrom = 99, label = '', who = null, glow = -1) {
  let s = `<g transform="translate(${x0} 0)">`;
  s += `<ellipse cx="345" cy="786" rx="336" ry="15" fill="${T.dark}" opacity="${T.id === 'night' ? 0.4 : 0.17}"/><ellipse cx="345" cy="780" rx="250" ry="7" fill="${T.led}" opacity=".7"/>`;
  for (const x of [80, 440]) s += `<rect x="${x}" y="744" width="170" height="20" rx="10" fill="${T.dark}"/><rect x="${x + 20}" y="760" width="130" height="6" rx="3" fill="${T.led}"/>`;
  // 车顶上的两个小设备箱
  for (const x of [120, 420]) s += `<rect x="${x}" y="410" width="150" height="34" rx="14" fill="${T.dim}" stroke="${T.frame}" stroke-width="5"/><rect x="${x + 16}" y="418" width="118" height="7" rx="3.5" fill="#fff" opacity=".6"/>`;
  s += `<rect x="0" y="430" width="690" height="322" rx="74" fill="${tr.accent}"/>`;
  s += `<path d="M0 700V504A74 74 0 0 1 74 430H616A74 74 0 0 1 690 504V700z" fill="url(#gb)"/>`;
  s += `<rect x="60" y="442" width="570" height="12" rx="6" fill="#fff"/>`;
  for (let i = 0; i < 10; i++) {
    const x = 35 + (i % 5) * 128, y = 462 + (i < 5 ? 0 : 124);
    const on = i < filled;
    s += `<g transform="translate(${x} ${y})"><rect x="-7" y="-7" width="122" height="122" rx="40" fill="${T.frame}"/><g clip-path="url(#cw)"${on && base + i >= popFrom ? ' class="pop"' : ''}>` +
      (on ? `<rect width="108" height="108" fill="${T.lit}"/>${blob(54, 66, 40, who && who[base + i] != null ? who[base + i] : base + i)}<path d="M-26 70L54-20h16L-10 108h-16z" fill="#fff" opacity=".3"/>` : `<rect width="108" height="108" fill="${T.dim}"/><rect x="27" y="56" width="54" height="70" rx="22" fill="${T.seat}"/><rect x="27" y="56" width="54" height="16" rx="8" fill="#fff" opacity=".22"/><path d="M-20 70L60-20h22L2 108h-22z" fill="#fff" opacity=".2"/>`) + `<rect width="108" height="13" fill="${T.frame}" opacity=".2"/></g></g>`;
  }
  if (tr.deco === 'rainbow') s += `<rect x="0" y="700" width="690" height="54" fill="url(#grb)" clip-path="url(#cbody)"/>`;
  // 车身的明暗：窗下一条浅影、裙边下半截压暗、裙边上一排小灯、两头的接缝
  s += `<g clip-path="url(#cbody)"><rect x="0" y="690" width="690" height="10" fill="${T.frame}" opacity=".12"/><rect x="0" y="728" width="690" height="30" fill="#141a52" opacity=".16"/><rect x="0" y="700" width="690" height="5" fill="#fff" opacity=".35"/></g>`;
  for (let k = 0; k < 6; k++) s += tr.deco === 'star' ? star(105 + k * 96, 727, 15) : `<rect x="${78 + k * 96}" y="712" width="54" height="9" rx="4.5" fill="#fff" opacity=".8"/>`;
  s += `<path d="M20 500V676M670 500V676" stroke="${T.frame}" stroke-width="4" stroke-linecap="round" opacity=".22"/>`;
  s += `<rect x="0" y="430" width="690" height="322" rx="74" fill="none" stroke="${T.frame}" stroke-width="6"/>`;
  s += `<rect x="686" y="560" width="42" height="120" rx="14" fill="${T.dark}"/><path d="M699 580V660M714 580V660" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".28"/>`;
  if (glow >= 0) { s += `<g class="winglow" style="animation-delay:-${glow}ms" pointer-events="none"><rect x="-9" y="421" width="708" height="340" rx="83" fill="none" stroke="#FFE066" stroke-width="16"/>`; for (let i = 0; i < 10; i++) s += `<rect x="${28 + (i % 5) * 128}" y="${455 + (i < 5 ? 0 : 124)}" width="122" height="122" rx="40" fill="#FFF7C2"/>`; s += `</g>`; }
  if (label) s += `<rect x="255" y="318" width="180" height="96" rx="48" fill="${T.sign}"/><text x="345" y="392" text-anchor="middle" font-family="${NUM}" font-size="74" font-weight="800" fill="#fff">${label}</text>`;
  return s + `</g>`;
}

// 小一号的车厢：数过了四十，车厢就画窄一点，一列能挂十节。
// 座位排成两竖排，一排五个，先坐满左边一排；坐满还是十位
export function carriageC(tr, x0, filled, base = 0, popFrom = 99, label = '', who = null, glow = -1) {
  let s = `<g transform="translate(${x0} 0)">`;
  s += `<ellipse cx="150" cy="786" rx="166" ry="14" fill="${T.dark}" opacity="${T.id === 'night' ? 0.4 : 0.17}"/><ellipse cx="150" cy="780" rx="110" ry="6" fill="${T.led}" opacity=".7"/>`;
  s += `<rect x="58" y="744" width="180" height="20" rx="10" fill="${T.dark}"/><rect x="78" y="760" width="140" height="6" rx="3" fill="${T.led}"/>`;
  s += `<rect x="76" y="410" width="144" height="34" rx="14" fill="${T.dim}" stroke="${T.frame}" stroke-width="5"/><rect x="92" y="418" width="112" height="7" rx="3.5" fill="#fff" opacity=".6"/>`;
  s += `<rect x="0" y="430" width="296" height="322" rx="62" fill="${tr.accent}"/><path d="M0 700V492A62 62 0 0 1 62 430H234A62 62 0 0 1 296 492V700z" fill="url(#gb)"/>`;
  for (let i = 0; i < 10; i++) {
    const cx = 94 + Math.floor(i / 5) * 108, cy = 474 + (i % 5) * 47, on = i < filled;
    s += `<g${on && base + i >= popFrom ? ' class="pop"' : ''}><circle cx="${cx}" cy="${cy}" r="24" fill="${on ? T.lit : T.dim}" stroke="${T.frame}" stroke-width="5"/>${on ? mini(cx, cy + 1, 17, who && who[base + i] != null ? who[base + i] : base + i) : `<circle cx="${cx - 7}" cy="${cy - 7}" r="6" fill="#fff" opacity=".3"/>`}</g>`;
  }
  s += `<g clip-path="url(#cbodyc)"><rect x="0" y="728" width="296" height="30" fill="#141a52" opacity=".16"/><rect x="0" y="700" width="296" height="5" fill="#fff" opacity=".35"/></g>`;
  for (let k = 0; k < 3; k++) s += `<rect x="${56 + k * 66}" y="712" width="52" height="9" rx="4.5" fill="#fff" opacity=".8"/>`;
  s += `<rect x="0" y="430" width="296" height="322" rx="62" fill="none" stroke="${T.frame}" stroke-width="6"/>`;
  s += `<rect x="292" y="560" width="32" height="120" rx="12" fill="${T.dark}"/>`;
  if (glow >= 0) { s += `<g class="winglow" style="animation-delay:-${glow}ms" pointer-events="none"><rect x="-9" y="421" width="314" height="340" rx="71" fill="none" stroke="#FFE066" stroke-width="16"/>`; for (let i = 0; i < 10; i++) s += `<circle cx="${94 + Math.floor(i / 5) * 108}" cy="${474 + (i % 5) * 47}" r="27" fill="#FFF7C2"/>`; s += `</g>`; }
  if (label) s += `<rect x="58" y="296" width="180" height="96" rx="48" fill="${T.sign}"/><text x="148" y="370" text-anchor="middle" font-family="${NUM}" font-size="${String(label).length > 2 ? 62 : 74}" font-weight="800" fill="#fff">${label}</text>`;
  return s + `</g>`;
}

// 车头：圆头、表情屏、玻璃罩里的小车长。mood: smile / happy / oops
export function engine(tr, x0, mood = 'smile') {
  const body = ENGINE_BODY;
  let s = `<g transform="translate(${x0 - 850} 0)"><ellipse cx="1096" cy="786" rx="262" ry="15" fill="${T.dark}" opacity="${T.id === 'night' ? 0.4 : 0.17}"/><ellipse cx="1090" cy="780" rx="190" ry="7" fill="${T.led}" opacity=".7"/>`;
  for (const x of [900, 1130]) s += `<rect x="${x}" y="744" width="170" height="20" rx="10" fill="${T.dark}"/><rect x="${x + 20}" y="760" width="130" height="6" rx="3" fill="${T.led}"/>`;
  s += `<g clip-path="url(#cd)"><circle cx="1040" cy="436" r="104" fill="${T.lit}"/><g clip-path="url(#cdm)">${tr.driver ? `<g transform="translate(1040 412) scale(.5)">${tr.driver}</g>` : blob(1040, 404, 46, 4, { cap: true })}</g><path d="M950 436a90 90 0 0 1 60-84" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".8"/></g>`;
  s += `<path d="M929 436A111 111 0 0 1 1151 436" fill="none" stroke="${T.frame}" stroke-width="5"/><path d="M936 436A104 104 0 0 1 1144 436" fill="none" stroke="#fff" stroke-width="8"/>`;
  s += `<path d="M900 432V396" stroke="${T.dark}" stroke-width="8" stroke-linecap="round"/><circle class="blinkdot" cx="900" cy="388" r="11" fill="${tr.accent2}"/>`;
  s += `<path d="${body}" fill="${tr.accent}"/><path d="${body}" fill="url(#gb)" clip-path="url(#ct)"/>`;
  s += `<rect x="900" y="442" width="230" height="12" rx="6" fill="#fff"/>`;
  s += `<path d="M850 620H1180C1250 620 1296 650 1324 700H850z" fill="${tr.accent2}" opacity=".9"/>`;
  if (tr.deco === 'rainbow') s += `<g clip-path="url(#ceng)">${['#FF8FA9', '#FFC85E', '#8BE3A8', '#6FCBFF', '#B79BFF'].map((c, k) => `<path d="M850 ${628 + k * 16}H1176C1250 ${628 + k * 16} 1300 ${656 + k * 12} 1340 ${712 + k * 10}" fill="none" stroke="${c}" stroke-width="17"/>`).join('')}<rect x="850" y="700" width="500" height="54" fill="url(#grb)"/></g>`;
  else if (tr.deco === 'star') s += star(1010, 662, 20) + star(1070, 656, 13) + star(1130, 666, 20) + star(1190, 658, 13);
  // 车头的明暗：色带上沿一条亮线、下沿压暗，裙边下半截压暗，鼻子上一道高光，车尾三道散热缝
  s += `<g clip-path="url(#ceng)"><path d="M850 608H1176C1252 608 1302 640 1334 700" fill="none" stroke="#fff" stroke-width="7" opacity=".75"/><path d="M850 690H1318L1324 700H850z" fill="#141a52" opacity=".14"/><rect x="850" y="728" width="500" height="30" fill="#141a52" opacity=".16"/><rect x="850" y="700" width="500" height="5" fill="#fff" opacity=".35"/><path d="M1168 446C1262 462 1318 548 1330 624" fill="none" stroke="${T.frame}" stroke-width="26" opacity=".07"/></g>`;
  s += `<path d="M1150 458C1222 470 1272 520 1296 580" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".95"/><circle cx="1306" cy="606" r="7" fill="#fff" opacity=".95"/>`;
  s += `<path d="M874 590h44M874 574h44M874 558h44" stroke="${T.frame}" stroke-width="6" stroke-linecap="round" opacity=".24"/>`;
  for (let k = 0; k < 3; k++) s += `<rect x="${920 + k * 96}" y="712" width="54" height="9" rx="4.5" fill="#fff" opacity=".8"/>`;
  s += `<path d="${body}" fill="none" stroke="${T.frame}" stroke-width="6"/>`;
  s += `<circle cx="952" cy="548" r="44" fill="${tr.accent}" stroke="${T.frame}" stroke-width="5"/><path d="M922 530a34 34 0 0 1 34-20" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/><text x="952" y="568" text-anchor="middle" font-family="${NUM}" font-size="58" font-weight="800" fill="${tr.id === 'starry' ? '#fff' : '#141A5C'}">1</text>`;   // 车头上的号码：浅色的车上用深蓝字，才看得清
  s += `<rect x="1112" y="486" width="176" height="112" rx="52" fill="${INK}"/><rect x="1120" y="494" width="160" height="96" rx="44" fill="#232B55"/><path d="M1146 500h44l-34 84h-22a40 40 0 0 1-10-30z" fill="#fff" opacity=".07"/>`;
  if (mood === 'happy') s += `<path d="M1154 544q16-26 32 0M1214 544q16-26 32 0" fill="none" stroke="${T.led}" stroke-width="9" stroke-linecap="round"/><path d="M1176 560q24 24 48 0" fill="none" stroke="${T.led}" stroke-width="8" stroke-linecap="round"/>`;
  else if (mood === 'oops') s += `<circle cx="1170" cy="532" r="13" fill="${T.led}"/><circle cx="1230" cy="532" r="13" fill="${T.led}"/><ellipse cx="1200" cy="568" rx="11" ry="9" fill="none" stroke="${T.led}" stroke-width="6"/>`;
  else s += `<g class="blink"><rect x="1158" y="514" width="24" height="40" rx="12" fill="${T.led}"/><rect x="1218" y="514" width="24" height="40" rx="12" fill="${T.led}"/></g><path d="M1180 566q20 16 40 0" fill="none" stroke="${T.led}" stroke-width="7" stroke-linecap="round"/>`;
  s += `<circle cx="1316" cy="672" r="27" fill="#FFF3B0" opacity=".4"/><circle cx="1316" cy="672" r="16" fill="#FFF3B0" stroke="${T.frame}" stroke-width="5"/><circle cx="1311" cy="667" r="5" fill="#fff"/></g>`;
  return s;
}

// 一列车：n 位乘客，坐满的车厢排在左边，没坐满的那节挨着车头
// 车厢多过四节（数过了四十）就用小一号的车厢
export const PITCH = 720, PITCH_C = 324;
export function train(tr, n, o = {}) {
  const cars = Math.max(1, o.cars || Math.ceil(n / 10)), small = o.compact ?? cars > 4, pitch = small ? PITCH_C : PITCH;
  let s = '';
  for (let k = 0; k < cars; k++) {
    const f = o.fills ? o.fills[k] || 0 : Math.max(0, Math.min(10, n - k * 10));   // fills：每一节各坐几位（从坐满的那一节下车：前一节空出座位，后一节不动）
    const lab = o.labels && f === 10 ? String((k + 1) * 10) : (o.labels && f > 0 && o.labelOnes ? String(n) : '');
    s += (small ? carriageC : carriage)(tr, k * pitch, o.hidden ? 0 : f, k * 10, o.popFrom ?? 999, lab, o.who, o.glow && k >= o.glow.cars[0] && k <= o.glow.cars[1] ? o.glow.ms : -1);
  }
  s += engine(tr, cars * pitch, o.mood);
  return { svg: s, width: cars * pitch + 500, cars, pitch };
}

export function sparkle(x, y, z, cls = 'tw') { return `<path class="${cls}" transform="translate(${x} ${y}) scale(${z})" d="M0-26Q4-4 26 0Q4 4 0 26Q-4 4-26 0Q-4-4 0-26z" fill="#FFF9D6"/>`; }
export function star(cx, cy, r, fill = '#FFC233') {
  let d = '';
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.48 : r; d += (k ? 'L' : 'M') + (cx + Math.cos(a) * q).toFixed(1) + ' ' + (cy + Math.sin(a) * q).toFixed(1); }
  return `<path d="${d}z" transform="translate(0 ${(r * 0.09).toFixed(1)})" fill="#1b2163" stroke="#1b2163" stroke-opacity=".18" fill-opacity=".18" stroke-width="${r * 0.12}" stroke-linejoin="round"/><path d="${d}z" fill="${fill}" stroke="#F59B0B" stroke-width="${r * 0.12}" stroke-linejoin="round"/><path d="M${(cx - r * 0.1).toFixed(1)} ${(cy - r * 0.72).toFixed(1)}L${(cx - r * 0.2).toFixed(1)} ${(cy - r * 0.46).toFixed(1)}" stroke="#fff" stroke-width="${(r * 0.08).toFixed(1)}" stroke-linecap="round" opacity=".7"/>`;
}
function cloud(x, y, s, o = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}"><circle cx="0" cy="0" r="46" fill="#fff"/><circle cx="56" cy="-22" r="60" fill="#fff"/><circle cx="124" cy="0" r="50" fill="#fff"/><circle cx="176" cy="14" r="34" fill="#fff"/><rect x="-46" y="0" width="256" height="48" rx="24" fill="#fff"/><rect x="-30" y="30" width="224" height="18" rx="9" fill="#BFD2FF" opacity=".55"/></g>`;
}

function rnd(seed) { let a = seed; return () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; }; }
function island(x, y, z) {
  return `<g transform="translate(${x} ${y}) scale(${z})"><path d="M-150 0C-120 70 -40 120 10 150C60 110 130 60 150 0z" fill="#E7B48A"/><path d="M-150 0C-128 40 -80 70 -30 86C40 70 110 40 150 0z" fill="#F3CDA6"/><ellipse cx="0" cy="0" rx="152" ry="30" fill="#7FDFA0"/><ellipse cx="0" cy="-6" rx="140" ry="22" fill="#9CEBB4"/><path d="M-104 -8a44 44 0 0 1 88 0z" fill="#fff"/><circle cx="-60" cy="-26" r="11" fill="#7FD6FF"/><path d="M-4 -8a30 30 0 0 1 60 0z" fill="#FFD1DC"/><circle cx="26" cy="-20" r="8" fill="#fff"/><rect x="66" y="-112" width="36" height="106" rx="18" fill="#fff"/><circle cx="84" cy="-86" r="9" fill="#7FD6FF"/><circle cx="84" cy="-56" r="9" fill="#7FD6FF"/><path d="M84 -112V-140" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="84" cy="-146" r="8" fill="#FF6B6B"/><circle cx="-126" cy="-18" r="16" fill="#4FCB86"/><circle cx="124" cy="-14" r="13" fill="#4FCB86"/></g>`;
}
// 行星和小月亮，白天星际和星际夜空共用
function planets(calm, ring) {
  const px = calm ? 1420 : 1240, py = calm ? 150 : 250, pz = calm ? 0.62 : 1;
  let s = `<g transform="translate(${px} ${py}) scale(${pz})"><ellipse cx="0" cy="0" rx="300" ry="60" fill="none" stroke="${ring}" stroke-width="16" transform="rotate(-18)" opacity=".9"/>`;
  s += `<circle cx="0" cy="0" r="190" fill="url(#gpl)"/><g clip-path="url(#cpl)" opacity=".5"><rect x="-240" y="-80" width="480" height="30" rx="15" fill="#fff"/><rect x="-200" y="0" width="480" height="44" rx="22" fill="#FF7FA8"/><rect x="-240" y="90" width="420" height="26" rx="13" fill="#fff"/><circle cx="-90" cy="-120" r="200" fill="#fff" opacity=".25"/></g><g clip-path="url(#cpl)"><circle cx="-46" cy="-46" r="262" fill="none" stroke="#D2457F" stroke-width="96" opacity=".2"/></g><circle cx="0" cy="0" r="190" fill="none" stroke="#fff" stroke-width="5" opacity=".5"/>`;
  s += `<ellipse cx="0" cy="0" rx="300" ry="60" fill="none" stroke="${ring}" stroke-width="16" stroke-dasharray="560 2000" stroke-dashoffset="-70" transform="rotate(-18)" stroke-linecap="round"/><ellipse cx="0" cy="0" rx="336" ry="72" fill="none" stroke="${ring}" stroke-width="4" stroke-dasharray="640 2000" stroke-dashoffset="-80" transform="rotate(-18)" opacity=".7"/><g transform="rotate(-18)"><circle cx="318" cy="-22" r="17" fill="#FFD98A"/><circle cx="313" cy="-27" r="6" fill="#fff" opacity=".7"/></g></g>`;
  const mx = calm ? 150 : 300, my = calm ? 150 : 230, mz = calm ? 0.7 : 1;
  s += `<g class="bobslow"><g transform="translate(${mx} ${my}) scale(${mz})"><circle cx="0" cy="0" r="64" fill="#63E3C4"/><path d="M38 -52A64 64 0 0 1 -30 57A78 78 0 0 0 38 -52z" fill="#1F9F86" opacity=".28"/><circle cx="-22" cy="-18" r="16" fill="#3FC9A9"/><circle cx="22" cy="24" r="11" fill="#3FC9A9"/><circle cx="18" cy="-30" r="7" fill="#3FC9A9"/><path d="M-48 -34a64 64 0 0 1 60-30" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".6"/></g></g>`;
  return s;
}
// 背景。calm 为真时（玩的时候）大件放小、放到角上，给列车让地方
export function backdrop(calm) {
  // 天空往两边、往上多画出去，窗口比 16:10 宽或者高的时候不露底
  let s = `<rect x="${WX}" y="-3000" width="${WW}" height="3002" fill="${T.sky[0]}"/><rect x="${WX}" width="${WW}" height="1000" fill="url(#gsky)"/>`;
  if (T.id === 'cloud') { // 云上磁浮：太阳、漂着的小岛、脚下一片云海
    const sx = calm ? 1440 : 1270, sy = calm ? 130 : 170, sz = calm ? 0.7 : 1;
    s += `<circle cx="${sx}" cy="${sy}" r="${250 * sz}" fill="url(#gsun)"/><circle cx="${sx}" cy="${sy}" r="${112 * sz}" fill="#FFF7CF"/>`;
    s += `<g opacity=".7" transform="translate(${calm ? 150 : 250} ${calm ? 140 : 170}) scale(${calm ? 0.7 : 1})"><ellipse cx="0" cy="0" rx="140" ry="26" fill="none" stroke="#fff" stroke-width="9" transform="rotate(-16)"/><circle cx="0" cy="0" r="78" fill="#fff"/><ellipse cx="0" cy="0" rx="140" ry="26" fill="none" stroke="#EAF7FF" stroke-width="9" stroke-dasharray="230 400" stroke-dashoffset="-20" transform="rotate(-16)"/></g>`;
    s += `<path d="M-1400 300C-1100 420 -800 240 -500 380S-200 440 -50 380C260 250 620 470 1000 330S1480 250 1660 310S2100 420 2400 300S2800 300 3000 360" fill="none" stroke="#fff" stroke-width="9" opacity=".6"/>`;
    s += `<g class="drift">${cloud(840, 110, 0.7, 0.9)}${cloud(1040, 330, 0.5, 0.7)}</g><g class="drift b">${cloud(330, 320, 0.55, 0.8)}</g>`;
    if (!calm) s += `<g class="bobslow">${island(660, 150, 0.52)}</g><g class="bobslow">${island(150, 420, 0.5)}</g>`;
    else s += `<g class="bobslow">${island(560, 190, 0.42)}</g>`;
    s += `<g fill="#D6EDFF">`; for (let k = -7; k < 16; k++) s += `<circle cx="${k * 210 - 20}" cy="${790 + ((k + 21) % 3) * 14}" r="${130 + ((k + 20) % 2) * 26}"/>`;
    s += `</g><g fill="#EEF8FF">`; for (let k = -7; k < 17; k++) s += `<circle cx="${k * 190 - 80}" cy="${860 + ((k + 20) % 2) * 16}" r="${120 + ((k + 21) % 3) * 18}"/>`;
    return s + `</g><rect x="${WX}" y="900" width="${WW}" height="100" fill="#EEF8FF"/>`;
  }
  if (T.id === 'city') { // 未来城：黄昏的天、大太阳、圆头的高楼、飞过的小飞碟
    const base = 700, hz = calm ? 0.62 : 1;
    s += `<circle cx="${calm ? 1330 : 760}" cy="${calm ? 250 : 560}" r="${calm ? 260 : 400}" fill="url(#gsun)"/><circle cx="${calm ? 1330 : 760}" cy="${calm ? 250 : 560}" r="${calm ? 120 : 230}" fill="#FFEFC2"/>`;
    const r = rnd(11);
    for (let k = 0; k < 44; k++) { const x = k < 14 ? r() * 1600 : r() * 2800 - 600, y = k < 14 ? r() * 240 + 20 : r() * 700 - 440; s += `<circle class="tw" style="animation-delay:${(r() * 3).toFixed(1)}s" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(2 + r() * 3).toFixed(1)}" fill="#fff"/>`; }
    const tower = (x, w, h0, c, win) => { const h = h0 * hz; let q = `<rect x="${x}" y="${base - h}" width="${w}" height="${h + 320}" rx="${w / 2}" fill="${c}"/>`; const cols = Math.max(1, Math.floor(w / 46)); if (win) for (let j = 0; j < Math.floor((h - w * 0.6) / 44); j++) for (let i = 0; i < cols; i++) if ((i + j * 2 + Math.round(x)) % 3) q += `<rect x="${x + w / 2 - cols * 17 + i * 34 + 6}" y="${base - h + w * 0.42 + j * 44}" width="22" height="22" rx="8" fill="${win}"/>`; return q; };
    s += `<g opacity=".5">` + tower(40, 110, 330, '#9B79E8') + tower(210, 150, 250, '#9B79E8') + tower(470, 90, 420, '#9B79E8') + tower(960, 130, 380, '#9B79E8') + tower(1180, 100, 300, '#9B79E8') + tower(1420, 160, 420, '#9B79E8') + tower(-250, 130, 380, '#9B79E8') + tower(-520, 150, 280, '#9B79E8') + tower(-800, 100, 400, '#9B79E8') + tower(-1080, 140, 320, '#9B79E8') + tower(1700, 120, 300, '#9B79E8') + tower(1960, 150, 400, '#9B79E8') + tower(2230, 100, 260, '#9B79E8') + tower(2480, 140, 360, '#9B79E8') + `</g>`;
    s += `<g opacity="${calm ? 0.8 : 1}">` + tower(-30, 150, 240, '#6B4BC0', '#FFE9A8') + tower(140, 96, 400, '#7A55CC', '#FFE9A8') + tower(300, 170, 180, '#6B4BC0', '#FFD0E0') + tower(560, 120, 300, '#7A55CC', '#FFE9A8') + tower(1090, 110, 250, '#6B4BC0', '#FFE9A8') + tower(1280, 150, 360, '#7A55CC', '#FFD0E0') + tower(1500, 130, 220, '#6B4BC0', '#FFE9A8') + tower(-200, 110, 330, '#7A55CC', '#FFD0E0') + tower(-400, 160, 210, '#6B4BC0', '#FFE9A8') + tower(-640, 120, 360, '#7A55CC', '#FFE9A8') + tower(-900, 150, 250, '#6B4BC0', '#FFD0E0') + tower(-1150, 110, 300, '#7A55CC', '#FFE9A8') + tower(1650, 110, 340, '#7A55CC', '#FFE9A8') + tower(1820, 160, 200, '#6B4BC0', '#FFD0E0') + tower(2060, 120, 380, '#7A55CC', '#FFE9A8') + tower(2300, 150, 260, '#6B4BC0', '#FFE9A8') + tower(2560, 110, 320, '#7A55CC', '#FFD0E0') + `</g>`;
    s += `<g class="drift"><ellipse cx="420" cy="${calm ? 150 : 230}" rx="46" ry="20" fill="#fff"/><path d="M394 ${calm ? 144 : 224}a26 22 0 0 1 52 0z" fill="#BDEBFF"/><rect x="290" y="${calm ? 146 : 226}" width="90" height="8" rx="4" fill="#fff" opacity=".5"/></g>`;
    s += `<g class="drift b"><ellipse cx="1060" cy="150" rx="38" ry="16" fill="#FFE28A"/><path d="M1038 145a22 18 0 0 1 44 0z" fill="#fff"/><rect x="1106" y="146" width="70" height="7" rx="3.5" fill="#fff" opacity=".5"/></g>`;
    return s + `<g opacity=".8">${cloud(760, 170, 0.5, 0.45)}${cloud(40, 160, 0.6, 0.35)}</g>`;
  }
  const night = T.id === 'night';
  s += `<circle cx="420" cy="430" r="470" fill="url(#gn1)"/><circle cx="1150" cy="620" r="500" fill="url(#gn2)"/>`;
  if (night) { const r = rnd(5); for (let k = 0; k < 150; k++) { const x = k < 46 ? r() * 1600 : r() * 2800 - 600, y = k < 46 ? r() * 720 : r() * 1300 - 580; s += `<circle class="tw" style="animation-delay:${(r() * 3).toFixed(1)}s" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1.6 + r() * 3.2).toFixed(1)}" fill="#fff" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`; } }
  const pts = [[150, 110, 1], [700, 80, 0.7], [960, 290, 0.8], [80, 520, 0.6], [1540, 500, 0.7], [520, 250, 0.5], [1340, 90, 0.55], [860, 150, 0.45]];
  for (const [x, y, z] of pts) s += sparkle(x, y, z);
  for (const [x, y, z] of [[-240, 300, 0.6], [-420, 90, 0.5], [-560, 480, 0.7], [1830, 240, 0.6], [1990, 520, 0.5], [2160, 110, 0.7], [400, -160, 0.6], [1200, -230, 0.7], [-200, -300, 0.5], [1900, -180, 0.5]]) s += sparkle(x, y, z);
  s += `<ellipse cx="800" cy="720" rx="980" ry="230" fill="none" stroke="${night ? '#63F0FF' : '#fff'}" stroke-width="7" opacity="${night ? 0.35 : 0.55}"/>`;
  if (!night) { const r = rnd(23); for (let k = 0; k < 70; k++) { const x = r() * 4000 - 1200, y = r() * 900 - 420; s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(2 + r() * 2.6).toFixed(1)}" fill="#fff" opacity="${(0.45 + r() * 0.4).toFixed(2)}"/>`; } }
  s += planets(calm, night ? '#FFE9C9' : '#FFF4E0');
  if (!night) s += `<g class="drift b"><g transform="translate(${calm ? 1130 : 730} ${calm ? 196 : 196}) rotate(-12) scale(${calm ? 0.62 : 1})" opacity="${calm ? 0.85 : 1}"><path d="M-150 0h96" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".55"/><path d="M-110 16h60" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".4"/><path d="M-44 -18H10C40 -18 58 -6 66 0C58 6 40 18 10 18H-44z" fill="#fff" stroke="${T.frame}" stroke-width="4"/><path d="M-44 -18l-18 -16h26l16 16zM-44 18l-18 16h26l16 -16z" fill="#FF8FB8" stroke="${T.frame}" stroke-width="4" stroke-linejoin="round"/><circle cx="22" cy="0" r="9" fill="#7FD6FF" stroke="${T.frame}" stroke-width="3"/></g></g>`;
  if (night) s += `<g class="drift"><rect x="560" y="200" width="54" height="22" rx="11" fill="#fff"/><rect x="620" y="200" width="54" height="22" rx="11" fill="#2FD3B0"/><rect x="505" y="208" width="46" height="6" rx="3" fill="#63F0FF" opacity=".6"/></g>`;
  else s += `<g class="drift">${cloud(560, 190, 0.55, 0.75)}${cloud(1090, 420, 0.5, 0.6)}</g><g class="drift b">${cloud(250, 400, 0.5, 0.6)}</g>`;
  return s;
}

export function rail(y) {
  return `<rect x="${WX}" y="${y - 6}" width="${WW}" height="26" rx="13" fill="${T.railSoft}" opacity="${T.id === 'night' ? 0.35 : 0.7}"/><rect x="${WX}" y="${y}" width="${WW}" height="12" rx="6" fill="${T.rail}"/><rect x="${WX}" y="${y + 2}" width="${WW}" height="4" rx="2" fill="#fff" opacity=".8"/><rect x="${WX}" y="${y + 9}" width="${WW}" height="4" fill="${T.railD}"/>`;
}
// 站台地面上的砖缝：一排斜线加一道横线，颜色很淡，垫在乘客脚下
function seams(y) {
  let d = ''; for (let x = WX; x < WX + WW; x += 190) d += `M${x} ${y + 58}l-26 86`;
  return `<path d="${d}" stroke="${T.edge}" stroke-width="3" stroke-linecap="round" opacity=".5"/><rect x="${WX}" y="${y + 150}" width="${WW}" height="3" fill="${T.edge}" opacity=".4"/>`;
}
// 远处的站房：圆顶、塔、天线，颜色很淡，垫在铁轨后面
function skyline(y) {
  if (!T.far) return '';
  const night = T.id === 'night', win = night ? '#FFE9A8' : '#fff';
  let s = `<g opacity="${night ? 0.9 : 0.85}">`;
  for (let k = -3; k < 6; k++) {
    const x = k * 760 + 60;
    s += `<path d="M${x} ${y}a120 96 0 0 1 240 0z" fill="${T.far}"/><path d="M${x + 22} ${y - 14}a100 80 0 0 1 86-62" fill="none" stroke="${T.far2}" stroke-width="9" stroke-linecap="round"/>`;
    s += `<rect x="${x + 290}" y="${y - 150}" width="64" height="150" rx="32" fill="${T.far}"/><circle cx="${x + 322}" cy="${y - 118}" r="11" fill="${win}" opacity=".8"/><circle cx="${x + 322}" cy="${y - 84}" r="11" fill="${win}" opacity=".8"/><path d="M${x + 322} ${y - 150}v-34" stroke="${T.far}" stroke-width="7" stroke-linecap="round"/><circle class="tw" cx="${x + 322}" cy="${y - 190}" r="8" fill="${night ? '#FF8FB8' : '#FFB3CF'}"/>`;
    s += `<path d="M${x + 420} ${y}a70 56 0 0 1 140 0z" fill="${T.far2}"/><rect x="${x + 600}" y="${y - 74}" width="110" height="74" rx="22" fill="${T.far}"/>`;
    for (let j = 0; j < 3; j++) s += `<rect x="${x + 616 + j * 28}" y="${y - 54}" width="18" height="18" rx="7" fill="${win}" opacity=".75"/>`;
  }
  return s + `</g>`;
}
// 有站台的画面：远处的站房、架在柱子上的铁轨、站台
export function station(y) {
  let s = skyline(y + 40) + rail(y);
  for (let x = WX + 60; x < WX + WW; x += 340) s += `<rect x="${x}" y="${y + 12}" width="34" height="30" fill="${T.railD}"/><rect x="${x + 6}" y="${y + 12}" width="8" height="30" fill="#fff" opacity=".3"/><rect x="${x - 8}" y="${y + 12}" width="50" height="8" rx="4" fill="${T.railD}"/>`;
  return s + platform(y + 40);
}
export function platform(y) {
  return `<rect x="${WX}" y="${y}" width="${WW}" height="${1000 - y}" fill="url(#gplat)"/>${seams(y)}<rect x="${WX}" y="${y}" width="${WW}" height="10" fill="#fff" opacity="${T.platTop}"/><rect x="${WX}" y="${y}" width="${WW}" height="4" fill="${T.edge}"/><rect x="${WX}" y="${y + 10}" width="${WW}" height="9" fill="${T.edge}" opacity=".28"/><path d="M${30 - 74 * 19} ${y + 30}H${WX + WW}" stroke="${T.rail}" stroke-width="9" stroke-linecap="round" stroke-dasharray="44 30" opacity=".8"/>`;
}
// 一块没有虚线的地面，数轴站用
export function ground(y) { return `<rect x="${WX}" y="${y}" width="${WW}" height="${1000 - y}" fill="url(#gplat)"/><rect x="${WX}" y="${y}" width="${WW}" height="8" fill="#fff" opacity="${T.platTop}"/><rect x="${WX}" y="${y}" width="${WW}" height="4" fill="${T.edge}"/><rect x="${WX}" y="${y + 8}" width="${WW}" height="9" fill="${T.edge}" opacity=".28"/><rect x="${WX}" y="${y + 150}" width="${WW}" height="3" fill="${T.edge}" opacity=".35"/>`; }
export function signBoard(x, y, text, z = 1) {
  return `<g data-num="${text}" transform="translate(${x} ${y}) scale(${z})"><rect x="-108" y="-96" width="216" height="192" rx="46" fill="${T.led}" opacity=".45"/><rect x="-102" y="-78" width="204" height="180" rx="42" fill="${T.dark}" opacity=".5"/><rect x="-102" y="-90" width="204" height="180" rx="42" fill="${T.sign}" stroke="${T.led}" stroke-width="6"/><path d="M-70 -68H40" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".28"/><text x="0" y="44" text-anchor="middle" font-family="${NUM}" font-size="${String(text).length > 2 ? 92 : 124}" font-weight="800" fill="#fff">${text}</text></g>`;
}
// 十人小队：十个小乘客排成两排，坐在一个圆角的小台子上
export function pod(x, y, base, badge, who = null) {
  let s = `<g transform="translate(${x} ${y})"><rect x="-112" y="-62" width="224" height="130" rx="40" fill="${T.frame}" stroke="${T.frame}" stroke-width="7" opacity=".4" transform="translate(0 10)"/><rect x="-112" y="-62" width="224" height="130" rx="40" fill="url(#gcard)" stroke="${T.frame}" stroke-width="7"/>`;
  for (let i = 0; i < 10; i++) s += mini(-80 + (i % 5) * 40, -24 + (i < 5 ? 0 : 50), 17, who && who[i] != null ? who[i] : base + i);
  if (badge) s += `<circle cx="96" cy="-56" r="34" fill="${T.sign}"/><text x="96" y="-40" text-anchor="middle" font-family="${NUM}" font-size="42" font-weight="800" fill="#fff">10</text>`;
  return s + `</g>`;
}
// 一队乘客：n 个，五个一排，带数字牌
export function group(x, y, n, base, showNum, hi) {
  const rows = Math.ceil(n / 5), w = 250, h = 56 + rows * 50;
  let s = `<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="36" fill="${hi ? '#FFC233' : T.frame}" stroke="${hi ? '#FFC233' : T.frame}" stroke-width="${hi ? 12 : 7}" opacity=".4" transform="translate(0 10)"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="36" fill="url(#gcard)" stroke="${hi ? '#FFC233' : T.frame}" stroke-width="${hi ? 12 : 7}"/>`;
  for (let i = 0; i < n; i++) s += mini(-88 + (i % 5) * 44, -h / 2 + 52 + Math.floor(i / 5) * 50, 19, base + i);
  if (showNum) s += `<circle cx="${w / 2 - 10}" cy="${-h / 2 + 4}" r="38" fill="${T.sign}"/><text x="${w / 2 - 10}" y="${-h / 2 + 21}" text-anchor="middle" font-family="${NUM}" font-size="${n > 9 ? 40 : 48}" font-weight="800" fill="#fff">${n}</text>`;
  return s + `</g>`;
}
