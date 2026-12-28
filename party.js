// みんなで賭ける台と、友達の勝負を観戦して「のる」しくみ。
// 台の時計は全員共通。何回目の勝負かと台の名前から乱数を作るので、どの画面でも同じレース・同じ出目になる。
(() => {
const { $, h, fmt, img, toast, pane, closePane, share, others, sid, save } = App, { byId } = Art;
const CFG = { horse: [35, 60, 30], boat: [35, 60, 0], roulette: [22, 36, 0], chohan: [16, 27, 5], baccarat: [16, 28, 12] }; // 賭ける秒数, 1回の長さ, ずらし
const now = () => Date.now() + (window.Cloud?.skew?.() || 0), text = (v, n) => String(v ?? '').slice(0, n), nmOf = o => text(o.d.name, 8) || 'ななし', find = id => { for (const o of others.values()) if (o.d?.sid === id) return o; }, LISTG = id => Games.LIST.find(g => g.id === id);
const rng = s => { let a = 2166136261; for (const c of s) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const seed = (id, c, tag, fn) => { const o = Math.random; Math.random = rng(`${id}#${c.k}#${tag}`); try { return fn(); } finally { Math.random = o; } };
const cur = id => { const [b, L, off] = CFG[id], k = Math.floor((now() / 1000 - off) / L), s = (k * L + off) * 1000; return { k, start: s, lock: s + b * 1000, end: s + L * 1000 }; };
const at = id => [...others.values()].filter(o => o.d?.g === id && o.d.sid);
const has = id => !!CFG[id], auto = id => has(id) && (at(id).some(o => o.d.pt) || (App.S.set.pt ?? (others.size ? 1 : 0)) === 1);
let T = null; // いまの台 {id, ctx, el, c, open}
// ---- 共通の時計で台をまわす ----
async function loop(ctx, id, on) {
  const till = async t => { while (now() < t) { tick(); await ctx.wait(Math.max(30, Math.min(250, t - now()))); } };
  try { for (;;) { const c = cur(id); T.c = c; T.open = now() < c.lock; ctx.lock = !T.open; share({ pb: null }); on.open(c); const late = !T.open; if (late && !on.late) ctx.msg('つぎの回から賭けられます。'); else { if (!late) await till(c.lock); T.open = false; ctx.lock = true; tick(); await on.run(c, late); } await till(c.end); } } catch (e) { if (!ctx.dead) { console.error(e); ctx.busy = false; ctx.msg('うまく動きませんでした。席を立ってやりなおしてください'); } }
}
const bets = (l, v) => share({ pb: v ? { k: T?.c?.k, l: l.slice(0, 8).map(s => text(s, 22)), v } : null }), paid = n => share({ pr: { k: T?.c?.k, n } });
// ---- 台の上の帯 ----
function mount(id, ctx, el, party) {
  T = { id, ctx, el, party, c: null }; share({ pt: party ? 1 : null, rd: null, re: null, pb: null, pr: null, vw: null }); T.time = h('b.tm', { role: 'timer' }); $('#game').classList.toggle('pt', party); T.who = h('div.who'); T.emo = h('div.em', { hidden: true }, App.EMO.map(t => h('button', { onclick: () => { App.emote(t); T.emo.hidden = true; toast(`あなた「${t}」`); } }, t)));
  if (has(id)) el.append(h('div.ln1', null, h('div.md', null, [['ひとり', false], ['みんなで', true]].map(([t, v]) => h('button', { 'aria-pressed': party === v, onclick: () => { if (party === v) return; if (ctx.busy) return toast('勝負が終わってから切りかえられます'); App.S.set.pt = v ? 1 : 0; Games.close(); Games.open(id, null, v); } }, t))), T.time, party && App.room && h('button', { onclick: () => { share({ iv: { i: now(), g: id } }); toast(others.size ? 'みんなをさそいました！' : 'いまは、ほかの人がいません'); } }, 'さそう'), party && App.room && h('button', { onclick: () => { T.emo.hidden = !T.emo.hidden; } }, 'ひとこと')));
  el.append(T.emo, T.who); tick(); return () => { if (!party && ctx.busy) done(0); T = null; share({ pt: null, pb: null, pr: null, vw: null }); };
}
const mini = (o, t, cls) => h('span.fr' + (cls ? '.' + cls : ''), null, App.ava(App.clean(o.by, o.d)), h('span', null, h('b', null, nmOf(o)), h('small', null, t)));
function tick() {
  if (!T) return; const { c, id } = T;
  if (T.party && c) { const s = Math.max(0, Math.ceil(((T.open ? c.lock : c.end) - now()) / 1000)); T.time.textContent = T.open ? `しめきり ${s}秒` : T.ctx.wd ? `つぎまで ${s}秒` : '勝負中！'; T.time.classList.toggle('hot', T.open && s <= 5); if (T.open && s <= 3 && T.s !== s) Snd.se('tick'); T.s = s; }
  const L = T.party ? at(id).filter(o => o.d.pt) : [...others.values()].filter(o => o.d?.w === sid), key = JSON.stringify(L.map(o => [o.d.sid, o.d.name, o.d.pv, o.d.ch, o.d.pb, o.d.pr, o.d.e?.[0], Date.now() - (o.eAt || 0) < 4000, o.d.rv])) + c?.k + T.open + !!T.ctx.wd; if (key === T.key) return; T.key = key;
  T.who.replaceChildren(...L.map(o => { const say = Array.isArray(o.d.e) && Date.now() - (o.eAt || 0) < 4000 && `「${text(o.d.e[1], 14)}」`; if (!T.party) return mini(o, say || (o.d.rv > 0 ? `${fmt(Number(o.d.rv) || 0)}のっています` : '見ています')); const b = o.d.pb, r = o.d.pr, bet = b && b.k === c?.k && Array.isArray(b.l); if (!T.open && r && r.k === c?.k && T.ctx.wd) { const n = Number(r.n) || 0; return mini(o, say || (n > 0 ? `＋${fmt(n)}` : n < 0 ? `−${fmt(-n)}` : '引き分け'), n > 0 ? 'win' : ''); } return mini(o, say || (bet ? `${b.l.map(x => text(x, 22)).join('、')}　${fmt(Number(b.v) || 0)}` : T.open ? '考え中…' : '見ています')); }));
}
// ---- 台のようすを、見ている人へ送る（札・目・盤だけを短い記号にする） ----
function snap(ga) {
  const out = [], cd = e => e.dataset.c ?? (e.classList.contains('bk') ? '' : text(e.getAttribute('aria-label'), 8)); (function walk(el) { for (const e of el.children) {
    if (out.length > 14) return; const k = e.classList; if (e.id === 'msg') out.push(['m', text(e.textContent, 60)]); else if (k.contains('reels')) out.push(['r', [...e.querySelectorAll('[data-s]')].map(d => +d.dataset.s)]); else if (k.contains('dice')) out.push(['d', (e.dataset.d || '').split(',').map(Number)]); else if (k.contains('b4') || k.contains('rv')) out.push([k.contains('b4') ? 'b' : 'v', [...e.children].map(b => b.classList.contains('p1') ? 1 : b.classList.contains('p2') ? 2 : 0).join('')]); else if (k.contains('mm') || k.contains('hand') || (e.firstElementChild?.classList.contains('cd'))) out.push([k.contains('mm') ? 'n' : 'h', [...e.children].filter(x => x.classList.contains('cd')).map(cd)]);
    else if (k.contains('pick') || k.contains('pay') || k.contains('note') || ['CANVAS', 'BUTTON', 'svg'].includes(e.tagName)) continue; else if (e.children.length && e.tagName !== 'P') walk(e); else if (e.textContent.trim()) out.push(['t', text(e.textContent, 40)]); } })(ga); return out;
}
const KG = ['鮫', '蛸', '蟹'], int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
function card(c) { if (typeof c !== 'string' || !c) return Games.ui.cardEl(); const [s, r] = c.split(',').map(Number); if (int(s, 0, 3) && int(r, 1, 13)) return Games.ui.cardEl({ s, r }); const k = KG.indexOf(c); if (k >= 0) return h('div.cd', { style: 'display:grid;place-items:center;background:#fff6ec', html: Icon.kage(k, 50) }); const ch = Art.CHARS.find(x => x.nm === c); return ch ? h('div.cd', { style: `background:${ch.bgc[1]}` }, img(ch.id, { mode: 'face' })) : h('div.cd', null, text(c, 6)); }
const who = (t, n) => text(t, n).replaceAll('あなた', R?.nm || 'あなた');
function render(v) { // 相手から届いた記号は、決まった形のときだけ描く
  return (Array.isArray(v) ? v : []).slice(0, 15).map(q => { if (!Array.isArray(q)) return; const [k, a] = q, l = Array.isArray(a) ? a.slice(0, 24) : []; if (k === 'm') return h('p', { style: 'font-size:19px;font-weight:900;min-height:28px' }, who(a, 60)); if (k === 't') return h('p', { style: 'font-weight:700' }, who(a, 40)); if (k === 'd' && l.length && l.every(n => int(n, 1, 6))) return Games.ui.dice(l); if (k === 'r' && l.length === 15 && l.every(n => int(n, 0, 6))) return h('div.reels', null, [0, 1, 2, 3, 4].map(i => h('div', null, l.slice(i * 3, i * 3 + 3).map(s => h('div', { html: Icon.sym(s) }))))); if ((k === 'b' || k === 'v') && /^[012]{36,42}$/.test(a)) return h(k === 'b' ? 'div.b4' : 'div.rv', null, [...a].map(p => h('button' + (p > 0 ? '.p' + p : ''), { disabled: true, style: 'opacity:1' }, k === 'v' && h('i')))); if (k === 'h' || k === 'n') return h(k === 'n' ? 'div.mm' : 'div.hand', null, l.map(card)); }).filter(Boolean);
}
setInterval(() => { if (!T || T.party) return; if ([...others.values()].some(o => o.d?.w === sid)) { const v = snap(T.ctx.ga); if (JSON.stringify(v).length < 1400) share({ vw: v }); } }, 350);
// ---- 観戦して、のる ----
let R = null, lastV = 1000;
let myRd = 0; const began = (n, cap) => { myRd = Math.max(myRd + 1, Date.now()); share({ rd: { i: myRd, v: n, c: cap || 0 } }); }, done = x => { if (myRd) share({ re: { i: myRd, x: Math.round(x * 1e4) / 1e4 } }); };
function visit(o) { const id = o.d?.g, g = LISTG(id); if (id === 'vs') return toast('いまは対戦中のようです'); if (!g) return Vs.pick(o); if (o.d.pt && has(id)) { closePane(); return Games.open(id, null, true); } watch(o); }
function watch(o) {
  const S = App.S, g = LISTG(o.d.g); if (R && R.lock) return toast('前の勝負の結果を待っています'); const view = h('div.wv'), msg = h('p', { role: 'status', style: 'font-weight:900;text-align:center;min-height:26px' }), ctl = h('div', { style: 'display:grid;gap:10px' }), box = h('div', { style: 'display:grid;gap:12px' }, view, msg, ctl);
  R = { sid: o.d.sid, by: o.by, nm: nmOf(o), g: g.id, z: g.zone, on: false, seen: o.d.rd?.i || 0, lock: null, box, view, msg, ctl, key: '' }; share({ w: R.sid, rv: null }); pane(`観戦　${g.nm}`, box); controls(); msg.textContent = `「のる」と、${R.nm}さんが勝ったとき同じ倍率でもらえます。`;
}
function controls() { const S = App.S, cap = R.z === 'play' ? 20000 * (App.level() + 1) : Infinity, opts = [100, 1000, 1e4, 1e5, 1e6, 1e7].filter(v => v <= S.coins && v <= cap); if (!opts.includes(lastV)) lastV = opts.at(-1) || 0; R.ctl.replaceChildren(h('div.row', { style: 'justify-content:center' }, opts.map(v => h('button', { 'aria-pressed': v === lastV, disabled: R.on, onclick: () => { lastV = v; Snd.se('chip'); controls(); } }, fmt(v)))), lastV ? h('button.go', { style: 'min-height:54px;font-size:18px', onclick: () => { R.on = !R.on; const o = find(R.sid); R.seen = o?.d.rd?.i || 0; share({ rv: R.on ? lastV : null }); R.msg.textContent = R.on ? 'つぎの勝負から、のります！' : R.lock ? 'この勝負が終わったら、おります。' : 'おりました。'; Snd.se('chip'); controls(); } }, R.on ? 'おりる' : `${R.nm}にのる（1回 ${fmt(lastV)}）`) : h('p.note', null, 'のるには、100パール以上が必要です。'), h('div.row', { style: 'justify-content:center' }, App.EMO.map(t => h('button', { onclick: () => App.emote(t) }, t)))); }
function stopWatch() { R = null; share({ w: null, rv: null }); }
function ride() {
  if (!R) return; const S = App.S, o = find(R.sid), open = R.box.isConnected, gone = !o || o.d.g !== R.g || o.d.pt;
  if (gone) { if (R.lock && o?.d.re?.i === R.lock.i) { toast(`${R.nm}さんが席を立ったので、${fmt(R.lock.v)}は負けになりました`); } else if (R.lock) { S.coins += R.lock.v; save(); toast('相手との通信が切れたので、のった分を戻しました'); } else if (open) toast(`${R.nm}さんは席を立ちました`); stopWatch(); if (open) closePane(); return; }
  const { rd, re } = o.d; if (R.lock) { if (re && re.i === R.lock.i) { const x = Math.max(0, Math.min(20000, Number(re.x) || 0)), v = R.lock.v, ret = Math.floor(v * x), n = ret - v; R.lock = null; S.coins += ret; S.st.plays++; App.mission('play'); if (n > 0) { S.st.wins++; S.st.big = Math.max(S.st.big, n); App.mission('win'); } save(); R.msg.textContent = `${R.nm}さんが ×${+x.toFixed(2)}　あなた ${n > 0 ? '＋' + fmt(n) : n < 0 ? '−' + fmt(-n) : '±0'}`; const t = n > 0 ? Fx.tier(n, x, S.coins - ret + v) : 0; if (t) win(t, n, x, R.g); else Snd.se(n > 0 ? 'win' : n < 0 ? 'lose' : 'push'); if (!open) toast(R.msg.textContent); else controls(); } else if (rd && rd.i > R.lock.i) { S.coins += R.lock.v; R.lock = null; save(); } }
  if (!open && !R.lock) return stopWatch(); if (!open) R.on = false;
  if (!R.lock && rd && rd.i > R.seen) { R.seen = rd.i; if (R.on) { if (S.coins < lastV) { R.on = false; share({ rv: null }); R.msg.textContent = 'パールが足りないので、おりました。'; controls(); } else { S.coins -= lastV; R.lock = { i: rd.i, v: lastV }; save(); Snd.se('chip'); R.msg.textContent = `${fmt(lastV)}パールのりました。がんばれ！`; } } }
  const k = JSON.stringify(o.d.vw || 0); if (open && k !== R.key) { R.key = k; const l = render(o.d.vw).filter(e => e.textContent || e.children.length); R.view.replaceChildren(...(l.length ? l : [h('p', null, `${R.nm}さんは賭ける準備をしています…`)])); }
}
// ---- 大当たり ----
function win(t, n, x, id) { const nm = LISTG(id)?.nm || '対戦'; if (t > 1) share({ bw: { i: now(), g: nm, n, t } }); return Fx.show({ t, n, x, ch: App.S.ch }); }
const seenB = new Set(), seenI = new Set();
setInterval(() => {
  if (!App.entered) return; tick(); ride();
  for (const o of others.values()) { const b = o.d?.bw, v = o.d?.iv; if (b && !seenB.has(b.i)) { seenB.add(b.i); if (Math.abs(now() - b.i) < 15000) Fx.banner(nmOf(o), text(b.g, 10), Math.max(0, Number(b.n) || 0), b.t === 3 ? 3 : 2); }
    if (v && !seenI.has(v.i)) { seenI.add(v.i); if (Math.abs(now() - v.i) < 20000 && has(v.g) && !(T && T.party && T.id === v.g)) call(o, v.g); } }
}, 200);
function call(o, id) { if (App.inGame() || !$('#pane').hidden) return toast(`${nmOf(o)}さんが${LISTG(id).nm}にさそっています`); document.querySelector('.inv')?.remove(); const e = h('div.inv', { role: 'status' }, h('span', { html: Icon.game(id, 40) }), h('span', null, h('b', null, nmOf(o)), `さんが${LISTG(id).nm}にさそっています`), h('button.go', { onclick: () => { e.remove(); if (!App.inGame()) Games.open(id, null, true); } }, '行く'), h('button', { 'aria-label': 'とじる', onclick: () => e.remove() }, '×')); document.body.append(e); Snd.se('fan'); setTimeout(() => e.remove(), 15000); }
globalThis.Party = { has, auto, cur, seed, loop, mount, bets, paid, began, done, visit, win, now, CFG };
})();
