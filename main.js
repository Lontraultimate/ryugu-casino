// 記録・館内・仲間・ガチャ・ランキング。台そのものは games.js。
(() => {
const $ = s => document.querySelector(s), { CHARS, byId } = Art, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
// 要素づくり: h('div.cls', {属性}, 子…)。文字は必ずテキストとして入る
function h(tag, a, ...kids) { const [t, ...cl] = tag.split('.'), e = document.createElement(t || 'div'); if (cl.length) e.className = cl.join(' '); for (const [k, v] of Object.entries(a || {})) if (k.startsWith('on')) e[k] = v; else if (k === 'html') e.innerHTML = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('aria-')) e.setAttribute(k, String(v)); else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v); e.append(...kids.flat(9).filter(x => x != null && x !== false)); return e; }
const fmt = n => { n = Math.floor(n); return n >= 1e12 ? (n / 1e12).toFixed(2) + '兆' : n >= 1e8 ? (n / 1e8).toFixed(2) + '億' : n >= 1e6 ? (n / 1e4).toFixed(0) + '万' : n.toLocaleString('ja-JP'); };
const day = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const img = (id, o, cls) => h('img' + (cls ? '.' + cls : '') + (Art.pic(id, o) ? '.pic' + (o?.expr ? '.x-' + o.expr : '') : ''), { src: Art.url(id, o), alt: byId[id].nm, draggable: 'false' });
function toast(t) { const e = h('div', null, t); $('#toast').append(e); while ($('#toast').children.length > 3) $('#toast').firstChild.remove(); setTimeout(() => e.remove(), 2800); }

// ---------- 記録 ----------
const KEY = 'ryugu-casino-1';
const fresh = () => ({ rev: 0, uid: '', name: '', coins: 10000, gems: 100, best: 10000, xp: 0, ch: 'hoshi', own: { hoshi: { n: 0, b: 0 }, samu: { n: 0, b: 0 } }, pity: 0, day: '', streak: 0, ms: { d: '', p: {}, g: {} }, st: { plays: 0, wins: 0, big: 0, dish: 0, by: {} }, set: { bgm: .5, se: .7, voice: 1 } });
const okSave = o => o && typeof o === 'object' && Number.isFinite(o.coins) && Number.isFinite(o.gems) && o.own && byId[o.ch] && o.own[o.ch];
const merge = o => { const f = fresh(); return { ...f, ...o, ms: { ...f.ms, ...o.ms }, st: { ...f.st, ...o.st }, set: { ...f.set, ...o.set } }; };
let S = fresh(); try { const o = JSON.parse(localStorage.getItem(KEY)); if (okSave(o)) S = merge(o); } catch {}
let db = null, user = null, uid = '', dbReady = false, canWrite = true, dirty = false, saving = false, entered = false;
function save() { if (window.Cloud?.halted) return; S.rev++; S.best = Math.max(S.best, S.coins - (S.debt || 0)); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} dirty = true; hud(); share(); }
async function flush() { // 書きこみは1つずつ、変わったときだけ
  if (!dirty || saving || !dbReady || !canWrite || !entered || window.Cloud?.wait || window.Cloud?.halted) return; saving = true; dirty = false; const copy = JSON.parse(JSON.stringify({ ...S, uid }));
  try { await db.doc(`data/users/${uid}/main`).set(copy); await db.doc(`rank/${uid}`).set(card()); saveNote = NOTE; }
  catch (e) { dirty = true; if (/permission|not_permitted|denied|forbidden|not_granted/i.test((e?.code || '') + (e?.message || ''))) { canWrite = false; saveNote = 'この端末のブラウザに保存しています。招待された人のアカウント保存は、持ち主が編集者として招待すると使えます。'; } }
  saving = false;
}
setInterval(flush, 4000); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
const NOTE = window.Cloud ? 'ネットに自動で保存しています。ログインはいりません。' : 'あなたのClaudeアカウントに保存しています。';
let saveNote = 'この端末のブラウザに保存しています。';
const PETS = ['ポチ', 'シロ', 'タマ', 'ミケ', 'クロ', 'コロ', 'モモ', 'チビ', 'トラ', 'ブチ', 'ココ', 'マル'], LOAN = 1000; // 借金中は、返しおわるまでこの名前になる
const nick = () => S.debt > 0 ? S.pet || 'ポチ' : S.name;
const card = () => ({ name: nick(), dbt: S.debt || 0, coins: S.coins, best: S.best, ch: S.ch, lv: level(), wins: S.st.wins, vs: S.st.vs || 0, msg: S.msg || '', pv: S.pv || 0, at: Date.now() });
// 写真アイコン。128四方に縮めた1枚を pics/<その人> に置き、番号(pv)が変わったときだけ読みなおす
const PK = KEY + '-pic', okPic = v => typeof v === 'string' && v.length < 16000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v), pics = new Map();
let myPic = null; try { const o = JSON.parse(localStorage.getItem(PK)); if (okPic(o?.p)) myPic = o; } catch {}
const keepPic = o => { myPic = o; try { o ? localStorage.setItem(PK, JSON.stringify(o)) : localStorage.removeItem(PK); } catch {} };
function getPic(id, v) { const c = pics.get(id); if (c?.v === v) return c.r; const e = { v, src: '' }; e.r = (async () => { try { const s = await db.doc(`pics/${id}`).get(), p = s.exists && s.data()?.pic; return e.src = okPic(p) ? p : ''; } catch { pics.delete(id); return ''; } })(); pics.set(id, e); return e.r; }
const photo = src => h('img.ph', { src, alt: '', draggable: 'false' });
function ava(r) { const el = h('div.av', { style: `background:${byId[r.ch].bgc[1]}` }, img(r.ch, { mode: 'face' })), put = s => s && el.replaceChildren(photo(s)); if (r.npc) return el; if (r.me || (uid && r.id === uid)) { if (myPic && myPic.v === (S.pv || 0)) put(myPic.p); else if (S.pv && uid && db) getPic(uid, S.pv).then(p => { if (p) { put(p); keepPic({ v: S.pv, p }); } }); } else if (r.pv && r.id && db && !S.hide?.[r.id]) { const c = pics.get(r.id); if (c?.v === r.pv && c.src) put(c.src); else getPic(r.id, r.pv).then(put); } return el; }
async function setPic(p) { // 返り値: ほかの人にも見えるか
  if (!p) { S.pv = 0; keepPic(null); save(); if (db && uid) try { await db.doc(`pics/${uid}`).delete(); } catch {} return true; }
  let v = 0; if (db && uid && dbReady) try { await db.doc(`pics/${uid}`).set({ pic: p }); v = Date.now(); } catch (e) { console.warn('pic', e?.code || e); } S.pv = v; keepPic({ v, p }); save(); return !!v;
}
const level = () => Math.floor(Math.sqrt(S.xp / 25)) + 1, lvNeed = l => (l - 1) ** 2 * 25;
const RANKS = [[0, 'かけだし'], [30000, '常連さん'], [100000, '勝負師'], [500000, '目利き'], [2e6, '大物'], [1e7, '富豪'], [1e8, '海の覇者'], [1e9, '竜王']];
const rank = b => RANKS.findLast(r => b >= r[0])[1];
const perkText = c => { const n = { all: 'すべての台', card: 'カードの台', gem: '竜玉の獲得', mind: '心理戦の台', dice: 'サイコロの台', boat: 'ボートレース', horse: '竜宮競馬', slot: 'スロット', table: 'アソビの台' }[c.perk[0]]; return `${n}${c.perk[0] === 'gem' ? 'が' : 'の勝ち分'} +${perkPct(c)}%`; };
const perkPct = c => c.perk[1] + (S.own[c.id]?.n || 0) * Math.ceil(c.perk[1] / 3);
const addGems = n => { const c = byId[S.ch]; if (c.perk[0] === 'gem') n = Math.ceil(n * (1 + perkPct(c) / 100)); S.gems += n; return n; };
function hud() {
  if (!entered) return; const c = byId[S.ch], key = S.ch + !!S.own[S.ch].alt + (S.pv || 0) + (myPic?.p.length || 0); const i = $('#me i'); if (i.dataset.k !== key) { i.dataset.k = key; i.style.background = c.bgc[1]; if (myPic || S.pv) i.replaceChildren(ava({ me: 1, ch: S.ch })); else i.replaceChildren(img(S.ch, { mode: 'face', alt: !!S.own[S.ch].alt })); }
  $('#hn').textContent = nick(); $('#debt').textContent = S.debt > 0 ? `借金 ${fmt(S.debt)}` : '借りる'; $('#bank').classList.toggle('owe', S.debt > 0); $('#hl').textContent = `Lv.${level()} ${rank(S.best)}`; $('#hc').textContent = fmt(S.coins); $('#hg').textContent = fmt(S.gems); const b = $('#gc'); if (b) b.textContent = fmt(S.coins);
  $('#nav [data-k=ms]')?.classList.toggle('dot', MISSIONS.some(m => done(m) && !S.ms.g[m.id]));
}

// ---------- ミッション・ログイン ----------
const MISSIONS = [{ id: 'play', t: '10回勝負する', n: 10, g: 20 }, { id: 'win', t: '5回勝つ', n: 5, g: 20 }, { id: 'kinds', t: '3種類の台で遊ぶ', n: 3, g: 20 }, { id: 'race', t: 'レースに2回賭ける', n: 2, g: 15 }, { id: 'mind', t: '心理戦を2回する', n: 2, g: 15 }, { id: 'talk', t: '仲間と話す', n: 1, g: 10 }, { id: 'vs', t: 'ほかの人と対戦する', n: 1, g: 30 }];
const prog = m => m.id === 'kinds' ? Object.keys(S.ms.p.k || {}).length : S.ms.p[m.id] || 0, done = m => prog(m) >= m.n;
function mission(id, n = 1) { today(); const m = MISSIONS.find(m => m.id === id), was = m && done(m); S.ms.p[id] = (S.ms.p[id] || 0) + n; if (m && !was && done(m)) toast(`ミッション達成「${m.t}」`); }
function today() { if (S.ms.d !== day()) S.ms = { d: day(), p: {}, g: {} }; }
const LOGIN = [[3000, 30], [5000, 30], [8000, 40], [12000, 40], [20000, 50], [30000, 60], [77777, 150]];
function login() {
  today(); if (S.day === day()) return; const y = new Date(); y.setDate(y.getDate() - 1); const ys = `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}`;
  S.streak = S.day === ys ? S.streak + 1 : 1; S.day = day(); const k = (S.streak - 1) % 7, [c, g] = LOGIN[k]; S.coins += c; S.gems += g; save();
  pane('毎日のおくりもの', h('div', null, h('p.big', null, `${S.streak}日れんぞくの来場！`), h('p', null, `パール ${fmt(c)} と 竜玉 ${g}個 をうけとりました。`), h('div.games', { style: 'margin-top:12px;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;text-align:center' }, LOGIN.map(([a, b], i) => h('div', { style: `background:${i === k ? 'var(--gold)' : i < k ? 'var(--pink)' : 'var(--sand)'};border-radius:12px;padding:8px 2px;font-size:13px;line-height:1.3` }, h('b', null, `${i + 1}日`), h('div', { html: Icon.gem(22), style: 'display:grid;place-items:center' }), b + '個', h('br'), a >= 1e4 ? +(a / 1e4).toFixed(1) + '万' : a))), h('button.go', { onclick: closePane, style: 'width:100%;margin-top:14px' }, 'うけとる'))); Snd.se('open');
}

// ---------- パネル ----------
function pane(title, body) { $('#pane').replaceChildren(h('div', { role: 'dialog', 'aria-label': title }, h('header', null, h('h2', { style: 'font-size:22px' }, title), h('button', { onclick: closePane }, 'とじる')), h('div.bd', null, body))); $('#pane').hidden = false; }
function closePane() { Snd.se('tap'); $('#pane').hidden = true; $('#pane').replaceChildren(); paneRank = null; }
$('#pane').addEventListener('pointerdown', e => { if (e.target.id === 'pane') closePane(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#pane').hidden) { e.preventDefault(); closePane(); } });
const ZONES = [['casino', 'カジノ'], ['wa', '和の賭場'], ['race', 'レース場'], ['play', 'アソビの間'], ['mind', '心理戦の間']];
function openMap() { const lk = lucky(); pane('台をえらぶ', h('div', null, ZONES.map(([z, n]) => [h('p.zone', null, n), h('div.games', null, Games.LIST.filter(g => g.zone === z).map(g => h('button', { onclick: () => { closePane(); Games.open(g.id); } }, h('span', { html: Icon.game(g.id, 58) }), g.nm, g.id === lk && h('span.lk', null, 'ラッキー'))))]), h('p.note', { style: 'margin-top:12px' }, `今日のラッキー台は「${Games.LIST.find(g => g.id === lk).nm}」。勝ち分が10%ふえます。`))); }
const lucky = () => { const d = day(); let x = 7; for (const c of d) x = (x * 31 + c.charCodeAt(0)) >>> 0; return Games.LIST[x % Games.LIST.length].id; };
function openMission() { today(); const get = m => { S.ms.g[m.id] = 1; const n = addGems(m.g); save(); Snd.se('win'); toast(`竜玉 ${n}個 をうけとりました`); openMission(); }; const all = MISSIONS.every(m => m.id === 'vs' || S.ms.g[m.id]);
  pane('今日のミッション', h('div', null, MISSIONS.map(m => h('div.li', null, h('div.g', null, h('b', null, m.t), h('div.row', null, h('div.bar', null, h('i', { style: `width:${Math.min(100, prog(m) / m.n * 100)}%` })), h('span.note', null, `${Math.min(m.n, prog(m))}/${m.n}`))), h('button.gold', { disabled: !done(m) || !!S.ms.g[m.id], onclick: () => get(m) }, S.ms.g[m.id] ? '受取ずみ' : `竜玉 ${m.g}`))), h('div.li', null, h('div.g', null, h('b', null, '対戦以外をぜんぶ達成')), h('button.gold', { disabled: !all || !!S.ms.g.all, onclick: () => { S.ms.g.all = 1; const n = addGems(50); save(); Snd.se('big'); toast(`竜玉 ${n}個！`); openMission(); } }, S.ms.g.all ? '受取ずみ' : '竜玉 50')))); }

// ---------- 仲間 ----------
const BOND = [0, 5, 15, 40, 90, 180], bondLv = o => BOND.findLastIndex(b => (o?.b || 0) >= b) + 1, RN = { 3: 'SSR', 2: 'SR', 1: 'R' };
const cardEl = (c, onclick, lock) => h(`button.cc.r${c.ra}${lock ? '.lock' : ''}`, { onclick, style: `background:linear-gradient(${c.bgc})` }, h('span.rar.dela', null, RN[c.ra]), img(c.id, { alt: !!S.own[c.id]?.alt }), h('div.cap', null, h('b', null, lock ? '？？？' : c.nm), lock ? 'ガチャで出会えます' : '★'.repeat((S.own[c.id]?.n || 0) + 1) + (S.ch === c.id ? ' 操作中' : '')));
function openCast() { pane(`仲間 ${Object.keys(S.own).length}/${CHARS.length}`, h('div.cards', null, CHARS.map(c => cardEl(c, () => { Snd.se('tap'); S.own[c.id] ? openChar(c) : toast('まだ出会っていません。ガチャで仲間になります。'); }, !S.own[c.id])))); }
function openChar(c, line) {
  const o = S.own[c.id], lv = bondLv(o), next = BOND[lv], qn = Math.min(c.q.length, 1 + Math.floor(lv / 1.5)); line ??= c.q[0];
  pane(c.nm, h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:16px' },
    h(`div.cc.r${c.ra}`, { style: `background:linear-gradient(${c.bgc});align-self:start` }, h('span.rar.dela', null, RN[c.ra]), img(c.id, { alt: !!o.alt })),
    h('div', { style: 'display:grid;gap:12px;align-content:start' }, h('p.big', null, c.job), h('p', { style: 'background:#fff;border-radius:16px;padding:12px;font-weight:700', id: 'cq' }, `「${line}」`),
      h('p', null, h('b', null, '得意：'), perkText(c)), h('div', null, h('b', null, `親密度 Lv.${lv}`), h('div.row', null, h('div.bar', null, h('i', { style: `width:${next ? (o.b - BOND[lv - 1]) / (next - BOND[lv - 1]) * 100 : 100}%` })), h('span.note', null, next ? `${o.b}/${next}` : '最大'))), h('p.note', null, 'いっしょに勝負すると上がります。Lv.2で別衣装、Lv.3とLv.5で新しいせりふ。'),
      h('div.row', null, h('button.go', { disabled: S.ch === c.id, onclick: () => { S.ch = c.id; save(); Snd.se('open'); Snd.voice(c, c.r[0]); openChar(c); } }, S.ch === c.id ? '操作中' : 'この子で歩く'), h('button.gold', { onclick: () => { mission('talk'); const k = c.q[Math.floor(Math.random() * qn)]; if (o.td !== day()) { o.td = day(); o.b++; } save(); Snd.voice(c, k); openChar(c, k); } }, '話しかける'), h('button', { disabled: lv < 2, onclick: () => { o.alt = o.alt ? 0 : 1; save(); Snd.se('card'); openChar(c); } }, lv < 2 ? '別衣装 Lv.2' : '着がえる')))));
}

// ---------- ガチャ ----------
function draw1(min = 1) { let ra; S.pity++; const x = Math.random() * 100; ra = S.pity >= Odds.PITY || x < Odds.GACHA[3] ? 3 : x < Odds.GACHA[3] + Odds.GACHA[2] ? 2 : 1; ra = Math.max(ra, min); if (ra === 3) S.pity = 0; const l = CHARS.filter(c => c.ra === ra), c = l[Math.floor(Math.random() * l.length)], o = S.own[c.id]; let res; if (!o) { S.own[c.id] = { n: 0, b: 0 }; res = '新しい仲間！'; } else if (o.n < 4) { o.n++; res = '★アップ！'; } else { const g = ra * ra * 5000; S.coins += g; res = `パール ${fmt(g)}`; } return { c, res }; }
function openGacha() { const ex = 5000;
  pane('竜玉ガチャ', h('div', { style: 'display:grid;gap:14px' }, h('div.cards', null, CHARS.filter(c => c.ra === 3).map(c => h('div.cc.r3', { style: `background:linear-gradient(${c.bgc})` }, h('span.rar.dela', null, 'SSR'), img(c.id), h('div.cap', null, h('b', null, c.nm), c.job)))),
    h('div.row', { style: 'justify-content:center' }, h('button.gold', { disabled: S.gems < 10, onclick: () => pull(1), style: 'min-height:58px;font-size:18px' }, '1回 竜玉10'), h('button.go', { disabled: S.gems < 100, onclick: () => pull(10), style: 'min-height:58px;font-size:18px' }, '10回 竜玉100（SR以上1人確定）')),
    h('p', { style: 'text-align:center' }, `もっている竜玉 ${S.gems}個。あと${Odds.PITY - S.pity}回以内にSSRがかならず出ます。`),
    h('div.row', { style: 'justify-content:center' }, h('button', { disabled: S.coins < ex * 10, onclick: () => { S.coins -= ex * 10; S.gems += 10; save(); Snd.se('chip'); openGacha(); } }, `パール ${fmt(ex * 10)} を竜玉10個に交換`)),
    h('p.note', null, `出る割合：SSR ${Odds.GACHA[3]}%、SR ${Odds.GACHA[2]}%、R ${Odds.GACHA[1]}%。同じレア度のなかでは同じ割合です。10回のうち最後の1人はSR以上。同じ仲間が出ると★が上がって得意が強くなり、★5からはパールになります。竜玉はゲームの中だけで手に入り、本物のお金では買えません。`))); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function pull(n) {
  const cost = n * 10; if (S.gems < cost) return; S.gems -= cost; const got = Array.from({ length: n }, (_, i) => draw1(n === 10 && i === 9 ? 2 : 1)); save(); $('#pane').hidden = true; Snd.bgm('star');
  const G = $('#gacha'), top = Math.max(...got.map(g => g.c.ra)), col = { 3: ['#ffd24a', '#d92b3f'], 2: ['#c9a7ff', '#5a3ab0'], 1: ['#8fd8e8', '#0c4a57'] }; G.hidden = false; let skip; const tap = () => new Promise(r => { skip = r; }); G.onclick = () => skip?.('tap');
  const rays = ra => h('div.rays', { style: `background:repeating-conic-gradient(${col[ra][0]} 0 8deg,${col[ra][1]} 8deg 20deg)` });
  G.replaceChildren(rays(1), h('div.shell', { html: Icon.sym(1, 260), style: 'position:relative' })); Snd.se('charge'); await Promise.race([sleep(900), tap()]); if (top > 1) G.firstChild.replaceWith(rays(top)); await Promise.race([sleep(700), tap()]);
  for (const { c, res } of n === 1 ? got : got.filter(g => g.c.ra === 3 || g.res === '新しい仲間！')) { G.replaceChildren(rays(c.ra), img(c.id, {}, 'hero'), h('div.cap', null, h('p.dela', { style: `color:${col[c.ra][0]};font-size:24px` }, RN[c.ra] + ' ' + res), h('h2', null, c.nm), h('p', null, `「${c.q[0]}」`))); Snd.se(c.ra === 3 ? 'big' : 'open'); Snd.voice(c, c.q[0]); await tap(); }
  if (n > 1) { Snd.se('fan'); G.replaceChildren(rays(top), h('div.ten', null, got.map(({ c, res }) => h(`div.cc.r${c.ra}`, { style: `background:linear-gradient(${c.bgc})` }, h('span.rar.dela', null, RN[c.ra]), img(c.id), h('div.cap', { style: 'position:absolute;padding:2px 5px;background:rgba(58,24,54,.84);text-align:left' }, h('b', { style: 'font-size:13px' }, c.nm), res))))); await sleep(300); await tap(); }
  G.hidden = true; G.replaceChildren(); Snd.bgm('lobby'); openGacha();
}

// ---------- ランキング ----------
const RIVALS = [['reiji', 5e7], ['akane', 8e6], ['ruri', 2e8], ['hachi', 1.2e6], ['paru', 3e5], ['samu', 4e4]].map(([ch, coins]) => ({ id: 'npc-' + ch, name: byId[ch].nm, coins, best: coins, vs: 0, ch, lv: 0, npc: 1 }));
let rows = [], paneRank = null, rankMode = 'coins';
const clean = (id, d) => ({ id, name: String(d?.name || 'ななし').slice(0, 8), coins: Math.max(0, Number(d?.coins) || 0), dbt: Math.max(0, Number(d?.dbt) || 0), best: Math.max(0, Number(d?.best) || 0), vs: Math.max(0, Number(d?.vs) || 0), msg: String(d?.msg || '').slice(0, 40), pv: Number(d?.pv) || 0, ch: byId[d?.ch] ? d.ch : 'hoshi', lv: Number(d?.lv) || 1 });
function openRank() { pane('ランキング', h('div', null, h('div.row', null, h('button', { id: 'rk1', onclick: () => { rankMode = 'coins'; fillRank(); } }, 'いまの所持金'), h('button', { id: 'rk2', onclick: () => { rankMode = 'best'; fillRank(); } }, '最高記録'), h('button', { id: 'rk3', onclick: () => { rankMode = 'vs'; fillRank(); } }, '対戦の勝ち数')), h('div', { id: 'rkl', style: 'margin-top:8px' }), h('p.note', { style: 'margin-top:10px' }, '「ライバル」はカジノの住人で、目標用の記録です。所持金は、借金を引いた額でくらべます。'))); paneRank = 1; fillRank(); }
function fillRank() {
  const box = $('#rkl'); if (!box) return; $('#rk1').setAttribute('aria-pressed', rankMode === 'coins'); $('#rk2').setAttribute('aria-pressed', rankMode === 'best'); $('#rk3').setAttribute('aria-pressed', rankMode === 'vs');
  const m = new Map(rows.map(r => [r.id, r])); for (const p of others.values()) if (p.by) m.set(p.by, { ...clean(p.by, p.d), on: 1 }); m.set(uid || 'me', { ...clean(uid || 'me', card()), me: 1 });
  const l = [...m.values(), ...(rankMode === 'vs' ? [] : RIVALS)].map(r => ({ ...r, net: r.coins - (r.dbt || 0) })).sort((a, b) => b[rankMode === 'coins' ? 'net' : rankMode] - a[rankMode === 'coins' ? 'net' : rankMode]).slice(0, 60);
  box.replaceChildren(...l.map((r, i) => h('div.li' + (r.me ? '.me' : ''), r.npc ? null : { style: 'cursor:pointer', role: 'button', tabindex: 0, onclick: () => r.me ? Prof.edit() : Prof.view(r, 1) }, h('b.dela', { style: `width:34px;text-align:center;font-size:${i < 3 ? 26 : 18}px;color:${['#d99a10', '#7f86a0', '#b0643a'][i] || 'inherit'}` }, String(i + 1)), ava(r), h('div.g', null, h('b', null, r.name + (r.me ? '（あなた）' : '')), h('div.note', null, r.npc ? 'ライバル' : `Lv.${r.lv} ${rank(r.best)}${r.on ? ' 来場中' : ''}${r.dbt ? `　借金 ${fmt(r.dbt)}` : ''}`), r.msg && h('div.ms', null, r.msg)), h('b', null, fmt(rankMode === 'coins' ? r.net : r[rankMode]) + (rankMode === 'vs' ? '勝' : '')))));
}

// ---------- 設定・救済 ----------
function openSet() { const sl = (k, t) => h('label', { style: 'display:grid;gap:2px;font-weight:700' }, t, h('input', { type: 'range', min: 0, max: 1, step: .05, value: S.set[k], id: 'v-' + k, style: 'accent-color:var(--red);padding:0;background:none', oninput: e => { S.set[k] = Snd.cfg[k] = +e.target.value; Snd.vol(); }, onchange: () => { save(); Snd.se('chip'); } }));
  pane('設定と記録', h('div', { style: 'display:grid;gap:14px' }, h('button.go', { onclick: () => Prof.edit() }, 'プロフィールを変える（名前・写真・ひとこと）'), h('div', null, h('b', null, '移動のしかた'), h('div.row', null, [['pad', 'カーソル'], ['tap', 'タップした場所へ']].map(([v, t]) => h('button', { 'aria-pressed': (S.set.mv || 'pad') === v, onclick: () => { S.set.mv = v; save(); openSet(); $('#pad').classList.toggle('off', v === 'tap'); } }, t))), h('p.note', null, 'カーソルでは、画面の十字キーか、キーボードの矢印キーで歩きます。台や人は、どちらでもタップできます。')), sl('bgm', 'BGM'), sl('se', '効果音'), h('div', null, h('b', null, 'キャラクターの声'), h('div.row', null, ['なし', '読み上げ', 'ピコピコ語'].map((t, i) => h('button', { 'aria-pressed': S.set.voice === i, onclick: () => { S.set.voice = Snd.cfg.voice = i; save(); openSet(); Snd.voice(byId[S.ch], byId[S.ch].q[0]); } }, t))), h('p.note', null, '端末に日本語の声がないときは、自動でピコピコ語になります。')),
    h('div', null, h('b', null, 'これまでの記録'), h('p', null, `${S.st.plays}回勝負して${S.st.wins}勝。一回の最高配当 ${fmt(S.st.big)}。最高所持金 ${fmt(S.best)}。皿洗い ${S.st.dish}回。`)), h('p.note', null, saveNote), window.Cloud && h('div', { style: 'display:grid;gap:8px' }, h('b', null, '記録を守る・ほかの端末で続ける'), linkBtn(), h('div.row', null, h('button', { onclick: moveOut }, '復活コードを見る'), h('button', { onclick: moveIn }, 'コードを入れる'))), h('p.note', null, 'パールと竜玉はゲームの中だけのものです。本物のお金での購入も、換金もできません。登場人物は全員、架空の大人です。'))); }
async function moveOut() { if (!dbReady) return toast('まだネットにつながっていません'); try { const code = await window.Cloud.issue({ ...S }); S.set.cd = 1; save(); pane('復活コード', h('div', { style: 'display:grid;gap:12px;text-align:center' }, h('p', null, 'スマホを替えたときや、記録が消えてしまったときに、このコードで続きから遊べます。'), h('p.dela', { style: 'font-size:26px;letter-spacing:.08em;user-select:all;-webkit-user-select:all' }, code.replace(/(.{4})(?=.)/g, '$1-')), h('p', null, h('b', null, 'スクリーンショットで残しておいてください。')), h('p.note', null, 'いつ使っても、最後に保存された記録に戻れます。使うと記録は新しい端末へ移り、コードも新しくなります。ほかの人には見せないでください。'))); } catch { toast('コードを出せませんでした。少し待ってからやりなおしてください'); } }
const GIFT = { gems: 140, coins: 2400 }, giftText = `竜玉${GIFT.gems}個と${fmt(GIFT.coins)}パール`;
function linkGift() { if (S.gl) return false; S.gl = 1; S.gems += GIFT.gems; S.coins += GIFT.coins; save(); return true; } // 1つの記録につき1回だけ
async function linkG(b) {
  b.disabled = true; try {
    const r = await window.Cloud.link(); if (r.ok) { const g = linkGift(); pane('つながりました！', h('div', { style: 'display:grid;gap:12px;text-align:center' }, h('p.big', null, 'Googleアカウントとつながりました！'), g ? h('p', null, h('b', null, `${giftText}をプレゼント！`)) : h('p', null, 'ごほうびは、もう受けとっています。'), h('p.note', null, 'スマホを替えても、同じGoogleアカウントで続きから遊べます。'), h('button.go', { onclick: closePane }, 'とじる'))); Snd.se(g ? 'big' : 'open'); if (!entered) ready(); return; }
    const o = r.old, go = h('button.go', { onclick: async () => { go.disabled = true; try { await r.go(); } catch { location.reload(); } } }, '前の記録で続ける'); pane('前の記録があります', h('div', { style: 'display:grid;gap:12px;text-align:center' }, h('p', null, 'このGoogleアカウントは、もうこの記録とつながっています。'), h('p.big', null, `${String(o.name || 'ななし').slice(0, 8)}　${fmt(Number(o.coins) || 0)}パール`), S.st.plays > 0 && h('p', null, h('b', null, `切りかえると、この端末のいまの記録（${fmt(S.coins)}パール）には戻れません。`)), h('div.row', { style: 'justify-content:center' }, h('button', { onclick: closePane }, 'やめる'), go)));
  } catch (e) { b.disabled = false; const c = e?.code || ''; console.warn('link', c || e); toast(c === 'inapp' ? 'アプリの中の画面ではつなげられません。SafariかChromeで開いてください' : /popup-closed|cancelled/.test(c) ? 'つなげるのをやめました' : /popup-blocked/.test(c) ? '新しい画面が止められました。もう一度押してください' : 'つなげられませんでした。少し待ってからやりなおしてください'); }
}
const linkBtn = () => window.Cloud && (window.Cloud.linked() ? h('p', null, 'Googleアカウントとつながっています。') : h('div', { style: 'display:grid;gap:6px' }, h('button.go', { onclick: e => linkG(e.currentTarget) }, 'Googleアカウントとつなげる'), !S.gl && h('p.note', null, `つなげると、${giftText}をプレゼント！（1回だけ）`), h('p.note', null, 'つなげなくても遊べます。メールアドレスは、ほかのプレイヤーには見えません。')));
const oldBtn = () => pane('前の記録で続ける', h('div', { style: 'display:grid;gap:14px' }, h('button.go', { onclick: e => linkG(e.currentTarget) }, 'Googleアカウントで続ける'), h('button', { onclick: moveIn }, '復活コードを入れる')));
const seat = r => { if (!window.Cloud) return; window.Cloud.onHalt = halt; window.Cloud.take(r).then(d => { if (d && App.load(d)) toast('新しい記録を読みこみました'); }).catch(() => {}); };
function halt() { document.body.append(h('div', { id: 'halt', role: 'alertdialog' }, h('div', null, h('h2', null, 'ほかの画面で開かれました'), h('p', null, '記録がまざらないように、こちらは止めました。'), h('button.go', { onclick: () => location.reload() }, 'こちらで遊ぶ')))); Snd.bgm(''); }
function moveIn() { const i = h('input', { id: 'cd', maxlength: 14, autocomplete: 'off', autocapitalize: 'characters', placeholder: 'XXXX-XXXX-XXXX', 'aria-label': '復活コード' }), b = h('button.go', { onclick: async () => { b.disabled = true; try { const o = await window.Cloud.claim(i.value.toUpperCase().replace(/[^A-Z0-9]/g, '')); if (!App.load(o)) throw 0; closePane(); if (!entered) { $('#nm').value = S.name; ready(); } toast('記録を引き継ぎました！'); Snd.se('big'); } catch { b.disabled = false; toast('コードがちがうか、もう使われています'); } } }, '引き継ぐ'); pane('コードを入れる', h('div', { style: 'display:grid;gap:12px' }, h('p', null, 'この端末のいまの記録は、引き継いだ記録に置きかわります。'), i, b)); }
function bank() { // 金貸し。1回1,000パールずつ
  const again = () => { Snd.se('chip'); save(); bank(); }, owe = S.debt || 0;
  pane('竜宮金庫', h('div', { style: 'display:grid;gap:14px;text-align:center' }, h('div.big-av', null, h('div.av', { style: `background:${byId.reiji.bgc[1]}` }, img('reiji', { mode: 'face' }))), h('p', null, owe ? `「${nick()}、返すまでその名前だからな」` : '「貸してやるよ。ただし、返すまで名前はあずかる」'), h('p.big', null, `所持金 ${fmt(S.coins)}`, h('br'), owe ? `借金 ${fmt(owe)}` : '借金なし'),
    h('button.go', { style: 'min-height:54px;font-size:18px', onclick: () => { if (!S.debt) { S.pet = PETS[Math.floor(Math.random() * PETS.length)]; S.debt = 0; toast(`きょうからおまえは「${S.pet}」だ！`); } S.coins += LOAN; S.debt += LOAN; again(); } }, `${fmt(LOAN)}パール借りる`),
    owe > 0 && h('div.row', { style: 'justify-content:center' }, h('button', { disabled: S.coins < LOAN, onclick: () => pay(LOAN) }, `${fmt(LOAN)}返す`), h('button', { disabled: S.coins < LOAN, onclick: () => pay(Math.min(owe, Math.floor(S.coins / LOAN) * LOAN)) }, S.coins >= owe ? '全部返す' : '返せるだけ返す')),
    h('p.note', null, '利子はありません。借金中は、名前がポチやタマなどに変わり、全部返すと元の名前に戻ります。ランキングでは、所持金から借金を引きます。'), h('button', { onclick: dish }, '皿洗いで3,000パールかせぐ'))); 
  function pay(n) { S.coins -= n; S.debt -= n; if (S.debt <= 0) { S.debt = 0; S.pet = ''; toast(`完済！「${S.name}」に戻りました`); Snd.se('fan'); } again(); }
}
function dish() { let n = 10; const box = h('div', { style: 'text-align:center;display:grid;gap:12px;justify-items:center' }); const re = () => box.replaceChildren(h('p.big', null, n ? `あと${n}枚、あらってね` : 'ごくろうさま！'), h('button', { style: 'width:190px;height:190px;border-radius:50%;background:radial-gradient(circle,#fff 45%,#cfe9ef 46% 60%,#fff 61%);font-size:20px', onclick: () => { Snd.se('bubble'); if (--n <= 0) { S.coins += 3000; S.st.dish++; save(); closePane(); toast('お給料 3,000パール！'); Snd.se('win'); return; } re(); } }, 'ごしごし')); re(); pane('厨房で皿洗い', h('div', null, h('p', { style: 'text-align:center;margin-bottom:10px' }, 'パールが足りなくなったら、ここで何度でも稼げます。'), box)); }

// ---------- 館内 ----------
const W = 1900, H = 1330, cv = $('#c'), cx = cv.getContext('2d'), P = 3; // 1ドット = 館内の長さで3
let floor;
const SPOT = { slot: [210, 430], roulette: [500, 430], bj: [210, 690], hilo: [500, 690], poker: [210, 950], baccarat: [500, 950], horse: [800, 430], boat: [1100, 430], chohan: [800, 1010], chin: [1100, 1010], four: [1400, 430], memory: [1690, 430], reversi: [1400, 690], darts: [1690, 690], odeko: [1400, 950], kage: [1690, 950] };
const ZC = { casino: ['#d92b3f', '#8e1630'], wa: ['#2f5f9e', '#1d3c6e'], race: ['#1f8f6b', '#125a48'], play: ['#e08a2c', '#a8561a'], mind: ['#6a3fa8', '#3c2170'] };
const DEALER = { slot: 'paru', roulette: 'ruri', bj: 'reiji', hilo: 'samu', poker: 'reiji', baccarat: 'ruri', horse: 'hayate', boat: 'nagi', chohan: 'hachi', chin: 'hachi', four: 'gen', memory: 'mio', reversi: 'gen', darts: 'samu', odeko: 'akane', kage: 'akane' };
const DOT = '"DotGothic16","Zen Maru Gothic",monospace', snap = v => Math.round(v / P) * P, dot = (c, im, x, y) => c.drawImage(im, snap(x), snap(y), im.width * P, im.height * P);
const PAL = ['#ffffff', '#fff6ec', '#fbe9d8', '#f7dcc6', '#ecc6aa', '#3a1836', '#5a1024', '#8e1630', '#b5213a', '#d92b3f', '#f2606c', '#f6c453', '#d99a3a', '#ffe79a', '#6b2a2e', '#8c3c36', '#6fd6e0', '#4bb6cc', '#2b8ea8', '#176e8c', '#0c5a78', '#38a9bd', '#23263d', '#ff7a8a', '#ffb347', '#c98aff', '#ff5c7d', '#ffd8ea', '#eab0e4', '#c98ae0', '#c3b2ae', ...Object.values(ZC).flatMap(([a, b]) => [a, b, Pixel.lt(a, .16)])];
const icoI = {}; function ico(k) { if (icoI[k] === undefined) { icoI[k] = null; const i = new Image(); i.onload = () => { icoI[k] = Pixel.bake(23, 23, 1, x => x.drawImage(i, 0, 0, 23, 23), PAL); }; i.src = 'data:image/svg+xml,' + encodeURIComponent(Icon.game(k, 128)); } return icoI[k]; }
// 角の欠けたドット風の箱
function plate(c, x, y, w, h, fill, line = '#3a1836') { x = snap(x); y = snap(y); w = snap(w); h = snap(h); c.fillStyle = line; c.fillRect(x + P, y, w - 2 * P, h); c.fillRect(x, y + P, w, h - 2 * P); c.fillStyle = fill; c.fillRect(x + 2 * P, y + P, w - 4 * P, h - 2 * P); c.fillRect(x + P, y + 2 * P, w - 2 * P, h - 4 * P); }
const shade = (c, x, y, w) => { c.fillStyle = 'rgba(58,24,54,.24)'; x = snap(x); y = snap(y); c.fillRect(x - w + 2 * P, y - P, 2 * w - 4 * P, P); c.fillRect(x - w, y, 2 * w, P); c.fillRect(x - w + 2 * P, y + P, 2 * w - 4 * P, P); };
function buildFloor() {
  floor = Pixel.bake(Math.ceil(W / P), Math.ceil(H / P), P, paintFloor, PAL); }
function paintFloor(c) {
  let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let y = 240; y < H; y += 76) for (let x = 0; x < W; x += 76) { c.fillStyle = ((x + y - 240) / 76) % 2 ? '#f7dcc6' : '#fbe9d8'; c.fillRect(x, y, 76, 76); c.strokeStyle = '#ecc6aa'; c.lineWidth = 2; c.strokeRect(x, y, 75, 75); }
  const rug = (x, y, w, h, a, b) => { c.fillStyle = b; c.beginPath(); c.roundRect(x, y, w, h, 34); c.fill(); c.fillStyle = a; c.beginPath(); c.roundRect(x + 12, y + 12, w - 24, h - 24, 26); c.fill(); c.save(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 4; for (let j = y; j < y + h + 40; j += 24) for (let i = x + ((j - y) / 24 % 2) * 24; i < x + w + 48; i += 48) for (const q of [24, 14]) { c.beginPath(); c.arc(i, j, q, Math.PI, 0); c.stroke(); } c.restore(); c.strokeStyle = '#f6c453'; c.lineWidth = 4; c.beginPath(); c.roundRect(x + 20, y + 20, w - 40, h - 40, 20); c.stroke(); };
  rug(60, 300, 600, 790, ZC.casino[0], ZC.casino[1]); rug(690, 300, 520, 260, ZC.race[0], ZC.race[1]); rug(690, 880, 520, 260, ZC.wa[0], ZC.wa[1]); rug(1240, 300, 600, 520, ZC.play[0], ZC.play[1]); rug(1240, 840, 600, 250, ZC.mind[0], ZC.mind[1]);
  // 奥の壁と大水槽
  c.fillStyle = '#8e1630'; c.fillRect(0, 0, W, 240); c.fillStyle = '#b5213a'; for (let x = 0; x < W; x += 60) c.fillRect(x, 0, 30, 240);
  for (let i = 0; i < 6; i++) { const x = 40 + i * 312, g = c.createLinearGradient(0, 10, 0, 220); g.addColorStop(0, '#6fd6e0'); g.addColorStop(1, '#0c5a78'); c.fillStyle = '#f6c453'; c.beginPath(); c.roundRect(x - 9, 5, 272, 216, 30); c.fill(); c.fillStyle = g; c.beginPath(); c.roundRect(x, 14, 254, 198, 24); c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.14)'; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x + 30 + k * 80, 0); c.lineTo(x + 62 + k * 80, 0); c.lineTo(x + 10 + k * 80, 220); c.lineTo(x - 50 + k * 80, 220); c.fill(); } for (let k = 0; k < 9; k++) { const a = x + r() * 250, col = ['#ff7a8a', '#ffb347', '#c98aff', '#ff5c7d'][k % 4]; c.strokeStyle = col; c.lineCap = 'round'; for (let j = 0; j < 5; j++) { c.lineWidth = 9 - j; c.beginPath(); c.moveTo(a, 214); c.quadraticCurveTo(a + (r() - .5) * 60, 180, a + (r() - .5) * 74, 150 + r() * 36); c.stroke(); } } c.restore(); }
  c.fillStyle = '#5a1024'; c.fillRect(0, 228, W, 16); c.fillStyle = '#f6c453'; c.fillRect(0, 224, W, 5);
  // 中央の泉
  c.fillStyle = '#c3b2ae'; c.beginPath(); c.ellipse(950, 745, 150, 74, 0, 0, 7); c.fill(); c.fillStyle = '#f6c453'; c.beginPath(); c.ellipse(950, 728, 142, 72, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(950, 722, 132, 64, 0, 0, 7); c.fill(); c.fillStyle = '#38a9bd'; c.beginPath(); c.ellipse(950, 724, 118, 54, 0, 0, 7); c.fill();
}
const me = { x: 830 + Math.random() * 240, y: 850, to: null, go: null, dir: 1, w: 0 }, npcs = ['gen', 'mio', 'nagi', 'puku', 'hoshi'].map((ch, i) => ({ ch, x: 500 + i * 220, y: 1190 + (i % 2) * 50, to: null, wait: i, say: '', sayT: 0, w: 0, dir: 1 }));
const others = new Map(), keys = new Set(), pad = { x: 0, y: 0 }; let vw, vh, dpr, near = '', last = 0, inGame = false, cam = { x: 950, y: 800 }, bubbles = [], talkT = 0;
function size() { dpr = Math.min(3, devicePixelRatio || 1); vw = innerWidth; vh = innerHeight; cv.width = vw * dpr; cv.height = vh * dpr; } addEventListener('resize', size); size();
const zoom = () => Math.max(1, Math.round(Math.max(.62, Math.min(1.25, Math.min(vw / 620, vh / 640))) * P * dpr)) / (P * dpr); // 1ドットが画面でも整数になる倍率
function block(p) { for (const [x, y] of Object.values(SPOT)) { const dx = (p.x - x) / 86, dy = (p.y - y) / 52, d = Math.hypot(dx, dy); if (d < 1) { p.x = x + dx / (d || 1) * 86; p.y = y + dy / (d || 1) * 52; if (d < .01) p.y = y + 52; } } const dx = (p.x - 950) / 160, dy = (p.y - 728) / 84, d = Math.hypot(dx, dy); if (d < 1) { p.x = 950 + dx / d * 160; p.y = 728 + dy / d * 84; } p.x = Math.max(30, Math.min(W - 30, p.x)); p.y = Math.max(285, Math.min(H - 20, p.y)); }
const face = (dx, dy) => Math.abs(dx) > Math.abs(dy) * .8 ? 's' : dy > 0 ? 'd' : 'u';
function walk(p, sp, dt) { if (!p.to) { p.w = 0; return true; } const dx = p.to[0] - p.x, dy = p.to[1] - p.y, d = Math.hypot(dx, dy); if (d < 8) { p.to = null; p.w = 0; return true; } const ox = p.x, oy = p.y, k = Math.min(1, sp * dt / d); p.x += dx * k; p.y += dy * k; block(p); if (Math.hypot(p.x - ox, p.y - oy) < sp * dt * .35) { p.x += (dy > 0 ? 1 : -1) * sp * dt; block(p); p.st = (p.st || 0) + dt; if (p.st > .9) { p.to = null; p.st = 0; } } else p.st = 0; p.w += dt; if (Math.abs(dx) > 4) p.dir = dx > 0 ? 1 : -1; p.f = face(dx, dy); return false; }
cv.addEventListener('pointerdown', e => { if (!entered || inGame) return; const z = zoom(), x = (e.clientX - vw / 2) / z + cam.x, y = (e.clientY - vh / 2) / z + cam.y; const who = [...others.values()].find(o => Math.abs(x - o.x) < 45 && y > o.y - 130 && y < o.y + 24); if (who) { Snd.se('tap'); return Vs.pick(who); } const hit = Object.entries(SPOT).find(([, [a, b]]) => Math.abs(x - a) < 95 && y > b - 150 && y < b + 50); if (hit) { me.to = [hit[1][0], hit[1][1] + 78]; me.go = hit[0]; } else if (S.set.mv === 'tap') { me.to = [x, y]; me.go = null; } });
const typing = e => /INPUT|TEXTAREA/.test(e.target.tagName);
addEventListener('keydown', e => { if (!entered || inGame || typing(e) || !$('#pane').hidden) return; keys.add(e.code); if (/Arrow/.test(e.code)) e.preventDefault(); if ((e.code === 'Space' || e.code === 'Enter') && near && e.target.tagName !== 'BUTTON') { e.preventDefault(); keys.clear(); Games.open(near); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); pad.x = pad.y = 0; });
{ // 画面の十字カーソル。押したまま指をすべらせると向きが変わる
  const p = $('#pad'), go = e => { const r = p.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, d = Math.hypot(x, y); if (d < 12) { pad.x = pad.y = 0; } else { const a = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * Math.PI / 4; pad.x = Math.round(Math.cos(a)); pad.y = Math.round(Math.sin(a)); } p.dataset.d = (pad.y < 0 ? 'u' : pad.y > 0 ? 'd' : '') + (pad.x < 0 ? 'l' : pad.x > 0 ? 'r' : ''); }, up = () => { pad.x = pad.y = 0; p.dataset.d = ''; };
  p.addEventListener('pointerdown', e => { e.preventDefault(); try { p.setPointerCapture(e.pointerId); } catch {} go(e); }); p.addEventListener('pointermove', e => { if (e.buttons) go(e); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) p.addEventListener(k, up); p.addEventListener('contextmenu', e => e.preventDefault());
}
function person(c, ch, x, y, w, dir, nm, col, alt, say, f = 'd') {
  const blink = (performance.now() + ch.charCodeAt(1) * 531 + x) % 3700 < 130, im = Pixel.person(ch, f, w ? [1, 0, -1, 0][Math.floor(w * 8) % 4] : 0, alt, blink); x = snap(x); y = snap(y); shade(c, x, y - P, 30);
  if (f === 's' && dir < 0) { c.save(); c.translate(x, 0); c.scale(-1, 1); dot(c, im, -54, y - 135); c.restore(); } else dot(c, im, x - 54, y - 135);
  c.textAlign = 'center'; if (nm) { c.font = '16px ' + DOT; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.fillStyle = col; c.strokeText(nm, x, y + 21); c.fillText(nm, x, y + 21); }
  if (say) { c.font = '16px ' + DOT; const q = c.measureText(say).width + 30; plate(c, x - q / 2, y - 174, q, 33, '#fff'); c.fillStyle = '#3a1836'; c.fillRect(x - P, snap(y - 141), 2 * P, P); c.fillText(say, x, snap(y - 174) + 22); }
}
const tbl = {}; function table(c, k, t) {
  const [x, y] = SPOT[k], g = Games.LIST.find(g => g.id === k), [a, b] = ZC[g.zone], on = near === k;
  person(c, DEALER[k], x, y - 20, 0, 1); shade(c, x, y + 45, 84);
  dot(c, tbl[g.zone] ||= Pixel.bake(64, 36, P, c => { const e = (cy, rx, ry, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(96, cy, rx, ry, 0, 0, 7); c.fill(); }; e(66, 88, 37, '#3a1836'); c.fillRect(8, 40, 176, 28); e(65, 85, 34, '#6b2a2e'); c.fillRect(11, 40, 170, 26); c.fillStyle = '#8c3c36'; for (let i = 0; i < 8; i++) c.fillRect(20 + i * 21, 58, 9, 34 - Math.abs(i - 3.5) * 5); e(42, 93, 40, '#3a1836'); e(41, 90, 37, '#f6c453'); e(40, 80, 31, b); e(38, 74, 27, a); e(33, 52, 16, Pixel.lt(a, .16)); e(36, 52, 16, a); }, PAL), x - 96, y - 54);
  const im = ico(k); if (im) dot(c, im, x - 34, y - 54 + (on && !calm ? Math.sin(t * 6) * 5 : 0));
  c.font = '18px ' + DOT; const w = c.measureText(g.nm).width + 30; plate(c, x - w / 2, y + 27, w, 33, on ? '#f6c453' : '#fff6ec'); c.fillStyle = '#3a1836'; c.textAlign = 'center'; c.fillText(g.nm, x, snap(y + 27) + 23);
}
const FISH = ['#ffb347', '#ff7a8a', '#ffffff', '#ffe79a'].map(k => Pixel.bake(12, 6, 1, c => { c.fillStyle = k; c.fillRect(4, 1, 7, 4); c.fillRect(5, 0, 5, 6); c.fillRect(0, 0, 2, 2); c.fillRect(0, 4, 2, 2); c.fillRect(1, 1, 4, 4); c.fillStyle = '#3a1836'; c.fillRect(9, 2, 1, 1); }, PAL));
const PEARL = Pixel.bake(30, 30, 1, c => { const e = (x, y, q, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); }; e(15, 15, 15, '#3a1836'); e(15, 15, 14, '#c98ae0'); e(14, 14, 12, '#eab0e4'); e(13, 13, 9.5, '#ffd8ea'); e(10, 9, 3.6, '#ffffff'); }, PAL);
const RING = [2, 3, 4].map(q => { const n = q * 2 + 1; return Pixel.bake(n, n, 1, c => { c.fillStyle = '#fff'; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - q, y - q); if (d <= q + .3 && d > q - .75) c.fillRect(x, y, 1, 1); } }, ['#ffffff']); });
const CHAT = ['今日はツイてる！', 'スロットが熱いらしい', 'ルリさま、きれい…', '次のレース、本命で', 'あと一回だけ…', 'アカネと勝負？ 正気？', '丁！ いや、半！'];
function frame(ms) {
  requestAnimationFrame(frame); const t = ms / 1000, dt = Math.min(.05, t - last); last = t; if (!entered || inGame || !$('#gacha').hidden) return;
  const kx = (keys.has('ArrowRight') || keys.has('KeyD')) - (keys.has('ArrowLeft') || keys.has('KeyA')) + pad.x, ky = (keys.has('ArrowDown') || keys.has('KeyS')) - (keys.has('ArrowUp') || keys.has('KeyW')) + pad.y;
  if (kx || ky) { me.to = null; me.go = null; const q = Math.hypot(kx, ky); me.x += kx / q * 310 * dt; me.y += ky / q * 310 * dt; block(me); me.w += dt; me.f = face(kx, ky); if (kx) me.dir = kx; } else if (walk(me, 310, dt) && me.go) { const k = me.go; me.go = null; if (Math.hypot(me.x - SPOT[k][0], me.y - SPOT[k][1]) < 150) Games.open(k); }
  for (const n of npcs) if (walk(n, 90, dt)) { n.wait -= dt; if (n.wait < 0) { n.wait = 2 + Math.random() * 5; n.to = [100 + Math.random() * 1700, 580 + Math.random() * 700]; if (Math.random() < .4) { n.say = CHAT[Math.floor(Math.random() * CHAT.length)]; n.sayT = t + 3; } } }
  let nk = '', nd = 128; for (const [k, [x, y]] of Object.entries(SPOT)) { const d = Math.hypot(me.x - x, me.y - y - 20); if (d < nd) { nd = d; nk = k; } } if (nk !== near) { near = nk; const b = $('#near'); b.hidden = !nk; if (nk) b.replaceChildren(h('span', { html: Icon.game(nk, 42) }), Games.LIST.find(g => g.id === nk).nm + 'で勝負'); }
  const z = zoom(), hw = vw / 2 / z, hh = vh / 2 / z; const cl = (v, a, b) => a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v)); cam.x += (cl(me.x, hw, W - hw) - cam.x) * Math.min(1, dt * 7); cam.y += (cl(me.y - 60, hh - 60, H + 70 - hh) - cam.y) * Math.min(1, dt * 7);
  const c = cx, k = z * dpr; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.fillStyle = '#5a1024'; c.fillRect(0, 0, cv.width, cv.height); c.setTransform(k, 0, 0, k, Math.round(cv.width / 2 - cam.x * k), Math.round(cv.height / 2 - cam.y * k)); c.drawImage(floor, 0, 0, floor.width * P, floor.height * P);
  for (let i = 0; i < 12; i++) { const x = (t * (22 + i * 5) + i * 311) % 2100 - 100, y = 56 + (i * 47) % 120 + Math.sin(t * 1.5 + i) * 8; if ((x - 30) % 312 > 250 || (x - 30) % 312 < 40) continue; dot(c, FISH[i % 4], x - 22, y - 9); }
  const L = []; for (const k in SPOT) L.push([SPOT[k][1], () => table(c, k, t)]);
  L.push([735, () => { const b = calm ? 0 : Math.sin(t * 1.4) * 7; c.fillStyle = '#fff'; for (let i = 0; i < 12; i++) { const q = (t * .5 + i / 12) % 1, a = i * 2.4, w = q < .5 ? 2 * P : P; c.fillRect(snap(950 + Math.cos(a) * 80 * q), snap(712 - Math.sin(q * 3.14) * 90 + q * 14), w, w); } dot(c, PEARL, 905, 591 + b); if (!calm) for (let i = 0; i < 4; i++) { const q = (t * .7 + i / 4) % 1, x = snap(950 + [-62, 58, -44, 66][i]), y = snap(612 + [0, -14, 52, 40][i] + b); c.fillStyle = '#ffe79a'; if (q < .4) { c.fillRect(x - P, y, 3 * P, P); c.fillRect(x, y - P, P, 3 * P); } } }]);
  for (const n of npcs) if (n.ch !== S.ch) L.push([n.y, () => person(c, n.ch, n.x, n.y, n.w, n.dir, '', '', 0, t < n.sayT ? n.say : '', n.f)]);
  for (const o of others.values()) { const d = o.d, tx = Number(d.x) || 950, ty = Number(d.y) || 860, q = Math.min(1, dt * 9), dx = tx - o.x, dy = ty - o.y; o.x += dx * q; o.y += dy * q; const mv = Math.abs(dx) + Math.abs(dy) > 4; if (mv) o.f = face(dx, dy); o.w = mv ? (o.w || 0) + dt : 0; if (Math.abs(dx) > 3) o.dir = dx > 0 ? 1 : -1; const g = Games.LIST.find(g => g.id === d.g), say = Array.isArray(d.e) && Date.now() - o.eAt < 4000 ? String(d.e[1]).slice(0, 14) : d.g === 'vs' ? '対戦中' : g ? `${g.nm}で勝負中` : ''; L.push([o.y, () => person(c, byId[d.ch] ? d.ch : 'hoshi', o.x, o.y, o.w, o.dir || 1, String(d.name || 'ななし').slice(0, 8), '#1f6fa8', !!d.alt, say, o.f)]); }
  L.push([me.y, () => person(c, S.ch, me.x, me.y, me.w, me.dir, nick(), '#d92b3f', S.own[S.ch].alt, t < talkT ? me.say : '', me.f)]); L.sort((a, b) => a[0] - b[0]).forEach(l => l[1]());
  if (!calm) { if (bubbles.length < 26 && Math.random() < .12) bubbles.push({ x: cam.x + (Math.random() - .5) * 2 * hw, y: cam.y + hh + 20, r: 3 + Math.random() * 9 }); bubbles = bubbles.filter(b => b.y > cam.y - hh - 20); for (const b of bubbles) { b.y -= dt * (30 + b.r * 6); c.globalAlpha = .75; dot(c, RING[Math.min(2, Math.floor(b.r / 4.5))], b.x + Math.sin(b.y / 26) * 7, b.y); c.globalAlpha = 1; } }
}
requestAnimationFrame(frame);

// ---------- いっしょに来ている人 ----------
let room = null, pub = {}; const sid = Math.random().toString(36).slice(2, 12);
function share(x = {}) { if (!room || !entered) return; const n = { ...card(), sid, alt: S.own[S.ch].alt ? 1 : 0, g: inGame || '', ...x }; delete n.at; const p = {}; for (const k in n) if (JSON.stringify(n[k]) !== JSON.stringify(pub[k])) p[k] = pub[k] = n[k]; if (Object.keys(p).length) room.presence(p).catch(() => {}); }
setInterval(() => share({ x: Math.round(me.x), y: Math.round(me.y) }), 110);
(async () => { try { room = await window.claude?.use?.('room'); } catch {} if (!room) return; const seen = new Set(); const f = ({ peers }) => { const live = new Set(); for (const p of peers) { if (p.sameTab || p.kind === 'agent' || !p.presence?.name) continue; live.add(p.peer); const o = others.get(p.peer) || { x: Number(p.presence.x) || 950, y: Number(p.presence.y) || 860 }; if (Array.isArray(p.presence.e) && p.presence.e[0] !== o.eId) { if (o.eId !== undefined || !seen.has(p.peer)) o.eAt = Date.now(); o.eId = p.presence.e[0]; } o.d = p.presence; o.by = p.by; if (!seen.has(p.peer)) { seen.add(p.peer); if (entered) toast(`${String(p.presence.name).slice(0, 8)}さんが来場しました`); } others.set(p.peer, o); } for (const k of others.keys()) if (!live.has(k)) { others.delete(k); seen.delete(k); } if (paneRank) fillRank(); }; room.onPeers(f, () => { room = null; others.clear(); }); share(); })();
const EMO = ['よろしく！', 'すごい！', 'ドンマイ！', 'いっしょに勝負！'];

const emote = t => { me.say = t; talkT = performance.now() / 1000 + 3; share({ e: [Date.now(), t] }); Snd.voice(byId[S.ch], t); };

// ---------- 起動 ----------
let loaded = false;
async function boot() {
  let c = window.claude; try { [db, user] = await Promise.all([c?.use?.('db'), c?.use?.('user')]); } catch {}
  if (db && user) try {
    uid = await user.id(); if (!uid) throw 0; if (S.uid && S.uid !== uid) { S = fresh(); keepPic(null); } // 同じ端末を別の人が使ったとき
    const s = await db.doc(`data/users/${uid}/main`).get(), d = s.exists && s.data(); if (d && okSave(d) && (d.rev || 0) > S.rev) { S = merge(JSON.parse(JSON.stringify(d))); if (entered) { save(); toast('保存された記録を読みこみました'); } }
    if (s.exists || !s.metadata?.fromCache) { dbReady = true; saveNote = NOTE; } S.uid = uid;
    db.collection('rank').orderBy('coins', 'desc').limit(60).onSnapshot(q => { rows = q.docs.map(d => clean(d.id, d.data())); if (paneRank) fillRank(); }, () => {});
    // 書きこめない招待客の記録は、編集できる人の画面が代わりに残す
    if ((await user.canEdit?.()) ?? false) setInterval(async () => { for (const o of others.values()) if (o.by && o.d?.name) { const r = rows.find(r => r.id === o.by), n = clean(o.by, o.d); if (!r || r.coins !== n.coins) try { await db.doc(`rank/${o.by}`).set({ name: n.name, coins: n.coins, best: n.best, ch: n.ch, lv: n.lv, wins: 0, vs: n.vs, msg: n.msg, pv: 0, at: Date.now() }); } catch {} } }, 25000);
  } catch {}
  loaded = true; if (entered) { if (dbReady) seat(S.rev); } else ready();
}
function ready() { if (entered) return; $('#st').textContent = S.name ? `おかえりなさい。所持金 ${fmt(S.coins)}パール` : 'はじめての方には 10,000パールをプレゼント。'; if (!$('#nm').value) $('#nm').value = S.name; if (window.Cloud && dbReady && !S.name && !$('#old')) $('#st').after(h('button', { id: 'old', onclick: oldBtn }, '前の記録で続ける')); if (S.name) $('#old')?.remove(); }
boot(); setTimeout(() => { if (!loaded) ready(); }, 4000);
$('#title .cast').append(img('reiji'), img('akane'), img('ruri')); if (S.name) $('#nm').value = S.name;
$('#ic').innerHTML = Icon.coin(24); $('#ig').innerHTML = Icon.gem(24);
$('#nav').append(...[['map', '台一覧', openMap], ['vs', '対戦', () => Vs.open()], ['ga', 'ガチャ', openGacha], ['ch', '仲間', openCast], ['ms', '日課', openMission], ['rk', '順位', openRank], ['st', '設定', openSet]].map(([k, t, f]) => h('button', { 'data-k': k, onclick: () => { Snd.se('tap'); f(); } }, h('span', { html: Icon.ui(k, 30) }), t)));
$('#bank').onclick = () => { Snd.se('tap'); bank(); };
{ const l = h('div', { hidden: true }, EMO.map(t => h('button', { onclick: () => { l.hidden = true; emote(t); } }, t))); $('#emo').append(l, h('button', { onclick: () => { l.hidden = !l.hidden; } }, 'ひとこと')); }
$('#me').onclick = () => { Snd.se('tap'); Prof.edit(); }; $('#near').onclick = () => near && Games.open(near);
$('#enter').onclick = () => { Snd.init(); Object.assign(Snd.cfg, S.set); Snd.vol(); S.name = $('#nm').value.trim() || S.name || 'たびびと'; entered = true; $('#title').remove(); buildFloor(); $('#pad').classList.toggle('off', S.set.mv === 'tap'); for (const s of ['#hud', '#nav', '#pad']) $(s).hidden = false; $('#emo').hidden = !room; setInterval(() => { $('#emo').hidden = !room || !!inGame; }, 1000); Snd.bgm('lobby'); const r0 = S.rev; save(); if (dbReady) seat(r0); Snd.voice(byId.ruri, `ようこそ、竜宮カジノへ`); login(); setTimeout(rest, 36e5); };
$('#nm').addEventListener('keydown', e => { if (e.key === 'Enter') $('#enter').click(); });
function rest() { toast(`${byId[S.ch].nm}「もう1時間も遊んだよ。ちょっと休憩しない？」`); setTimeout(rest, 36e5); }
document.addEventListener('pointerdown', () => { if (entered) Snd.init(); });
globalThis.App = { ava, setPic, openRank, openChar: () => openChar(byId[S.ch]), hasPic: () => !!(myPic || S.pv), fillRank: () => paneRank && fillRank(), get uid() { return uid; }, others, sid, share, pane, closePane, clean, EMO, emote, inGame: () => inGame, get entered() { return entered; }, get room() { return room; }, load(o) { if (!okSave(o)) return false; const r = S.rev; S = merge(o); S.rev = Math.max(r, S.rev) + 1; S.uid = uid; save(); return true; }, $, h, fmt, img, toast, save, mission, rank, level, perkPct, addGems, lucky, dish: bank, nick, day, DEALER, ZC, calm, sleep, bondLv, get S() { return S; }, setGame(v) { inGame = v; $('#near').hidden = true; near = ''; for (const s of ['#hud', '#nav', '#pad']) $(s).hidden = !!v; pad.x = pad.y = 0; share(); if (!v && window.Cloud && dbReady && S.st.plays >= 5 && !S.set.cd) setTimeout(() => { if (!inGame && $('#pane').hidden) moveOut(); }, 900); if (!v) { me.to = null; keys.clear(); } } };
})();
