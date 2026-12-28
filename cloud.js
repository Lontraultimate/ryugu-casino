// Web版の通信。Claudeの外で動かすとき、Firebaseを使って同じ窓口(db・user・room)を用意する。
(() => {
const C = window.CASINO_CONFIG; if (!C || !C.databaseURL || !window.firebase) return;
firebase.initializeApp(C); const auth = firebase.auth(), rt = firebase.database(); if (C.emu) { auth.useEmulator('http://127.0.0.1:9099', { disableWarnings: true }); rt.useEmulator('127.0.0.1', 9000); }
const KEY = 'ryugu-casino-1'; let uid = '', code = '', skew = 0;
const moved = async () => { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '-pic'); rt.goOffline(); await new Promise(r => setTimeout(r, 300)); await auth.signOut(); location.reload(); };
const ready = (async () => { // 名前もメールもいらない、端末ごとの匿名の番号で見分ける
  let u = await new Promise(y => { const off = auth.onAuthStateChanged(v => { off(); y(v); }); }); if (!u) u = (await auth.signInAnonymously()).user;
  if ((await rt.ref('claims/' + u.uid).once('value')).exists()) { await moved(); return new Promise(() => {}); } // 別の端末へ引き継ぎずみ
  uid = u.uid; code = (await rt.ref(`users/${uid}/code`).once('value')).val() || ''; rt.ref('claims/' + uid).on('value', s => { if (s.exists()) moved(); }); return uid;
})();
const path = p => p.replace(/^data\/users\//, 'users/');
const db = {
  doc: p => ({ async get() { const v = (await rt.ref(path(p)).once('value')).val(), d = v && v.json ? JSON.parse(v.json) : v; return { exists: !!v, data: () => d, metadata: {} }; }, delete: () => rt.ref(path(p)).remove(), async set(v) { if (!p.startsWith('data/')) return rt.ref(path(p)).set(v); const json = JSON.stringify(v); await rt.ref(path(p)).set({ json }); if (code) await rt.ref('codes/' + code).set({ from: uid, json }); } }),
  collection: p => ({ orderBy: f => ({ limit: n => ({ onSnapshot(fn, bad) { rt.ref(p).orderByChild(f).limitToLast(n).on('value', s => { const docs = []; s.forEach(c => { const v = c.val(); docs.unshift({ id: c.key, data: () => v }); }); fn({ docs, metadata: {} }); }, bad); } }) }) }),
};
function makeRoom() {
  const ref = rt.ref('room').push(), mine = {}, key = ref.key, fns = []; let peers = [], dirty = new Set(), t = 0, on = false; const tell = () => fns.forEach(f => f({ peers }));
  const flush = () => { t = 0; if (!on || !dirty.size) return; const u = { u: uid, t: firebase.database.ServerValue.TIMESTAMP }; for (const k of dirty) u['p/' + k] = mine[k] == null ? null : JSON.stringify(mine[k]); dirty.clear(); ref.update(u).catch(() => {}); };
  const room = { off: true, presence: async p => { let quick = false; for (const k in p) { mine[k] = p[k]; dirty.add(k); if (k !== 'x' && k !== 'y') quick = true; } if (quick) { clearTimeout(t); t = setTimeout(flush, 20); } else if (!t) t = setTimeout(flush, 200); }, onPeers: f => { fns.push(f); f({ peers }); } };
  rt.ref('.info/connected').on('value', async s => { on = false; room.off = true; if (!s.val()) return; try { await ref.onDisconnect().remove(); } catch { return; } on = true; room.off = false; Object.keys(mine).forEach(k => dirty.add(k)); flush(); });
  let last = null; rt.ref('.info/serverTimeOffset').on('value', s => { skew = s.val() || 0; });
  setInterval(() => { if (on && Object.keys(mine).length) { dirty.add('sid'); flush(); } }, 30000); setInterval(() => last && read(last), 20000); // 合図が2分半ない人は、いないものとする
  const read = s => { last = s; peers = []; s.forEach(c => { const v = c.val(), p = {}; if (!v || !v.p || Date.now() + skew - (v.t || 0) > 150000) return; for (const k in v.p) try { p[k] = JSON.parse(v.p[k]); } catch {} peers.push({ peer: c.key, by: v.u, sameTab: c.key === key, kind: 'viewer', presence: p }); }); tell(); };
  rt.ref('room').on('value', read);
  return room;
}
let room; const user = { id: () => ready, canEdit: async () => false };
window.claude = { use: async n => { try { await ready; } catch (e) { console.warn('保存先につながりません', e?.code || e); return null; } return n === 'db' ? db : n === 'user' ? user : n === 'room' ? (room ||= makeRoom()) : null; } };
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
window.Cloud = {
  skew: () => skew,
  async issue(save) { await ready; const c = code || [...crypto.getRandomValues(new Uint8Array(12))].map(b => ABC[b % 32]).join(''); await rt.ref('codes/' + c).set({ from: uid, json: JSON.stringify(save) }); if (!code) await rt.ref(`users/${uid}/code`).set(c); return code = c; },
  async claim(c) { await ready; if (c.length !== 12) throw Error('code'); const v = (await rt.ref('codes/' + c).once('value')).val(); if (!v || v.from === uid) throw Error('code'); const pic = (await rt.ref('pics/' + v.from).once('value').catch(() => null))?.val(); if (pic) await rt.ref('pics/' + uid).set(pic).catch(() => {}); await rt.ref('claims/' + v.from).set({ code: c, by: uid }); await rt.ref('rank/' + v.from).remove().catch(() => {}); await rt.ref('pics/' + v.from).remove().catch(() => {}); return JSON.parse(v.json); },
  linked: () => !!auth.currentUser?.providerData.some(p => p?.providerId === 'google.com'),
  // Googleとつなげる。{ok}=つながった / {old, go}=そのGoogleには前の記録がある。go()でそちらへ切りかえる
  async link() {
    if (/ Line\/|FBAN|FBAV|Instagram|MicroMessenger|; wv\)/.test(navigator.userAgent)) throw { code: 'inapp' };
    const G = firebase.auth.GoogleAuthProvider, u = auth.currentUser; let cred;
    try { await u.linkWithPopup(new G()); return { ok: 1 }; } catch (e) { cred = e.credential; if (e.code !== 'auth/credential-already-in-use' || !cred) throw e; }
    const side = firebase.apps.find(a => a.name === 'side') || firebase.initializeApp(C, 'side'), a2 = side.auth(), r2 = side.database(); if (C.emu && !side.emu) { side.emu = 1; a2.useEmulator('http://127.0.0.1:9099', { disableWarnings: true }); r2.useEmulator('127.0.0.1', 9000); }
    await a2.setPersistence(firebase.auth.Auth.Persistence.NONE); const o = (await a2.signInWithCredential(cred)).user, gone = (await r2.ref('claims/' + o.uid).once('value')).exists(), v = !gone && (await r2.ref(`users/${o.uid}/main`).once('value')).val();
    if (!v) { await o.delete(); await u.linkWithCredential(cred); return { ok: 1 }; } // 復活コードで移したあとの空の席。Googleを外して、いまの記録につなげる
    await a2.signOut(); return { old: JSON.parse(v.json), async go() { window.Cloud.halted = true; await rt.ref('rank/' + uid).remove().catch(() => {}); await rt.ref('pics/' + uid).remove().catch(() => {}); rt.ref('users/' + uid + '/sess').off(); rt.goOffline(); await auth.signInWithCredential(cred); localStorage.removeItem(KEY); localStorage.removeItem(KEY + '-pic'); location.reload(); } };
  },
  // 入場したときに席を取る。同じ記録をほかの画面で開いていたら、古いほうを止める
  async take(rev) {
    const me = Math.random().toString(36).slice(2, 12), s = rt.ref(`users/${uid}/sess`); this.wait = true;
    try { await s.set(me); s.on('value', x => { if (x.val() === me || !x.exists() || this.halted) return; this.halted = true; rt.goOffline(); this.onHalt?.(); }); await new Promise(r => setTimeout(r, 400)); const v = (await rt.ref(`users/${uid}/main`).once('value')).val(), d = v && JSON.parse(v.json); return d && (d.rev || 0) > rev ? d : null; } finally { this.wait = false; }
  },
  async invite() { const d = { title: '竜宮カジノ', text: 'いっしょに遊ぼう！ 登録なしですぐ遊べるよ。', url: location.origin + location.pathname + '?openExternalBrowser=1' }; try { if (navigator.share) return await navigator.share(d); await navigator.clipboard.writeText(d.url); App.toast('リンクをコピーしました'); } catch (e) { if (e?.name !== 'AbortError') App.toast(d.url); } },
};
})();
