// 高額当選の演出。1:大当たり 2:超大当たり(大物がはねる) 3:竜宮ジャックポット(竜が舞い、メダルがあふれる)
(() => {
const { $, h, fmt, img, calm } = App, { byId } = Art, R = (a, b) => a + Math.random() * (b - a), cl = v => Math.max(0, Math.min(1, v));
const tier = (n, x, had) => { const r = n / Math.max(1, had); let t = x >= 50 || (n >= 1e6 && r >= 1) ? 3 : x >= 10 || (n >= 1e5 && r >= .5) ? 2 : x >= 4.5 || (n >= 3e4 && r >= .25) ? 1 : 0; return n < 1000 ? Math.min(t, 1) : t; };
const pic = s => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(s); return i; }, FISH = pic(Icon.sym(0, 512)), DRAGON = pic(Icon.sym(5, 512));
const medal = (a, b, c) => { const e = document.createElement('canvas'); e.width = e.height = 64; const x = e.getContext('2d'), g = x.createLinearGradient(0, 0, 64, 64); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = '#7a4a10'; x.beginPath(); x.arc(32, 32, 31, 0, 7); x.fill(); x.fillStyle = g; x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fill(); x.strokeStyle = c; x.lineWidth = 4; x.beginPath(); x.arc(32, 32, 20, 0, 7); x.stroke(); x.beginPath(); x.moveTo(20, 36); x.quadraticCurveTo(26, 24, 32, 34); x.quadraticCurveTo(38, 44, 45, 29); x.stroke(); x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.ellipse(21, 18, 8, 4, -.7, 0, 7); x.fill(); return e; };
const MED = [medal('#ffe98a', '#e8a21c', '#b87710'), medal('#ffe98a', '#e8a21c', '#b87710'), medal('#fff', '#f3b9d0', '#e08bb0')];
const PLAN = { 1: { boom: 0, cnt: [.1, 1.3], end: 2.9 }, 2: { cut: [0, 1.25], boom: 1.25, cnt: [1.5, 3.6], end: 6 }, 3: { cut: [1.7, 3.1], boom: 3.1, cnt: [3.5, 7], end: 11 } };
const HEAD = { 1: '大当たり！', 2: '超大当たり！！', 3: '竜宮ジャックポット！！！' }, BR = { 3: ['竜宮', 'ジャックポット！'] };
let live = null;
function show({ t: tr, n, x = 0, ch = 'ruri' }) {
  live?.close(); const P = PLAN[tr], box = $('#bigwin'), cv = h('canvas'), cx = cv.getContext('2d'), pile = document.createElement('canvas'), px = pile.getContext('2d'), W = cv.width = pile.width = innerWidth, H = cv.height = pile.height = innerHeight, sz = Math.max(26, Math.min(W, H) * .075), cols = Math.ceil(W / (sz * .5)), ht = Array(cols).fill(0), top = H * [0, .08, .2, .4][tr];
  const h2 = h('h2', null, ...(BR[tr] || [HEAD[tr]]).flatMap((v, i) => i ? [h('br'), v] : [v])), num = h('p.num', null, '＋0'), sub = h('p.sub', null, x >= 1.5 ? `×${x >= 100 ? Math.round(x).toLocaleString('ja-JP') : +x.toFixed(1)}` : ''), cut = h('div.cut', null, h('div.ln'), img(ch, { mode: 'face' })), pre = h('p.pre', null, '海が、ざわめいている……'), hint = h('p.hint', null, 'タップでとじる'), txt = h('div.txt', null, h2, num, sub, hint);
  box.className = 't' + tr + (calm ? ' calm' : ''); box.replaceChildren(cv, txt, ...(tr > 1 ? [cut, h('b.cutt', null, tr === 3 ? 'これは…まさか！？' : 'きたーーっ！！')] : []), ...(tr > 2 ? [pre] : [])); box.hidden = false; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-label', `${HEAD[tr]} ${fmt(n)}パール`);
  const bgm = Snd.now(); if (tr > 1) Snd.bgm(''); let t0 = performance.now(), last = t0, coins = [], done, st = {}, raf; const fin = new Promise(r => { done = r; }), once = (k, f) => { if (!st[k]) { st[k] = 1; f(); } };
  const close = () => { if (live !== me) return; live = null; cancelAnimationFrame(raf); clearInterval(tm); box.hidden = true; box.className = ''; box.replaceChildren(); if (tr > 1 && !Snd.now()) Snd.bgm(bgm); done(); }, me = live = { close };
  box.onclick = () => { const t = (performance.now() - t0) / 1000; if (t < .35) return; if (t < P.cnt[1]) t0 = performance.now() - P.cnt[1] * 1000; else close(); };
  const spawn = (a, b, vx, vy) => { if (!calm && coins.length < 260) coins.push({ x: a, y: b, vx, vy, a: R(0, 7), s: R(.75, 1.2), k: R(0, 3) | 0 }); };
  const beat = t => { // 画面が止まっていても進む部分
    box.classList.toggle('cutin', !!P.cut && t >= P.cut[0] && t < P.cut[1]); box.classList.toggle('dark', tr === 3 && t < P.boom); box.classList.toggle('on', t >= P.boom); box.classList.toggle('last', t >= P.cnt[1]);
    if (tr === 3 && t < P.boom) { once('h1', () => Snd.se('heart')); if (t > .8) once('h2', () => Snd.se('heart')); } if (P.cut && t >= P.cut[0]) once('cut', () => Snd.se('cutin')); if (t >= P.boom) once('boom', () => { Snd.se(tr === 1 ? 'big' : 'boom'); if (tr > 1) { Snd.bgm('star'); Snd.se('fan'); } }); if (tr > 1 && t >= P.cnt[0]) once('roll', () => Snd.se('roll')); if (t >= P.cnt[1]) once('end', () => { Snd.se(tr === 3 ? 'jack' : 'win'); }); if (t >= P.boom && t < P.end - .8 && Math.floor(t * 4) !== st.c) { st.c = Math.floor(t * 4); Snd.se('coins'); }
    const p = cl((t - P.cnt[0]) / (P.cnt[1] - P.cnt[0])); num.textContent = '＋' + fmt(p >= 1 ? n : n * p ** 2.2); if (t > P.end) close();
  };
  const tm = setInterval(() => beat((performance.now() - t0) / 1000), 60);
  (function f(now) {
    const dt = Math.min(.04, Math.max(0, (now - last) / 1000)), t = (now - t0) / 1000, b = t - P.boom; last = now; cx.clearRect(0, 0, W, H);
    if (b >= 0) {
      cx.save(); cx.translate(W / 2, H * .42); cx.rotate(calm ? 0 : t * .25); const nR = 16, L = Math.hypot(W, H); for (let i = 0; i < nR; i++) { cx.fillStyle = tr === 3 ? `hsla(${i * 360 / nR + (calm ? 0 : t * 60)},95%,66%,.42)` : i % 2 ? 'rgba(246,196,83,.5)' : 'rgba(217,43,63,.34)'; cx.beginPath(); cx.moveTo(0, 0); cx.arc(0, 0, L, i * 6.2832 / nR, (i + .55) * 6.2832 / nR); cx.fill(); } cx.restore();
      const S = Math.min(W, H) * (tr === 3 ? .5 : .62);
      if (tr === 2 && b < 2.3 && !calm) { const q = b / 2.1, X = W * (-.15 + 1.3 * q), Y = H * (1.05 - Math.sin(Math.min(1, q) * 3.14) * .85); cx.save(); cx.translate(X, Y); cx.scale(-1, 1); cx.rotate((.5 - q) * -1.5 + Math.PI * 0); if (FISH.complete) cx.drawImage(FISH, -S / 2, -S / 2, S, S); cx.restore(); for (let i = 0; i < 3; i++) spawn(X + R(-S / 3, S / 3), Y, R(-160, 160), R(-420, 60)); }
      if (tr === 3 && !calm) { const at = u => [W * .5 + Math.cos(u * 1.25 - 1.9) * W * .56, H * .42 + Math.sin(u * 2.1 - .6) * H * .3], hd = b * 1.05; for (let i = 26; i >= 0; i--) { const u = hd - i * .075, [X, Y] = at(u), r = S * .17 * (1 - i / 34); cx.fillStyle = '#0c4a57'; cx.beginPath(); cx.arc(X, Y, r + 4, 0, 7); cx.fill(); cx.fillStyle = i % 2 ? '#1fa39a' : '#28bdb0'; cx.beginPath(); cx.arc(X, Y, r, 0, 7); cx.fill(); cx.fillStyle = '#ffe27a'; cx.beginPath(); cx.arc(X, Y + r * .42, r * .5, 0, 7); cx.fill(); if (i % 3 === 0) { cx.fillStyle = '#ff8a5c'; cx.beginPath(); cx.moveTo(X - r * .5, Y - r * .7); cx.lineTo(X, Y - r * 1.6); cx.lineTo(X + r * .5, Y - r * .7); cx.fill(); } } const [X, Y] = at(hd); if (DRAGON.complete) cx.drawImage(DRAGON, X - S / 2, Y - S / 2, S, S); if (b < 7) spawn(X, Y, R(-200, 200), R(-260, 80)); }
      const q = b < P.end - P.boom - 1.2; if (q) { const m = [0, .5, .9, 1.7][tr]; if (Math.random() < m) spawn(R(0, W), -sz, R(-30, 30), R(80, 260)); if (Math.random() < m) { spawn(-sz, H * .8, R(240, 620) * W / 700, R(-900, -520)); spawn(W + sz, H * .8, R(-620, -240) * W / 700, R(-900, -520)); } if (tr === 3) for (let i = 0; i < 2; i++) spawn(R(0, W), -sz, 0, R(200, 460)); }
    }
    for (let i = coins.length; i--;) { const c = coins[i]; c.vy += 1050 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.a += dt * 8; const r = sz * c.s / 2, k = Math.floor(c.x / W * cols), g = H - (ht[k] || 0); if (c.vy > 0 && c.y > g - r * .3) { if (k >= 0 && k < cols) { px.save(); px.translate(c.x, Math.min(H, c.y)); px.rotate(R(-.6, .6)); px.scale(1, R(.4, .8)); px.drawImage(MED[c.k], -r, -r, r * 2, r * 2); px.restore(); for (let j = -1; j < 2; j++) if (ht[k + j] !== undefined && ht[k + j] < top) ht[k + j] += sz * (j ? .05 : .11); } coins.splice(i, 1); continue; } }
    cx.drawImage(pile, 0, 0); for (const c of coins) { const r = sz * c.s / 2, w = Math.abs(Math.cos(c.a)) * .85 + .15; cx.drawImage(MED[c.k], c.x - r * w, c.y - r, r * 2 * w, r * 2); }
    if (b >= 0 && b < .45) { cx.fillStyle = `rgba(255,255,255,${(calm ? .25 : .7) * (1 - b / .45)})`; cx.fillRect(0, 0, W, H); }
    if (live === me) raf = requestAnimationFrame(f);
  })(t0); beat(0); return fin;
}
// ほかの人の大当たりを知らせる帯
function banner(nm, g, n, tr) { const e = h('div.ban' + (tr === 3 ? '.j' : ''), { role: 'status' }, h('span', { html: Icon.ui('rk', 26) }), h('span', null, h('b', null, nm), ` さんが${g}で${tr === 3 ? 'ジャックポット' : '超大当たり'}！ `, h('b', null, '＋' + fmt(n)))); document.body.append(e); Snd.se('win'); setTimeout(() => e.remove(), 6000); }
globalThis.Fx = { tier, show, banner, get on() { return !!live; }, close: () => live?.close() };
})();
