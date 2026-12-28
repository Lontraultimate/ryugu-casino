// 賭けの計算だけを集めたファイル。画面に依存しないので、還元率を自動で検証できる。
(() => {
const R = n => Math.floor(Math.random() * n);
const shuffle = a => { for (let i = a.length; i-- > 1;) { const j = R(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const deck = () => shuffle(Array.from({ length: 52 }, (_, i) => ({ s: i >> 2 & 3 ^ 0, r: 0, i }))).map(c => ({ s: Math.floor(c.i / 13), r: c.i % 13 + 1 })); // r:1〜13 s:0♠1♥2♦3♣
// ---- スロット: 5リール3段5ライン。0鯛 1貝 2蟹 3亀 4真珠 5龍(なんでも) 6玉手箱(3つでフリー) ----
const SLOT_W = [30, 26, 20, 13, 8, 4, 3], LINES = [[1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2]];
const SLOT_PAY = [[3, 9, 34], [4, 13, 50], [7, 25, 100], [13, 50, 260], [26, 130, 700], [60, 400, 3000]]; // 1ラインの賭けに対する倍率（3・4・5個）
const SW = SLOT_W.reduce((a, b) => a + b);
const sym = () => { let k = R(SW); return SLOT_W.findIndex(w => (k -= w) < 0); };
function slot() {
  const g = Array.from({ length: 5 }, () => [sym(), sym(), sym()]), hit = []; let x = 0;
  LINES.forEach((l, li) => { const c = l.map((r, i) => g[i][r]), base = c.find(s => s !== 5) ?? 5; if (base === 6) return; let n = 0; while (n < 5 && (c[n] === base || c[n] === 5)) n++; if (n >= 3) { const p = SLOT_PAY[base][n - 3] / 5; x += p; hit.push({ li, n, base, p }); } });
  return { g, hit, x: Math.round(x * 100) / 100, box: g.flat().filter(s => s === 6).length };
}
// ---- ポーカー役 ----
const PAY = [['ロイヤル', 250], ['ストレートフラッシュ', 50], ['フォーカード', 25], ['フルハウス', 9], ['フラッシュ', 6], ['ストレート', 4], ['スリーカード', 3], ['ツーペア', 2], ['Jのペア以上', 1]];
function poker(h) {
  const c = {}; h.forEach(x => c[x.r] = (c[x.r] || 0) + 1); const v = Object.values(c).sort((a, b) => b - a), rs = h.map(x => x.r).sort((a, b) => a - b), fl = h.every(x => x.s === h[0].s), broad = rs.join() === '1,10,11,12,13', st = v.length === 5 && (rs[4] - rs[0] === 4 || broad);
  if (fl && broad) return 0; if (fl && st) return 1; if (v[0] === 4) return 2; if (v[0] === 3 && v[1] === 2) return 3; if (fl) return 4; if (st) return 5; if (v[0] === 3) return 6; if (v[0] === 2 && v[1] === 2) return 7;
  return Object.entries(c).some(([r, n]) => n === 2 && (r === '1' || +r > 10)) ? 8 : -1;
}
// ---- ブラックジャック・バカラ ----
function bj(h) { let t = h.reduce((a, c) => a + Math.min(10, c.r), 0); const soft = h.some(c => c.r === 1) && t <= 11; if (soft) t += 10; return { t, soft }; }
const bac = h => h.reduce((a, c) => a + (c.r > 9 ? 0 : c.r), 0) % 10;
function baccarat() {
  const d = deck(), p = [d.pop(), d.pop()], b = [d.pop(), d.pop()];
  if (bac(p) < 8 && bac(b) < 8) { let t = null; if (bac(p) <= 5) { t = d.pop(); p.push(t); } const v = t ? (t.r > 9 ? 0 : t.r) : -1, k = bac(b); if (t ? k <= 2 || (k === 3 && v !== 8) || (k === 4 && v >= 2 && v <= 7) || (k === 5 && v >= 4 && v <= 7) || (k === 6 && (v === 6 || v === 7)) : k <= 5) b.push(d.pop()); }
  const P = bac(p), B = bac(b); return { p, b, P, B, w: P > B ? 'p' : B > P ? 'b' : 't' };
}
const BAC_PAY = { p: 2, b: 1.95, t: 9 };
// ---- ルーレット ----
const RED = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36], WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const rouPay = (k, n) => k[0] === 'n' ? (+k.slice(1) === n ? 36 : 0) : n === 0 ? 0 : { red: RED.includes(n) ? 2 : 0, black: RED.includes(n) ? 0 : 2, odd: n % 2 ? 2 : 0, even: n % 2 ? 0 : 2, low: n < 19 ? 2 : 0, high: n > 18 ? 2 : 0, d1: n < 13 ? 3 : 0, d2: n > 12 && n < 25 ? 3 : 0, d3: n > 24 ? 3 : 0 }[k];
// ---- ハイ&ロー ----
const hiloX = (r, hi) => { const p = (hi ? 14 - r : r) / 13; return p >= 1 ? 0 : Math.floor(97 / p) / 100; };
// ---- チンチロ ----
const NAMES = { p: 'ピンゾロ', a: 'アラシ', s: 'シゴロ', n: '目なし', h: 'ヒフミ' };
function chinJudge(d) { const s = [...d].sort().join(''); if (s === '111') return { k: 'p', v: 900, x: 5 }; if (s[0] === s[2]) return { k: 'a', v: 800 + +s[0], x: 3 }; if (s === '456') return { k: 's', v: 700, x: 2 }; if (s === '123') return { k: 'h', v: -100, x: 2 }; if (s[0] === s[1]) return { k: 'm', v: +s[2], x: 1 }; if (s[1] === s[2]) return { k: 'm', v: +s[0], x: 1 }; return { k: 'n', v: 0, x: 1 }; }
const chinName = j => j.k === 'm' ? j.v + 'の目' : NAMES[j.k];
const chinRoll = () => { const t = []; for (let i = 0; i < 3; i++) { const d = [R(6) + 1, R(6) + 1, R(6) + 1]; t.push(d); if (chinJudge(d).k !== 'n') break; } return t; };
// 勝てば正の倍率、負ければ負の倍率。ヒフミは出した側が倍払い。
function chinResult(me, op) { if (me.v === op.v) return 0; if (me.v > op.v) return op.k === 'h' ? Math.max(2, me.x) : me.k === 'n' ? 1 : me.x; return -(me.k === 'h' ? Math.max(2, op.x) : op.x); }
const TERA = .95; // 勝ち分から引くテラ銭
// ---- レース: 強さの比で着順が決まる。オッズは本当の確率から計算 ----
function order(w) { const left = w.map((_, i) => i), out = []; while (left.length) { let k = Math.random() * left.reduce((a, i) => a + w[i], 0), j = 0; while (j < left.length - 1 && (k -= w[left[j]]) >= 0) j++; out.push(left.splice(j, 1)[0]); } return out; }
const pSeq = (w, seq) => { let s = w.reduce((a, b) => a + b), p = 1; for (const i of seq) { p *= w[i] / s; s -= w[i]; } return p; };
function raceP(w, kind, sel) {
  const n = w.map((_, i) => i);
  if (kind === 'win') return pSeq(w, sel); if (kind === 'quin') return pSeq(w, sel) + pSeq(w, [sel[1], sel[0]]);
  if (kind === 'place') { let p = 0; for (const a of n) for (const b of n) if (a !== b) { if (a === sel[0]) { p += pSeq(w, [a, b]); continue; } if (b === sel[0]) { p += pSeq(w, [a, b]); continue; } p += pSeq(w, [a, b, sel[0]]); } return p; }
  return pSeq(w, sel); // 連単
}
const RATE = .93, raceX = (w, kind, sel) => Math.max(1.05, Math.min(9999, Math.floor(RATE / raceP(w, kind, sel) * 10) / 10));
const raceHit = (kind, sel, o) => kind === 'place' ? o.slice(0, 3).includes(sel[0]) : kind === 'quin' ? sel.includes(o[0]) && sel.includes(o[1]) : sel.every((s, i) => o[i] === s);
// ---- おでこポーカー: 相手には自分の札が見えている ----
const ODEKO = [ // うその表情の割合, 降りやすさ, 勝ったときの上乗せ（読みやすい相手ほど安い）
  { id: 'puku', lie: .1, fold: .5, pay: .6 }, { id: 'akane', lie: .3, fold: .15, pay: .7 }, { id: 'reiji', lie: .45, fold: .35, pay: .75 }];
function odekoFace(o, mine) { const good = mine >= 8, lie = Math.random() < o.lie; return (good !== lie) ? 'bad' : 'good'; } // bad: 困った顔（自分の札が強いはず）
const odekoFold = (o, mine) => mine >= 11 && Math.random() < o.fold;
// ---- 影札: 0鮫 > 1蛸 > 2蟹 > 0鮫 ----
const beats = (a, b) => a === b ? 0 : (b - a + 3) % 3 === 1 ? 1 : -1;
const KAGE_PAY = w => w >= 5 ? 12 : w === 4 ? 3 : 0;
// ---- ガチャ ----
const GACHA = { 3: 4, 2: 20, 1: 76 }, PITY = 60;
globalThis.Odds = { R, shuffle, deck, slot, SLOT_PAY, LINES, poker, PAY, bj, bac, baccarat, BAC_PAY, RED, WHEEL, rouPay, hiloX, chinJudge, chinName, chinRoll, chinResult, TERA, order, raceP, raceX, raceHit, ODEKO, odekoFace, odekoFold, beats, KAGE_PAY, KAGE_WIN: 1.8, FOLD: .4, GACHA, PITY };
})();
