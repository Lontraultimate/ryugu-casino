// 人どうしの対戦。おたがいの「いまの状態」に、申しこみ(q)・返事(r)・出した手(m)をのせて進める。
// 乱数は申しこみ番号から作るので、両方の画面で同じ札・同じ盤になる。
(() => {
const { $, h, fmt, img, toast, pane, closePane, share, others, sid } = App, { byId } = Art, O = Odds, { cardEl, dice, label, RK, CL } = Games.ui;
const THINK = 90, GONE = 25; // 考える時間(秒)と、相手が消えてから勝ちになるまで(秒)
const text = (v, n) => String(v ?? '').slice(0, n), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const seeded = s => { let a = 2166136261; for (const c of s) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return n => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return Math.floor(((t ^ t >>> 14) >>> 0) / 4294967296 * n); }; };
const mixUp = (a, r) => { for (let i = a.length; i-- > 1;) { const j = r(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const win = why => ({ k: 'win', why }), lose = why => ({ k: 'lose', why }), draw = why => ({ k: 'draw', why });

// ================= 対戦できる勝負 =================
// play(a): a.mine(準備)=自分の手を待って送る / a.theirs(検査)=相手の手を待つ / a.first=自分が先手
const G = {
  four: { nm: '四目ならべ', ic: 'four', rule: '交互にコマを落とし、たて・よこ・ななめに4つならべたら勝ち。\nあなたは赤、相手は黄。先手はくじで決まります。', async play(a) {
    const g = Array(42).fill(0), bd = h('div.b4'); let tap = null; a.ctx.ga.append(bd, a.ctx.msgEl); const fall = x => { for (let y = 5; y >= 0; y--) if (!g[y * 7 + x]) return y * 7 + x; return -1; };
    const line = p => { for (let y = 0; y < 6; y++) for (let x = 0; x < 7; x++) for (const [c, d] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const l = [0, 1, 2, 3].map(k => [x + c * k, y + d * k]); if (l.every(([X, Y]) => X < 7 && Y >= 0 && Y < 6 && g[Y * 7 + X] === p)) return l.map(([X, Y]) => Y * 7 + X); } };
    const show = w => bd.replaceChildren(...g.map((v, i) => h('button' + (v ? '.p' + v : '') + (w?.includes(i) ? '.w' : ''), { 'aria-label': `${i % 7 + 1}列`, onclick: () => { if (tap && fall(i % 7) >= 0) tap(i % 7); } }))); show();
    for (let n = 0; n < 42; n++) { const me = a.first === (n % 2 === 0), x = me ? await a.mine(ok => { tap = ok; }) : await a.theirs(v => int(v, 0, 6) && fall(v) >= 0); tap = null; g[fall(x)] = me ? 1 : 2; Snd.se('stop'); const w = line(me ? 1 : 2); show(w); if (w) return me ? win('4つならんだ！') : lose('4つならべられた。'); } return draw('盤がうまった。');
  } },
  reversi: { nm: 'リバーシ', ic: 'reversi', rule: '6×6の盤で、相手の石をはさんでひっくり返します。\nあなたは赤、相手は白。置けないときは自動でパス。\n最後に石が多いほうの勝ちです。', async play(a) {
    let g = Array(36).fill(0), tap = null; const F = a.first ? 1 : 2; g[15] = g[20] = F; g[14] = g[21] = 3 - F; const bd = h('div.rv'), sc = label(''); a.ctx.ga.append(sc, bd, a.ctx.msgEl);
    const flips = (i, p) => { if (g[i]) return []; const out = []; for (let d = -1; d < 2; d++) for (let e = -1; e < 2; e++) { if (!d && !e) continue; const l = []; let x = i % 6 + d, y = (i / 6 | 0) + e; while (x >= 0 && x < 6 && y >= 0 && y < 6 && g[y * 6 + x] === 3 - p) { l.push(y * 6 + x); x += d; y += e; } if (l.length && x >= 0 && x < 6 && y >= 0 && y < 6 && g[y * 6 + x] === p) out.push(...l); } return out; }, can = p => g.some((_, i) => flips(i, p).length), cnt = p => g.filter(v => v === p).length;
    const show = my => { sc.textContent = `あなた ${cnt(1)}　${a.nm} ${cnt(2)}`; bd.replaceChildren(...g.map((v, i) => h('button' + (v ? '.p' + v : my && flips(i, 1).length ? '.ok' : ''), { 'aria-label': `${(i / 6 | 0) + 1}段${i % 6 + 1}`, onclick: () => { if (tap && flips(i, 1).length) tap(i); } }, h('i')))); };
    for (let p = F; can(1) || can(2); p = 3 - p) { if (!can(p)) { toast(p === 1 ? '置けるところがないのでパス' : '相手はパス'); continue; } show(p === 1); const i = p === 1 ? await a.mine(ok => { tap = ok; }) : await a.theirs(v => int(v, 0, 35) && flips(v, 2).length); tap = null; for (const f of flips(i, p)) g[f] = p; g[i] = p; Snd.se('stop'); show(); }
    show(); const x = cnt(1), y = cnt(2); return x > y ? win(`${x}対${y}。`) : x < y ? lose(`${x}対${y}。`) : draw(`${x}対${y}。`);
  } },
  memory: { nm: '神経衰弱', ic: 'memory', rule: '札を2枚めくり、同じ仲間がそろえばもらえて、もう一度めくれます。\n20枚、10組。多くとったほうの勝ちです。', async play(a) {
    const k = mixUp(Art.CHARS.map(c => c.id), a.rnd).slice(0, 10), c = mixUp([...k, ...k], a.rnd), got = [], pt = [0, 0], bd = h('div.mm'), sc = label(''); let up = [], tap = null; a.ctx.ga.append(sc, bd, a.ctx.msgEl);
    const show = () => { sc.textContent = `あなた ${pt[0]}組　${a.nm} ${pt[1]}組`; bd.replaceChildren(...c.map((id, i) => { const o = up.includes(i) || got[i]; return h('button.cd' + (o ? '' : '.bk'), { 'aria-label': o ? byId[id].nm : 'ふせた札', style: o ? `background:${byId[id].bgc[1]};${got[i] ? 'opacity:.35' : ''}` : '', onclick: () => { if (tap && !got[i] && !up.includes(i)) tap(i); } }, o && img(id, { mode: 'face' })); })); }; show();
    for (let me = a.first; pt[0] + pt[1] < 10;) { for (let q = 0; q < 2; q++) { const i = me ? await a.mine(ok => { tap = ok; }) : await a.theirs(v => int(v, 0, 19) && !got[v] && !up.includes(v)); tap = null; up.push(i); Snd.se('card'); show(); } await a.ctx.wait(900); if (c[up[0]] === c[up[1]]) { got[up[0]] = got[up[1]] = 1; pt[me ? 0 : 1]++; Snd.se(me ? 'win' : 'push'); } else me = !me; up = []; show(); }
    return pt[0] > pt[1] ? win(`${pt[0]}対${pt[1]}。`) : pt[0] < pt[1] ? lose(`${pt[0]}対${pt[1]}。`) : draw('5対5。');
  } },
  chin: { nm: 'チンチロ', ic: 'chin', rule: 'サイコロ3つを丼に投げて、役の強さをくらべます。役が出るまで3回まで振れます。\n強い順に、ピンゾロ、アラシ、シゴロ、2つそろった残りの目、目なし、ヒフミ。\n2本先に取ったほうの勝ち。', async play(a) {
    const mk = () => h('div', { style: 'width:230px;height:120px;border-radius:50%;background:radial-gradient(ellipse,#3f7fbe 0 55%,#2f5f9e 56% 78%,#fff6e6 79%);display:grid;place-items:center;border:4px solid #3a1836' }), ob = mk(), mb = mk(), ot = label(a.nm), mt = label('あなた'), sc = label(''); a.ctx.ga.append(sc, ot, ob, a.ctx.msgEl, mb, mt); const pt = [0, 0], small = (d, r) => { const e = dice(d, r); e.innerHTML = d.map(n => Icon.die(n, 44)).join(''); return e; }, any = () => [1, 2, 3].map(() => O.R(6) + 1);
    const show = () => { sc.textContent = `あなた ${pt[0]}本　${a.nm} ${pt[1]}本（2本先取）`; }; show();
    const turn = async me => { let j; for (let i = 0; i < 3; i++) { if (me) await a.mine(ok => a.ctx.acts([[`振る（残り${3 - i}回）`, () => ok(1), { go: 1 }]]), i ? '目なし。もう一回！' : 'あなたの番です'); else await a.theirs(v => v === 1); a.ctx.acts([]); const d = [a.rnd(6) + 1, a.rnd(6) + 1, a.rnd(6) + 1], b = me ? mb : ob; Snd.se('dice'); for (let q = 0; q < 6; q++) { b.replaceChildren(small(any(), 1)); await a.ctx.wait(90); } b.replaceChildren(small(d)); Snd.se('cup'); j = O.chinJudge(d); (me ? mt : ot).textContent = `${me ? 'あなた' : a.nm} ${O.chinName(j)}`; await a.ctx.wait(700); if (j.k !== 'n') break; } return j; };
    for (let n = 0; n < 9 && Math.max(...pt) < 2; n++) { const f = a.first === (n % 2 === 0), x = await turn(f), y = await turn(!f), [m, o] = f ? [x, y] : [y, x]; if (m.v > o.v) pt[0]++; else if (m.v < o.v) pt[1]++; show(); a.ctx.msg(m.v > o.v ? '1本とった！' : m.v < o.v ? '1本とられた…' : 'あいこ'); Snd.se(m.v > o.v ? 'win' : 'push'); await a.ctx.wait(1300); }
    return pt[0] > pt[1] ? win(`${pt[0]}対${pt[1]}。`) : pt[0] < pt[1] ? lose(`${pt[0]}対${pt[1]}。`) : draw(`${pt[0]}対${pt[1]}。`);
  } },
  odeko: { nm: 'おでこポーカー', ic: 'odeko', rule: '札を1枚ずつ、おでこに当てます。相手の札は見えますが、自分の札は見えません。Aが最弱、Kが最強。\n同時に「勝負」か「降りる」をえらびます。両方が勝負なら、強いほうに2点。片方だけ降りたら、降りなかったほうに1点。\n先に5点、または8回で点の多いほうの勝ち。下のひとことで、相手をだましてもかまいません。', async play(a) {
    const oc = h('div.hand'), mc = h('div.hand'), sc = label(''), mt = label(''); a.ctx.ga.append(sc, label(a.nm + 'の札'), oc, a.ctx.msgEl, mc, mt); const pt = [0, 0];
    for (let n = 0; n < 8 && Math.max(...pt) < 5; n++) { const x = { r: a.rnd(13) + 1, s: a.rnd(4) }, y = { r: a.rnd(13) + 1, s: a.rnd(4) }, [m, o] = a.first ? [x, y] : [y, x]; sc.textContent = `${n + 1}回目　あなた ${pt[0]}点　${a.nm} ${pt[1]}点`; oc.replaceChildren(cardEl(o)); mc.replaceChildren(cardEl()); mt.textContent = 'あなたの札（見えません）'; Snd.se('card');
      const [p, q] = await a.both(ok => a.ctx.acts([['降りる', () => ok(0)], ['勝負', () => ok(1), { go: 1 }]]), v => v === 0 || v === 1, '勝負する？ それとも降りる？'); Snd.se('heart'); a.ctx.msg('……'); await a.ctx.wait(700); mc.replaceChildren(cardEl(m)); mt.textContent = 'あなたの札'; Snd.se('card');
      const t = p && q ? m.r > o.r ? [2, 0] : m.r < o.r ? [0, 2] : [0, 0] : p ? [1, 0] : q ? [0, 1] : [0, 0]; pt[0] += t[0]; pt[1] += t[1]; sc.textContent = `${n + 1}回目　あなた ${pt[0]}点　${a.nm} ${pt[1]}点`; a.ctx.msg((p && q ? `${RK[m.r]} 対 ${RK[o.r]}` : p ? '相手が降りた' : q ? 'あなたが降りた' : 'おたがいに降りた') + (t[0] ? `　あなたに${t[0]}点` : t[1] ? `　相手に${t[1]}点` : '')); Snd.se(t[0] ? 'win' : 'push'); await a.ctx.wait(2100); }
    return pt[0] > pt[1] ? win(`${pt[0]}対${pt[1]}。`) : pt[0] < pt[1] ? lose(`${pt[0]}対${pt[1]}。`) : draw(`${pt[0]}対${pt[1]}。`);
  } },
  kage: { nm: '影札', ic: 'kage', rule: '鮫は蛸に、蛸は蟹に、蟹は鮫に勝ちます。\n札は5枚ずつ、中身は運まかせ。相手の残り枚数は見えますが、どれを出すかは見えません。\n同時に1枚ずつ出して5回勝負。勝ち数の多いほうの勝ちです。下のひとことで、相手をゆさぶりましょう。', async play(a) {
    const NM = ['鮫', '蛸', '蟹'], h1 = Array.from({ length: 5 }, () => a.rnd(3)).sort(), h2 = Array.from({ length: 5 }, () => a.rnd(3)).sort(), [m, o] = a.first ? [h1, h2] : [h2, h1], oh = h('div.hand'), tb = h('div.hand'), mh = h('div.hand'), sc = label(''); let w = 0, l = 0, tap = null; a.ctx.ga.append(h('p.note', null, '鮫 ＞ 蛸 ＞ 蟹 ＞ 鮫'), oh, tb, a.ctx.msgEl, sc, mh);
    const K = (i, f) => { const e = h((f ? 'button' : 'div') + '.cd', { style: 'display:grid;place-items:center;background:#fff6ec', 'aria-label': NM[i], html: Icon.kage(i, 50) }); if (f) e.onclick = f; return e; }, show = () => { sc.textContent = `${w}勝 ${l}敗　相手の残り ${[0, 1, 2].map(i => NM[i] + o.filter(x => x === i).length).join('　')}`; oh.replaceChildren(...o.map(() => h('div.cd.bk'))); mh.replaceChildren(...m.map(c => K(c, () => tap?.(c)))); }; show();
    while (m.length) { const [p, q] = await a.both(ok => { tap = ok; }, v => o.includes(v), '出す札をタップ'); tap = null; m.splice(m.indexOf(p), 1); o.splice(o.indexOf(q), 1); show(); tb.replaceChildren(K(p), h('b', { style: 'align-self:center;font-size:22px' }, '対'), h('div.cd.bk')); Snd.se('heart'); a.ctx.msg('……'); await a.ctx.wait(900); tb.lastChild.replaceWith(K(q)); Snd.se('card'); const z = O.beats(p, q); if (z > 0) w++; if (z < 0) l++; show(); a.ctx.msg(z > 0 ? '勝ち！' : z < 0 ? '負け…' : 'あいこ'); await a.ctx.wait(1200); }
    return w > l ? win(`${w}勝${l}敗。`) : w < l ? lose(`${w}勝${l}敗。`) : draw(`${w}勝${l}敗。`);
  } },
};

// ================= 進行 =================
const find = id => { for (const o of others.values()) if (o.d?.sid === id) return o; }, busy = o => !!o.d?.g, self = o => !!o.by && o.by === App.uid;
let M = null, ask = null, invite = null; const seen = new Set(); // M:いまの対戦 ask:自分の申しこみ invite:受けた申しこみ
function begin(o, q, host) {
  const g = G[q.g], P = { id: q.id, sid: o.d.sid, mv: [], got: 0, wait: null, mine: null, last: Date.now(), on: 0 }, nm = text(o.d.name, 8) || 'ななし', rnd = seeded(q.id), coin = rnd(2) === 0, ch = byId[o.d.ch] ? o.d.ch : 'hoshi'; $('#pane').hidden = true; $('#pane').replaceChildren(); if (App.inGame()) Games.close(); M = P; const push = v => { P.mv.push(v); share({ m: { id: P.id, mv: [...P.mv] } }); };
  share({ q: null, m: { id: P.id, mv: [] } }); const def = { id: 'vs-' + q.g, nm: g.nm, zone: 'mind', perk: '', rule: g.rule + `\n1手${THINK}秒まで。接続が${GONE}秒切れた人は負けになります。`, open(ctx) {
    P.ctx = ctx; const tm = h('p.note', { id: 'vt' }), a = { ctx, nm, rnd, first: coin === host, theirs(ok, t = `${nm}さんの番です`) { ctx.msg(t); return new Promise((y, n) => { P.wait = { ok, y, n, t: Date.now() }; }); }, mine(set, t = 'あなたの番です') { ctx.msg(t); Snd.se('open'); return new Promise((y, n) => { P.mine = { n, t: Date.now() }; set(v => { if (!P.mine) return; P.mine = null; ctx.acts([]); push(v); y(v); }); }); }, async both(set, ok, t) { const w = a.theirs(ok, t); w.catch(() => {}); const v = await a.mine(set, t); ctx.msg(`${nm}さんを待っています…`); return [v, await w]; } }; P.tm = tm;
    (async () => { if (!ctx.start(q.v)) { P.out = 1; share({ m: { id: P.id, mv: [], out: 1 } }); return Games.close(); } ctx.say(byId[ch].q[0]); let r; try { r = await g.play(a); } catch (e) { if (e === CL || ctx.dead) return; if (!e?.k) { console.error(e); e = draw('通信がうまくいかず、引き分けにしました。'); } r = e; } if (ctx.dead) return; P.fin = 1; P.mine = P.wait = null; tm.textContent = ''; if (r.quit) share({ m: { id: P.id, mv: [...P.mv], out: 1 } }); ctx.end(r.k === 'win' ? q.v * 2 : r.k === 'draw' ? q.v : 0, q.v, r.why); ctx.acts([['席を立つ', () => Games.close()], ['もう一回！', () => { const o = find(P.sid); if (!o) return toast('相手はもういません'); send(o, q.g, q.v); }, { go: 1 }]]); })();
    setTimeout(() => ctx.ga.append(tm), 0); return () => { if (!P.fin && !P.out) share({ m: { id: P.id, mv: [...P.mv], out: 1 } }); if (M === P) M = null; };
  } };
  Games.open('vs', { g: def, d: ch, nm, v: q.v }); Snd.se('fan');
}
function tick() {
  if (!App.entered) return; const now = Date.now(), online = App.room && !App.room.off;
  // 対戦中
  const P = M; if (P && !P.fin && P.ctx) { const o = find(P.sid), m = o?.d.m, same = m && m.id === P.id && Array.isArray(m.mv); if (o) P.last = now; if (!online) P.lost ||= now; else if (P.lost) { P.lost = 0; P.last = now; }
    const stop = r => { const n = P.wait?.n || P.mine?.n; P.wait?.n(r); P.mine?.n(r); if (!n) P.stop = r; }; if (P.stop && (P.wait || P.mine)) stop(P.stop);
    if (P.wait && same && m.mv.length > P.got) { const v = m.mv[P.got], w = P.wait; if (w.ok(v)) { P.got++; P.wait = null; w.y(v); } else stop(draw('相手の画面と合わなくなったので、引き分けにしました。')); }
    else if (same && m.out) stop(win('相手が降参しました。')); else if (P.lost && now - P.lost > GONE * 1000) stop({ ...lose('自分の通信が切れたので、負けになりました。'), quit: 1 }); else if (!o && online && now - P.last > GONE * 1000) stop(win('相手の接続が切れました。')); else if (P.wait && !P.mine && now - P.wait.t > (THINK + 30) * 1000) stop(win('相手の時間切れです。'));
    if (P.mine && now - P.mine.t > THINK * 1000) stop({ ...lose('時間切れです。'), quit: 1 }); if (P.tm) { const s = P.mine ? Math.ceil(THINK - (now - P.mine.t) / 1000) : 99; P.tm.textContent = s <= 30 ? `残り ${s}秒` : !o && online ? '相手の接続を待っています…' : P.lost ? 'つなぎなおしています…' : ''; }
  }
  if (P?.ctx) { const e = find(P.sid)?.d.e; if (Array.isArray(e) && e[0] !== P.e) { if (P.e !== undefined) P.ctx.say(text(e[1], 14)); P.e = e[0]; } else if (P.e === undefined) P.e = 0; }
  // 自分の申しこみへの返事
  if (ask) { const o = find(ask.to), r = o?.d.r; if (!ask.box.isConnected) cancel(); else if (!o) { cancel(); closePane(); toast('相手がいなくなりました'); } else if (r && r.id === ask.q.id) { const { q } = ask; ask = null; if (r.ok && App.S.coins >= q.v) begin(o, q, true); else { share({ q: null }); closePane(); toast(r.ok ? 'パールが足りません' : r.why === 'busy' ? 'いまは勝負中のようです' : '今回はことわられました'); } } else if (now - ask.t > 40000) { cancel(); closePane(); toast('返事がありませんでした'); } }
  // 受けた申しこみ
  if (invite) { const o = find(invite.from); if (!o || o.d.q?.id !== invite.q.id) { const c = invite.box.isConnected; invite = null; if (c) { closePane(); toast('申しこみは取り消されました'); } } else if (!invite.box.isConnected) answer(0); }
  else for (const o of others.values()) { const q = o.d?.q; if (!q || q.to !== sid || seen.has(q.id)) continue; seen.add(q.id); if (!G[q.g] || !int(q.v, 10, 1e15) || typeof q.id !== 'string') continue; if ((App.inGame() && !(M && M.fin)) || ask || !$('#gacha').hidden || App.S.coins < q.v) { share({ r: { id: q.id, ok: 0, why: 'busy' } }); if (App.S.coins < q.v) toast(`${text(o.d.name, 8)}さんの申しこみには、パールが足りません`); continue; } called(o, q); break; }
}
setInterval(tick, 100);
const cancel = () => { ask = null; share({ q: null }); };
function answer(ok) { const i = invite; invite = null; share({ r: { id: i.q.id, ok } }); if (ok) { const o = find(i.from); if (o) begin(o, i.q, false); } }
const row = (o, ...x) => { const c = App.clean(o.by, o.d); return h('div.li', null, App.ava(c), h('div.g', null, h('b', null, c.name), h('div.note', null, `Lv.${c.lv}　所持金 ${fmt(c.coins)}　対戦 ${c.vs}勝`), c.msg && h('div.ms', null, c.msg)), ...x); };
function called(o, q) { const box = h('div', { style: 'display:grid;gap:14px' }, row(o), h('p.big', { style: 'text-align:center' }, `${G[q.g].nm}で勝負！`), h('p', { style: 'text-align:center' }, `賭け金はおたがい ${fmt(q.v)}パール。勝つと ${fmt(q.v * 2)}パール。`), h('div.row', { style: 'justify-content:center' }, h('button', { onclick: () => { answer(0); closePane(); } }, 'ことわる'), h('button.go', { onclick: () => answer(1), style: 'min-width:160px' }, '受けて立つ'))); invite = { from: o.d.sid, q, box }; pane('対戦の申しこみ', box); Snd.se('fan'); Snd.voice(byId[App.S.ch], `${text(o.d.name, 8)}さんから、挑戦です！`); }
function send(o, g, v) { if (App.S.coins < v) return toast('パールが足りません'); const q = { id: sid + '-' + Date.now().toString(36), to: o.d.sid, g, v }, box = h('div', { style: 'display:grid;gap:14px;text-align:center' }, row(o), h('p.big', null, 'へんじを待っています…'), h('p', null, `${G[g].nm}　賭け金 ${fmt(v)}パール`), h('button', { onclick: () => { cancel(); closePane(); } }, 'とりけす')); share({ q }); pane('対戦を申しこみ中', box); ask = { q, to: o.d.sid, t: Date.now(), box }; }
let lastG = 'four', lastV = 1000;
function pick(o) {
  if (self(o)) return toast('もう1つの画面の自分とは対戦できません');   if (!o.d?.sid) return toast('相手のゲームが古いようです。再読みこみしてもらってください'); if (busy(o)) return Party.visit(o); const most = Math.min(App.S.coins, App.clean('', o.d).coins), opts = [100, 1000, 1e4, 1e5, 1e6, 1e7, 1e8].filter(v => v < most); if (most >= 10) opts.push(most); if (!opts.length) return toast('どちらかのパールが足りません'); if (!opts.includes(lastV)) lastV = opts.findLast(v => v <= lastV) || opts[0];
  const box = h('div', { style: 'display:grid;gap:14px' }), re = () => box.replaceChildren(row(o), h('b', null, '勝負をえらぶ'), h('div.games', null, Object.entries(G).map(([k, g]) => h('button', { 'aria-pressed': k === lastG, onclick: () => { lastG = k; Snd.se('tap'); re(); } }, h('span', { html: Icon.game(g.ic, 48) }), g.nm))), h('b', null, '賭け金（おたがい同じ額）'), h('div.row', null, opts.map(v => h('button', { 'aria-pressed': v === lastV, onclick: () => { lastV = v; Snd.se('chip'); re(); } }, v === most ? `最大 ${fmt(v)}` : fmt(v)))), h('button.go', { style: 'min-height:56px;font-size:18px', onclick: () => { const n = find(o.d.sid); if (!n) return toast('相手がいなくなりました'); if (busy(n)) return toast('いまは勝負中のようです'); send(n, lastG, lastV); } }, '挑戦する')); re(); pane('対戦を申しこむ', box);
}
function open() {
  const box = h('div'), re = () => { const l = [...others.values()].filter(o => o.d?.sid && !self(o)); box.replaceChildren(...(l.length ? l.map(o => row(o, h('button.go', { disabled: o.d.g === 'vs', onclick: () => pick(o) }, o.d.g === 'vs' ? '対戦中' : busy(o) ? (o.d.pt ? '台に行く' : '観戦する') : '挑む'))) : [h('p', { style: 'text-align:center;padding:18px 0' }, App.room ? 'いまは、ほかの人がいません。' : 'いまは通信につながっていません。'), h('p.note', { style: 'text-align:center' }, '友達が同じページを開くと、ここに名前が出ます。館内で相手をタップしても申しこめます。'), window.Cloud && h('button.go', { onclick: window.Cloud.invite, style: 'width:100%;margin-top:12px' }, '友達にリンクを送る')].filter(Boolean))); };
  re(); pane('ほかの人と対戦', box); const t = setInterval(() => box.isConnected ? re() : clearInterval(t), 1000);
}
globalThis.Vs = { open, pick, G };
})();
