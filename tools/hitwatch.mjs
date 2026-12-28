// 量“能点的范围”：页面里每隔一会儿把此刻能点的东西都看一遍。
// 从每样东西的中心往上下左右各走 need/2 像素，这四个点点下去要是还落在它自己身上，它能点的范围就够 need 像素。
// 落到旁边另一样能点的东西上，记成“打架”；落到不能点的地方，记成“不够大”。孩子经常按的（画面里的东西、下面的按钮）另按 56 像素再量一遍。
// 用法：await watchHits(page)；玩一阵以后 console.log(await tellHits(page))
export const watchHits = (page, every = 300) => page.evaluate((every) => {
  const H = window.__hit = { n: 0, small: {}, often: {}, clash: {}, hid: {}, grp: {} };
  const SEL = 'button, [data-act], a[href], input, select';
  const own = (e) => e && e.closest && e.closest(SEL);
  const name = (e) => e.id ? '#' + e.id : e.dataset.act ? `[${e.dataset.act}]` : '.' + String(e.getAttribute('class') || e.tagName).trim().split(/\s+/).filter((c) => !/^(shake|nudge|pop|hint|yes|no|on|cur|now|call|sel|tapme)$/.test(c)).slice(0, 2).join('.');
  const where = () => { const { P, screen } = window.__game.state(); const top = ['#confirm', '.confirm', '#panel', '#garage', '#map'].find((s) => { const q = document.querySelector(s); return q && !q.hidden && q.getClientRects().length; }); return top ? top.replace(/^[#.]/, '') : screen === 'play' && P && P.r ? `${P.r.spec.kind}${P.r.phase ? '/' + P.r.phase : ''}` : screen; };
  const note = (bag, key, r, extra) => { const m = Math.round(Math.min(r.width, r.height)), o = bag[key]; if (!o || m < o.min) bag[key] = { min: m, box: `${Math.round(r.width)}×${Math.round(r.height)}`, ...extra }; };
  const was = new WeakMap(), spot = new Map(); let lastR = null;   // 上一回看的时候它在哪里。正在动的（弹出来、缩进去、晃一下）先不量，等它停下来
  setInterval(() => {
    if (window.__game.state().P && window.__game.state().P.r !== lastR) { lastR = window.__game.state().P.r; spot.clear(); }   // 换了一题，画面里的东西从头认
    const W = innerWidth, Hh = innerHeight, scr = where(), { P, screen } = window.__game.state(), over = screen === 'play' && P && P.r && P.r.done;   // 这一题答完了，画面里的东西不再等人点
    for (const e of document.querySelectorAll(SEL)) {
      if (e.disabled || e.closest('[hidden]')) continue;
      if (over && e.closest('#world')) continue;
      const r = e.getBoundingClientRect(), now = [r.left, r.top, r.width, r.height], id = e.dataset.act && e.closest('#world') ? `${e.dataset.act}|${e.dataset.k}` : null, old = id ? spot.get(id) : was.get(e), still = old && now.every((v, k) => Math.abs(v - old[k]) <= 2.5); if (id) spot.set(id, now); else was.set(e, now);   // 画面里的东西每点一下就重画一遍：按它是第几个来认，重画以后还在原地就算没动 if (!still || r.width < 2 || r.height < 2) continue;   // 等车的乘客一直在轻轻晃，晃这么一点不算在动
      if (e.closest('.pulse, .pop, .arrive, .depart') || (e.closest('#hud') && document.querySelector('#prompt.pulse'))) continue;   // 题目条换题时胀一下，半秒
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2; if (cx < 0 || cy < 0 || cx > W || cy > Hh) continue;
      const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.pointerEvents === 'none' || +cs.opacity === 0) continue;
      const at = (x, y) => own(document.elementFromPoint(Math.max(1, Math.min(W - 1, x)), Math.max(1, Math.min(Hh - 1, y))));
      const mid = at(cx, cy), key = `${scr} ${name(e)}`; H.n++;
      if (mid !== e && !(mid && e.contains(mid))) { if (mid && !mid.contains(e)) note(H.hid, key, r, { by: name(mid) }); continue; }   // 被盖住的（比如到站页后面的东西）点不到，不用量；中心落在另一样能点的东西上才记
      // 车上的座位这样一位挨一位的（data-tapgroup）：落在旁边那一位上也算点到了，另外记下单个有多大
      const probe = (need, bag) => { const d = need / 2 - 0.5; for (const [dx, dy] of [[-d, 0], [d, 0], [0, -d], [0, d]]) { const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x > W || y > Hh) continue; const o = at(x, y); if (o === e || (o && e.contains(o))) continue; if (e.dataset.tapgroup && o && o.dataset.tapgroup === e.dataset.tapgroup) { note(H.grp, key, r, {}); continue; } if (o && !o.contains(e)) note(H.clash, `${key} ↔ ${name(o)}`, r, { need }); else { const raw = document.elementFromPoint(Math.max(1, Math.min(W - 1, x)), Math.max(1, Math.min(Hh - 1, y))); note(bag, key, r, { got: `${dx < 0 ? '左' : dx > 0 ? '右' : dy < 0 ? '上' : '下'}边落在 ${raw ? (raw.id ? '#' + raw.id : raw.tagName.toLowerCase() + (raw.getAttribute('class') ? '.' + raw.getAttribute('class').split(' ')[0] : '')) : '窗口外'}` }); } return; } };
      probe(48, H.small);
      if (e.closest('#world, #acts') && !e.dataset.tapgroup) probe(56, H.often);   // 车上的座位是放错了请人下车用的，不算常按，按 48 量
    }
  }, every);
}, every);
// 换页面（刷新）之前先把量到的收起来：const kept = await keepHits(page)，最后 tellHits(page, kept)
export const keepHits = async (page, into = { n: 0, small: {}, often: {}, clash: {}, hid: {}, grp: {} }) => { const H = await page.evaluate(() => window.__hit); into.n += H.n; for (const b of ['small', 'often', 'clash', 'hid', 'grp']) for (const k in H[b]) if (!into[b][k] || H[b][k].min < into[b][k].min) into[b][k] = H[b][k]; return into; };
export const tellHits = async (page, kept) => {
  const H = await keepHits(page, kept), rows = (bag) => Object.entries(bag).sort((a, b) => a[1].min - b[1].min).map(([k, v]) => `  ${k}　${v.box}${v.by ? '　中心被挡：' + v.by : ''}${v.got ? '　' + v.got : ''}${v.need ? `　按 ${v.need} 量` : ''}`);
  const often = Object.fromEntries(Object.entries(H.often).filter(([k]) => !H.small[k]));
  return { looked: H.n, small: rows(H.small), often: rows(often), clash: rows(H.clash), hid: rows(H.hid), grp: rows(H.grp || {}) };
};
export const printHits = async (page, tag = '', kept) => { const t = await tellHits(page, kept); console.log(`${tag}看了 ${t.looked} 次。不够 48 像素的 ${t.small.length} 种；孩子常按、不够 56 像素的另有 ${t.often.length} 种；和旁边打架的 ${t.clash.length} 种；中心被挡住的 ${t.hid.length} 种`); for (const [h, list] of [['不够 48：', t.small], ['常按的不够 56：', t.often], ['打架：', t.clash], ['中心被挡：', t.hid], ['一位挨一位、合起来算一处的（这里是单个的大小）：', t.grp]]) if (list.length) console.log(h + '\n' + list.join('\n')); return t; };
