// 音はすべてその場で合成する。BGM・効果音・キャラクターの声。
(() => {
let AC, master, bgmG, seG, noise, cur = '', step = 0, nextT = 0, timer;
const cfg = { bgm: .5, se: .7, voice: 1 };
const mf = m => 440 * 2 ** ((m - 69) / 12);
function init() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const comp = AC.createDynamicsCompressor(); master = AC.createGain(); master.gain.value = .8; master.connect(comp).connect(AC.destination);
  bgmG = AC.createGain(); seG = AC.createGain(); bgmG.connect(master); seG.connect(master); vol();
  noise = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  timer = setInterval(sched, 60);
}
function vol() { if (AC) { bgmG.gain.value = cfg.bgm * .45; seG.gain.value = cfg.se * .8; } }
function tone(f, t, len, { type = 'triangle', v = .2, to = seG, a = .005, f2, cut } = {}) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  if (cut) { const q = AC.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; o.connect(q).connect(g); } else o.connect(g); g.connect(to); o.start(t); o.stop(t + len + .02);
}
function hiss(t, len, { v = .2, f = 6000, type = 'highpass', to = seG, q = 1 } = {}) {
  const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(to); s.start(t, Math.random()); s.stop(t + len);
}
// ---- BGM: 和音4つ × 旋律（16分で64こま、0は休み） ----
const _ = 0;
const SONG = {
  lobby: { bpm: 92, sw: .16, ch: [[53, 57, 60, 64], [50, 53, 57, 60], [55, 58, 62, 65], [48, 52, 58, 62]], mel: [72,_,_,76,_,_,77,_,76,_,72,_,69,_,_,_, 74,_,_,77,_,_,81,_,79,_,77,_,74,_,_,_, 70,_,74,_,77,_,_,79,_,_,77,_,74,_,70,_, 76,_,_,74,_,_,72,_,70,_,67,_,_,_,_,_], drum: 'lounge', lead: 'bell' },
  table: { bpm: 112, sw: .2, ch: [[57, 60, 64, 67], [50, 54, 57, 60], [55, 59, 62, 66], [52, 56, 59, 62]], mel: [76,_,_,_,79,_,76,_,74,_,72,_,_,_,69,_, 78,_,_,76,_,_,74,_,_,_,72,_,69,_,_,_, 74,_,78,_,81,_,_,78,_,_,74,_,71,_,_,_, 80,_,_,78,_,_,76,_,74,_,71,_,68,_,_,_], drum: 'lounge', lead: 'ep' },
  wa: { bpm: 100, sw: 0, ch: [[50, 57, 62], [50, 57, 62], [55, 58, 62], [45, 57, 61]], mel: [74,_,75,_,79,_,_,81,_,_,79,_,75,_,74,_, 70,_,_,69,_,_,67,_,69,_,_,_,_,_,69,70, 74,_,_,75,74,_,70,_,69,_,67,_,63,_,62,_, 69,_,70,_,69,_,_,_,74,_,_,_,_,_,_,_], drum: 'taiko', lead: 'koto' },
  race: { bpm: 156, sw: 0, ch: [[52, 59, 64, 67], [48, 55, 60, 64], [50, 57, 62, 66], [47, 54, 59, 63]], mel: [76,_,76,79,_,79,83,_,81,_,79,_,78,_,76,_, 72,_,76,_,79,_,_,_,84,_,83,_,79,_,76,_, 74,_,78,_,81,_,81,_,86,_,85,_,81,_,78,_, 83,_,_,83,_,_,83,_,81,_,79,_,78,_,75,_], drum: 'drive', lead: 'brass' },
  mind: { bpm: 84, sw: 0, ch: [[45, 52, 57, 60], [45, 51, 57, 60], [41, 48, 56, 60], [40, 47, 56, 59]], mel: [_,_,76,_,_,_,75,_,_,_,72,_,_,_,_,_, _,_,75,_,_,_,72,_,_,_,69,_,_,_,_,_, _,_,72,_,_,_,71,_,_,_,68,_,_,_,72,_, 71,_,_,_,_,_,68,_,_,_,64,_,_,_,_,_], drum: 'clock', lead: 'bell' },
  star: { bpm: 128, sw: 0, ch: [[53, 60, 65, 69], [55, 62, 67, 71], [52, 59, 64, 67], [57, 64, 69, 72]], mel: [81,_,84,_,88,_,84,_,86,_,84,_,81,_,79,_, 83,_,86,_,91,_,86,_,88,_,86,_,83,_,79,_, 79,_,83,_,88,_,83,_,86,_,83,_,79,_,76,_, 81,_,84,_,88,_,91,_,93,_,_,_,_,_,_,_], drum: 'drive', lead: 'bell' },
};
function lead(kind, f, t) {
  const to = bgmG;
  if (kind === 'bell') { tone(f, t, .9, { type: 'sine', v: .16, to }); tone(f * 3.01, t, .25, { type: 'sine', v: .035, to }); }
  if (kind === 'ep') { tone(f, t, .6, { type: 'triangle', v: .16, to }); tone(f * 2, t, .3, { type: 'sine', v: .05, to }); }
  if (kind === 'koto') { tone(f, t, .7, { type: 'sawtooth', v: .13, to, cut: 2600, a: .002 }); tone(f * 2, t, .2, { v: .05, to }); }
  if (kind === 'brass') { tone(f, t, .22, { type: 'sawtooth', v: .1, to, cut: 2200, a: .015 }); tone(f * 1.005, t, .22, { type: 'square', v: .04, to, cut: 1800 }); }
}
function sched() {
  if (!AC || !cur || cfg.bgm <= 0) return; const s = SONG[cur], len = 60 / s.bpm / 4;
  if (nextT < AC.currentTime) nextT = AC.currentTime + .05;
  while (nextT < AC.currentTime + .2) {
    const i = step % 64, b = i % 16, ch = s.ch[i >> 4], t = nextT + (i % 2 ? len * s.sw : 0), to = bgmG;
    if (s.mel[i] && (step % 256 < 192 || cur === 'race')) lead(s.lead, mf(s.mel[i]), t);
    if (b === 0 || (b === 10 && s.drum !== 'clock')) ch.forEach(n => tone(mf(n + 12), t, len * 7, { type: 'triangle', v: .045, to, a: .02, cut: 1800 }));
    if (s.drum === 'drive' ? b % 2 === 0 : [0, 6, 8, 14].includes(b)) tone(mf(ch[0] - 12 + (b === 14 || b === 6 ? 7 : 0)), t, len * 2.4, { type: 'sawtooth', v: .15, to, cut: 500 });
    if (s.drum === 'lounge') { if (b % 4 === 2 || b % 4 === 0) hiss(t, .05, { v: .045, to }); if (b === 4 || b === 12) hiss(t, .14, { v: .06, f: 2200, type: 'bandpass', to }); if (b === 0 || b === 8) tone(110, t, .16, { type: 'sine', v: .26, f2: 45, to }); }
    if (s.drum === 'drive') { if (b % 4 === 0) tone(140, t, .14, { type: 'sine', v: .36, f2: 45, to }); if (b === 4 || b === 12) hiss(t, .13, { v: .13, f: 1800, type: 'bandpass', to }); if (b % 2) hiss(t, .03, { v: .05, to }); }
    if (s.drum === 'taiko' && [0, 3, 6, 8, 12, 14].includes(b)) tone(b % 8 ? 130 : 95, t, .3, { type: 'sine', v: b % 8 ? .2 : .4, f2: 50, to });
    if (s.drum === 'clock' && b % 4 === 0) { hiss(t, .03, { v: .07, f: b % 8 ? 3000 : 4200, type: 'bandpass', q: 6, to }); if (b === 0) tone(55, t, .7, { type: 'sine', v: .4, f2: 40, to }); }
    nextT += len; step++;
  }
}
function bgm(name) { if (cur !== name) { cur = name; step = 0; if (AC) nextT = AC.currentTime + .15; } }
// ---- 効果音 ----
const arp = (ns, gap, o) => { const t = AC.currentTime; ns.forEach((n, i) => tone(mf(n), t + i * gap, o.len || .25, o)); };
const SE = {
  tap: () => tone(900, AC.currentTime, .05, { type: 'sine', v: .12, f2: 1300 }), chip: () => { const t = AC.currentTime; [0, .04].forEach(d => { tone(3200, t + d, .07, { type: 'sine', v: .13 }); hiss(t + d, .03, { v: .09 }); }); },
  card: () => hiss(AC.currentTime, .09, { v: .28, f: 2600, type: 'bandpass' }), dice: () => { for (let i = 0; i < 7; i++) { const t = AC.currentTime + i * .07 + Math.random() * .04; hiss(t, .035, { v: .3, f: 1500 + Math.random() * 2000, type: 'bandpass', q: 5 }); tone(700 + Math.random() * 500, t, .04, { v: .08 }); } },
  cup: () => { tone(170, AC.currentTime, .2, { type: 'sine', v: .5, f2: 60 }); hiss(AC.currentTime, .1, { v: .3, f: 700, type: 'lowpass' }); }, reel: () => tone(420, AC.currentTime, .06, { type: 'square', v: .07, cut: 2000 }), stop: () => { tone(220, AC.currentTime, .1, { type: 'square', v: .12, f2: 140, cut: 1500 }); },
  tick: () => hiss(AC.currentTime, .025, { v: .22, f: 3800, type: 'bandpass', q: 8 }), win: () => arp([72, 76, 79, 84], .08, { v: .18, len: .35 }), lose: () => arp([60, 56, 53], .14, { type: 'triangle', v: .13, len: .3 }), push: () => arp([67, 67], .12, { v: .12 }),
  big: () => { arp([72, 76, 79, 84, 88, 91, 96, 91, 96, 100], .09, { v: .2, len: .5 }); arp([48, 55, 60, 64], .2, { type: 'sawtooth', v: .09, len: .7, cut: 1500 }); for (let i = 0; i < 24; i++) tone(2400 + Math.random() * 2200, AC.currentTime + .5 + i * .05, .09, { type: 'sine', v: .07 }); },
  fan: () => { const t = AC.currentTime; [[67, 0], [67, .16], [67, .24], [72, .34], [67, .56], [72, .68], [76, .8]].forEach(([n, d]) => tone(mf(n), t + d, .22, { type: 'sawtooth', v: .14, cut: 2600 })); }, gun: () => { hiss(AC.currentTime, .3, { v: .5, f: 900, type: 'lowpass' }); tone(1500, AC.currentTime, .3, { type: 'square', v: .08 }); },
  hoof: () => { for (const d of [0, .09, .18]) tone(120, AC.currentTime + d, .06, { type: 'sine', v: .22, f2: 60 }); }, engine: () => { tone(90 + Math.random() * 30, AC.currentTime, .22, { type: 'sawtooth', v: .1, f2: 130, cut: 700 }); hiss(AC.currentTime, .2, { v: .06, f: 900, type: 'bandpass' }); },
  charge: () => { tone(120, AC.currentTime, 1.5, { type: 'sawtooth', v: .1, f2: 960, cut: 2400 }); hiss(AC.currentTime, 1.4, { v: .04, f: 3000 }); }, open: () => { arp([84, 88, 91, 96, 100], .05, { type: 'sine', v: .16, len: .8 }); hiss(AC.currentTime, .6, { v: .14, f: 5000 }); }, heart: () => { const t = AC.currentTime; [0, .22].forEach(d => tone(65, t + d, .16, { type: 'sine', v: .6, f2: 40 })); }, cutin: () => { hiss(AC.currentTime, .5, { v: .4, f: 1800, type: 'bandpass' }); tone(200, AC.currentTime, .5, { type: 'sawtooth', v: .16, f2: 1400, cut: 3000 }); arp([84, 88, 84, 88, 84, 88, 91], .1, { type: 'square', v: .06, len: .12 }); },
  boom: () => { tone(120, AC.currentTime, .9, { type: 'sine', v: .7, f2: 30 }); hiss(AC.currentTime, .9, { v: .45, f: 700, type: 'lowpass' }); hiss(AC.currentTime, 1.4, { v: .18, f: 6000 }); }, coins: () => { for (let i = 0; i < 5; i++) { const t = AC.currentTime + i * .05 + Math.random() * .03; tone(2600 + Math.random() * 2400, t, .1, { type: 'sine', v: .05 }); hiss(t, .03, { v: .05, f: 7000 }); } },
  roll: () => { for (let i = 0; i < 34; i++) hiss(AC.currentTime + i * .06, .05, { v: .05 + i * .004, f: 1400, type: 'bandpass' }); }, jack: () => { const t = AC.currentTime; [[60, 0], [64, .14], [67, .28], [72, .42], [72, .7], [71, .84], [72, .98], [76, 1.26], [79, 1.6], [84, 1.95]].forEach(([n, d]) => { tone(mf(n), t + d, n > 80 ? 1.6 : .3, { type: 'sawtooth', v: .15, cut: 3000 }); tone(mf(n + 7), t + d, n > 80 ? 1.6 : .3, { type: 'sawtooth', v: .07, cut: 2600 }); }); [48, 55, 60, 64, 67].forEach(n => tone(mf(n), t + 1.95, 1.8, { v: .1 })); hiss(t + 1.95, 1.6, { v: .2, f: 5000 }); },
  bubble: () => tone(300 + Math.random() * 300, AC.currentTime, .1, { type: 'sine', v: .08, f2: 1100 }),
};
function se(n) { if (AC && cfg.se > 0 && SE[n]) try { SE[n](); } catch {} }
// ---- 声: 日本語の読み上げが使えればキャラごとに高さを変えて使う。なければ合成の「ピコピコ語」 ----
let ja = []; const loadV = () => { try { ja = speechSynthesis.getVoices().filter(v => /^ja/i.test(v.lang)); } catch {} };
try { loadV(); speechSynthesis.addEventListener('voiceschanged', loadV); } catch {}
let babbleEnd = 0;
function babble(text, [pitch, rate]) {
  if (!AC) return; const n = Math.min(26, text.replace(/[、。！？…\s]/g, '').length), len = .075 / rate; let t = Math.max(AC.currentTime + .02, Math.min(babbleEnd, AC.currentTime + .1));
  const F = [[800, 1300], [320, 2300], [350, 1300], [500, 1900], [500, 900]];
  for (let i = 0; i < n; i++, t += len) {
    const c = text.charCodeAt(i), [f1, f2] = F[c % 5], f = 165 * pitch ** .9 * (1 + ((c * 7) % 9 - 4) * .025) * (i > n - 3 ? 1.08 : 1);
    for (const [q, v] of [[f1, .5], [f2, .3]]) { const o = AC.createOscillator(), b = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = f; b.type = 'bandpass'; b.frequency.value = q * (.85 + pitch * .15); b.Q.value = 5; g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.linearRampToValueAtTime(.001, t + len * .92); o.connect(b).connect(g).connect(seG); o.start(t); o.stop(t + len); }
  }
  babbleEnd = t;
}
function voice(c, text) { // cfg.voice 0:なし 1:読み上げ 2:ピコピコ語
  if (!cfg.voice || !c) return;
  if (cfg.voice === 1 && ja.length) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/[…]+/g, '、')); u.lang = 'ja-JP'; u.voice = ja[(c.id.charCodeAt(0) + c.id.length) % ja.length]; u.pitch = Math.max(.1, Math.min(2, c.v[0])); u.rate = c.v[1]; u.volume = Math.min(1, cfg.se * 1.3); speechSynthesis.speak(u); return; } catch {} }
  babble(text, c.v);
}
document.addEventListener('visibilitychange', () => { if (AC) document.hidden ? AC.suspend() : AC.resume(); });
globalThis.Snd = { init, bgm, now: () => cur, se, voice, cfg, vol, SONG };
})();
