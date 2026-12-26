// 声音：一段轻快的循环音乐、几个音效、读题目。
// 中文、英文读题都用事先合成好的整句语音（voice/ 里的数据）；哪句没有，才用浏览器自带的朗读。
let ctx = null, master = null, musicGain = null, voiceGain = null, musicOn = false, timer = null, step = 0, nextT = 0;
const clips = {}, bufs = new Map(); let vtok = 0, vsrc = null;
export const missing = [];
const N = (n) => 440 * Math.pow(2, (n - 69) / 12);
const MEL = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 76, 74, 69, 72, 76, 72, 71, 74, 79, 74, 72, 76, 79, 76, 77, 74, 71, 67];
const BASS = [48, 53, 48, 55, 45, 50, 48, 43];

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
  musicGain = ctx.createGain(); musicGain.gain.value = 0.0; musicGain.connect(master);
  voiceGain = ctx.createGain(); voiceGain.gain.value = 1.5; voiceGain.connect(master);
}
function tone(freq, t, dur, type, vol, dest) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + dur + 0.05);
}
function schedule() {
  if (!ctx || !musicOn) return;
  const beat = 0.3;
  while (nextT < ctx.currentTime + 0.4) {
    tone(N(MEL[step % MEL.length]), nextT, beat * 0.95, 'triangle', 0.16, musicGain);
    if (step % 4 === 0) tone(N(BASS[(step / 4) % BASS.length]), nextT, beat * 3.6, 'sine', 0.2, musicGain);
    if (step % 2 === 1) tone(N(MEL[step % MEL.length] + 12), nextT, beat * 0.4, 'sine', 0.05, musicGain);
    nextT += beat; step++;
  }
}
export function setMusic(on) {
  musicOn = on;
  if (!ctx) return;
  musicGain.gain.cancelScheduledValues(ctx.currentTime);
  musicGain.gain.linearRampToValueAtTime(on ? 0.5 : 0.0, ctx.currentTime + 0.4);
  if (on && !timer) { nextT = ctx.currentTime + 0.1; timer = setInterval(schedule, 120); }
  if (!on && timer) { clearInterval(timer); timer = null; }
}
export function sfx(name) {
  if (!ctx) return;
  const t = ctx.currentTime;
  if (name === 'tap') tone(660, t, 0.08, 'sine', 0.25);
  else if (name === 'board') { tone(523, t, 0.09, 'triangle', 0.3); tone(784, t + 0.07, 0.12, 'triangle', 0.3); }
  else if (name === 'ten') { [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.07, 0.18, 'triangle', 0.3)); }
  else if (name === 'right') { [659, 784, 988, 1319].forEach((f, i) => tone(f, t + i * 0.09, 0.22, 'triangle', 0.32)); }
  else if (name === 'wrong') { tone(330, t, 0.16, 'sine', 0.28); tone(262, t + 0.14, 0.22, 'sine', 0.28); }
  else if (name === 'bell') { tone(1175, t, 0.3, 'sine', 0.3); tone(1568, t, 0.3, 'sine', 0.15); }
  else if (name === 'hop') { tone(392, t, 0.1, 'triangle', 0.28); tone(587, t + 0.08, 0.14, 'triangle', 0.28); }
  else if (name === 'hop10') { tone(294, t, 0.12, 'triangle', 0.3); tone(440, t + 0.1, 0.12, 'triangle', 0.3); tone(659, t + 0.2, 0.2, 'triangle', 0.3); }
  else if (name === 'star') { tone(1319, t, 0.1, 'sine', 0.25); tone(1760, t + 0.06, 0.16, 'sine', 0.22); }
  else if (name === 'express') { for (let i = 0; i < 12; i++) tone(392 * Math.pow(2, i / 6), t + i * 0.06, 0.2, 'sawtooth', 0.12); }
  else if (name === 'eat') { [0, 0.13, 0.26].forEach((d) => tone(420 + Math.random() * 60, t + d, 0.07, 'square', 0.1)); tone(880, t + 0.42, 0.16, 'sine', 0.2); }
  else if (name === 'giggle') { [988, 1175, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.07, 0.09, 'sine', 0.2)); }
  else if (name === 'grow') { for (let i = 0; i < 9; i++) tone(440 * Math.pow(2, i / 7), t + i * 0.07, 0.2, 'triangle', 0.22); [1047, 1319, 1568].forEach((f) => tone(f, t + 0.72, 0.6, 'triangle', 0.2)); }
  else if (name === 'win') { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.12, 0.26, 'triangle', 0.3)); }
}
/* 中文语音：一句一段，按句子的文字去找 */
let wait = null, loadsLeft = 0;
export function expectClips(n) { loadsLeft += n; }
export const clipCount = () => Object.keys(clips).length;
// 装进一份语音。要是有一句话正等着这份语音，装好就念
export function addClips(m) {
  Object.assign(clips, m || {}); loadsLeft = Math.max(0, loadsLeft - 1);
  if (!wait) return;
  const w = wait;
  if (w.my !== vtok) { wait = null; return; }
  if (w.parts.every((p) => clips[p])) { wait = null; if (ctx) playClips(w.parts); }
  else if (!loadsLeft) { wait = null; device(w.text, w.lang); }
}
export const sentences = (text) => (text.match(/[^。！？.!?]+[。！？.!?]+/g) || [text]).map((x) => x.trim()).filter(Boolean);
function buffer(key) {
  if (!bufs.has(key)) {
    const bin = atob(clips[key]), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    bufs.set(key, new Promise((res, rej) => { try { ctx.decodeAudioData(u.buffer, res, rej); } catch (e) { rej(e); } }).catch(() => null));
  }
  return bufs.get(key);
}
function duck(on) {
  if (!ctx || !musicOn) return;
  musicGain.gain.cancelScheduledValues(ctx.currentTime);
  musicGain.gain.setTargetAtTime(on ? 0.16 : 0.5, ctx.currentTime, 0.12);
}
let saying = false;
// 有没有话正在念，或者等着念
export const talking = () => saying || !!wait || !!(window.speechSynthesis && window.speechSynthesis.speaking);
async function playClips(parts) {
  const my = ++vtok; saying = true; duck(true);
  for (const p of parts) {
    const b = await buffer(p);
    if (my !== vtok) return;
    if (!b) continue;
    await new Promise((res) => { const src = ctx.createBufferSource(); src.buffer = b; src.connect(voiceGain); src.onended = res; vsrc = src; src.start(); });
    if (my !== vtok) return;
    await new Promise((res) => setTimeout(res, 150));
    if (my !== vtok) return;
  }
  vsrc = null; saying = false; duck(false);
}
function device(text, lang) {
  try {
    const ss = window.speechSynthesis; if (!ss) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'zh' ? 'zh-CN' : 'en-US'; u.rate = lang === 'zh' ? 0.95 : 0.9; u.pitch = 1.15;
    ss.speak(u);
  } catch (e) { /* 没有朗读就不读 */ }
}
export function speak(text, lang) {
  hush();
  const parts = sentences(text), lack = parts.filter((p) => !clips[p]);
  if (!lack.length) { if (ctx) playClips(parts); return; }
  if (loadsLeft) { wait = { my: vtok, parts, text, lang }; return; }
  for (const p of lack) if (!missing.includes(p)) missing.push(p);
  device(text, lang);
}
export function hush() {
  vtok++; saying = false; wait = null;
  if (vsrc) { try { vsrc.stop(); } catch (e) { /* */ } vsrc = null; }
  duck(false);
  try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* */ }
}
