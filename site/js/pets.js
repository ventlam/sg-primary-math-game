// 小伙伴：从星星蛋里孵出来，吃星星慢慢长大，还能打扮。全部是代码画的矢量图。
// 画的时候中心在 (0,0)，脚底在 y=108，左右大约各 130，头顶最高到 -190。
import { INK, star, sparkle } from './art.js';

export const PETS = [
  { id: 'bunny', c: ['#FFE0EE', '#FFA9D0', '#EE72AE'], belly: '#FFF4F9' },
  { id: 'fox', c: ['#FFDFA8', '#FFB25A', '#E98327'], belly: '#FFF7EA' },
  { id: 'dragon', c: ['#CFF8E4', '#6BE0B8', '#25AE86'], belly: '#F7FFE6' },
  { id: 'whale', c: ['#CDEBFF', '#7CC3FF', '#3D8CE4'], belly: '#F4FBFF' },
  { id: 'unicorn', c: ['#F0E5FF', '#C7A8FF', '#9068E6'], belly: '#FDF9FF' },
];
export const petOf = (id) => PETS.find((p) => p.id === id) || PETS[0];
// 蛋、宝宝、小朋友、大朋友、闪亮：每长一级要喂几次，每次吃几颗星星
export const FEEDS = [2, 4, 5, 6], COST = [5, 5, 10, 10], TOP = 4;
// f 是一共喂过几次。at 是这一级已经喂了几次，need 是这一级一共要几次
export function grown(f) {
  let st = 0, at = f || 0;
  while (st < TOP && at >= FEEDS[st]) { at -= FEEDS[st]; st++; }
  return st === TOP ? { st, at: 0, need: 0, cost: 0 } : { st, at, need: FEEDS[st], cost: COST[st] };
}
// 打扮：同一个位置只能戴一样
export const WEAR = [
  { id: 'bow', slot: 'neck', cost: 20 }, { id: 'cap', slot: 'head', cost: 20 }, { id: 'scarf', slot: 'neck', cost: 30 },
  { id: 'party', slot: 'head', cost: 30 }, { id: 'glass', slot: 'face', cost: 40 }, { id: 'flower', slot: 'head', cost: 40 },
  { id: 'balloon', slot: 'hand', cost: 50 }, { id: 'cape', slot: 'back', cost: 60 },
];

export function petDefs() {
  return PETS.map((p) => `<radialGradient id="pt-${p.id}" cx=".36" cy=".26" r=".85"><stop offset="0" stop-color="${p.c[0]}"/><stop offset=".5" stop-color="${p.c[1]}"/><stop offset="1" stop-color="${p.c[2]}"/></radialGradient>`).join('') +
    `<linearGradient id="pt-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF3B8"/><stop offset=".5" stop-color="#FFCF45"/><stop offset="1" stop-color="#F09E12"/></linearGradient>` +
    `<radialGradient id="pt-aura"><stop offset="0" stop-color="#FFF6C2" stop-opacity=".95"/><stop offset=".6" stop-color="#FFE38A" stop-opacity=".45"/><stop offset="1" stop-color="#FFE38A" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="pt-wing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#BFE9FF"/></linearGradient>` +
    `<linearGradient id="pt-egg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF9E3"/><stop offset=".5" stop-color="#FFE3F0"/><stop offset="1" stop-color="#C9DBFF"/></linearGradient>`;
}
const both = (s) => s + `<g transform="scale(-1 1)">${s}</g>`;
const MANE = ['#FF9CC8', '#FFD25E', '#7FDDFB', '#9BEBC0', '#FF9CC8'];

function eyes(mood) {
  if (mood === 'happy') return both(`<path d="M20 -12q13 -19 26 0" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`);
  return `<g class="blink">` + [-33, 33].map((x) => `<ellipse cx="${x}" cy="-14" rx="14" ry="18" fill="${INK}"/><ellipse cx="${x}" cy="-4" rx="8.5" ry="6" fill="#6C7BE0" opacity=".75"/><circle cx="${x - 4.5}" cy="-21" r="6" fill="#fff"/><circle cx="${x + 5.5}" cy="-9" r="2.8" fill="#fff"/>`).join('') + `</g>`;
}
function mouth(mood, y = 14) {
  if (mood === 'eat') return `<ellipse cx="0" cy="${y + 6}" rx="13" ry="14" fill="#8A2E4E"/><ellipse cx="0" cy="${y + 13}" rx="8" ry="6" fill="#FF8FA9"/>`;
  if (mood === 'happy') return `<path d="M-14 ${y}h28a14 15 0 0 1 -28 0z" fill="#8A2E4E"/><ellipse cx="0" cy="${y + 10}" rx="7" ry="4" fill="#FF8FA9"/>`;
  return `<path d="M-11 ${y}q5.5 8 11 0q5.5 8 11 0" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`;
}
const HEAD = 'M-80 -12C-80 -62 -46 -90 0 -90S80 -62 80 -12C80 28 46 46 0 46S-80 28 -80 -12z';
const LOWFACE = 'M-78 0C-62 -8 -30 -10 0 6C30 -10 62 -8 78 0C74 30 44 46 0 46S-74 30 -78 0z';

// 各种小伙伴自己的样子：back 画在身子后面，ears 画在头后面，face 画在脸上，front 画在头前面
const LOOK = {
  bunny: (p, e) => ({
    back: `<circle cx="50" cy="82" r="20" fill="#fff" stroke="${p.c[2]}" stroke-width="4"/>`,
    ears: `<g transform="translate(-34 -74) rotate(-14) scale(${e})"><ellipse cx="0" cy="-50" rx="22" ry="54" fill="url(#pt-bunny)" stroke="${p.c[2]}" stroke-width="4"/><ellipse cx="0" cy="-46" rx="11" ry="38" fill="#FF86BC" opacity=".6"/></g><g transform="translate(34 -74) rotate(16) scale(${e})"><path d="M-22 0C-26 -60 -14 -104 4 -104C30 -104 52 -82 52 -58C40 -66 26 -64 22 -50C22 -30 22 -10 20 0z" fill="url(#pt-bunny)" stroke="${p.c[2]}" stroke-width="4" stroke-linejoin="round"/><path d="M-9 -8C-12 -50 -6 -84 6 -88C10 -70 8 -34 8 -8z" fill="#FF86BC" opacity=".55"/></g>`,
    face: `<ellipse cx="0" cy="7" rx="7" ry="5" fill="#F0559B"/>`, front: '',
  }),
  fox: (p, e) => ({
    back: `<g transform="translate(30 92) scale(${e}) translate(-30 -92)"><path d="M30 100C98 116 146 74 132 6C126 -18 100 -16 94 6C88 40 66 56 30 62z" fill="url(#pt-fox)" stroke="${p.c[2]}" stroke-width="4" stroke-linejoin="round"/><path d="M134 30C138 -8 108 -28 94 6C92 16 90 22 86 30C98 26 104 34 112 28C118 36 126 28 134 30z" fill="${p.belly}"/></g>`,
    ears: both(`<g transform="translate(52 -62) rotate(20) scale(${0.35 + 0.65 * e})"><path d="M-34 12C-32 -40 -14 -74 4 -78C24 -70 36 -34 34 14z" fill="url(#pt-fox)" stroke="${p.c[2]}" stroke-width="4" stroke-linejoin="round"/><path d="M-12 -58C-6 -70 0 -76 4 -78C14 -74 22 -62 27 -48C14 -40 0 -44 -12 -58z" fill="#7A4326"/><path d="M-18 4C-16 -22 -8 -36 2 -40C14 -34 20 -18 19 4z" fill="#FFE3C8"/></g>`),
    face: `<path d="${LOWFACE}" fill="${p.belly}"/><ellipse cx="0" cy="6" rx="8.5" ry="6" fill="${INK}"/><circle cx="-2.5" cy="4" r="2" fill="#fff"/>`, front: '',
  }),
  dragon: (p, e, st) => ({
    back: `<path d="M34 100C78 118 116 100 120 66L104 68L126 34L146 70L132 68C132 116 86 136 30 114z" fill="url(#pt-dragon)" stroke="${p.c[2]}" stroke-width="4" stroke-linejoin="round"/>` +
      (st >= 2 ? both(`<g transform="translate(40 40) scale(${st === 2 ? 0.62 : st === 3 ? 1 : 1.22})"><path d="M0 18C28 -50 78 -66 112 -46C98 -36 98 -22 100 -8C84 -16 74 -8 70 6C56 -2 44 4 40 18C26 10 12 14 0 26z" fill="#FFD977" stroke="#E9A72F" stroke-width="4" stroke-linejoin="round"/><path d="M6 14C30 -20 60 -40 98 -44M22 10C40 -8 50 -14 66 -18" fill="none" stroke="#E9A72F" stroke-width="3" stroke-linecap="round" opacity=".7"/></g>`) : ''),
    ears: both(`<path d="M26 -78C28 -${Math.round(96 + 24 * e)} 40 -${Math.round(106 + 34 * e)} 56 -${Math.round(108 + 40 * e)}C62 -${Math.round(96 + 22 * e)} 58 -84 52 -66z" fill="#FFF0C9" stroke="#E3B768" stroke-width="4" stroke-linejoin="round"/>`) + `<path d="M-17 -84L-9 -${Math.round(100 + 14 * e)}L0 -87L9 -${Math.round(100 + 14 * e)}L17 -84z" fill="#FFB84D" stroke="#E9A72F" stroke-width="4" stroke-linejoin="round"/>`,
    face: `<path d="${LOWFACE}" fill="${p.belly}" opacity=".75"/><circle cx="-7" cy="4" r="3" fill="${p.c[2]}"/><circle cx="7" cy="4" r="3" fill="${p.c[2]}"/>`, front: '',
    belly: `<path d="M-24 50h48M-28 66h56M-24 82h48" stroke="#CFE9A8" stroke-width="5" stroke-linecap="round"/>`,
  }),
  whale: (p, e, st) => ({
    back: `<path d="M34 96C82 104 104 84 106 52C84 50 72 34 76 14C94 12 108 22 112 36C118 20 134 12 152 16C152 38 138 52 122 54C122 98 90 130 32 114z" fill="url(#pt-whale)" stroke="${p.c[2]}" stroke-width="4" stroke-linejoin="round"/>` + both(`<ellipse cx="60" cy="58" rx="${20 + 8 * e}" ry="13" fill="${p.c[1]}" stroke="${p.c[2]}" stroke-width="4" transform="rotate(28 60 58)"/>`),
    ears: st < 2 ? '' : `<path d="M-15 -80L0 -${Math.round(100 + 62 * e)}L15 -80z" fill="url(#pt-gold)" stroke="#E39A0B" stroke-width="4" stroke-linejoin="round"/><path d="M-10 -96L9 -104M-7 -112L6 -119" stroke="#E39A0B" stroke-width="4" stroke-linecap="round"/>`,
    face: `<path d="${LOWFACE}" fill="${p.belly}"/>`,
    front: st < 2 ? `<path d="M0 -90C0 -112 -6 -122 -24 -124M0 -90C0 -112 6 -122 24 -124" fill="none" stroke="#8FD9FF" stroke-width="9" stroke-linecap="round"/><circle cx="-30" cy="-112" r="6" fill="#8FD9FF"/><circle cx="30" cy="-112" r="6" fill="#8FD9FF"/>` : `<circle cx="-46" cy="-58" r="6" fill="#fff" opacity=".55"/><circle cx="-58" cy="-44" r="4" fill="#fff" opacity=".55"/>`,
  }),
  unicorn: (p, e, st) => ({
    back: `<g transform="translate(36 90) scale(${e}) translate(-36 -90)">` + [[56, 98, 20], [82, 100, 22], [106, 88, 22], [118, 64, 20], [116, 40, 16]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${MANE[i]}"/>`).join('') + `</g>` +
      (st >= 3 ? both(`<g transform="translate(38 44) scale(${st === 3 ? 0.9 : 1.15})"><ellipse cx="50" cy="-34" rx="50" ry="17" transform="rotate(-38 50 -34)" fill="url(#pt-wing)" stroke="#A9C8F2" stroke-width="4"/><ellipse cx="54" cy="-10" rx="42" ry="15" transform="rotate(-14 54 -10)" fill="url(#pt-wing)" stroke="#A9C8F2" stroke-width="4"/><ellipse cx="44" cy="12" rx="32" ry="13" transform="rotate(10 44 12)" fill="url(#pt-wing)" stroke="#A9C8F2" stroke-width="4"/></g>`) : ''),
    ears: both(`<path d="M34 -76C38 -104 54 -118 66 -120C72 -102 70 -80 62 -60z" fill="url(#pt-unicorn)" stroke="${p.c[2]}" stroke-width="4" stroke-linejoin="round"/><path d="M46 -78C48 -94 56 -102 62 -106C64 -94 62 -82 58 -72z" fill="#FFB6DA"/>`),
    face: `<ellipse cx="-8" cy="6" rx="2.6" ry="3.2" fill="${p.c[2]}"/><ellipse cx="8" cy="6" rx="2.6" ry="3.2" fill="${p.c[2]}"/>`,
    front: `<path d="M-13 -86L0 -${Math.round(104 + 60 * e)}L13 -86z" fill="url(#pt-gold)" stroke="#E39A0B" stroke-width="4" stroke-linejoin="round"/><path d="M-9 -98L9 -106M-6 -114L6 -120" stroke="#E39A0B" stroke-width="4" stroke-linecap="round"/>` + [[-80, 14, 13], [-84, -8, 16], [-79, -34, 19], [-62, -58, 21], [-38, -76, 21], [-14, -84, 17]].slice(st < 2 ? 2 : 0).map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${MANE[(i + st) % 5]}"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.28}" fill="#fff" opacity=".55"/>`).join(''),
  }),
};
const FAIRY = both(`<g transform="translate(36 34)"><path d="M0 8C20 -64 84 -96 112 -66C132 -40 96 0 4 18z" fill="url(#pt-wing)" stroke="#9CD3F5" stroke-width="4" opacity=".92"/><path d="M4 16C50 4 92 22 88 46C82 68 34 58 0 28z" fill="url(#pt-wing)" stroke="#9CD3F5" stroke-width="4" opacity=".92"/><circle cx="80" cy="-48" r="7" fill="#FFD25E"/><circle cx="58" cy="-22" r="5" fill="#FF9CC8"/></g>`);
const CROWN = `<g transform="translate(0 -80)"><path d="M-34 0L-42 -40L-19 -22L0 -48L19 -22L42 -40L34 0Q0 10 -34 0z" fill="url(#pt-gold)" stroke="#D98A08" stroke-width="4" stroke-linejoin="round"/><circle cx="0" cy="-12" r="7" fill="#FF5E9C"/><circle cx="-21" cy="-9" r="4.5" fill="#4DC3FF"/><circle cx="21" cy="-9" r="4.5" fill="#4DC3FF"/><circle cx="-42" cy="-42" r="5" fill="#FFF3B8"/><circle cx="0" cy="-51" r="6" fill="#FFF3B8"/><circle cx="42" cy="-42" r="5" fill="#FFF3B8"/></g>`;

const petal = (x, y, r, c) => [0, 72, 144, 216, 288].map((a) => `<circle cx="${(x + Math.cos(a * Math.PI / 180) * r).toFixed(1)}" cy="${(y + Math.sin(a * Math.PI / 180) * r).toFixed(1)}" r="${r * 0.72}" fill="${c}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * 0.6}" fill="#FFE27A"/>`;
const WEARS = {
  cap: `<g transform="translate(0 -72) rotate(-6)"><path d="M-58 0C-60 -44 -34 -58 0 -58S60 -44 58 0z" fill="#2F3A9E" stroke="${INK}" stroke-width="4"/><rect x="-62" y="-14" width="124" height="18" rx="9" fill="#FFD23F" stroke="#D98A08" stroke-width="3"/><path d="M-46 4Q0 24 46 4L40 14Q0 30 -40 14z" fill="${INK}"/>${star(0, -34, 14)}</g>`,
  party: `<g transform="translate(6 -78) rotate(10)"><path d="M-34 0L0 -84L34 0Q0 14 -34 0z" fill="#5FC9FF" stroke="#2C86D8" stroke-width="4" stroke-linejoin="round"/><path d="M-26 -20L12 -54M-32 -2L24 -26" stroke="#fff" stroke-width="8" stroke-linecap="round"/><circle cx="0" cy="-86" r="13" fill="#FF7FB4"/><circle cx="-4" cy="-90" r="4" fill="#fff" opacity=".7"/></g>`,
  flower: [[-66, -52, '#FF8FBF'], [-42, -74, '#fff'], [-14, -86, '#C7A8FF'], [16, -86, '#FF8FBF'], [44, -73, '#fff'], [67, -51, '#C7A8FF']].map(([x, y, c]) => `<ellipse cx="${x + 9}" cy="${y + 9}" rx="9" ry="5" fill="#5BC98B" transform="rotate(30 ${x + 9} ${y + 9})"/>` + petal(x, y, 9.5, c)).join(''),
  glass: `<path d="M-10 -14h20" stroke="#FF5E9C" stroke-width="7"/>` + [-34, 34].map((x) => star(x, -12, 29, 'rgba(255,255,255,.35)').replace(/#F59B0B/g, '#FF5E9C')).join(''),
  scarf: `<path d="M-52 30Q0 62 52 30L56 46Q0 80 -56 46z" fill="#FF6B6B" stroke="#D9434E" stroke-width="4" stroke-linejoin="round"/><path d="M22 56L46 50L54 98L30 102z" fill="#FF6B6B" stroke="#D9434E" stroke-width="4" stroke-linejoin="round"/><path d="M-34 43l-3 15M-10 51l-1 15M14 51l2 15M32 80l19 -4" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85"/>`,
  bow: `<g transform="translate(0 46)"><path d="M0 0C-16 -24 -44 -24 -46 0C-44 24 -16 24 0 0zM0 0C16 -24 44 -24 46 0C44 24 16 24 0 0z" fill="#FF6BA8" stroke="#D93F83" stroke-width="4" stroke-linejoin="round"/><path d="M-34 -6q10 4 20 4M34 -6q-10 4 -20 4" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/><circle r="10" fill="#FF8FBF" stroke="#D93F83" stroke-width="4"/></g>`,
  balloon: `<path d="M58 74C84 40 92 4 100 -44" fill="none" stroke="#8D94C7" stroke-width="4"/><g transform="translate(102 -92)"><path d="M0 48C-52 8 -46 -42 -14 -42C-6 -42 0 -36 0 -28C0 -36 6 -42 14 -42C46 -42 52 8 0 48z" fill="#FF6B8A" stroke="#D93F5F" stroke-width="4" stroke-linejoin="round"/><ellipse cx="-18" cy="-20" rx="7" ry="11" fill="#fff" opacity=".6" transform="rotate(24 -18 -20)"/></g>`,
  cape: `<path d="M-40 28C-76 60 -96 96 -98 118C-66 106 -46 122 -24 112C-8 122 8 122 24 112C46 122 66 106 98 118C96 96 76 60 40 28z" fill="#FF5E7E" stroke="#D13458" stroke-width="4" stroke-linejoin="round"/><path d="M-70 82C-62 70 -54 58 -44 48M70 82C62 70 54 58 44 48" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".5"/>`,
};
// 打扮的小图标，给挑选的卡片用
export const wearIcon = (id) => `<svg viewBox="${{ cap: '-75 -150 150 110', party: '-60 -190 130 130', flower: '-95 -115 190 95', glass: '-75 -55 150 85', scarf: '-70 15 140 100', bow: '-60 10 120 72', balloon: '30 -150 140 245', cape: '-110 15 220 115' }[id]}">${WEARS[id]}</svg>`;

export function eggArt(id, at = 0) {
  const p = id && petOf(id), d = p ? p.c[2] : '#A9B2EA', EGG = 'M0 -96C50 -96 78 -20 78 28C78 78 44 108 0 108S-78 78 -78 28C-78 -20 -50 -96 0 -96z';
  let s = `<path d="${EGG}" fill="url(#${p ? 'pt-' + id : 'pt-egg'})" stroke="${d}" stroke-width="5"/><path d="M-70 52C-58 88 -32 102 0 102S58 88 70 52C44 78 -44 78 -70 52z" fill="${d}" opacity=".22"/>`;
  s += star(-34, -26, 17, '#fff').replace(/#F59B0B/g, '#fff') + star(38, -44, 12, '#fff').replace(/#F59B0B/g, '#fff') + `<circle cx="8" cy="-64" r="8" fill="#fff" opacity=".75"/><circle cx="-52" cy="22" r="7" fill="#fff" opacity=".75"/><circle cx="54" cy="2" r="9" fill="#fff" opacity=".75"/>`;
  s += `<ellipse cx="-30" cy="-62" rx="9" ry="20" fill="#fff" opacity=".7" transform="rotate(28 -30 -62)"/>`;
  if (!id) return s + `<text x="0" y="66" text-anchor="middle" font-family="Arial Rounded MT Bold,Nunito,Arial,sans-serif" font-size="84" font-weight="800" fill="#7C86C4">?</text>`;
  // 喂过一次，壳裂开一道，里面的小家伙睁开眼
  if (at > 0) s += `<path d="M-72 14L-48 -4L-28 16L-6 -6L16 16L38 -4L56 14L74 4" fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><g transform="translate(0 56) scale(.8)">${eyes()}<ellipse cx="-58" cy="6" rx="10" ry="6" fill="#FF7A9A" opacity=".6"/><ellipse cx="58" cy="6" rx="10" ry="6" fill="#FF7A9A" opacity=".6"/>${mouth('', 8)}</g>`;
  return s;
}

// 一只小伙伴。st 1 到 4；o.mood: smile / happy / eat；o.wear 是身上戴的；o.head 为真只画头（坐在车头里）
export function petArt(id, st, o = {}) {
  if (!st) return eggArt(id, o.at || 0);
  const p = petOf(id), e = [0, 0.55, 0.78, 1, 1.08][st], k = [0, 0.74, 0.87, 1, 1.05][st], L = LOOK[id](p, e, st), on = (w) => (o.wear || []).includes(w), hat = ['cap', 'party', 'flower'].find(on);
  const head = L.ears + `<path d="${HEAD}" fill="url(#pt-${id})" stroke="${p.c[2]}" stroke-width="4"/>` + `<ellipse cx="-34" cy="-62" rx="22" ry="10" fill="#fff" opacity=".5" transform="rotate(-24 -34 -62)"/>` + L.face + eyes(o.mood) + `<ellipse cx="-58" cy="12" rx="11" ry="7" fill="#FF6F98" opacity=".5"/><ellipse cx="58" cy="12" rx="11" ry="7" fill="#FF6F98" opacity=".5"/>` + mouth(o.mood, id === 'fox' || id === 'bunny' ? 17 : 16) + L.front + (on('glass') ? WEARS.glass : '') + (hat ? WEARS[hat] : st === TOP ? CROWN : '');
  if (o.head) return head;
  let s = '';
  if (st === TOP) s += `<circle cx="0" cy="0" r="185" fill="url(#pt-aura)"/>` + (id === 'dragon' || id === 'unicorn' ? '' : FAIRY);
  else if (st === 3 && id !== 'dragon' && id !== 'unicorn') s += `<g transform="translate(0 14) scale(.72)">${FAIRY}</g>`;
  s += (on('cape') ? WEARS.cape : '') + L.back;
  s += both(`<ellipse cx="26" cy="102" rx="24" ry="13" fill="${p.c[1]}" stroke="${p.c[2]}" stroke-width="4"/>`);
  s += `<path d="M-52 64C-52 30 -30 20 0 20S52 30 52 64C52 94 30 106 0 106S-52 94 -52 64z" fill="url(#pt-${id})" stroke="${p.c[2]}" stroke-width="4"/><ellipse cx="0" cy="70" rx="33" ry="30" fill="${p.belly}"/>` + (L.belly || '');
  if (st === TOP) s += star(0, 72, 18);
  s += both(`<ellipse cx="50" cy="60" rx="12" ry="20" fill="${p.c[1]}" stroke="${p.c[2]}" stroke-width="4" transform="rotate(${o.mood === 'happy' ? -130 : -28} 50 ${o.mood === 'happy' ? 48 : 60})"/>`);
  s += (on('balloon') ? WEARS.balloon : '') + head;
  s += (on('scarf') ? WEARS.scarf : on('bow') ? WEARS.bow : '');
  if (st === TOP) s += sparkle(-128, -80, 0.8) + sparkle(132, -112, 0.7) + sparkle(-110, 70, 0.6) + sparkle(120, 84, 0.65);
  return `<g transform="translate(0 108) scale(${k}) translate(0 -108)">${s}</g>`;
}

// 小伙伴住的房间，640×440
export function roomArt() {
  const flags = ['#FF8FB8', '#FFD25E', '#7FDDFB', '#9BEBC0', '#C7A8FF'];
  let s = `<rect width="640" height="440" fill="#E6E9FF"/><path d="M0 0H640V318H0z" fill="#EEF0FF"/>`;
  for (let k = 0; k < 9; k++) s += `<rect x="${k * 80 - 10}" y="0" width="34" height="318" fill="#fff" opacity=".45"/>`;
  s += `<rect y="318" width="640" height="122" fill="#FFE2C2"/><rect y="310" width="640" height="14" fill="#fff"/><path d="M0 362H640M0 402H640" stroke="#F6CDA2" stroke-width="4"/>`;
  // 窗外的天和星星
  s += `<rect x="40" y="84" width="164" height="150" rx="34" fill="#fff" stroke="#C3C9F2" stroke-width="5"/><clipPath id="rmw"><rect x="54" y="98" width="136" height="122" rx="24"/></clipPath><g clip-path="url(#rmw)"><rect x="54" y="98" width="136" height="122" fill="#7CC3FF"/><rect x="54" y="160" width="136" height="60" fill="#BFE6FF"/><circle cx="156" cy="130" r="20" fill="#FFC6DB"/><ellipse cx="156" cy="132" rx="34" ry="7" fill="none" stroke="#fff" stroke-width="5" transform="rotate(-18 156 132)"/><ellipse cx="86" cy="204" rx="38" ry="18" fill="#fff"/><ellipse cx="124" cy="212" rx="30" ry="14" fill="#fff"/></g><path d="M122 98v122M54 160h136" stroke="#fff" stroke-width="7"/>` + star(82, 128, 11);
  // 彩旗
  s += `<path d="M0 22Q160 74 320 30T640 26" fill="none" stroke="#A9B2EA" stroke-width="4"/>`;
  for (let k = 0; k < 10; k++) { const x = 34 + k * 64, y = [38, 48, 50, 44, 34, 24, 18, 16, 19, 24][k]; s += `<path d="M${x - 19} ${y - 3}L${x + 19} ${y - 3}L${x} ${y + 34}z" fill="${flags[k % 5]}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`; }
  // 架子、小树和积木
  s += `<rect x="446" y="178" width="158" height="14" rx="7" fill="#D9A066"/><path d="M470 192v18M580 192v18" stroke="#B97F48" stroke-width="7" stroke-linecap="round"/>` +
    `<g transform="translate(486 178)"><path d="M-17 -26H17L12 0H-12z" fill="#FF8FA9"/><path d="M0 -26C-6 -48 -26 -50 -28 -62C-10 -64 0 -54 0 -40C0 -58 10 -70 28 -70C28 -54 12 -46 0 -26z" fill="#4CC38A"/></g>` +
    `<rect x="526" y="144" width="34" height="34" rx="7" fill="#FFC233"/><rect x="562" y="144" width="34" height="34" rx="7" fill="#4D9BFF"/><rect x="544" y="110" width="34" height="34" rx="7" fill="#FF6B6B"/>`;
  // 地毯
  return s + `<ellipse cx="320" cy="402" rx="212" ry="32" fill="#FF9CC8"/><ellipse cx="320" cy="400" rx="176" ry="24" fill="#FFC3DE"/><ellipse cx="320" cy="399" rx="128" ry="15" fill="#FFDDED"/>`;
}
