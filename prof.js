// プロフィール。名前・写真アイコン・ひとことを変える、ほかの人のを見る
(() => {
const { $, h, fmt, toast, pane, closePane, ava, setPic, save } = App, SZ = 260, OUT = 128;
const line = s => s.replace(/\s+/g, ' ').trim();
function edit() {
  const S = App.S, nm = h('input', { id: 'pn', maxlength: 8, value: S.name, autocomplete: 'off' }), ms = h('input', { id: 'pm', maxlength: 40, value: S.msg || '', autocomplete: 'off', placeholder: '例：四目ならべなら負けません！' }), ct = h('span.note'), n = () => { ct.textContent = `${ms.value.length}/40`; }; ms.oninput = n; n();
  const keep = () => { S.name = line(nm.value) || S.name; S.msg = line(ms.value).slice(0, 40); save(); }, file = h('input', { type: 'file', accept: 'image/*', onchange: e => { const f = e.target.files[0]; if (f) { keep(); crop(f); } } });
  pane('プロフィール', h('div', { style: 'display:grid;gap:14px' }, h('div.big-av', null, ava({ me: 1, ch: S.ch })), h('div.row', { style: 'justify-content:center' }, h('label.btn', null, '写真をえらぶ', file), App.hasPic() && h('button', { onclick: async () => { keep(); await setPic(null); toast('キャラクターの顔にもどしました'); edit(); } }, '写真をやめる')),
    h('p.note', { style: 'text-align:center' }, '写真、名前、ひとことは、このゲームを開いた人みんなに見えます。'),
    h('label', { style: 'font-weight:700' }, '名前（8文字まで。何度でも変えられます）', nm), S.debt > 0 && h('p.note', null, `いまは借金中なので、みんなには「${App.nick()}」と見えます。全部返すと戻ります。`), h('label', { style: 'font-weight:700' }, 'ひとこと ', ct, ms),
    h('button.go', { onclick: () => { keep(); closePane(); toast('プロフィールを保存しました'); Snd.se('win'); } }, '保存する'), h('button', { onclick: () => { keep(); App.openChar(); } }, '操作中のキャラを見る')));
}
async function load(f) { // 大きな写真は先に縮める。描きなおすので、撮影場所などの情報は残らない
  let b; try { b = await createImageBitmap(f); } catch { b = await new Promise((y, n) => { const r = new FileReader(); r.onerror = n; r.onload = () => { const i = new Image(); i.onload = () => y(i); i.onerror = n; i.src = r.result; }; r.readAsDataURL(f); }); }
  const k = Math.min(1, 1000 / Math.min(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); b.close?.(); return c;
}
async function crop(f) {
  let im; try { im = await load(f); } catch { return toast('この写真は開けませんでした。別の写真でためしてください'); }
  const cv = h('canvas.crop', { width: SZ * 2, height: SZ * 2, 'aria-label': '写真の位置' }), base = SZ / Math.min(im.width, im.height); let z = 1, x = 0, y = 0; // x,yは中心からのずれ
  const draw = (c, s) => { const k = base * z, mx = (im.width * k - SZ) / 2, my = (im.height * k - SZ) / 2; x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); const q = s / SZ, g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, ((SZ - im.width * k) / 2 + x) * q, ((SZ - im.height * k) / 2 + y) * q, im.width * k * q, im.height * k * q); }, re = () => draw(cv, SZ * 2);
  const sl = h('input', { type: 'range', min: 1, max: 4, step: .02, value: 1, 'aria-label': '大きさ', style: 'accent-color:var(--red);padding:0;background:none', oninput: e => { const n = +e.target.value; x *= n / z; y *= n / z; z = n; re(); } });
  const pt = new Map(); let gap = 0; const dist = () => { const [a, b] = [...pt.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 2) gap = dist(); }; cv.onpointerup = cv.onpointercancel = e => pt.delete(e.pointerId);
  cv.onpointermove = e => { const p = pt.get(e.pointerId); if (!p) return; if (pt.size === 1) { x += e.clientX - p[0]; y += e.clientY - p[1]; } pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 2) { const d = dist(), n = Math.max(1, Math.min(4, z * d / (gap || d))); gap = d; x *= n / z; y *= n / z; z = n; sl.value = n; } re(); };
  const ok = h('button.go', { onclick: async () => { ok.disabled = true; const c = document.createElement('canvas'); c.width = c.height = OUT; draw(c, OUT); let p, q = .85; do { p = c.toDataURL('image/jpeg', q); q -= .1; } while (p.length > 15000 && q > .2); const all = await setPic(p); toast(all ? 'アイコンを変えました！' : 'アイコンを変えました（いまは自分の画面にだけ出ます）'); Snd.se('win'); edit(); } }, 'これにする');
  re(); pane('写真の位置をきめる', h('div', { style: 'display:grid;gap:14px' }, cv, h('p.note', { style: 'text-align:center' }, '指で動かし、下のつまみで大きさを変えます。'), sl, h('div.row', { style: 'justify-content:center' }, h('button', { onclick: edit }, 'やめる'), ok)));
}
function view(r, back) {
  const S = App.S, on = [...App.others.values()].find(o => o.by === r.id && o.d?.sid), hid = !!S.hide?.[r.id];
  pane('プロフィール', h('div', { style: 'display:grid;gap:12px;text-align:center' }, h('div.big-av', null, ava(r)), h('p.big', null, r.name), r.msg && h('p', { style: 'background:var(--sand);border-radius:16px;padding:10px 14px;overflow-wrap:anywhere' }, r.msg), h('p', null, `Lv.${r.lv}　${App.rank(r.best)}${on ? '　来場中' : ''}`), h('p.note', null, `所持金 ${fmt(r.coins)}　最高 ${fmt(r.best)}　対戦 ${r.vs}勝`),
    on && on.d.g !== 'vs' && h('button.go', { onclick: () => Vs.pick(on) }, on.d.g ? (on.d.pt ? '同じ台に行く' : '観戦する') : '対戦を申しこむ'), h('div.row', { style: 'justify-content:center' }, back && h('button', { onclick: App.openRank }, 'ランキングへもどる'), (r.pv || hid) && h('button', { onclick: () => { S.hide ||= {}; if (hid) delete S.hide[r.id]; else S.hide[r.id] = 1; save(); view(r, back); } }, hid ? '写真を表示する' : 'この人の写真をかくす'))));
}
globalThis.Prof = { edit, view };
})();
