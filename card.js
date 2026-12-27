// 소개표 그리기: 화면 미리보기와 저장 이미지가 같은 함수로 그려진다. 좌표는 원본 도안(2000×1510) 기준.
const W = 2000, H = 1510, TAU = Math.PI * 2;
const GO = 'Montserrat,Gm,"Apple SD Gothic Neo","Malgun Gothic",sans-serif', BIG = '"Black Han Sans",Gm,Impact,sans-serif';
const FONTS = { gothic: ['고딕', GO, 1, 500], jua: ['둥근 글씨', 'Jua,RoundX,Gm,sans-serif', 1.05, 400] };
// 팬덤 색 조합. c: 면, l: 선과 #, on: 면 위 글자, a: 별 포인트
const PAL = { '#e51736': ['빨강'], '#2166d9': ['파랑'], '#ffd23f': ['노랑', '#1b1d20'], '#e0a11b': ['겨자', '#1b1d20'], '#152f8c': ['남색', , '#ffc72c'], '#1b1d20': ['검정', , '#e51736'] };
const LOGO = { crown: '#e51736', cloud: '#2166d9' }; // 장식으로 붙이는 학교 로고의 색. 청정고 구름은 표의 로고도 늘 이 색
const MOVED = { '#c98a0c': '#e0a11b', '#1d2f66': '#152f8c' }; // 예전 저장본의 색을 지금 색으로
const pal = s => { const [, l, a] = PAL[s.c] || []; return { c: s.c, l: l || s.c, a: a || s.c, on: lum(s.c) > .45 ? (l || '#101416') : '#ffffff' } };
const ROWS = [
  { k: 'age', ko: '나이', one: 1, label: ['나이'], x: 663, lx: 538, y: 499, o: [['미성년자', '성인', '비공개']] },
  { k: 'mutual', ko: '맞팔', label: ['맞팔'], x: 663, lx: 538, y: 595, o: [['트친소', 'RT', '마음', '멘션']] },
  { k: 'bye', ko: '이별', label: ['이별'], x: 663, lx: 538, y: 688, o: [['블락', '블언블', '언팔']] },
  { k: 'acct', ko: '계정 성격', label: ['계정', '성격'], x: 663, lx: 538, y: 783, o: [['글', '그림', '썰', '공예'], ['사담', '소비', '구독', '기타']] },
  { k: 'tweet', ko: '트윗 성향', label: ['트윗', '성향'], x: 663, lx: 538, y: 920, o: [['RT', '마음', '인용', '앓이'], ['일상트', '기타']] },
  { k: 'lean', ko: '성향', label: ['성향'], x: 1360, lx: 1258, y: 828, o: [['CP', 'NCP', '드림']] }];
const BOXES = [{ k: 'fub', ko: 'FUB FREE', x: 91, y: 460 }, { k: 'other', ko: '타장르 언급', x: 138, y: 601 }, { k: 'spoil', ko: '유료분 스포', x: 204, y: 745 }];

const P = f => { const p = new Path2D(); f(p); return p };
const poly = (pts, r = 0) => P(p => {
  const n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = m(pts[n - 1], pts[0]);
  p.moveTo(...s); pts.forEach((q, i) => { const z = pts[(i + 1) % n]; p.arcTo(q[0], q[1], ...m(q, z), r); p.lineTo(...m(q, z)) }); p.closePath() });
const starPts = (n, R, r) => Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q] });
const disc = r => P(p => p.arc(0, 0, r, 0, TAU));
const box = (w, h, r = 0) => P(p => p.roundRect(-w / 2, -h / 2, w, h, r));
const lum = c => { const n = parseInt(c.slice(1), 16), f = v => (v /= 255) <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(n >> 16) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255) };
const onColor = c => lum(c) > .45 ? '#101416' : '#ffffff';
const kOf = g => { const t = g.getTransform(); return Math.hypot(t.a, t.b) };
const noise = (() => { let c; return () => { if (c) return c; c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'), d = g.createImageData(160, 160); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v > .5 ? 255 : 0; d.data[i + 3] = Math.random() * 42 } g.putImageData(d, 0, 0); return c } })();

// 도안의 눌린 듯한 입체 가장자리
function bevel(g, path, fill, size = 10, dx = 0, dy = 1) {
  const k = kOf(g); g.fillStyle = fill; g.fill(path);
  g.save(); g.clip(path); g.shadowColor = 'rgba(0,10,40,.5)'; g.shadowBlur = size * 1.4 * k; g.shadowOffsetX = dx * size * .6 * k; g.shadowOffsetY = dy * size * .6 * k;
  const o = new Path2D(); o.rect(-3000, -3000, 6000, 6000); o.addPath(path); g.fillStyle = '#123'; g.fill(o, 'evenodd'); g.restore();
}
function seams(g, R, w, color) {
  g.save(); g.clip(disc(R)); g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(-R, 0); g.lineTo(R, 0); g.moveTo(0, -R); g.lineTo(0, R); g.stroke();
  for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 1.5 * R, 0, 1.15 * R, 0, TAU); g.stroke() } g.restore();
}
function crown(g, col) { // 승남고 로고
  g.fillStyle = col; g.fill(poly([[-47, 73], [47, 73], [87, -22], [31, 19], [0, -79], [-31, 19], [-87, -22]], 3));
  for (const [x, y] of [[-92, -42], [0, -99], [92, -42]]) { g.beginPath(); g.arc(x, y, 10, 0, TAU); g.fill() }
}
function cloud(g, col, on = '#fff') { // 청정고 로고
  g.fillStyle = col; g.fill(disc(100)); g.fillStyle = 'rgba(255,255,255,.12)'; g.fill(disc(97));
  g.fillStyle = col; g.fill(disc(70)); g.save(); g.clip(disc(70));
  const c = P(p => { for (const [x, y, r] of [[-31, 22, 39], [4, 38, 29], [24, 34, 19], [52, 30, 21]]) { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU) } p.rect(-80, 40, 160, 60) });
  g.fillStyle = '#e3f1ff'; g.fill(c); g.save(); g.clip(c); g.strokeStyle = '#fff'; g.lineWidth = 5; for (let x = -90; x < 90; x += 11) { g.beginPath(); g.moveTo(x, -80); g.lineTo(x + 14, 90); g.stroke() } g.restore(); g.restore();
  g.strokeStyle = on; g.lineWidth = 6; g.stroke(disc(97)); g.lineWidth = 5; g.stroke(disc(71));
}
function hoopball(g, col) { seams(g, 90, 8, col); g.strokeStyle = col; g.lineWidth = 8; g.stroke(disc(90)) }
const redCrown = g => crown(g, LOGO.crown);
const badge = (g, s, p) => s.emblem === 'crown' ? crown(g, p.on) : // 왕관은 GOGO 글자와 같은 색: 흰색, 밝은 노랑 바탕에서만 검정
  s.emblem === 'ball' ? hoopball(g, p.on) : s.emblem === 'cloud' ? cloud(g, LOGO.cloud) : 0;
const mctx = document.createElement('canvas').getContext('2d');
// 원본 도안처럼 한글을 좁고 길쭉하게 쓴다(지마켓 산스 Medium). 굵은 한글은 같은 색 테두리로 두껍게 한다
const HAN = /[\u3131-\u318e\uac00-\ud7a3]/, segs = t => t.match(/[\u3131-\u318e\uac00-\ud7a3]|[^\u3131-\u318e\uac00-\ud7a3]+/g) || [], sizeOf = f => parseFloat(f.match(/([\d.]+)px/)[1]), isGm = f => f.includes('Gm,'), SQUEEZE = .905, TRACK = .012;
const step = (g, q, s) => HAN.test(q) ? g.measureText(q).width * SQUEEZE - TRACK * s : g.measureText(q).width;
const wide = (font, t) => { mctx.font = font; return isGm(font) ? segs(t).reduce((n, q) => n + step(mctx, q, sizeOf(font)), 0) : mctx.measureText(t).width };
function put(g, t, x, y, op = 'fillText') {
  if (!isGm(g.font)) return g[op](t, x, y); const s = sizeOf(g.font), fat = op === 'fillText' ? { 600: .02, 700: .042, bold: .042 }[g.font.split(' ')[0]] || 0 : 0;
  for (const q of segs(t)) {
    if (HAN.test(q)) { g.save(); g.translate(x, y - .035 * s); g.scale(SQUEEZE, 1); g[op](q, 0, 0); if (fat) { g.strokeStyle = g.fillStyle; g.lineWidth = fat * s; g.lineJoin = 'miter'; g.miterLimit = 3; g.strokeText(q, 0, 0) } g.restore() } else g[op](q, x, y);
    x += step(g, q, s);
  }
}
const unflip = (g, d) => { if (d.flip) g.scale(-1, 1) }; // 좌우반전해도 글자는 바로 읽히게 한다
function mid(g, t, x, y, align = 'left') { // 글자 높이의 가운데를 y에 맞춘다
  const s = sizeOf(g.font); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; put(g, t, align === 'center' ? x - wide(g.font, t) / 2 : x, y + s * .36);
}

const CORNER = poly([[-254, -376], [254, -376], [254, 376], [199, 296], [199, -321], [-217, -321]]), SIDE = poly([[-155, -363], [155, 363], [-155, 363]]);
const STAR = poly(starPts(5, 104, 46), 9), SPARK = P(p => { p.moveTo(0, -100); for (const [x, y] of [[100, 0], [0, 100], [-100, 0], [0, -100]]) p.quadraticCurveTo(0, 0, x, y) });
const HEART = P(p => { p.moveTo(0, 88); p.bezierCurveTo(-130, 0, -100, -88, -48, -88); p.bezierCurveTo(-20, -88, 0, -66, 0, -48); p.bezierCurveTo(0, -66, 20, -88, 48, -88); p.bezierCurveTo(100, -88, 130, 0, 0, 88) });
const BOLT = poly([[20, -100], [-60, 14], [-8, 14], [-24, 100], [62, -26], [8, -26]], 5);
const JERSEY = P(p => { p.moveTo(-62, 98); p.lineTo(-62, -20); p.quadraticCurveTo(-40, -50, -46, -98); p.lineTo(-24, -98); p.quadraticCurveTo(0, -48, 24, -98); p.lineTo(46, -98); p.quadraticCurveTo(40, -50, 62, -20); p.lineTo(62, 98); p.closePath() });
// 말풍선 모양. n은 글자 너비, at은 글자 가운데 자리. 테두리를 모두 그린 뒤 흰색을 채워 여러 조각이 한 덩어리로 보인다
const bubbleText = d => wide('700 48px ' + GO, d.t || ' ');
const BUBBLE = {
  base: { at: [0, -16], size: n => [Math.max(150, n + 70), 150], paths: n => { const w = Math.max(150, n + 70); return [P(p => p.roundRect(-w / 2 + 4, -68, w - 8, 104, 30)), poly([[-34, 30], [-44, 68], [4, 30]])] } },
  side: { at: [22, 0], size: n => [Math.max(150, n + 70) + 44, 120], paths: n => { const w = Math.max(150, n + 70); return [P(p => p.roundRect(-w / 2 + 26, -52, w - 8, 104, 30)), poly([[-w / 2 + 32, -18], [-w / 2 - 14, 14], [-w / 2 + 32, 20]])] } },
  cloud: { at: [0, -20], size: n => [Math.max(120, n) + 116, 196], paths: n => {
    const a = Math.max(120, n) / 2, k = Math.round(a / 68) * 2 + 1, dot = (x, y, r) => P(p => p.arc(x, y, r, 0, TAU)), out = [P(p => p.rect(-a, -62, a * 2, 84)), dot(-a - 10, -20, 41), dot(a + 10, -20, 41)];
    for (let i = 0; i < k; i++) { const x = -a + (i + .5) * a * 2 / k; out.push(dot(x, -50, i % 2 ? 33 : 40), dot(x, 12, i % 2 ? 37 : 32)) }
    return [...out, dot(-a * .62, 66, 13), dot(-a * .62 - 24, 86, 7)] } },
  shout: { join: 'miter', size: n => [Math.max(110, n) + 130, 196], paths: n => { // 둘레를 고르게 나눠 뾰족한 끝을 세운다. 왼쪽 아래 하나는 길게 빼서 꼬리로 쓴다
    const a = Math.max(110, n) / 2 + 26, b = 48, at = t => { const c = Math.cos(t), s = Math.sin(t); return [Math.sign(c) * Math.abs(c) ** .6 * a, Math.sign(s) * Math.abs(s) ** .6 * b] };
    const ring = [[0, ...at(0)]]; for (let i = 1; i <= 720; i++) { const q = at(i / 720 * TAU), o = ring[i - 1]; ring.push([o[0] + Math.hypot(q[0] - o[1], q[1] - o[2]), ...q]) }
    const all = ring[720][0], k = Math.round(all / 52), pt = u => { const v = u % 1 * all, i = Math.max(1, ring.findIndex(q => q[0] >= v)), [p, q] = [ring[i - 1], ring[i]], f = (v - p[0]) / (q[0] - p[0]); return [p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f] }, tip = Array.from({ length: k }, (_, i) => pt((i + .5) / k)), tail = tip.reduce((m, q, i) => Math.hypot(q[0] + a * .6, q[1] - b) < Math.hypot(tip[m][0] + a * .6, tip[m][1] - b) ? i : m, 0), pts = [];
    tip.forEach(([x, y], i) => { const nx = Math.sign(x) * Math.abs(x / a) ** 2.33 / a, ny = Math.sign(y) * Math.abs(y / b) ** 2.33 / b, m = Math.hypot(nx, ny), h = i === tail ? 44 : i % 2 ? 20 : 30; pts.push(pt(i / k), [x + nx / m * h - (i === tail ? 18 : 0), y + ny / m * h]) });
    return [poly(pts)] } }
};
// def: 기본 색 / t: 글자를 넣을 수 있는 장식의 첫 글자
const T = {
  ball: { ko: '농구공', w: 200, h: 200, p: disc(100), def: 'theme', d(g, c) { bevel(g, disc(100), c, 6, -.9, .9); g.save(); g.clip(disc(100)); g.scale(.55, .55); g.fillStyle = g.createPattern(noise(), 'repeat'); g.fillRect(-200, -200, 400, 400); g.restore(); seams(g, 100, 4.2, lum(c) > .8 ? '#777' : lum(c) > .45 ? '#1b1d20' : '#ececec'); g.strokeStyle = 'rgba(190,200,225,.8)'; g.lineWidth = 1.6; g.stroke(disc(100.5)) } },
  ballLine: { ko: '선 농구공', w: 200, h: 200, p: disc(100), def: 'line', d(g, c) { g.fillStyle = lum(c) > .9 ? '#0000' : '#fff'; g.fill(disc(98)); seams(g, 98, 4.5, c); g.strokeStyle = c; g.lineWidth = 4.5; g.stroke(disc(98)) } },
  ballFlat: { ko: '민무늬 공', w: 200, h: 200, p: disc(100), def: 'grey', d(g, c) { bevel(g, disc(100), c, 8, 1, -.6); seams(g, 100, 7, lum(c) > .9 ? '#999' : '#fff') } },
  star: { ko: '별', w: 200, h: 200, p: STAR, def: 'accent', d(g, c, d, s) { if ((s.side === 'theme' || s.side === 'bg' && s.bg === s.c) && c === s.c) { g.strokeStyle = '#fff'; g.lineWidth = 16; g.lineJoin = 'round'; g.stroke(STAR) } lum(c) > .9 ? (g.fillStyle = c, g.fill(STAR)) : bevel(g, STAR, c, 7, .5, .5) } },
  starLine: { ko: '선 별', w: 200, h: 200, p: STAR, def: 'theme', d(g, c) { g.strokeStyle = c; g.lineWidth = 9; g.stroke(STAR) } },
  heart: { ko: '하트', w: 210, h: 180, p: HEART, def: 'theme', d(g, c) { bevel(g, HEART, c, 7, .5, .5) } },
  spark: { ko: '반짝이', w: 200, h: 200, p: SPARK, def: 'theme', d(g, c) { g.fillStyle = c; g.fill(SPARK) } },
  bolt: { ko: '번개', w: 130, h: 200, def: 'theme', d(g, c) { bevel(g, BOLT, c, 6, .5, .5) } },
  crown: { ko: '승남고 로고', w: 200, h: 200, def: 'line', d: redCrown },
  cloud: { ko: '청정고 로고', w: 200, h: 200, p: disc(100), def: 'theme', d: g => cloud(g, LOGO.cloud) },
  hoop: { ko: '골대', w: 220, h: 230, def: 'theme', d(g, c) { g.fillStyle = '#fff'; g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); g.roundRect(-104, -108, 208, 136, 8); g.fill(); g.stroke(); g.lineWidth = 6; g.strokeRect(-38, -50, 76, 54); g.strokeStyle = '#a9adb2'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 5; i++) { const x = -48 + i * 24; g.moveTo(x, 22); g.lineTo(-30 + ((i + 1) % 5) * 15, 104); g.moveTo(-x, 22); g.lineTo(30 - ((i + 1) % 5) * 15, 104) } g.stroke(); g.strokeStyle = c; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(-54, 20); g.lineTo(54, 20); g.stroke() } },
  jersey: { ko: '유니폼', w: 136, h: 206, def: 'theme', t: '7', ask: '유니폼 번호', max: 3, d(g, c, d) { bevel(g, JERSEY, c, 5, .5, .5); g.strokeStyle = onColor(c); g.lineWidth = 4; g.beginPath(); g.moveTo(-60, 82); g.lineTo(60, 82); g.stroke(); unflip(g, d); fit(g, d.t, 0, 24, 96, 74, onColor(c)) } },
  text: { ko: '글자', w: 200, h: 100, def: 'theme', t: 'GOGO', size: d => [Math.max(60, wide('100px ' + BIG, d.t || ' ') * 1.04), 116], d(g, c, d) { g.font = '100px ' + BIG; g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 4; g.lineJoin = 'round'; mid(g, d.t, 0, 0, 'center'); g.strokeText(d.t, -wide(g.font, d.t) / 2, 36) } },
  bubble: { ko: '말풍선', w: 280, h: 160, def: 'theme', t: '농구하자!', ask: '말풍선 내용', max: 24, size: d => (BUBBLE[d.bub] || BUBBLE.base).size(bubbleText(d)), d(g, c, d) { const b = BUBBLE[d.bub] || BUBBLE.base, n = bubbleText(d), [x, y] = b.at || [0, 0], ps = b.paths(n); g.lineJoin = b.join || 'round'; g.miterLimit = 6; g.strokeStyle = c; g.lineWidth = 12; ps.forEach(p => g.stroke(p)); g.fillStyle = '#fff'; ps.forEach(p => g.fill(p)); g.font = '700 48px ' + GO; g.fillStyle = '#0c1114'; g.translate(x, y); unflip(g, d); mid(g, d.t, 0, 0, 'center') } },
  memo: { ko: '글', w: 200, h: 60, def: 'ink', t: '글', ask: '코트 칸에 들어갈 글', max: 400, size: (d, s) => memoFit(d, s).box, d(g, c, d, s) { // 코트 칸에 쓰는 글. 다른 장식처럼 끌어서 옮긴다
    const { n, L, box: [w, h] } = memoFit(d, s); g.font = userFont(s, n); g.lineJoin = 'round'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    for (const pass of [0, 1]) L.forEach((t, i) => { const y = -h / 2 + (i + .5) * n * 1.4 + n * .36; if (pass) { g.fillStyle = c; put(g, t, -w / 2, y) } else if (lum(c) < .7) { g.strokeStyle = '#fff'; g.lineWidth = 14; put(g, t, -w / 2, y, 'strokeText') } }) } },
  tape: { ko: '테이프', w: 280, h: 70, def: 'theme', d(g, c) { const p = []; for (let i = 0; i <= 6; i++) p.push([140 - (i % 2) * 8, -34 + i * 11.3]); for (let i = 6; i >= 0; i--) p.push([-140 + (i % 2) * 8, -34 + i * 11.3]); const q = poly(p); g.save(); g.globalAlpha *= .72; g.fillStyle = c; g.fill(q); g.globalAlpha *= .4; g.clip(q); g.strokeStyle = '#fff'; g.lineWidth = 9; for (let x = -200; x < 200; x += 30) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x + 50, -40); g.stroke() } g.restore() } },
  corner: { ko: '모서리 띠', w: 508, h: 752, p: CORNER, def: 'theme', d(g, c) { bevel(g, CORNER, c, 9, -.4, -.8) } },
  side: { ko: '빗금 띠', w: 310, h: 726, p: SIDE, def: 'theme', d(g, c) { g.fillStyle = c; g.fill(SIDE); g.save(); g.clip(SIDE); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(-155, -324); g.lineTo(138.5, 363); g.stroke(); g.restore() } },
  img: { ko: '그림', w: 400, h: 400, hide: 1, size: d => [d.w, d.h], d(g, c, d, s) { const m = sprite(d, s); if (m) g.drawImage(m.c, -d.w / 2 * m.fx, -d.h / 2 * m.fy, d.w * m.fx, d.h * m.fy); else { g.strokeStyle = '#888'; g.lineWidth = 4; g.setLineDash([14, 10]); g.strokeRect(-d.w / 2, -d.h / 2, d.w, d.h); g.setLineDash([]) } } }
};
T.char = { ...T.img, ko: '캐릭터' };
const titles = {}, isPic = d => d.type === 'img' || d.type === 'char';
// 장식 탭의 스티커 목록
const STICKERS = [['ball', null, '컬러 농구공'], ['ballFlat', 'ink', '검은 농구공'], ['ballFlat', null, '회색 농구공'], ['ballLine', null, '선 농구공'], ['crown'], ['cloud'], ['jersey'], ['bubble'], ['bubble', null, '왼쪽 꼬리', { bub: 'side' }], ['bubble', null, '오른쪽 꼬리', { bub: 'side', flip: true }], ['bubble', null, '구름 말풍선', { bub: 'cloud' }], ['bubble', null, '뾰족 말풍선', { bub: 'shout' }], ['star'], ['heart'], ['spark'], ['bolt'], ['hoop'], ['tape']];
const START = () => [
  ['ballLine', 252, 1047, 1.12, 15], ['star', 141, 787, .45, -12], ['star', 102, 987, .29, 20, 'white'], ['star', 349, 1210, .62, 20], ['ballFlat', 1862, 899, 1.2, 41, null, true]
].map(([type, x, y, s, r, col, front]) => ({ id: uid(), type, x, y, s, r, col: col || null, front: !!front }));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const blank = () => ({ v: 2, c: '#e51736', bg: '#dadada', side: 'none', emblem: 'crown', font: 'gothic', fw: 500, mark: 'hi', f: { name: '', fav: '', cp: '', combo: '', free: '' }, pick: {}, decos: START() });
const userFont = (s, n) => { const F = FONTS[s.font] || FONTS.gothic; return `${s.font === 'jua' ? 400 : s.fw} ${n * F[2]}px ${F[1]}` };
function memoFit(d, s) { // 양쪽 반원 사이 너비에서 줄을 바꾸고, 칸 높이를 넘을 만큼 길 때만 글자를 줄인다
  let n = 42, L; for (; ; n -= 2) { L = wrap(d.t || ' ', userFont(s, n), 932); if (L.length * n * 1.4 <= 330 || n <= 18) break }
  return { n, L, box: [Math.max(60, ...L.map(t => wide(userFont(s, n), t))), L.length * n * 1.4] };
}
const MEMO = [712, 1070]; // 새 글이 시작하는 왼쪽 위 자리
const dsize = (d, s) => T[d.type].size ? T[d.type].size(d, s) : [T[d.type].w, T[d.type].h];
const dcol = (d, s) => { const k = d.col || T[d.type].def; const p = pal(s); return { theme: p.c, line: p.l, accent: p.a, white: '#ffffff', grey: '#dadada', ink: '#101416' }[k] || k || s.c };

// 캐릭터 그림: 배경 지우기, 모양 자르기, 스티커 테두리를 미리 만들어 둔다
const pics = new Map(), cache = new Map(); // pics: id → {src, el}
function sprite(d, s) {
  const pic = pics.get(d.img); if (!pic?.el) return null;
  const edge = d.edge === 'theme' ? s.c : d.edge === 'white' ? '#ffffff' : '', key = [d.img, d.cut ? d.tol : 0, d.shape, edge].join();
  const hit = cache.get(key); if (hit) return hit;
  const el = pic.el, sq = d.shape === 'circle' || d.shape === 'star', k = Math.min(1, 1100 / Math.max(el.width, el.height));
  let sw = el.width, sh = el.height; if (sq) sw = sh = Math.min(sw, sh);
  const w = Math.max(1, Math.round(sw * k)), h = Math.max(1, Math.round(sh * k)), a = document.createElement('canvas'); a.width = w; a.height = h; const g = a.getContext('2d', { willReadFrequently: !!d.cut });
  g.drawImage(el, (el.width - sw) / 2, (el.height - sh) / 2, sw, sh, 0, 0, w, h);
  if (d.cut) erase(g, w, h, d.tol);
  if (d.shape !== 'raw') { g.globalCompositeOperation = 'destination-in'; g.save(); g.translate(w / 2, h / 2); if (sq) { g.scale(w / 200, h / 200); g.fill(d.shape === 'star' ? STAR : disc(100)) } else g.fill(box(w, h, Math.min(w, h) * .1)); g.restore() }
  let out = a, fx = 1, fy = 1;
  if (edge) {
    const t = Math.round(Math.max(w, h) * .022), m = document.createElement('canvas'); m.width = w; m.height = h; const q = m.getContext('2d'); q.drawImage(a, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = edge; q.fillRect(0, 0, w, h);
    out = document.createElement('canvas'); out.width = w + t * 2; out.height = h + t * 2; const o = out.getContext('2d'); for (let i = 0; i < 32; i++) o.drawImage(m, t + Math.cos(i / 32 * TAU) * t, t + Math.sin(i / 32 * TAU) * t); o.drawImage(a, t, t); fx = out.width / w; fy = out.height / h;
  }
  if (cache.size > 16) cache.delete(cache.keys().next().value);
  const r = { c: out, fx, fy }; cache.set(key, r); return r;
}
function erase(g, w, h, tol) { // 가장자리에서 이어진 배경색만 지운다 (그림 안쪽의 흰색은 남는다)
  const im = g.getImageData(0, 0, w, h), a = im.data, seen = new Uint8Array(w * h), st = [], at = (x, y) => (y * w + x) * 4;
  const cs = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)], diff = (i, j) => Math.max(Math.abs(a[i] - a[j]), Math.abs(a[i + 1] - a[j + 1]), Math.abs(a[i + 2] - a[j + 2]));
  let best = cs[0], n = -1; for (const i of cs) { const m = cs.filter(j => diff(i, j) < 24).length; if (m > n) { n = m; best = i } }
  const [R, G, B] = [a[best], a[best + 1], a[best + 2]], near = p => { const i = p * 4; return a[i + 3] < 16 || Math.max(Math.abs(a[i] - R), Math.abs(a[i + 1] - G), Math.abs(a[i + 2] - B)) <= tol };
  const add = p => { if (!seen[p]) { if (near(p)) { seen[p] = 1; st.push(p) } else seen[p] = 2 } };
  for (let x = 0; x < w; x++) { add(x); add((h - 1) * w + x) } for (let y = 0; y < h; y++) { add(y * w); add(y * w + w - 1) }
  while (st.length) { const p = st.pop(), x = p % w; if (x) add(p - 1); if (x < w - 1) add(p + 1); if (p >= w) add(p - w); if (p < w * (h - 1)) add(p + w) }
  for (let p = 0; p < seen.length; p++) if (seen[p] === 1) a[p * 4 + 3] = 0; else if (seen[p] === 2) a[p * 4 + 3] *= .55;
  g.putImageData(im, 0, 0);
}
function fit(g, t, x, y, w, size, color) { // 큰 제목 글꼴을 칸 너비에 맞춘다
  g.save(); g.font = size + 'px ' + BIG; g.fillStyle = color; const m = g.measureText(t).width; g.translate(x, y); g.scale(Math.min(1, w / (m || 1)), 1); mid(g, t, 0, 0, 'center'); g.restore();
}
const tints = new Map(); function tint(im, col) { if (!tints.has(col)) { const a = document.createElement('canvas'); a.width = im.naturalWidth; a.height = im.naturalHeight; const q = a.getContext('2d'); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, a.width, a.height); tints.set(col, a) } return tints.get(col) }
function drawDeco(g, d, s) {
  g.save(); g.translate(d.x, d.y); g.rotate(d.r * Math.PI / 180); g.scale(d.s * (d.flip ? -1 : 1), d.s); if (d.op != null) g.globalAlpha = d.op;

  T[d.type].d(g, dcol(d, s), d, s); g.restore();
}

function render(g, s, hits) {
  const p = pal(s), { c, l, on } = p, ink = '#0b0f11';
  const user = n => userFont(s, n), hit = (x, y, w, h, act, v) => hits?.push({ x, y, w, h, act, v });
  const line = (t, x, y, w, size, color, font = user) => { let n = size; while (n > 16 && wide(font(n), t) > w) n -= 1; g.font = font(n); g.fillStyle = color; mid(g, t, x, y) };
  const rect = (x, y, w, h, lw = 4.5) => { g.lineWidth = lw; g.strokeStyle = l; g.strokeRect(x, y, w, h) };
  g.fillStyle = s.bg; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.fillRect(56, 55, 1889, 1399);
  // 기본형: 왼쪽 배경, 모서리 띠, 빗금 띠, GOGO, 로고, 큰 농구공은 늘 같은 자리에 있다
  if (s.side !== 'none') { g.save(); g.globalAlpha = s.side === 'soft' ? .2 : 1; g.fillStyle = { grey: '#dadada', black: '#160910', bg: s.bg }[s.side] || c; g.fillRect(56, 55, 364, 1399); g.restore() }
  const fixed = (type, x, y, k, r, col) => drawDeco(g, { type, x, y, s: k, r, col }, s);
  fixed('corner', 1746, 376, 1, 0); fixed('side', 211, 1091, 1, 0);
  if (s.emblem !== 'none') { g.save(); const bare = s.emblem === 'crown'; g.translate(...(bare ? [153, 1261] : [143, 1248])); g.rotate(s.emblem === 'cloud' ? 0 : -.235); const k = bare ? .51 : .59; g.scale(k, k); badge(g, s, p); g.restore() }
  if (titles.gogo) g.drawImage(tint(titles.gogo, on), 76.17, 1291.99, 200.2, 120.12);
  fixed('ball', 192, 212, 2.98, -20.7);
  hit(80, 1185, 130, 125, 'team');
  for (const d of s.decos) if (!d.front) drawDeco(g, d, s);

  g.fillStyle = l; g.fillRect(507, 116, 1344, 8); g.fillRect(507, 302, 1344, 8);
  const ti = titles[s.c === '#e51736' ? 'red' : 'blue']; // 원본 제목 그림: 빨강은 빨간 표, 나머지는 파란 표의 제목
  if (ti) g.drawImage(ti, 510, 139.65, 1062.5, 142.58);
  [['고고농구', 183], ['소개표', 247]].forEach(([t, y]) => { g.font = '700 50px ' + GO; g.fillStyle = l; mid(g, '#', 1590, y); line(t, 1632, y, 214, 50, ink, n => `700 ${n}px ${GO}`) });

  const label = (t, x, y, a) => { g.font = '700 38px ' + GO; g.fillStyle = ink; mid(g, t, x, y, a) };
  const opts = (k, list, x, y, size = 36, gap = 42) => {
    const pick = s.pick[k] || [], font = w => `${w} ${size}px ${GO}`;
    list.forEach((o, i) => {
      const w = wide(font(500), o), sel = pick.includes(o);
      if (sel && s.mark === 'hi') { g.save(); g.globalAlpha = .3; g.fillStyle = c; g.beginPath(); g.roundRect(x - 9, y - size * .57, w + 18, size * 1.14, 6); g.fill(); g.restore() }
      g.fillStyle = sel && s.mark === 'color' ? l : ink; g.save(); if (s.mark === 'color' && pick.length && !sel) g.globalAlpha = .35; g.font = font(sel && s.mark === 'color' ? 700 : 500); mid(g, o, x + w / 2, y, 'center'); g.restore();
      hit(x - 18, y - 24, w + 36, 48, 'pick', [k, o]); x += w;
      if (i < list.length - 1) { g.fillStyle = ink; g.fillRect(x + gap / 2 - 1.5, y - size * .4, 3.6, size * .78); x += gap }
    });
  };
  label('이름', 538, 393); g.fillStyle = '#fff'; g.fillRect(640, 360, 530, 84); rect(640, 360, 530, 84); line(s.f.name, 664, 402, 484, 44, ink); hit(530, 355, 645, 94, 'field', 'name');

  // 오른쪽 최애 칸
  g.fillStyle = '#fff'; g.fillRect(1226, 358, 622, 528); rect(1226, 358, 622, 528);
  g.save(); g.translate(1537, 402); bevel(g, box(626, 87), c, 8, -.6, .8); g.restore();
  if (s.emblem !== 'none') { g.save(); g.translate(1793, s.emblem === 'crown' ? 408 : 402); g.scale(.33, .33); badge(g, s, p); g.restore() }
  hit(1226, 358, 622, 87, 'team');
  for (const [k, t, y] of [['fav', '최애', 499], ['cp', 'CP', 595], ['combo', '조합', 688]]) {
    label(t, 1258, y);
    const x = ROWS[5].x, w = 1826 - x;
    if (k === 'combo') { // 아래 여백까지 세 줄을 쓰고, 그래도 넘칠 때만 글자를 줄인다
      let n = 38, L; for (; ; n--) { L = wrap(s.f.combo, user(n), w); if (L.length <= Math.floor(3 * 46 / (n * 1.21)) || n <= 16) break }
      g.font = user(n); g.fillStyle = ink; L.slice(0, Math.floor(138 / (n * 1.21))).forEach((t, i) => mid(g, t, x, y - (38 - n) * .3 + i * n * 1.21)); hit(1240, y - 42, 600, 156, 'field', k)
    } else { // 한 줄로 30보다 작아져야 하면 두 줄로 나눈다
      if (wide(user(30), s.f[k]) <= w) line(s.f[k], x, y, w, 38, ink);
      else { let n = 34, L; for (; ; n--) { L = wrap(s.f[k], user(n), w); if (L.length <= 2 || n <= 14) break } g.font = user(n); g.fillStyle = ink; L.forEach((t, i) => mid(g, t, x, y + (i - (L.length - 1) / 2) * n * 1.21)) }
      hit(1240, y - 42, 600, 84, 'field', k)
    }
  }
  for (const r of ROWS) { r.label.forEach((t, i) => label(t, r.lx, r.y + i * 52 - (r.o.length > 1 ? 3 : 0))); r.o.forEach((o, i) => opts(r.k, o, r.x, r.y + i * 52 - (r.o.length > 1 ? 3 : 0))) }
  for (const b of BOXES) { g.fillStyle = '#fff'; g.fillRect(b.x, b.y, 256, 120); rect(b.x, b.y, 256, 120); label(b.ko, b.x + 128, b.y + 38, 'center'); const w = wide('500 38px ' + GO, 'O') + wide('500 38px ' + GO, 'X') + 50; opts(b.k, ['O', 'X'], b.x + 128 - w / 2, b.y + 83, 38, 50) }

  // 아래 자유 칸
  g.fillStyle = '#fff'; g.fillRect(506, 1042, 1344, 364);
  {
    // 코트: 선은 테두리와 같은 진한 색, 양쪽 반원과 가운데 원 안에만 대표 색을 옅게 깐다. 가운데 원 크기와 선은 원본 표를 따른다
    const arcs = P(p => { p.arc(506, 1224, 183, 0, TAU); p.moveTo(1850 + 183, 1224); p.arc(1850, 1224, 183, 0, TAU); p.moveTo(1178 + 42, 1224); p.arc(1178, 1224, 42, 0, TAU) });
    g.save(); g.beginPath(); g.rect(506, 1042, 1344, 364); g.clip(); g.save(); g.globalAlpha = lum(c) > .35 ? .3 : .13; g.fillStyle = c; g.fill(arcs); g.restore();
    g.strokeStyle = l; g.lineWidth = 4.5; g.stroke(arcs); g.beginPath(); g.moveTo(1178, 1042); g.lineTo(1178, 1406); g.stroke(); g.restore();
  }
  rect(506, 1042, 1344, 364); hit(506, 1042, 1344, 364, 'field', 'free');
  for (const d of s.decos) if (d.front) drawDeco(g, d, s);
}
function wrap(t, font, w) {
  const out = [], mw = t => wide(font, t);
  for (const para of t.split('\n')) { let cur = ''; for (const word of para.split(/(?<= )/)) { if (mw(cur + word.trimEnd()) <= w) { cur += word; continue } if (cur) { out.push(cur); cur = '' } for (const ch of word) { if (cur && mw(cur + ch) > w) { out.push(cur); cur = '' } cur += ch } } out.push(cur) }
  return out;
}
