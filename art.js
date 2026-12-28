// キャラクターの絵。すべてSVGをその場で組み立てる。art(id, {expr, mode, alt}) → SVG文字列
(() => {
let uid = 0;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const dk = (c, t = .35) => mix(c, '#2a1036', t), lt = (c, t = .4) => mix(c, '#ffffff', t);

// 前髪: 左から [毛先x, 毛先y, 谷x, 谷y] のならび
const BANGS = {
  hime: [[134, 196, 142, 168], [158, 184, 166, 164], [184, 186, 192, 163], [212, 186, 218, 164], [240, 184, 252, 168], [266, 196, 276, 190]],
  part: [[126, 238, 146, 176], [150, 200, 170, 140], [176, 172, 206, 112], [226, 178, 236, 142], [254, 204, 262, 180], [276, 238, 280, 190]],
  side: [[126, 226, 140, 184], [146, 200, 156, 178], [172, 206, 184, 178], [206, 204, 226, 160], [246, 190, 258, 172], [274, 232, 280, 190]],
  spike: [[122, 214, 140, 172], [152, 208, 164, 160], [184, 212, 196, 158], [214, 196, 226, 154], [246, 208, 258, 170], [280, 212, 282, 188]],
  swept: [[124, 206, 142, 160], [150, 178, 166, 138], [250, 212, 252, 170], [266, 214, 272, 178], [284, 224, 282, 190]],
  back: [[126, 204, 138, 150], [146, 160, 170, 122], [196, 158, 208, 118], [244, 156, 258, 148], [276, 206, 282, 190]],
  puff: [[128, 206, 144, 172], [160, 198, 172, 174], [198, 204, 212, 174], [232, 198, 250, 172], [272, 206, 280, 190]],
};
const dome = 'M116,196 C98,78 158,56 200,56 C242,56 302,78 284,196';
function bangs(k) {
  let d = dome, px = 284, py = 196; const r = [...BANGS[k]].reverse();
  r.forEach(([tx, ty, vx, vy], i) => { const nx = r[i + 1] ? r[i + 1][2] : 116, ny = r[i + 1] ? r[i + 1][3] : 190; d += ` Q${(px + tx) / 2 + 5},${(py + ty) / 2} ${tx},${ty} Q${(tx + nx) / 2 - 3},${(ty + ny) / 2 + 4} ${nx},${ny}`; px = nx; py = ny; });
  return d + ' Z';
}
const strandLines = (k, c) => BANGS[k].map(([, , x, y], i) => `<path d="M${x},${y} Q${(x + 200) / 2 + (x - 200) * .22},${y - 48} ${200 + (x - 200) * .28},82" fill="none" stroke="${c}" stroke-width="${1.6 + i % 2}" stroke-linecap="round" opacity=".55"/>`).join('');

const BACK = {
  long: 'M112,170 C84,60 316,60 288,170 C300,260 322,340 330,440 C318,470 312,480 300,506 C296,480 290,470 280,456 C276,480 262,500 250,512 L150,512 C138,500 124,480 120,456 C110,470 104,480 100,506 C88,480 82,470 70,440 C78,340 100,260 112,170Z',
  wave: 'M112,170 C84,54 316,54 288,170 C312,220 296,262 322,306 C344,346 312,376 336,424 C322,440 306,430 300,456 C284,440 270,470 250,460 L150,460 C130,470 116,440 100,456 C94,430 78,440 64,424 C88,376 56,346 78,306 C104,262 88,220 112,170Z',
  bob: 'M112,160 C88,56 312,56 288,160 C304,214 304,262 292,300 C280,312 262,304 248,292 L152,292 C138,304 120,312 108,300 C96,262 96,214 112,160Z',
  short: 'M112,170 C88,60 312,60 288,170 C296,200 292,232 280,256 C268,246 262,250 254,262 L146,262 C138,250 132,246 120,256 C108,232 104,200 112,170Z',
  spiky: 'M118,200 L92,212 L104,176 L74,168 L102,142 L82,112 L118,108 L116,72 L150,82 L164,44 L190,70 L218,38 L232,74 L268,58 L270,96 L306,98 L292,132 L324,150 L296,172 L312,206 L284,204 L270,256 L130,256Z',
};
const tail = (x, y, dx, len, w) => `M${x},${y} C${x + dx * 1.5},${y - 26} ${x + dx * 2.4},${y + len * .35} ${x + dx * 1.7},${y + len * .72} Q${x + dx * 1.5},${y + len * .9} ${x + dx * 2.1},${y + len} C${x + dx * .9},${y + len * .98} ${x + dx * .5},${y + len * .8} ${x + dx * .4 - Math.sign(dx) * w * .2},${y + len * .55} C${x + dx * .2 - Math.sign(dx) * w * .3},${y + len * .3} ${x - Math.sign(dx) * w * .4},${y + 40} ${x},${y}Z`;

function eye(cx, side, c, o) {
  const { shape, col, col2, expr } = o, id = 'e' + (++uid), m = side; // side: 左-1 右1
  const male = shape === 'male' || shape === 'maleSharp', sharp = shape === 'sharp' || shape === 'maleSharp';
  const h = (male ? 12 : 18) * (expr === 'sly' ? .72 : expr === 'shock' ? 1.18 : 1), w = male ? 18 : 19, tilt = sharp ? 5 : shape === 'soft' ? -3 : 1, y = 212;
  const X = v => cx + v * m, lash = '#321428';
  if (expr === 'happy') return `<path d="M${X(-w)},${y + 4} Q${cx},${y - 20} ${X(w + 2)},${y + 2}" fill="none" stroke="${lash}" stroke-width="5.5" stroke-linecap="round"/><path d="M${X(w)},${y} l${7 * m},-3" stroke="${lash}" stroke-width="3" stroke-linecap="round"/>`;
  const white = `M${X(-w)},${y + 3} C${X(-w + 5)},${y - h - 1} ${X(w - 8)},${y - h - 3 - tilt * .3} ${X(w)},${y - tilt} C${X(w - 1)},${y + h * .8} ${X(w - 11)},${y + h} ${X(-2)},${y + h} C${X(-w + 6)},${y + h * .9} ${X(-w + 2)},${y + 9} ${X(-w)},${y + 3}Z`;
  const ir = expr === 'shock' ? .62 : 1, rx = (male ? 9.5 : 12.5) * ir, ry = (male ? 13 : 17.5) * ir, iy = y + (male ? -1 : 1);
  return `<defs><clipPath id="${id}"><path d="${white}"/></clipPath><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${dk(col, .62)}"/><stop offset=".45" stop-color="${col}"/><stop offset="1" stop-color="${lt(col2 || col, .45)}"/></linearGradient></defs>
  <path d="${white}" fill="#fffdfd"/><g clip-path="url(#${id})"><ellipse cx="${cx}" cy="${iy}" rx="${rx}" ry="${ry}" fill="url(#${id}g)" stroke="${dk(col, .6)}" stroke-width="2"/>
  ${o.slit ? `<ellipse cx="${cx}" cy="${iy}" rx="2.6" ry="${ry * .68}" fill="${dk(col, .85)}"/>` : `<ellipse cx="${cx}" cy="${iy - 1}" rx="${rx * .42}" ry="${ry * .46}" fill="${dk(col, .85)}"/>`}
  <path d="M${cx - rx * .75},${iy + ry * .4} Q${cx},${iy + ry * 1.05} ${cx + rx * .75},${iy + ry * .4} Q${cx},${iy + ry * .7} ${cx - rx * .75},${iy + ry * .4}Z" fill="${lt(col2 || col, .72)}" opacity=".85"/>
  <path d="M${cx - 30},${y - h - 8} h60 v${h * .62} Q${cx},${y - h * .25} ${cx - 30},${y - h * .5}Z" fill="#5a3a78" opacity=".28"/></g>
  <ellipse cx="${cx - rx * .36}" cy="${iy - ry * .42}" rx="${rx * .34}" ry="${ry * .27}" fill="#fff"/><circle cx="${cx + rx * .42}" cy="${iy + ry * .36}" r="${male ? 1.6 : 2.3}" fill="#fff"/>
  <path d="M${X(-w - 1)},${y + 4} C${X(-w + 4)},${y - h - 4} ${X(w - 9)},${y - h - 7 - tilt * .3} ${X(w + 3)},${y - tilt} l${(male ? 2 : 8) * m},${male ? -1 : -4 - tilt * .5} C${X(w - 2)},${y - h - 8} ${X(-w + 6)},${y - h - 9} ${X(-w - 1)},${y + 4}Z" fill="${lash}"/>
  ${male ? '' : `<path d="M${X(w - 1)},${y - tilt - 5} l${9 * m},-8 l${-4 * m},9Z M${X(w - 6)},${y - h + 1} l${6 * m},-7 l${-1 * m},8Z" fill="${lash}"/>`}
  <path d="M${X(w - 1)},${y + h * .5} Q${X(w - 9)},${y + h + 2} ${X(-3)},${y + h + .5}" fill="none" stroke="${mix(lash, c, .35)}" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M${X(-w + 5)},${y - h - 6} Q${cx},${y - h - 14} ${X(w - 1)},${y - h - 6 - tilt * .4}" fill="none" stroke="${mix(lash, '#e8a08c', .5)}" stroke-width="1.5" stroke-linecap="round"/>`;
}
function brow(cx, m, o) {
  const X = v => cx + v * m, male = /male/i.test(o.shape), e = o.expr, a = e === 'angry' || e === 'sly' ? 6 : e === 'shock' || e === 'sad' ? -7 : /harp/.test(o.shape) ? 3 : -1, y = e === 'shock' ? 172 : male ? 188 : 180;
  return `<path d="M${X(-17)},${y + a} Q${X(2)},${y - 9} ${X(20)},${y - a * .4}" fill="none" stroke="${dk(o.hair, .5)}" stroke-width="${male ? 5 : 3.2}" stroke-linecap="round"/>`;
}
const MOUTH = {
  smile: '<path d="M187,252 Q200,262 213,252" fill="none" stroke="#7a2b3a" stroke-width="2.6" stroke-linecap="round"/>',
  open: '<path d="M184,249 Q200,254 216,249 Q214,271 200,272 Q186,271 184,249Z" fill="#8c2438" stroke="#5a1728" stroke-width="2"/><path d="M190,266 Q200,258 210,266 Q206,271 200,271 Q194,271 190,266Z" fill="#f58a90"/><path d="M187,251 Q200,255 213,251 L212,255 Q200,258 188,255Z" fill="#fff"/>',
  smirk: '<path d="M186,256 Q202,260 217,248" fill="none" stroke="#7a2b3a" stroke-width="2.8" stroke-linecap="round"/><path d="M193,264 Q200,267 206,263" fill="none" stroke="#d98a86" stroke-width="2" stroke-linecap="round"/>',
  fang: '<path d="M180,248 Q200,256 220,248 Q216,272 200,273 Q184,272 180,248Z" fill="#7d1b30" stroke="#4b1020" stroke-width="2"/><path d="M183,250 L188,259 L193,252 L198,260 L203,253 L208,260 L212,252 L216,257 L218,249 Q200,256 183,250Z" fill="#fff"/>',
  cat: '<path d="M185,252 Q193,261 200,253 Q207,261 215,252" fill="none" stroke="#7a2b3a" stroke-width="2.6" stroke-linecap="round"/>',
  o: '<ellipse cx="200" cy="258" rx="7" ry="9" fill="#8c2438" stroke="#5a1728" stroke-width="2"/>',
  grim: '<path d="M187,259 Q200,250 213,259" fill="none" stroke="#7a2b3a" stroke-width="2.8" stroke-linecap="round"/>',
};

const L = '#3a1836'; // 主線
const S = (d, f, w = 3, x = '') => `<path d="${d}" fill="${f}" stroke="${L}" stroke-width="${w}" stroke-linejoin="round" ${x}/>`;
const torsoM = 'M52,530 C56,420 104,384 170,362 L230,362 C296,384 344,420 348,530Z', torsoF = 'M84,530 C82,436 112,394 172,368 L228,368 C288,394 318,436 316,530Z';
function body(c, p) {
  const [a, b, d] = p, male = /male/i.test(c.eye), t = male ? torsoM : torsoF, id = 'b' + (++uid);
  const g = `<defs><clipPath id="${id}"><path d="${t}"/></clipPath><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lt(a, .18)}"/><stop offset=".6" stop-color="${a}"/><stop offset="1" stop-color="${dk(a, .35)}"/></linearGradient>
  <pattern id="${id}w" width="36" height="18" patternUnits="userSpaceOnUse"><g fill="none" stroke="${d}" stroke-width="1.8" opacity=".6"><circle cx="18" cy="18" r="16"/><circle cx="18" cy="18" r="10"/><circle cx="18" cy="18" r="4"/><circle cx="0" cy="9" r="16"/><circle cx="36" cy="9" r="16"/></g></pattern></defs>`;
  const base = S(t, `url(#${id}g)`), cl = s => `<g clip-path="url(#${id})">${s}</g>`;
  const fold = `<path d="M108,530 Q112,470 132,436 M292,530 Q288,470 268,436" fill="none" stroke="${dk(a, .5)}" stroke-width="3" opacity=".6"/>`;
  const btn = (y, f = d) => `<circle cx="200" cy="${y}" r="5" fill="${f}" stroke="${L}" stroke-width="1.5"/>`;
  switch (c.wear) {
    case 'kimono': return g + base + cl(`<path d="M40,440 H360 V540 H40Z" fill="url(#${id}w)"/>${S('M164,352 L212,452 L238,352Z', p[3] || '#ffe3d2', 0)}${S('M160,350 L182,360 L262,478 L240,512 L150,366Z', d, 2.5)}${S('M152,358 L172,366 L250,488 L232,516 L138,372Z', b, 2.5)}${S('M246,350 L224,360 L138,488 L156,524 L262,370Z', d, 2.5)}${S('M256,360 L238,366 L128,500 L150,530 L276,382Z', b, 2.5)}${S('M70,494 H330 V540 H70Z', d, 3)}<path d="M70,512 H330" stroke="${b}" stroke-width="9"/><circle cx="200" cy="512" r="12" fill="${lt(d, .5)}" stroke="${L}" stroke-width="2.5"/>`) + fold;
    case 'suit': return g + base + cl(`${S('M166,350 L200,500 L234,350Z', b, 2.5)}${S('M192,384 L208,384 L214,470 L200,496 L186,470Z', d, 2.5)}${S('M190,372 H210 L207,388 H193Z', dk(d, .2), 2)}${S('M168,350 L132,392 L150,404 L140,418 L198,520 L200,496Z', lt(a, .12), 2.5)}${S('M232,350 L268,392 L250,404 L260,418 L202,520 L200,496Z', a, 2.5)}${S('M262,440 l26,-8 l4,20 l-26,4Z', d, 2)}`) + fold;
    case 'vest': return g + S(t, b) + cl(`${S('M128,372 L162,362 L200,470 L238,362 L272,372 L286,540 H114Z', `url(#${id}g)`, 2.5)}${S('M170,356 L200,378 L230,356 L236,372 L200,398 L164,372Z', '#fff', 2)}${S('M200,386 L172,372 V402Z M200,386 L228,372 V402Z', d, 2.5)}<circle cx="200" cy="386" r="6" fill="${d}" stroke="${L}" stroke-width="2"/>${btn(478)}${btn(504)}`);
    case 'jacket': return g + base + cl(`<path d="M40,430 L150,380 L160,410 L40,470Z M360,430 L250,380 L240,410 L360,470Z" fill="${d}"/>${S('M172,350 L200,400 L228,350Z', b, 2.5)}${S('M160,350 L148,376 L190,420 L200,398Z M240,350 L252,376 L210,420 L200,398Z', lt(a, .25), 2.5)}<path d="M200,404 V530" stroke="${L}" stroke-width="3"/><path d="M200,404 V530" stroke="${d}" stroke-width="5" stroke-dasharray="4 3"/>${S('M232,446 h40 v24 h-40Z', '#fff', 2)}<path d="M238,462 q8,-14 14,0 t14,0" fill="none" stroke="${a}" stroke-width="3"/>`) + fold;
    case 'idol': return g + `<path d="M104,408 C128,384 150,376 170,368 L230,368 C250,376 272,384 296,408 L290,430 H110Z" fill="${c.skin}" stroke="${L}" stroke-width="3"/>` + S('M104,530 C96,470 110,440 122,418 C150,434 176,436 200,424 C224,436 250,434 278,418 C290,440 304,470 296,530Z', `url(#${id}g)`) + [0, 1, 2, 3, 4, 5, 6].map(i => S(`M${118 + i * 24},420 q12,-14 22,0 q-10,16 -22,0Z`, '#fff', 2)).join('') + S('M200,444 l-30,-16 v34Z M200,444 l30,-16 v34Z', d, 2.5) + `<circle cx="200" cy="444" r="8" fill="${lt(d, .6)}" stroke="${L}" stroke-width="2"/>` + S('M176,340 H224 V354 H176Z', d, 2.5);
    case 'happi': return g + base + cl(`${S('M160,352 L200,470 L240,352Z', '#fff7ec', 2.5)}<path d="M172,400 H228 M178,420 H222 M186,440 H214" stroke="${dk('#fff7ec', .15)}" stroke-width="5"/>${S('M150,356 L172,350 L196,540 H150Z M250,356 L228,350 L204,540 H250Z', b, 2.5)}<g fill="${d}">${[404, 440, 476].map(y => `<path d="M160,${y} l10,-8 l10,8 l-10,8Z M220,${y} l10,-8 l10,8 l-10,8Z"/>`).join('')}</g><path d="M40,500 H150 M250,500 H360" stroke="${d}" stroke-width="12"/>`) + fold;
    case 'dress': return g + S('M96,408 C126,384 150,376 170,366 L230,366 C250,376 274,384 304,408 L290,440 H110Z', c.skin) + S('M88,530 C88,466 104,440 112,424 Q156,414 200,452 Q244,414 288,424 C296,440 312,466 312,530Z', `url(#${id}g)`) + `<path d="M116,440 Q156,428 200,466 Q244,428 284,440" fill="none" stroke="${d}" stroke-width="4"/>` + S('M176,342 H224 V352 H176Z', b, 2.5) + S('M200,352 l8,13 l-8,13 l-8,-13Z', d, 2);
  }
}

// 小物。b: 髪のうしろ, f: いちばん手前
const star = (x, y, r, f) => S('M' + Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .48 : r; return `${(x + Math.cos(a) * q).toFixed(1)},${(y + Math.sin(a) * q).toFixed(1)}`; }).join('L') + 'Z', f, 2.5);
const pearl = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff4f6" stroke="${L}" stroke-width="2"/><circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .32}" fill="#fff"/><path d="M${x - r * .5},${y + r * .4} Q${x},${y + r * .9} ${x + r * .6},${y + r * .3}" fill="none" stroke="#e9b7cf" stroke-width="${r * .22}"/>`;
const finEar = (c, m) => { const X = v => 200 + v * m; return S(`M${X(74)},206 L${X(120)},168 L${X(110)},196 L${X(130)},206 L${X(108)},216 L${X(114)},240 L${X(76)},232Z`, c, 2.5) + `<path d="M${X(80)},214 L${X(112)},180 M${X(80)},218 L${X(118)},207 M${X(80)},224 L${X(106)},230" stroke="${dk(c)}" stroke-width="2"/>`; };
const ACC = {
  dragon: { b: () => [-1, 1].map(m => { const X = v => 200 + v * m; return S(`M${X(46)},84 C${X(60)},50 ${X(90)},44 ${X(96)},4 C${X(108)},26 ${X(112)},40 ${X(104)},54 L${X(130)},36 C${X(126)},64 ${X(104)},82 ${X(76)},100Z`, '#f5c86a'); }).join(''), f: c => [-1, 1].map(m => finEar('#57c7b6', m)).join('') + S('M246,78 q26,-22 40,2 q24,2 12,24 q10,22 -14,22 q-16,16 -30,-2 q-24,-2 -16,-22 q-10,-16 8,-24Z', '#e8432e') + `<circle cx="268" cy="102" r="9" fill="#f5c86a" stroke="${L}" stroke-width="2"/><path d="M276,126 v34 M288,122 v26" stroke="#f5c86a" stroke-width="3"/>` + pearl(276, 164, 6) + pearl(288, 152, 5) },
  shark: { b: () => S('M176,66 C180,24 208,2 246,-6 C234,20 238,44 250,70Z', '#8fa3b8'), f: () => `<path d="M238,232 l22,-5 M240,240 l20,1" stroke="#c96f6a" stroke-width="2.5" stroke-linecap="round"/><circle cx="126" cy="250" r="4" fill="#f5c86a" stroke="${L}" stroke-width="1.5"/>` },
  jelly: { b: () => '', f: () => `<g opacity=".9"><path d="M122,112 C112,24 288,24 278,112 Q266,100 254,113 Q240,100 226,113 Q213,100 200,113 Q187,100 174,113 Q160,100 146,113 Q134,100 122,112Z" fill="#c9b6ff" fill-opacity=".72" stroke="${L}" stroke-width="3"/><path d="M144,84 Q160,46 196,44" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/><g fill="#ff9fd0" opacity=".9"><circle cx="180" cy="78" r="8"/><circle cx="206" cy="70" r="8"/><circle cx="230" cy="80" r="8"/></g></g>` + [[118, 1], [282, -1]].map(([x, m]) => `<path d="M${x},112 q${-14 * m},40 0,76 t0,78 t${-4 * m},60" fill="none" stroke="#c9b6ff" stroke-width="7" stroke-linecap="round" opacity=".85"/>`).join('') },
  angler: { b: () => '', f: () => `<path d="M206,64 C196,14 250,-14 290,22" fill="none" stroke="${L}" stroke-width="7" stroke-linecap="round"/><path d="M206,64 C196,14 250,-14 290,22" fill="none" stroke="#a33a52" stroke-width="3.5" stroke-linecap="round"/><circle cx="294" cy="32" r="30" fill="#ffe9a0" opacity=".35"/><circle cx="294" cy="32" r="15" fill="#fff2b8" stroke="${L}" stroke-width="2.5"/>` + S('M112,120 l28,-20 l-4,30Z', '#e0115f', 2.5) },
  octo: { b: () => '', f: c => S('M112,140 C150,112 250,112 288,140 L286,162 C250,136 150,136 114,162Z', '#fff7ec', 3) + '<g fill="#e8432e"><circle cx="200" cy="133" r="9"/><path d="M160,128 l10,14 M240,128 l-10,14" stroke="#e8432e" stroke-width="5"/></g>' + S('M286,146 l34,-16 l-6,20 l16,14 l-40,2Z', '#fff7ec', 2.5) },
  goggles: { b: () => '', f: () => S('M112,118 C150,92 250,92 288,118 L286,134 C250,110 150,110 114,134Z', '#22314f', 2.5) + S('M142,82 h48 q8,0 8,9 v14 q0,10 -10,10 h-42 q-12,0 -12,-12 v-12 q0,-9 8,-9Z M210,82 h48 q8,0 8,9 v12 q0,12 -12,12 h-42 q-10,0 -10,-10 v-14 q0,-9 8,-9Z', '#ffb347') + '<path d="M146,106 l18,-18 M216,106 l18,-18" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>' },
  jockey: { b: () => '', f: () => S('M108,132 C104,40 296,40 292,132 C240,108 160,108 108,132Z', '#2e7d6b') + S('M200,46 C176,60 168,92 170,114 Q200,110 230,114 C232,92 224,60 200,46Z', '#f5c86a', 2.5) + S('M112,128 C150,104 250,104 288,128 C304,140 306,152 300,156 C250,128 150,128 100,156 C94,150 98,138 112,128Z', '#1c5a4d') + `<circle cx="200" cy="46" r="7" fill="#f5c86a" stroke="${L}" stroke-width="2"/>` },
  idol: { b: () => '', f: () => [-1, 1].map(m => { const X = v => 200 + v * m; return S(`M${X(84)},112 l${30 * m},-26 l${8 * m},30 l${-8 * m},24Z M${X(84)},112 l${-20 * m},-30 l${-14 * m},26 l${10 * m},20Z`, '#ff5c9d') + pearl(X(84), 112, 9); }).join('') + S('M166,76 L172,42 L186,60 L200,34 L214,60 L228,42 L234,76 Q200,64 166,76Z', '#f5c86a', 2.5) + pearl(200, 58, 6) + pearl(200, 34, 4) },
  crab: { b: () => '', f: () => [-1, 1].map(m => { const X = v => 200 + v * m; return S(`M${X(70)},86 C${X(64)},50 ${X(92)},30 ${X(116)},40 L${X(98)},58 L${X(124)},58 C${X(124)},84 ${X(96)},98 ${X(70)},86Z`, '#ff6b45', 2.5) + `<circle cx="${X(84)}" cy="70" r="4" fill="#fff" opacity=".8"/>`; }).join('') },
  puffer: { b: () => [...Array(9)].map((_, i) => { const a = Math.PI + (i + .5) * Math.PI / 9, x = 200 + Math.cos(a) * 88, y = 150 + Math.sin(a) * 92; return S(`M${x - 9 * Math.sin(a)},${y + 9 * Math.cos(a)} L${x + Math.cos(a) * 26},${y + Math.sin(a) * 26} L${x + 9 * Math.sin(a)},${y - 9 * Math.cos(a)}Z`, '#fff2c4', 2.5); }).join(''), f: () => [-1, 1].map(m => finEar('#ffb84d', m)).join('') },
  turtle: { b: () => '', f: () => `<g fill="none" stroke="#5b3a1e" stroke-width="4"><circle cx="167" cy="213" r="27" fill="#fff" fill-opacity=".16"/><circle cx="233" cy="213" r="27" fill="#fff" fill-opacity=".16"/><path d="M194,210 q6,-5 12,0 M140,208 L122,202 M260,208 L278,202"/></g><path d="M152,200 l10,-8 M218,200 l10,-8" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>` },
  star: { b: () => '', f: () => star(268, 116, 30, '#ffd257') + star(130, 128, 15, '#ff8fb3') + star(296, 152, 12, '#8fe3ff') },
};
// id, 名前, レア, 肩書き, 髪, 髪先の色, 目, 瞳, 服, [服の色], 小物, 声の高さ/速さ, 得意(perk), せりふ
const CHARS = [
  { id: 'ruri', r: ['お見事ね。', 'あら、ざんねん。', '……あなた、何者？ 素敵だわ！'], nm: '乙瀬ルリ', ra: 3, job: '竜宮カジノの女主人', hair: '#1f8f96', tip: '#7fe0cf', bk: 'long', bg: 'hime', eye: 'sharp', iris: '#e8a020', iris2: '#ffd76a', slit: 1, skin: '#ffe9dc', wear: 'kimono', pal: ['#c9283c', '#fff1e0', '#f0b954'], alt: ['#4a2a8a', '#ffe4f2', '#9fe0e8'], acc: 'dragon', mo: 'smirk', locks: 330, v: [.95, .95], perk: ['all', 3], bgc: ['#c9283c', '#f0b954'],
    q: ['ようこそ、海の底へ。帰れなくなっても知らないわよ？', '運はね、愛してくれる人に微笑むの。', 'あなたの賭けっぷり、嫌いじゃないわ。', '今夜は、わたくしだけを見ていなさいな。'] },
  { id: 'reiji', r: ['悪くない。', '甘いな。', 'ククッ……やるじゃねえか！'], nm: '鮫島レイジ', ra: 3, job: '無敗の勝負師', hair: '#dfe6f0', tip: '#8fa8c8', bk: 'spiky', bg: 'swept', eye: 'maleSharp', iris: '#d8223c', iris2: '#ff8a70', slit: 1, skin: '#f6dfd2', wear: 'suit', pal: ['#23263d', '#a01c30', '#d9dce6'], alt: ['#f2f2f5', '#22315c', '#c9a14a'], acc: 'shark', mo: 'smirk', v: [.55, 1.05], perk: ['card', 6], bgc: ['#23263d', '#d8223c'],
    q: ['……賭けろ。話はそれからだ。', '血の匂いより、勝ちの匂いに敏感でな。', 'おまえとなら、組んでやってもいい。', '背中は預けた。……二度は言わん。'] },
  { id: 'mio', r: ['わぁ、当たったぁ。', 'ぷしゅう……', 'すごいすごい、きらきら〜！'], nm: '海月ミオ', ra: 3, job: 'ふわふわ占い師', hair: '#cdb4f2', tip: '#ff9fd0', bk: 'wave', bg: 'puff', eye: 'soft', iris: '#6a5be0', iris2: '#ffa9e0', skin: '#fff0ea', wear: 'dress', pal: ['#8a78e8', '#fff', '#ffc4e6'], alt: ['#2f3f8f', '#fff', '#9ff0e8'], acc: 'jelly', mo: 'smile', locks: 300, v: [1.5, .85], perk: ['gem', 10], bgc: ['#8a78e8', '#ff9fd0'],
    q: ['ふわぁ……次は当たるって、泡が言ってるの……', 'ゆらゆら、どきどき、だいすき……', 'きみのとなり、水温がちょうどいい……', 'ずっといっしょに、ただよってくれる？'] },
  { id: 'akane', r: ['あはっ、最高！', 'その絶望顔、ごちそうさま！', 'ひゃははっ、しびれるぅ！'], nm: '鬼灯アカネ', ra: 3, job: '破滅好きのギャンブラー', hair: '#5a1530', tip: '#e0115f', bk: 'long', bg: 'side', eye: 'sharp', iris: '#e0115f', iris2: '#ffc24d', skin: '#ffe6de', wear: 'jacket', pal: ['#2c1a2e', '#e0115f', '#ffc24d'], alt: ['#f3e9e2', '#7a1fa0', '#e0115f'], acc: 'angler', mo: 'open', locks: 310, v: [1.2, 1.2], perk: ['mind', 8], bgc: ['#2c1a2e', '#e0115f'],
    q: ['あはっ、いいねその顔！ もっと賭けよ？', '負けるかもって思う瞬間が、いちばん生きてる！', 'あんたの本気、ぜんぶ見せてよ。', '地獄の底でも、あんたとなら楽しそう！'] },
  { id: 'hachi', r: ['ようし、いい目だ！', '次だ次！', 'どえらいことになったぜ！'], nm: '蛸山ハチ', ra: 2, job: '賽ころ場の若頭', hair: '#c9372c', tip: '#ff8a5c', bk: 'spiky', bg: 'spike', eye: 'male', iris: '#7a4a20', iris2: '#f0b050', skin: '#efc4a0', wear: 'happi', pal: ['#22457a', '#16305c', '#f0b954'], alt: ['#7a2230', '#4a1018', '#fff1e0'], acc: 'octo', mo: 'fang', v: [.7, 1.2], perk: ['dice', 6], bgc: ['#22457a', '#c9372c'],
    q: ['さあ張った張った！ 丁か半か！', '八本腕でも足りねえ忙しさだぜ！', 'あんたの張り方、粋だねえ！', 'よっしゃ、一生ついてくぜ兄弟！'] },
  { id: 'nagi', r: ['ナイスターン！', 'うう、出おくれた！', 'ぶっちぎりの一着だよ！'], nm: '波乗ナギ', ra: 2, job: 'ボートレーサー', hair: '#2f6fd8', tip: '#7fd8ff', bk: 'short', tail: 1, bg: 'part', eye: 'round', iris: '#1c9aa8', iris2: '#a0ffd8', skin: '#ffdcc4', wear: 'jacket', pal: ['#f4f6fa', '#1f4fa8', '#ff6b45'], alt: ['#1b2a4a', '#ffd257', '#38c6d9'], acc: 'goggles', mo: 'open', v: [1.25, 1.15], perk: ['boat', 8], bgc: ['#2f6fd8', '#ff6b45'],
    q: ['スタートはコンマ01の世界だよ！', '風、読めた！ まくっていこ！', 'きみが見てると、ターンがキレるんだ。', '優勝したら……伝えたいことがあるの。'] },
  { id: 'hayate', r: ['いい走りだったね。', '次のレースがあるさ。', '歴史に残る大勝負だ！'], nm: '駒田ハヤテ', ra: 2, job: '海馬ジョッキー', hair: '#d9a441', tip: '#ffe2a0', bk: 'short', bg: 'side', eye: 'male', iris: '#2e7d6b', iris2: '#a8e88a', skin: '#ffe2cc', wear: 'vest', pal: ['#2e7d6b', '#fff6e6', '#c9283c'], alt: ['#6a3a8a', '#fff6e6', '#f0b954'], acc: 'jockey', mo: 'smile', v: [.9, 1.1], perk: ['horse', 8], bgc: ['#2e7d6b', '#f0b954'],
    q: ['馬の気持ちが、手綱ごしに伝わるんだ。', '最後の直線、信じて待ってて。', 'きみの声援、いちばんよく聞こえたよ。', '次の勝ち星は、きみにささげる。'] },
  { id: 'paru', r: ['やったぁ、アンコール！', 'しょんぼり……', 'ジャックポット！ 世界一だよっ！'], nm: '真珠パル', ra: 2, job: '深海アイドル', hair: '#ff8fbd', tip: '#ffe0a8', bk: 'bob', twin: 1, bg: 'puff', eye: 'round', iris: '#e0408a', iris2: '#ffd0a0', skin: '#fff0e8', wear: 'idol', pal: ['#ff9cc4', '#fff', '#7a5cf0'], alt: ['#7fd8e8', '#fff', '#ff5c9d'], acc: 'idol', mo: 'open', v: [1.7, 1.15], perk: ['slot', 6], bgc: ['#ff8fbd', '#7a5cf0'],
    q: ['みんなのハートも、ジャックポット！', 'センターも大当たりも、ゆずれないのっ！', 'きみだけの特別ステージ、だよ？', 'ファン第一号は、ずっときみだからね！'] },
  { id: 'samu', r: ['おめでとうございます！', 'どんまいです！', 'うひゃあ、腰がぬけました！'], nm: '蟹江サム', ra: 1, job: '新米バーテンダー', hair: '#f07a35', tip: '#ffd08a', bk: 'short', bg: 'spike', eye: 'male', iris: '#a8431c', iris2: '#ffb070', skin: '#ffe0c8', wear: 'vest', pal: ['#3b2a3e', '#fff', '#e8432e'], alt: ['#1f6f78', '#fff', '#f0b954'], acc: 'crab', mo: 'smile', v: [1, 1.15], perk: ['slot', 3], bgc: ['#e8432e', '#ffb070'],
    q: ['ご注文は？ ……あ、賭けるほうですね！', '横歩きなら誰にも負けません！', '特製ジュース、内緒で大盛りです。', 'お客さんじゃなくて、相棒って呼んでも？'] },
  { id: 'puku', r: ['ふーん、やるじゃない。', 'だから言ったのに！', 'う、うそでしょ!?'], nm: '河豚田プク', ra: 1, job: 'おこりんぼ両替係', hair: '#f5c84a', tip: '#fff2c4', bk: 'bob', bg: 'hime', eye: 'round', iris: '#c9702a', iris2: '#ffe08a', skin: '#ffeadb', wear: 'vest', pal: ['#c9702a', '#fff', '#2f8f8a'], alt: ['#4f5fc0', '#fff', '#ffd257'], acc: 'puffer', mo: 'cat', v: [1.55, 1.1], perk: ['dice', 3], bgc: ['#f5c84a', '#c9702a'],
    q: ['使いすぎ！ ……もう、しょうがないなあ。', 'ぷくーっ！ 怒ってないもん！', 'べ、べつに心配なんてしてないし。', '……きみの分だけ、へそくりしてあるの。'] },
  { id: 'gen', r: ['うむ、見事。', '負けもまた味わいだ。', '万年に一度の大当たりだ！'], nm: '亀井ゲン', ra: 1, job: '物静かな古書店主', hair: '#5f7f6a', tip: '#b8d0a8', bk: 'short', bg: 'part', eye: 'male', iris: '#4f7f3a', iris2: '#d0e890', skin: '#f8dcc4', wear: 'kimono', pal: ['#3f5f58', '#e9dfc4', '#a8803a', '#f8dcc4'], alt: ['#4a3f6a', '#e9dfc4', '#6fa8a0'], acc: 'turtle', mo: 'smile', v: [.65, .85], perk: ['table', 6], bgc: ['#3f5f58', '#d0e890'],
    q: ['急がずともよい。勝ちは歩いてくるものだ。', '一局、付き合ってくれるかな。', '君といると、時間が早く過ぎる。', '万年先まで、隣にいてくれたまえ。'] },
  { id: 'hoshi', r: ['きらっと当たりました！', 'だいじょうぶ、次ですよ！', '流れ星級の大当たりです！'], nm: '星野ヒトデ', ra: 1, job: '案内係のルーキー', hair: '#7a4fc0', tip: '#ff9fd8', bk: 'bob', tail: 1, bg: 'side', eye: 'round', iris: '#2f8fd0', iris2: '#a8f0ff', skin: '#ffe6d8', wear: 'vest', pal: ['#c9283c', '#fff', '#ffd257'], alt: ['#2a2f6a', '#fff', '#ff8fb3'], acc: 'star', mo: 'open', v: [1.35, 1.15], perk: ['horse', 3], bgc: ['#7a4fc0', '#ffd257'],
    q: ['ご案内します！ どこから回りますか？', 'きらっと一発、当てちゃいましょう！', 'えへへ、今日も指名うれしいです。', 'わたしの一番星は、ずっとあなたです。'] },
];
const byId = Object.fromEntries(CHARS.map(c => [c.id, c]));

function head(c, expr) {
  const id = 'h' + (++uid), sk = c.skin, sh = mix(sk, '#d97a78', .38), male = /male/i.test(c.eye), B = bangs(c.bg), acc = ACC[c.acc], hd = dk(c.hair, .42);
  const mo = { happy: 'open', shock: 'o', sad: 'grim', angry: 'grim', sly: 'smirk' }[expr] || c.mo, eo = { shape: c.eye, col: c.iris, col2: c.iris2, slit: c.slit, expr, hair: c.hair };
  const faceD = male ? 'M132,160 C130,222 142,254 176,282 Q200,298 224,282 C258,254 270,222 268,160 C262,100 138,100 132,160Z' : 'M132,160 C129,218 140,248 178,276 Q200,292 222,276 C260,248 271,218 268,160 C262,100 138,100 132,160Z';
  const defs = `<defs><linearGradient id="${id}" x1="0" y1="50" x2="0" y2="${c.bk === 'long' || c.bk === 'wave' ? 470 : 300}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${lt(c.hair, .12)}"/><stop offset=".45" stop-color="${c.hair}"/><stop offset="1" stop-color="${c.tip}"/></linearGradient>
  <linearGradient id="${id}b" x1="0" y1="50" x2="0" y2="${c.bk === 'long' || c.bk === 'wave' ? 480 : 310}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${dk(c.hair, .3)}"/><stop offset=".6" stop-color="${dk(c.hair, .28)}"/><stop offset="1" stop-color="${dk(c.tip, .18)}"/></linearGradient>
  <clipPath id="${id}f"><path d="${faceD}"/></clipPath><clipPath id="${id}c"><path d="${B}"/></clipPath><radialGradient id="${id}s" cx=".45" cy=".4" r=".75"><stop offset="0" stop-color="${lt(sk, .35)}"/><stop offset="1" stop-color="${sk}"/></radialGradient>
  <radialGradient id="${id}k"><stop offset="0" stop-color="#ff7d86" stop-opacity=".62"/><stop offset="1" stop-color="#ff7d86" stop-opacity="0"/></radialGradient></defs>`;
  const strandsBack = c.bk === 'long' || c.bk === 'wave' ? `<g fill="none" stroke="${dk(c.hair, .55)}" stroke-width="3" opacity=".5"><path d="M112,240 Q100,340 92,430 M128,280 Q118,370 124,450 M288,240 Q300,340 308,430 M272,280 Q282,370 276,450"/></g>` : '';
  const back = acc.b(c) + (c.twin ? S(tail(120, 122, -44, 330, 30), `url(#${id})`) + S(tail(280, 122, 44, 330, 30), `url(#${id})`) + `<path d="M96,160 Q42,260 60,360 M304,160 Q358,260 340,360" fill="none" stroke="${hd}" stroke-width="3" opacity=".5"/>` : '') + (c.tail ? S(tail(272, 100, 46, 300, 30), `url(#${id})`) + `<path d="M304,130 Q366,230 350,330" fill="none" stroke="${hd}" stroke-width="3" opacity=".5"/>` : '') + S(BACK[c.bk], `url(#${id}b)`) + strandsBack;
  const lock = c.locks ? [-1, 1].map(m => { const X = v => 200 + v * m, y = c.locks; return S(`M${X(84)},150 C${X(94)},200 ${X(92)},${y - 60} ${X(80)},${y} C${X(70)},${y - 40} ${X(64)},${y - 80} ${X(68)},190Z`, `url(#${id})`, 2.6) + `<path d="M${X(80)},190 Q${X(82)},${y - 70} ${X(78)},${y - 24}" fill="none" stroke="${hd}" stroke-width="2" opacity=".5"/>`; }).join('') : '';
  const front = `${S(faceD, `url(#${id}s)`)}
  <g clip-path="url(#${id}f)"><path d="${B}" transform="translate(4 13)" fill="${sh}" opacity=".62"/><path d="M262,170 C262,236 236,268 196,292 L280,300 V160Z" fill="${sh}" opacity=".42"/><ellipse cx="156" cy="243" rx="22" ry="12" fill="url(#${id}k)"/><ellipse cx="244" cy="243" rx="22" ry="12" fill="url(#${id}k)"/>${male ? '' : '<path d="M150,240 l-4,8 M158,240 l-4,8 M250,240 l-4,8 M242,240 l-4,8" stroke="#f0707c" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>'}</g>
  ${[[167, -1], [233, 1]].map(([x, m]) => { const z = male ? 1.1 : 1.17; return `<g transform="translate(${x * (1 - z)} ${214 * (1 - z)}) scale(${z})">${eye(x, m, sk, eo)}</g>`; }).join('')}<path d="M200,232 l3,6 l-4,1.5" fill="none" stroke="${mix(sk, '#a04040', .55)}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${MOUTH[mo]}
  ${lock}${S(B, `url(#${id})`)}<g clip-path="url(#${id}c)">${strandLines(c.bg, hd)}<path d="M108,150 Q128,118 146,134 L152,120 L162,132 L176,112 L190,128 L206,110 L218,128 L236,114 L246,132 L258,122 Q276,130 294,152 Q276,142 262,146 L250,140 L240,150 L224,134 L210,146 L196,130 L182,146 L168,132 L156,148 L146,142 Q126,142 108,150Z" fill="${lt(c.hair, .72)}" opacity=".62"/><path d="M280,60 Q300,130 276,240 L300,240 V60Z" fill="${dk(c.hair, .4)}" opacity=".35"/></g>
  ${brow(167, -1, eo)}${brow(233, 1, eo)}${expr === 'shock' ? '<path d="M284,150 q12,20 0,26 q-13,-5 0,-26Z" fill="#a8e6ff" stroke="#3a1836" stroke-width="2"/>' : ''}${acc.f(c)}`;
  return { defs, back, front };
}
function art(id, o = {}) {
  const c = byId[id], h = head(c, o.expr || ''), p = o.alt ? [...c.alt, c.pal[3]].filter(Boolean) : c.pal, sk = c.skin, sh = mix(sk, '#d97a78', .42);
  if (o.mode === 'chibi') { // 歩くときの二頭身
    const [a, b, d] = p, st = o.step || 0, dress = /kimono|dress|idol/.test(c.wear), up = o.back;
    const foot = (x, k) => S(`M${x - 13},${386 + k} h26 v14 q0,8 -10,8 h-12 q-8,0 -8,-8Z`, dk(a, .5), 4);
    const cl = (dress ? S('M164,286 H236 L270,384 Q200,404 130,384Z', a, 5) + `<path d="M138,372 Q200,390 262,372" stroke="${d}" stroke-width="9" fill="none"/>` : foot(178, 0) + foot(222, 0) + S('M160,286 H240 L250,366 H150Z', a, 5) + S('M154,356 H246 L250,392 H206 L200,378 L194,392 H150Z', dk(a, .45), 5)) + (up ? '' : S('M182,284 L200,330 L218,284Z', b, 4)) + `<path d="M${dress ? 154 : 153},${dress ? 330 : 350} H${dress ? 246 : 247}" stroke="${d}" stroke-width="12"/>` + S(`M160,292 L${134 - st},${340 + st} l18,10 L176,316Z M240,292 L${266 - st},${340 - st} l-18,10 L224,316Z`, a, 5) + `<circle cx="${140 - st}" cy="${350 + st}" r="10" fill="${sk}" stroke="${L}" stroke-width="4"/><circle cx="${260 - st}" cy="${350 - st}" r="10" fill="${sk}" stroke="${L}" stroke-width="4"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="20 -20 360 440" width="${o.w || 180}" height="${(o.w || 180) * 440 / 360}">${h.defs}<g transform="translate(0 ${Math.abs(st) * -.6})">${h.back.replace(/$/, '')}</g>${dress ? foot(182, st * .7) + foot(218, -st * .7) : ''}${cl}<g transform="translate(0 ${Math.abs(st) * -.6})">${h.front}</g></svg>`;
  }
  const neck = `<path d="M174,262 C176,320 172,350 156,368 Q200,400 244,368 C228,350 224,320 226,262Z" fill="${sk}" stroke="${L}" stroke-width="3"/><path d="M175,300 H225 L226,340 Q204,366 174,350Z" fill="${sh}" opacity=".75"/>`;
  const vb = o.mode === 'face' ? '78 28 244 270' : '20 -24 360 506', [, , w, hh] = vb.split(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${hh}" role="img" aria-label="${c.nm}">${h.defs}${h.back}<g transform="translate(0 -46)">${neck.replace('M174,262', 'M174,300').replace('226,262Z', '226,300Z')}${body(c, p)}</g>${h.front}</svg>`;
}
const cache = {};
// 絵を差し替えたキャラ。img/<id>.webp（上半身）と img/<id>-face.webp（顔）を置いて、ここに id を足す
const PIC = new Set(['ruri', 'reiji', 'akane', 'mio', 'hachi', 'nagi', 'hayate', 'paru', 'hoshi', 'samu', 'gen', 'puku']), pic = (id, o = {}) => PIC.has(id) && !o.alt && o.mode !== 'chibi';
const url = (id, o = {}) => pic(id, o) ? `img/${id}${o.mode === 'face' ? '-face' : ''}.webp` : cache[id + JSON.stringify(o)] ||= 'data:image/svg+xml,' + encodeURIComponent(art(id, o));
setTimeout(() => { for (const mode of ['face', '']) for (const id of PIC) new Image().src = url(id, { mode }); }, 1200); // 最初の画面を出したあとで先読み
globalThis.Art = { pic, CHARS, byId, art, url, dk, lt, mix };
})();
