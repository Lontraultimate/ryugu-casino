// 館内用のドット絵。36×46マスのキャラを、部品ごとに塗ってから輪郭と影をつけて重ねる。
(() => {
const W = 36, H = 46, { byId } = Art, INK = '#2a1238';
const rgb = c => [1, 3, 5].map(i => parseInt(c.length === 4 ? c[(i + 1) / 2] + c[(i + 1) / 2] : c.slice(i, i + 2), 16)), hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return hex(a.map((v, i) => v + (b[i] - v) * t)); }, dk = (c, t = .25) => mix(c, INK, t), lt = (c, t = .35) => mix(c, '#ffffff', t);
// 差し替えた絵に合わせた色
const LOOK = {
  hoshi: { hair: '#5f52a8', tip: '#ee6f94', iris: '#b04a8c', iris2: '#ffc890', pal: ['#b52a34', '#ffffff', '#f2cc52'] }, samu: { hair: '#e5652c', tip: '#c04a24', iris: '#b08a30', iris2: '#f0d890', mo: 'open', pal: ['#2e2c34', '#ffffff', '#d0303a'] },
  gen: { hair: '#3a5a48', tip: '#26463e', iris: '#8a7c34', iris2: '#d8cc80', pal: ['#3f7048', '#9c9650', '#c9a24e'] }, puku: { hair: '#f0cc48', tip: '#e0b23c', iris: '#d0862a', iris2: '#ffd98a', mo: 'pout', pal: ['#ee7a2c', '#33344a', '#e8c25a'] },
  nagi: { hair: '#3a7cc4', tip: '#72aee6', iris: '#c98a1c', iris2: '#ffd97a', pal: ['#f4f4f8', '#f07a2c', '#33323e'] }, hachi: { hair: '#cf3b3b', tip: '#a82a3a', iris: '#a03028', iris2: '#e08a60', skin: '#f0c49c', pal: ['#2b3a66', '#1d2848', '#d9a83c'] },
  hayate: { hair: '#d4bb62', tip: '#e8d68e', iris: '#7f8040', iris2: '#c8cc80', pal: ['#2f8048', '#ffffff', '#d63030'] }, paru: { hair: '#ee8a9c', tip: '#f6cf6a', iris: '#c93a86', iris2: '#ffc0dc', pal: ['#f08ab4', '#ffffff', '#8a55b8'] },
  mio: { hair: '#cdc2ee', tip: '#a8b4e8', iris: '#7a4fc8', pal: ['#5e3c8c', '#e9defc', '#ecc65e'] }, akane: { hair: '#8e2a42', tip: '#c2405c', pal: ['#2b2530', '#e0a52e', '#f4cf62'] }, reiji: { hair: '#cfcfe2', tip: '#a3a4c4', pal: ['#2a2a36', '#c0182c', '#e8c25a'] }, ruri: { hair: '#1f7682', tip: '#3fa7ad' } };
const mem = {};
function person(ch, view = 'd', step = 0, alt = 0, blink = 0) { const k = [ch, view, step, alt ? 1 : 0, blink ? 1 : 0].join(); return mem[k] ||= draw(ch, view, step, alt, blink); }
function draw(ch, view, step, alt, blink) {
  const c = { ...byId[ch], ...LOOK[ch] }, [A, B, C] = alt ? c.alt : c.pal, side = view === 's', back = view === 'u', male = /^male/.test(c.eye), g = Array(W * H).fill(0); let t, oy = 0;
  const px = (x, y, k) => { x = Math.round(x); y = Math.round(y) + oy; if (x >= 0 && x < W && y >= 0 && y < H) t[y * W + x] = k; }, rc = (x, y, X, Y, k) => { for (let j = y; j <= Y; j++) for (let i = x; i <= X; i++) px(i, j, k); }, el = (cx, cy, rx, ry, k, f) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && (!f || f(x, y))) px(x, y, typeof k === 'function' ? k(x, y) : k); }, two = (x, y, k) => { px(x, y, k); px(35 - x, y, k); };
  const layer = (fn, shade = 1, line = 1) => { t = Array(W * H).fill(0); fn(); const at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? 0 : t[y * W + x]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = at(x, y); if (v) g[y * W + x] = shade && (!at(x + 1, y) || !at(x, y + 1) || !at(x + 1, y + 1)) ? dk(v, .24) : v; else if (line) { const n = at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1); if (n) g[y * W + x] = dk(n, .74); } } };
  const bob = step ? -1 : 0, hairC = (x, y) => y > 24 ? mix(c.hair, c.tip, Math.min(1, Math.floor((y - 24) / 4) * .34)) : [11, 15, 20, 24].includes(x) && y > 13 ? dk(c.hair, .16) : c.hair;
  const long = c.bk === 'long' || c.bk === 'wave', robe = c.wear === 'kimono', skirt = c.wear === 'dress' || c.wear === 'idol';
  const strand = (cx, y0, y1, w, bend) => { for (let y = y0; y <= y1; y++) { const q = (y - y0) / (y1 - y0), m = cx + bend * Math.sin(q * 3) + step * q * 1.4, h = w * (1 - (2 * q - .85) ** 2 * .75) + .4; for (let x = Math.ceil(m - h); x <= m + h; x++) px(x, y, mix(c.hair, c.tip, Math.min(1, Math.floor(q * 5) / 4))); } };
  const backHair = () => { const end = long ? 39 : c.bk === 'bob' ? 28 : 25, mid = side ? 14 : 17.5; for (let y = 13; y <= end; y++) { const w = (side ? 7.5 : 10.6) + (long ? Math.min(1.6, (y - 13) * .1) : 0) + (c.bk === 'wave' ? Math.round(Math.sin(y * .9)) : 0) - (y > end - 2 ? 1 : 0); for (let x = Math.ceil(mid - w); x <= mid + w; x++) if (y < end || (x + 1) % 4) px(x + (side && y > 28 ? -Math.abs(step) : 0), y, hairC(x, y)); } };
  oy = bob;
  if (!back) layer(backHair);
  if (c.tail) layer(() => side ? strand(6.5, 9, 33, 3, -2) : strand(back ? 6 : 29.5, 8, 34, 3.1, back ? -2 : 2));
  if (c.twin) { if (side) layer(() => strand(7, 10, 36, 3.2, -2)); else layer(() => { strand(5, 10, 36, 3.2, -2); strand(30, 10, 36, 3.2, 2); }); }
  // 足
  oy = 0; const pants = c.wear === 'happi' ? '#f3ead8' : c.wear === 'jacket' ? (ch === 'nagi' ? '#6b7690' : '#3a3038') : c.wear === 'vest' ? '#41324c' : dk(A, .3), shoe = skirt ? (c.wear === 'idol' ? '#ff5c8d' : '#5a48a8') : '#3a2230', legC = skirt ? c.skin : robe ? '#f3ead8' : pants;
  const leg = (x, up, w = 3) => { rc(x, 36, x + w, 42 - up, legC); rc(x, 43 - up, x + w + (side ? 1 : 0), 44 - up, shoe); };
  if (side) { if (step) { layer(() => leg(11, step > 0 ? 1 : 0)); layer(() => leg(19, step > 0 ? 0 : 1)); } else layer(() => leg(15, 0, 4)); } else { layer(() => leg(13, step > 0 ? 2 : 0)); layer(() => leg(19, step < 0 ? 2 : 0)); }
  // からだ
  oy = bob; const x0 = side ? 13 : 12, x1 = side ? 21 : 23, vee = (y0, y1, k) => { if (back) return; for (let y = y0; y <= y1; y++) { const w = (y1 - y) * .75 + .5; for (let x = 0; x < W; x++) if (side ? x > x1 - w && x <= x1 : Math.abs(x - 17.5) <= w) px(x, y, k); } };
  layer(() => {
    rc(x0, 27, x1, 37, A);
    if (robe) { rc(x0 - 1, 36, x1 + 1, 41, A); rc(x0, 33, x1, 35, C); if (!back) for (let i = 0; i < 6; i++) { px((side ? 17 : 14) + i, 27 + i, B); px((side ? 18 : 15) + i, 27 + i, B); if (!side) { px(21 - i, 27 + i, B); px(20 - i, 27 + i, B); } } rc(x0 - 1, 41, x1 + 1, 41, C); if (back) rc(15, 32, 20, 36, lt(C, .3)); }
    if (skirt) { rc(x0, 27, x1, 28, c.skin); for (let y = 33; y <= 40; y++) { const w = Math.round((y - 33) * .55); rc(x0 - w, y, x1 + w, y, y > 38 ? B : (y % 3 ? A : lt(A, .22))); } rc(x0, 33, x1, 33, C); if (c.wear === 'idol') { rc(x0, 29, x1, 29, '#ffffff'); if (!back) rc(side ? 20 : 17, 30, side ? 21 : 18, 31, C); } else if (!back) px(side ? 21 : 17, 28, C); }
    if (c.wear === 'suit') { vee(27, 33, B); if (!back) { rc(side ? 20 : 17, 34, side ? 20 : 17, 34, C); px(side ? 15 : 13, 30, C); px(side ? 15 : 14, 30, C); } rc(x0, 37, x1, 37, dk(A, .2)); }
    if (c.wear === 'vest') { vee(27, 32, B); rc(x0, 27, x0, 29, B); if (!side) rc(x1, 27, x1, 29, B); if (!back) { const m = side ? 20 : 17; rc(m - 1, 27, m + 2, 28, C); px(m, 28, dk(C, .3)); px(m, 34, C); px(m, 36, C); } rc(x0, 37, x1, 37, pants); }
    if (c.wear === 'happi') { vee(27, 34, '#f3ead8'); rc(x0, 35, x1, 35, C); if (back) { rc(16, 29, 19, 32, C); rc(17, 30, 18, 31, A); } }
    if (c.wear === 'jacket') { if (ch === 'akane') { vee(27, 36, B); vee(27, 30, c.skin); } else { rc(x0, 27, x1, 28, B); if (!back) rc(side ? 20 : 17, 27, side ? 20 : 18, 36, C); } rc(x0, 37, x1, 37, ch === 'akane' ? B : C); }
  });
  // うで
  const sl = c.wear === 'vest' ? B : skirt ? (c.wear === 'idol' ? '#ffffff' : c.skin) : A, cuff = c.wear === 'jacket' ? (ch === 'akane' ? B : C) : c.wear === 'suit' ? B : robe || c.wear === 'happi' ? C : dk(sl, .12);
  const arm = (x, s, w) => { for (let y = 28; y <= 34; y++) { const k = side ? Math.round((y - 28) / 6 * s * 3) : 0; rc(x + k, y + (side ? 0 : s), x + k + w, y + (side ? 0 : s), y > 32 ? cuff : c.wear === 'jacket' && ch !== 'akane' && y < 30 ? C : sl); } const k = side ? s * 3 : 0; rc(x + k + (w > 2 ? 1 : 0), 35 + (side ? 0 : s), x + k + 2, 36 + (side ? 0 : s), c.skin); };
  if (side) layer(() => arm(15, step, robe ? 3 : 2)); else { layer(() => arm(robe ? 7 : 8, step, robe ? 3 : 2)); layer(() => arm(robe ? 25 : 25, -step, robe ? 3 : 2)); }
  // 顔
  const ex = side ? 1 : 0;
  if (!back) layer(() => {
    el(side ? 18.5 : 17.5, 17.5, 8.8, 8.6, c.skin); const K = '#3a1836', I = dk(c.iris, .28), eye = (x, m) => { const o = i => m ? x + 2 - i : x + i; if (blink) return [0, 1, 2].forEach(i => px(o(i), 20, K)); [0, 1, 2].forEach(i => px(o(i), 17, K)); if (!male) px(o(-1), c.eye === 'sharp' ? 16 : 17, K); [[18, '#ffffff', I, K], [19, I, K, I], [20, c.iris2, c.iris, c.iris2]].forEach(([y, ...q]) => q.forEach((k, i) => px(o(i), y, k))); };
    if (side) { eye(22, 1); px(21, 22, '#ffa49c'); px(22, 22, '#ffa49c'); } else { eye(11, 0); eye(22, 0); if (!male) px(25, c.eye === 'sharp' ? 16 : 17, K); for (const x of [10, 11]) two(x, 22, male ? mix(c.skin, '#ff8a80', .35) : '#ffa49c'); }
    const m = side ? 24 : 17, R = '#a8304a'; ({ open: () => { rc(m - (side ? 0 : 1), 22, m + (side ? 1 : 2), 22, R); rc(m, 23, m + 1, 23, '#ff7d86'); }, fang: () => { rc(m - (side ? 0 : 2), 22, m + (side ? 1 : 3), 22, '#ffffff'); rc(m - (side ? 0 : 1), 23, m + (side ? 1 : 2), 23, R); }, smirk: () => { px(m, 23, R); px(m + 1, 23, R); px(m + 2, 22, R); }, pout: () => { px(m, 23, R); px(m + 1, 23, R); if (!side) { two(12, 15, '#7a5420'); two(13, 16, '#7a5420'); two(10, 21, '#ffa49c'); } }, cat: () => { px(m - 1, 22, R); px(m, 23, R); px(m + 1, 22, R); if (!side) px(m + 2, 23, R); } }[c.mo] || (() => { px(m, 23, R); px(m + 1, 23, R); if (!side) { px(m - 1, 22, R); px(m + 2, 22, R); } }))();
    if (ch === 'reiji' && !side) { px(24, 21, '#c0586a'); px(25, 22, '#c0586a'); }
    if (c.acc === 'turtle') { const G = '#7a5420'; const rim = x => { rc(x, 16, x + 4, 16, G); rc(x, 21, x + 4, 21, G); rc(x - 1, 17, x - 1, 20, G); rc(x + 5, 17, x + 5, 20, G); }; if (side) rim(21); else { rim(10); rim(21); rc(16, 18, 19, 18, G); } }
  }, 0);
  // 前髪
  const bang = x => { const u = x - 17.5 - (side ? 4 : 0); return { hime: 15 - (x % 5 === 0), swept: 11.8 + (u + 9) * .19 - (x % 4 === 0), side: 11.5 + Math.abs(u + 5) * .33 + (x % 3 === 0), puff: 14 + (x % 5 < 2), part: 10.5 + Math.abs(u) * .55 - (x % 4 === 0), spike: 12 + [0, 2, 3, 1][x % 4] }[c.bg]; };
  const cx = side ? 16.5 : 17.5, lock = c.locks || long || c.bk === 'bob' ? 2.6 : 1.4;
  layer(() => {
    if (back && (long || c.bk === 'bob')) backHair();
    el(cx, 14.5, 10.8, 9.8, (x, y) => { const s = Math.abs(x - cx + 1); return y === 8 + (x % 3 === 0) && s < 7 || y === 9 && s < 5 ? lt(c.hair, .5) : hairC(x, y); }, (x, y) => back || y <= bang(x) || (side ? x < 18 - (y > 21 && !long ? 2 : 0) : Math.abs(x - 17.5) > 10.6 - lock));
    if (c.locks && !back) for (let y = 20; y < 32; y++) { const w = y > 29 ? 0 : 1; if (side) rc(15, y, 16 + w, y, hairC(1, y)); else { rc(8, y, 8 + w, y, hairC(1, y)); rc(27 - w, y, 27, y, hairC(1, y)); } }
    if (c.bk === 'spiky' || c.bg === 'spike') { const n = c.bk === 'spiky' ? 9 : 5; for (let i = 0; i < n; i++) { const a = n === 9 ? 2.75 + i * .475 : 3.6 + i * .54, r = n === 9 ? 13.6 : 12.2; for (let q = .4; q <= 1; q += .06) { const w = (1 - q) * 2.4; el(cx + Math.cos(a) * (8 + (r - 8) * q), 14.5 + Math.sin(a) * (7.5 + (r - 8.2) * q), w + .3, w + .3, c.hair); } } }
    if (side && c.bk === 'short') rc(7, 20, 12, 24, hairC(1, 20));
  });
  acc();
  function acc() {
    const s2 = side ? -1 : 0, star = (x, y, k, r) => { rc(x - r, y, x + r, y, k); rc(x, y - r, x, y + r, k); if (r > 1) rc(x - 1, y - 1, x + 1, y + 1, k); px(x, y, lt(k, .6)); };
    ({
      dragon() { const O = '#f0b83c'; layer(() => { for (const m of side ? [0] : [0, 1]) { const q = (x, y, k = O) => px(m ? 35 - x : x + (side ? 3 : 0), y, k); [[11, 6], [12, 6], [10, 5], [11, 5], [12, 5], [9, 4], [10, 4], [11, 4], [9, 3], [10, 3], [12, 3], [8, 2], [9, 2], [12, 2], [13, 2], [8, 1], [7, 1], [13, 1], [7, 0]].forEach(p => q(...p, p[1] < 3 ? lt(O, .4) : O)); } }); if (!back) layer(() => { const f = m => { [[7, 18], [6, 17], [6, 18], [6, 19], [5, 17], [5, 18], [5, 19], [5, 20], [4, 16], [4, 17], [4, 18], [4, 19], [3, 16]].forEach(([x, y]) => px(m ? 35 - x : x + (side ? 9 : 0), y, x % 2 ? '#a8e0e8' : '#f0c860')); }; f(0); if (!side) f(1); }); layer(() => { const x = back ? 10 : side ? 14 : 26; el(x, 9, 2.8, 2.8, '#e0283c'); rc(x, 9, x, 9, '#ffd257'); px(x + 1, 8, '#ff7d86'); px(x, 13, '#f0c860'); px(x, 14, '#f0c860'); px(x, 12, '#f0c860'); }); },
      shark() { layer(() => { for (let y = 0; y < 8; y++) { const r = 22 - Math.round((7 - y) * .1), w = 2 + y * .95; for (let x = Math.ceil(r - w); x <= r - (y > 4 ? 1 : 0); x++) px(x + s2 * 3, y, x < r - w + 1.5 ? '#8fa2c4' : '#5c6e96'); } }); },
      jelly() { layer(() => { el(cx, 10, 12, 8.5, (x, y) => y < 5 ? '#f3e6ff' : '#d9bcff', (x, y) => y <= 11); for (let x = 5; x <= 30; x++) if (Math.abs(x - cx) < 12.4) { px(x, 12, '#ffc4e6'); if (x % 3) px(x, 13, '#ffc4e6'); } for (const [x, y] of [[13, 7], [18, 5], [22, 8]]) rc(x, y, x + 1, y + 1, '#ff9fd0'); }); layer(() => { for (const x of side ? [7, 10] : [6, 29]) for (let y = 14; y < 25; y++) px(x + Math.round(Math.sin(y * .8 + step)), y, '#ffc4e6'); }, 0, 0); },
      angler() { layer(() => { const f = back || side ? 1 : -1, p = a => [18 + f * (6 - 6 * Math.cos(a)), 5 - Math.sin(a) * 4]; for (let a = 0; a < 3.1; a += .1) px(...p(a), '#6a4650'); }); layer(() => { const x = back || side ? 30 : 6; el(x, 7.5, 2.4, 2.8, '#ffe27a'); rc(x, 7, x, 8, '#ffffff'); }); },
      octo() { layer(() => { for (let y = 10; y <= 12; y++) for (let x = 6; x <= 29; x++) if (Math.abs(x - cx) <= 10.6) px(x, y, '#fff6ec'); if (!back) { const x = side ? 23 : 17; rc(x, 10, x + 1, 12, '#e0283c'); } const k = back ? 17 : side ? 5 : 29; rc(k, 9, k + 2, 11, '#fff6ec'); px(k + 1, 13, '#fff6ec'); px(k + 2, 14, '#fff6ec'); px(k + 2, 13, '#fff6ec'); }); },
      goggles() { layer(() => { for (let x = 6; x <= 29; x++) if (Math.abs(x - cx) <= 10.7) rc(x, 9, x, 10, '#2c2440'); if (!back) for (const x of side ? [20] : [11, 19]) { rc(x, 7, x + 5, 11, '#ffb03a'); rc(x + 1, 8, x + 2, 8, '#fff0b8'); rc(x, 11, x + 5, 11, '#e87a2c'); } }); },
      jockey() { layer(() => { el(cx, 11, 11.4, 8.6, (x, y) => Math.abs(x - cx) < 2.6 ? '#f4c653' : Math.abs(x - cx + 6) < 1 ? '#4ba066' : '#2f8048', (x, y) => y <= 11); rc(17 + s2, 2, 18 + s2, 2, '#f4c653'); if (side) rc(17, 11, 30, 12, '#1d5a34'); else if (!back) rc(8, 12, 27, 12, '#1d5a34'); }); },
      idol() { layer(() => { rc(15 + s2, 4, 20 + s2, 5, '#ffd257'); for (const x of [15, 17, 18, 20]) px(x + s2, 3, '#ffd257'); px(17 + s2, 2, '#ffd257'); px(18 + s2, 2, '#ffd257'); px(17 + s2, 5, '#ff5c8d'); }); layer(() => { for (const x of side ? [8] : [7, 28]) { rc(x - 2, 9, x - 1, 12, '#ff3f78'); rc(x + 1, 9, x + 2, 12, '#ff3f78'); rc(x, 10, x, 11, '#ffffff'); } }); },
      crab() { for (const m of side ? [0] : [0, 1]) layer(() => { const q = (x, y, k = '#f2542f') => px(m ? 35 - x : x + (side ? 4 : 0), y, k); for (let y = 0; y < 6; y++) for (let x = 5; x < 12; x++) if (((x - 8) / 3.3) ** 2 + ((y - 2.8) / 3) ** 2 <= 1 && !(y < 3 && x > 7 && x < 10 && y < x - 5)) q(x, y, y < 2 ? '#ff8a5c' : '#f2542f'); q(9, 6); q(10, 6); }); },
      puffer() { layer(() => { for (let i = 0; i < 7; i++) { const a = 3.55 + i * .385; for (let r = 10; r < 13.6; r += .5) { px(cx + Math.cos(a) * r, 14.5 + Math.sin(a) * (r - .8), '#fff2c4'); if (r < 12) px(cx + Math.cos(a) * r + 1, 14.5 + Math.sin(a) * (r - .8), '#fff2c4'); } } }); if (!back) layer(() => { for (const m of side ? [0] : [0, 1]) [[7, 18], [6, 17], [6, 18], [6, 19], [5, 16], [5, 17], [5, 18], [5, 19], [5, 20], [4, 17], [4, 19], [3, 16], [3, 20]].forEach(([x, y]) => px(m ? 35 - x : x + (side ? 7 : 0), y, x % 2 ? '#ff9a3c' : '#ffc06a')); }); },
      star() { layer(() => star(back ? 9 : side ? 12 : 26, 8, '#f07a52', 2)); },
      turtle() { if (back) layer(() => rc(16, 21, 19, 22, '#a8803a')); },
    }[c.acc] || (() => {}))();
  }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), im = x.createImageData(W, H); g.forEach((k, i) => { if (k) { const [r, gg, b] = rgb(k); im.data.set([r, gg, b, 255], i * 4); } }); x.putImageData(im, 0, 0); return cv;
}
// ふつうの絵を、決めた色だけのドット絵にする。w,hはマス数、fnは元の大きさ(1マス=s)で描く関数
function bake(w, h, s, fn, pal) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true }); x.scale(1 / s, 1 / s); fn(x); const im = x.getImageData(0, 0, w, h), d = im.data, P = pal.map(rgb), seen = new Map();
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 110) { d[i + 3] = 0; continue; } d[i + 3] = 255; const k = d[i] << 16 | d[i + 1] << 8 | d[i + 2]; let q = seen.get(k); if (!q) { let best = 1e9; for (const p of P) { const a = p[0] - d[i], b = p[1] - d[i + 1], e = p[2] - d[i + 2], v = a * a * .9 + b * b * 1.4 + e * e; if (v < best) { best = v; q = p; } } seen.set(k, q); } d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; } x.putImageData(im, 0, 0); return cv;
}
globalThis.Pixel = { W, H, person, bake, mix, dk, lt };
})();
