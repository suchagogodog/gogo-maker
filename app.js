{
const $ = i => document.getElementById(i), cv = $('cv'), ctx = cv.getContext('2d'), sel = $('sel');
// 두 그림은 처음에 이름이 서로 바뀐 채 공개됐다. 이미 붙인 그림이 달라지지 않게 저장용 이름은 두고 보이는 이름만 바로잡는다
const charName = k => ({ 염승기: '염창기', 염창기: '염승기' })[k] || k;
const fillBar = i => i.style.setProperty('--p', `calc(12px + (100% - 24px) * ${(i.value - i.min) / (i.max - i.min)})`); // 크기 막대에서 손잡이 왼쪽을 색으로 채운다
addEventListener('input', e => { if (e.target.type === 'range') fillBar(e.target) });
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const k in props) k in e ? e[k] = props[k] : e.setAttribute(k, props[k]); e.append(...kids); return e };
const clone = o => JSON.parse(JSON.stringify(o)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const use = async n => { try { return await window.claude?.use?.(n) ?? null } catch { return null } };
let S = blank(), cardId = uid(), selId = null, hits = [], undo = [], redo = [], last = JSON.stringify(S), lastKey = '', lastAt = 0, touched = false, tab = 'form';
const cur = () => S.decos.find(d => d.id === selId);
let tt; const toast = t => { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 1200 + t.length * 70) }; // 저장이나 올리기가 안 됐을 때만 쓴다

// ── 그리기 ──
let raf = 0; const draw = () => { raf ||= requestAnimationFrame(paint) };
function paint() {
  raf = 0; const w = cv.clientWidth, pw = Math.min(W, Math.round(w * Math.min(devicePixelRatio || 1, 3))); if (!pw) return;
  if (cv.width !== pw) { cv.width = pw; cv.height = Math.round(pw * H / W) }
  ctx.setTransform(pw / W, 0, 0, pw / W, 0, 0); hits = []; render(ctx, S, hits); placeSel();
}
function placeSel() {
  const d = cur(); sel.hidden = !d; if (!d) return; const k = cv.clientWidth / W, [w, h] = dsize(d, S), bw = Math.max(64, w * d.s * k), bh = Math.max(64, h * d.s * k);
  sel.style.width = bw + 'px'; sel.style.height = bh + 'px'; sel.style.transform = `translate(${d.x * k - bw / 2}px,${d.y * k - bh / 2}px) rotate(${d.r}deg)`;
}
new ResizeObserver(draw).observe(cv);
let fontKey = '', fontJob;
async function fonts() { // 한글 글꼴은 쓰인 글자만 내려받으므로 내용이 바뀔 때마다 확인한다
  const t = [...new Set('고고농구소개표자유롭게쓰고꾸며보세요' + JSON.stringify([S.f, S.decos.map(d => d.t)]) + ROWS.map(r => r.ko + r.o.flat().join('')).join('') + BOXES.map(b => b.ko).join('') + '#FREEGOGO농구하자!7')].sort().join(''), key = S.font + S.fw + t;
  if (key === fontKey) return fontJob; fontKey = key; return fontJob = loadFonts(t);
}
const KS = new Set(new TextDecoder('euc-kr').decode(Uint8Array.from({ length: 25 * 94 * 2 }, (_, i) => i % 2 ? 0xa1 + (i >> 1) % 94 : 0xb0 + Math.floor((i >> 1) / 94))));
async function loadFonts(t) {
  const rare = S.font === 'jua' ? [...t].filter(c => c >= '가' && c <= '힣' && !KS.has(c)).join('') : ''; // 주아에는 2,350자만 있어서 씅 같은 글자는 비슷하게 만든 글꼴로 채운다
  const jobs = [...(S.font === 'jua' ? [`40px Jua`, ...(rare ? ['40px RoundX'] : [])] : [`${S.fw} 40px Montserrat`, `${S.fw} 40px Gm`]), `700 40px Montserrat`, `500 40px Montserrat`, `700 40px Gm`, `500 40px Gm`, `40px "Black Han Sans"`].map(f => document.fonts.load(f, t));
  await Promise.race([Promise.allSettled(jobs), new Promise(r => setTimeout(r, 6000))]); draw();
}
document.fonts.addEventListener?.('loadingdone', () => { draw(); palette() });

// ── 변경과 되돌리기 ──
function change(key = '') { // key가 같은 연속 변경은 한 번의 되돌리기로 묶는다
  const now = JSON.stringify(S); if (now === last) return; const t = Date.now();
  if (!key || key !== lastKey || t - lastAt > 900) { undo.push(last); if (undo.length > 80) undo.shift() }
  last = now; lastKey = key; lastAt = t; redo = []; touched = true; after();
}
function after() { draw(); fonts(); sync(); saveSoon() }
function rewind(from, to) { if (!from.length) return; to.push(last); last = from.pop(); S = JSON.parse(last); lastKey = ''; touched = true; if (!cur()) selId = null; after(); insp() }
$('bUndo').onclick = () => rewind(undo, redo); $('bRedo').onclick = () => rewind(redo, undo);

// ── 내용 입력 ──
const form = $('fields'), field = (id, ko, ph, get, set, area) => { const i = el(area ? 'textarea' : 'input', { id, placeholder: ph, maxLength: area === 2 ? 120 : area ? 400 : 60 }); if (area === 2) i.className = 'low'; if (!area) i.type = 'text'; i.oninput = () => { set(i.value); change(id) }; i.sync = () => { if (i.value !== get()) i.value = get() }; inputs.push(i); return el('label', { className: 'f' }, ko, i) };
const inputs = [], ff = (k, ko, ph, area) => field('f-' + k, ko, ph, () => S.f[k], v => S.f[k] = v, area);
const toggles = [], memo = () => S.decos.find(d => d.type === 'memo');
function retext(d, t) { // 글이 길어져도 왼쪽 위 자리는 그대로 둔다
  const [w, h] = dsize(d, S); d.t = t; const [w2, h2] = dsize(d, S), x = (w2 - w) / 2 * d.s, y = (h2 - h) / 2 * d.s, a = d.r * Math.PI / 180; d.x += x * Math.cos(a) - y * Math.sin(a); d.y += x * Math.sin(a) + y * Math.cos(a);
}
function newMemo(t, s, y) { const d = { id: uid(), type: 'memo', x: 0, y: 0, s: 1, r: 0, col: null, front: true, t }, [w, h] = dsize(d, s); d.x = MEMO[0] + w / 2; d.y = y ?? MEMO[1] + h / 2; s.decos.push(d) }
function setMemo(t) { const d = memo(); if (!t.trim()) { if (d) { S.decos = S.decos.filter(x => x !== d); if (selId === d.id) { selId = null; insp() } } } else if (d) retext(d, t); else newMemo(t, S) }
function pickRow(k, ko, list, one) {
  const row = el('div', { className: 'row pick', role: 'group', 'aria-label': ko });
  for (const o of list) { const b = el('button', { type: 'button', textContent: o }); b.onclick = () => toggle(k, o, one); toggles.push([b, () => (S.pick[k] || []).includes(o)]); row.append(b) }
  return el('div', { className: 'ln' }, el('h3', { textContent: ko }), row);
}
function toggle(k, o, one) { const p = S.pick[k] || []; S.pick[k] = p.includes(o) ? p.filter(x => x !== o) : one ? [o] : [...p, o]; change() }
const isOne = k => BOXES.some(b => b.k === k) || ROWS.find(r => r.k === k)?.one;
const look = $('p-look'), swatch = (ko, c, on, fn) => { const b = el('button', { type: 'button', className: 'sw' }, el('i'), el('span', { textContent: ko })); b.firstChild.style.background = c; b.onclick = fn; toggles.push([b, on]); return b };
const choice = (ko, list, get, set, bare) => { const row = el('div', { className: 'row', role: 'group', 'aria-label': ko }); for (const [v, t] of list) { const b = el('button', { type: 'button', textContent: t }); b.onclick = () => { set(v); change() }; toggles.push([b, () => get() === v]); row.append(b) } return bare ? row : el('div', { className: 'ln' }, el('h3', { textContent: ko }), row) };
const sect = (ko, ...k) => el('section', {}, el('h2', { textContent: ko }), ...k);
form.append(
  sect('기본 정보', ff('name', '이름', '닉네임을 적어 주세요'), pickRow('age', '나이', ROWS[0].o[0], 1), el('div', { className: 'three' }, ...BOXES.map(b => pickRow(b.k, b.ko, ['O', 'X'], 1)))),
  sect('트위터 스타일', ...ROWS.slice(1, 5).map(r => pickRow(r.k, r.ko, r.o.flat()))),
  sect('최애', ff('fav', '최애', '좋아하는 캐릭터'), ff('cp', 'CP', '곶빵, 고준수x송영주 등'), ff('combo', '조합', '청개구리, 정청수x개구리 등', 2), pickRow('lean', '성향', ROWS[5].o[0])),
  sect('하고 싶은 말', field('f-free', el('span', { className: 'note', textContent: '쓴 글은 표 위에서 스티커처럼 끌어 옮길 수 있어요.' }), '코트 칸에 들어갈 글을 자유롭게 적어 주세요.', () => memo()?.t || '', setMemo, 1)));
const textSect = el('section', { 'aria-label': '글씨' }, choice('글씨체', Object.entries(FONTS).map(([k, v]) => [k, v[0]]), () => S.font, v => S.font = v), choice('고른 항목', [['hi', '형광펜'], ['color', '색 글자']], () => S.mark, v => S.mark = v)); textSect.querySelectorAll('button')[1].style.fontFamily = FONTS.jua[1]; ['fxHi', 'fxCol'].forEach((c, i) => textSect.querySelectorAll('button')[i + 2].classList.add(c)); form.prepend(textSect); // 쓰면서 바로 고를 수 있게 맨 위에 둔다

// ── 팀 기본 틀 (처음은 늘 승남고) ──
const TEAMS = { seung: { ko: '승남고', c: '#e51736', emblem: 'crown' }, cheong: { ko: '청정고', c: '#2166d9', emblem: 'cloud' }, sasa: { ko: '사사고', c: '#e0a11b', emblem: 'ball', bg: '#1b1d20', star: '#1b1d20' }, jeongsang: { ko: '정상상고', c: '#152f8c', emblem: 'ball', bg: '#e0a11b', star: '#e51736' } }; // 사사고와 정상상고는 로고가 생길 때까지 농구공을 쓴다
const isTeam = k => S.c === TEAMS[k].c && S.emblem === TEAMS[k].emblem;
function teamStars(s, t) { for (const d of s.decos) if (d.type === 'star') { if (d.team && d.col === d.team) d.col = null; delete d.team; if (t.star && !d.col) d.col = d.team = t.star } }
function applyTeam(s, k) { const t = TEAMS[k]; Object.assign(s, { c: t.c, emblem: t.emblem, side: 'none', bg: t.bg || '#dadada' }); teamStars(s, t); const b = s.decos.find(d => d.type === 'ballFlat'); if (b) b.col = null } // 처음 배포한 두 장이 기본 틀이다

// ── 처음 안내: 실제 화면을 하나씩 짚어 준다 ──
const TOUR = [
  { tab: 'form', at: () => area(500, 340, 1370, 670), pc: () => $('side'), who: '김해민', h: '내용을 채워요', p: '내용 탭에서 항목을 고르고 글을 입력해요.' },
  { tab: 'form', at: () => area(490, 1026, 1376, 396), and: () => $('f-free').closest('section'), who: '고준수', h: '여기에도 글을 쓸 수 있어요', p: '코트 칸에 하고 싶은 말을 적거나 장식으로 꾸며요.' },
  { tab: 'look', at: () => $('t-look'), pc: () => $('side'), who: '장수빈', h: '테마를 바꿀 수 있어요', p: '승남고 말고 다른 학교 테마로도 바꿀 수 있어요. 색과 로고도 골라요.' },
  { tab: 'deco', at: () => $('t-deco'), pc: () => $('side'), who: '송영주', h: '장식을 추가할 수 있어요', p: '캐릭터와 스티커를 붙여 자유롭게 꾸며요.' },
  { tab: 'img', at: () => $('t-img'), pc: () => $('side'), who: '김승연', h: '내 이미지도 올릴 수 있어요', p: '단색 배경은 자동으로 지울 수 있어요.' },
  { tab: 'form', at: () => $('bOut'), who: '동장군', h: () => coarse() ? '꾹 눌러 저장해요' : '이미지로 저장해요', p: () => `${coarse() ? '이미지 저장을 누른 뒤, 완성된 그림을 꾹 눌러요' : '이미지 저장을 누르면 PNG로 저장하거나 복사할 수 있어요'}. 쓰던 내용은 이 기기에 자동으로 남아요.` }
];
const coarse = () => matchMedia('(pointer:coarse)').matches;
const area = (x, y, w, h) => ({ getBoundingClientRect: () => { const r = cv.getBoundingClientRect(), k = r.width / W; return { left: r.left + x * k, top: r.top + y * k, width: w * k, height: h * k } } });
let step = 0, toured = false; try { toured = !!localStorage.getItem('sogaepyo-tour-2') } catch {}
function tour() { if ($('dTour').open) return; select(null); step = 0; $('dTour').showModal(); tourStep() }
function tourStep() {
  const t = TOUR[step], say = v => typeof v === 'function' ? v() : v; show(t.tab); if (step === 1 && wide2()) $('panes').scrollTop = 1e6;
  $('tWho').src = ART.chars[t.who]; $('tH').textContent = say(t.h); $('tP').textContent = say(t.p); $('tN').textContent = `${step + 1} / ${TOUR.length}`;
  $('tNext').textContent = step === TOUR.length - 1 ? '시작하기' : '다음'; $('tPrev').hidden = !step; $('tSkip').hidden = step === TOUR.length - 1; tourPlace(); $('tNext').focus({ preventScroll: true });
}
const wide2 = () => matchMedia('(min-width:900px)').matches;
// 넓은 창: 짚는 곳을 밝히고, 설명 상자는 입력칸을 가리지 않게 표 쪽에 둔다
function tourWide(t, b) {
  const s = $('stage').getBoundingClientRect(), W2 = innerWidth, H2 = innerHeight, box = (e, pad) => { const r = e.getBoundingClientRect(); return [Math.max(0, r.left - pad), Math.max(0, r.top - pad), Math.min(W2, r.left + r.width + pad), Math.min(H2, r.top + r.height + pad)] };
  const holes = [box((t.pc || t.at)(), t.pc ? 0 : 4), t.and ? box(t.and(), 0) : [0, 0, 0, 0]];
  holes.forEach((r, i) => Object.assign($(i ? 'tHole2' : 'tHole').style, { left: r[0] + 'px', top: r[1] + 'px', width: r[2] - r[0] + 'px', height: r[3] - r[1] + 'px' })); $('tHole2').hidden = !t.and;
  $('tDim').style.clipPath = `path(evenodd,"M0 0H${W2}V${H2}H0Z${holes.map(([a, c, d, e]) => `M${a} ${c}H${d}V${e}H${a}Z`).join('')}")`;
  b.style.left = clamp(s.left + s.width / 2 - b.offsetWidth / 2, s.left + 12, Math.max(12, W2 - b.offsetWidth - 12)) + 'px'; // 상자는 여섯 장 모두 소개표의 이름 칸 높이에 고정한다. 창이 낮으면 2번이 짚는 코트 칸을 가리지 않을 만큼만 올린다
  b.style.top = clamp(Math.min(area(0, 340, 0, 0).getBoundingClientRect().top, TOUR[1].at().getBoundingClientRect().top - b.offsetHeight - 16), s.top + 8, Math.max(s.top + 8, H2 - b.offsetHeight - 12)) + 'px';
}
function tourPlace() { // 짚은 곳만 밝히고, 설명 상자는 늘 탭 바 바로 아래 같은 자리에 둔다
  if (!$('dTour').open) return; $('dTour').classList.toggle('wide', wide2()); if (wide2()) return tourWide(TOUR[step], $('tBox')); $('tHole2').hidden = true; const r = TOUR[step].at().getBoundingClientRect(), b = $('tBox'), h = $('tHole').style, pad = 4;
  h.left = r.left - pad + 'px'; h.top = r.top - pad + 'px'; h.width = r.width + pad * 2 + 'px'; h.height = r.height + pad * 2 + 'px';
  const bar = $('t-form').parentElement.getBoundingClientRect(), bw = b.offsetWidth, bh = b.offsetHeight;
  b.style.left = clamp(bar.left + bar.width / 2 - bw / 2, 12, Math.max(12, innerWidth - bw - 12)) + 'px';
  b.style.top = clamp(bar.bottom + 18, 6, Math.max(6, innerHeight - bh - 6)) + 'px';
}
$('tNext').onclick = $('tHole').onclick = $('tHole2').onclick = () => { if (step < TOUR.length - 1) { step++; tourStep() } else $('dTour').close() };
$('tPrev').onclick = () => { step--; tourStep() };
$('tSkip').onclick = () => $('dTour').close();
$('dTour').onclose = () => { toured = true; try { localStorage.setItem('sogaepyo-tour-2', '1') } catch {} show('form') };
$('bHelp').onclick = () => { $('dList').close(); tour() };
addEventListener('resize', tourPlace);

// ── 색 ──
const BGS = [...Object.entries(PAL).map(([c, [ko]]) => [ko, c]), ['흰색', '#ffffff'], ['회색', '#dadada'], ['분홍', '#fbdce6'], ['하늘', '#d5e8fa'], ['연노랑', '#fbeebd']];
// 이름 옆 작은 표: 이 색이 들어가는 자리를 칠해 보여 준다
const FIG = { main: '<circle cx="8" cy="8" r="11"/><path d="M42 0h18v23l-4-6V4H45zM4 22l10 19H4zM37 11h16v4H37z"/>', edge: '<path fill-rule="evenodd" d="M0 0h60v45H0zM4 4v37h52V4z"/>', side: '<path d="M4 4h12v37H4z"/>' };
const colorSect = (ko, part, note, ...k) => { const f = el('span', { className: 'fig' }); f.innerHTML = `<svg viewBox="0 0 60 45" aria-hidden="true"><path class="p" d="M0 0h60v45H0z"/><path class="ln" d="M4 4h52v37H4zM16 4v37"/>${FIG[part]}</svg>`; return el('section', {}, el('div', { className: 'ch' }, f, el('div', {}, el('h2', { textContent: ko }), el('p', { className: 'note', textContent: note }))), ...k) };
function teamCard(k) { // 학교 고르기 카드: 색과 로고가 보이는 작은 표
  const t = TEAMS[k], c = el('canvas', { width: 200, height: 150 }), g = c.getContext('2d'), s = { c: t.c, emblem: t.emblem }, fill = (col, ...p) => { g.fillStyle = col; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.fill() };
  g.fillStyle = t.bg || '#dadada'; g.fillRect(0, 0, 200, 150); g.fillStyle = '#fff'; g.fillRect(12, 12, 176, 126);
  fill(t.c, [140, 0], [200, 0], [200, 76], [188, 58], [188, 12], [148, 12]); fill(t.c, [12, 72], [40, 138], [12, 138]); g.strokeStyle = t.c; g.lineWidth = 3; g.beginPath(); g.moveTo(17, 72); g.lineTo(45, 138); g.stroke();
  g.save(); g.translate(22, 20); g.fillStyle = t.c; g.fill(disc(40)); g.scale(.4, .4); g.rotate(-.35); seams(g, 100, 7, '#fff'); g.restore();
  g.save(); g.translate(108, 78); g.fillStyle = t.c; g.fill(disc(42)); g.scale(.4, .4); badge(g, s, { on: '#fff' }); g.restore(); return c;
}
look.append(sect('학교 고르기', el('p', { className: 'note', textContent: '색, 로고, 테두리가 기본 옵션으로 바뀌어요.\n기본 장식(별, 작은 공)은 표에서 눌러 뺄 수 있어요.' }), el('div', { className: 'schools' }, ...Object.keys(TEAMS).map(k => { const b = el('button', { type: 'button', className: 'tm' }, teamCard(k), el('span', { textContent: TEAMS[k].ko })); toggles.push([b, () => isTeam(k)]); b.onclick = () => { applyTeam(S, k); change() }; return b }))), colorSect('메인 색', 'main', '큰 농구공, 띠, 선에 들어가요', el('div', { className: 'sws' }, ...Object.entries(PAL).map(([c, [ko, l]]) => swatch(ko, l ? `linear-gradient(135deg,${c} 62%,${l} 62%)` : c, () => S.c === c, () => { S.c = c; change() })))),
  colorSect('테두리 색', 'edge', '표 바깥을 두르는 색이에요', el('div', { className: 'sws' }, ...BGS.map(([ko, c]) => swatch(ko, c, () => S.bg === c, () => { S.bg = c; change() })))),
  colorSect('왼쪽 칸 색', 'side', '제목 왼쪽 세로 칸에 들어가요', el('div', { className: 'sws' }, ...[['흰색', 'none', '#ffffff'], ['회색', 'grey', '#dadada'], ['검정', 'black', '#160910'], ['메인 색과 같게', 'theme', 'var(--c)'], ['테두리 색과 같게', 'bg', 'var(--edge)']].map(([ko, v, c]) => swatch(ko, c, () => S.side === v, () => { S.side = v; change() })))));

// ── 기본 장식 ──
look.children[1].after($('base')); // 기본 틀 바로 아래
$('base').append(el('div', { className: 'schools', role: 'group', 'aria-label': '표에 들어갈 로고' }, ...[['crown', '승남고'], ['cloud', '청정고'], ['ball', '농구공'], ['none', '없음']].map(([v, ko]) => {
  const c = el('canvas', { width: 128, height: 112 }), g = c.getContext('2d'), b = el('button', { type: 'button', className: 'tm lg' }, c, el('span', { textContent: ko })); let was = '';
  const paint = () => { if (was === S.c) return; was = S.c; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 128, 112); g.translate(64, 56); g.scale(.46, .46); if (v === 'crown') redCrown(g); else if (v === 'cloud') T.cloud.d(g); else if (v === 'ball') hoopball(g, S.c); else { g.strokeStyle = '#9a9ca1'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 70, 0, TAU); g.moveTo(-49, 49); g.lineTo(49, -49); g.stroke() } };
  toggles.push([b, () => { paint(); return S.emblem === v }]); b.onclick = () => { S.emblem = v; change() }; return b
})));

// ── 장식 ──
function thumb(d, s = S) { const c = el('canvas', { width: 112, height: 112 }), g = c.getContext('2d'), [w, h] = dsize(d, s), k = 96 / Math.max(w, h); g.translate(56, 56); g.scale(k, k); drawDeco(g, { ...d, x: 0, y: 0, s: 1 }, s); return c }
let palKey = '';
function palette() {
  $('pal').replaceChildren(...STICKERS.map(([type, col, ko, more]) => { const t = T[type], b = el('button', { type: 'button' }, thumb({ type, col, r: 0, t: t.t, ...more }), el('span', { textContent: ko || t.ko })); b.onclick = () => addDeco(type, col, more); return b }));
}
async function art() { // 원본 제목과 캐릭터
  await Promise.all([load(ART.gogo).then(i => titles.gogo = i), ...Object.entries(ART.title).map(async ([k, v]) => { titles[k] = await load(v) }), ...Object.entries(ART.chars).map(([k, v]) => putPic('char-' + k, v))]);
  $('chars').replaceChildren(...Object.keys(ART.chars).map(name => { const c = { type: 'char', img: 'char-' + name, r: 0, shape: 'raw', edge: 'none' }; frame(c); const b = el('button', { type: 'button' }, thumb(c), el('span', { textContent: charName(name) })); b.onclick = () => addChar(name); return b }));
  draw(); lists(); sync();
}
function addChar(name) {
  const n = S.decos.filter(d => d.type === 'char').length % 6, d = { id: uid(), type: 'char', img: 'char-' + name, x: 1560 - n * 170, y: 1225, s: .88, r: 0, col: null, front: true, shape: 'raw', cut: false, tol: 36, edge: 'none' };
  frame(d); S.decos.push(d); selId = d.id; change(); insp();
}
function addDeco(type, col, more) {
  const n = S.decos.length % 5;
  const d = { id: uid(), type, x: 1300 + n * 75, y: 1120 + n * 45, s: .8, r: 0, col: col || null, front: true, ...(T[type].t ? { t: T[type].t } : {}), ...more };
  S.decos.push(d); selId = d.id; change(); insp(); const i = $('d-t'); if (i) { i.focus({ preventScroll: true }); i.select() }
}
const drop = id => { S.decos = S.decos.filter(d => d.id !== id); if (selId === id) selId = null; change(); insp() };
function select(id, go) { selId = id; const d = cur(), t = d?.type === 'img' ? 'img' : 'deco', move = go && d && tab !== t; if (move) show(t); insp(); if (move) $('panes').scrollTop = 0; sync(); draw() }
let live = [], open2 = '', forId = null, barH = 0;
const ICON = { copy: 'M8 8h12v12H8zM4 16V4h12', del: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', flip: 'M12 3v3M12 10.5v3M12 18v3M8.5 6.5v11H2.5zM15.5 6.5v11h6z', more: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4v6M8 14v6' };
const EDGE = [['none', '없음'], ['white', '흰색'], ['theme', '메인 색']];
function insp() { // 고른 장식의 설정: 자주 쓰는 것은 탭 바 아래 한 줄에, 나머지는 각도·순서에 둔다
  const box = $('insp'), d = cur(), side = $('side'); live = []; if (d?.id !== forId) { open2 = ''; forId = d?.id } box.hidden = !d; box.replaceChildren(); side.classList.toggle('more', !!d && open2 === 'more');
  if (d) fillInsp(box, d);
  if (open2 !== 'more') { const h = $('panes').offsetTop; if (h !== barH) { $('panes').scrollTop += h - barH; barH = h } } // 줄이 생기고 사라져도 아래 목록은 손가락 밑에 그대로 있게 한다
}
function fillInsp(box, d) {
  const range = (id, ko, a, b, get, set) => { const i = el('input', { id, type: 'range', min: a, max: b, step: 'any' }); i.oninput = () => { const c = cur(); if (c) { set(c, +i.value); change(id + c.id) } }; live.push(() => { const c = cur(); if (c) { i.value = get(c); fillBar(i) } }); return el('label', { className: 'f' }, el('span', { textContent: ko }), i) };
  const btn = (t, fn, on) => { const b = el('button', { type: 'button', textContent: t }); b.onclick = () => { const c = cur(); if (c) { fn(c); change(); insp() } }; if (on != null) b.setAttribute('aria-pressed', on); return b };
  const group = (ko, ...k) => el('div', { role: 'group', 'aria-label': ko }, el('h3', { textContent: ko }), el('div', { className: 'row' }, ...k)), img = isPic(d), big = Math.max(...dsize(d, S)), name = d.type === 'char' ? charName(d.img.slice(5)) : T[d.type].ko;
  const tool = (t, pic, fn, on) => { const b = el('button', { type: 'button', className: 'tb' }); if (typeof pic === 'string') b.innerHTML = `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${pic}"/></svg>`; else b.append(pic); b.append(el('span', { textContent: t })); b.onclick = fn; if (on != null) b.setAttribute('aria-expanded', on); return b };
  const flip = k => () => { open2 = open2 === k ? '' : k; insp() }, dot = c => { const i = el('i'); i.style.setProperty('--d', c); return i };
  const colors = !img && d.type !== 'crown' && d.type !== 'cloud', col = d.col || { line: 'theme', accent: 'theme', ink: '#1b1d20' }[T[d.type].def] || T[d.type].def, NAMED = { theme: S.c, white: '#fff', grey: '#dadada' }; // 학교 로고는 색을 바꾸지 않는다
  box.setAttribute('aria-label', name + ' 꾸미기');
  const bar = el('div', { className: 'bar' }, range('d-s', '크기', Math.log(30 / big), Math.log(1800 / big), c => Math.log(c.s), (c, v) => c.s = Math.exp(v)));
  if (img) { const e = Math.max(0, EDGE.findIndex(([v]) => v === d.edge)), i = dot([null, '#fff', S.c][e] || 'transparent'); i.className = 'ring' + (e ? '' : ' no'); const b = tool('테두리', i, () => { const c = cur(); if (c) { c.edge = EDGE[(e + 1) % 3][0]; change(); insp() } }); b.setAttribute('aria-label', '스티커 테두리: ' + EDGE[e][1]); bar.append(b) }
  if (colors) bar.append(tool('색', dot(NAMED[col] || col), flip('color'), open2 === 'color'));
  if (d.type !== 'memo') bar.append(tool('복사', ICON.copy, () => { const c = cur(); if (!c) return; const n = { ...clone(c), id: uid(), x: clamp(c.x + 50, 0, W), y: clamp(c.y + 50, 0, H) }; S.decos.push(n); selId = n.id; change(); insp() }));
  const still = d.type === 'memo' || d.type === 'jersey'; // 글과 유니폼은 뒤집어도 같은 모양이라 그 자리에 빼기를 둔다. 나머지의 빼기는 표 위의 X 버튼과 각도·순서 안에 있다
  bar.append(still ? tool('빼기', ICON.del, () => drop(d.id)) : tool('좌우반전', ICON.flip, () => { const c = cur(); if (c) { c.flip = !c.flip; change(); insp() } }));
  bar.append(tool(open2 === 'more' ? '접기' : '각도·순서', ICON.more, flip('more'), open2 === 'more')); box.append(bar);
  if (d.type === 'memo') { const i = el('textarea', { id: 'd-t', className: 'low', maxLength: 400, value: d.t, 'aria-label': T.memo.ask }); i.oninput = () => { const c = cur(); if (c) { retext(c, i.value); change('t' + c.id) } }; box.append(i) }
  else if (T[d.type].t) { const i = el('input', { id: 'd-t', type: 'text', maxLength: T[d.type].max || 30, inputMode: d.type === 'jersey' ? 'numeric' : 'text', value: d.t, 'aria-label': T[d.type].ask || '글자' }); i.oninput = () => { const c = cur(); if (c) { c.t = i.value; change('t' + c.id) } }; box.append(el('label', { className: 'edit' }, el('span', { textContent: d.type === 'jersey' ? '번호 바꾸기' : '글자 바꾸기' }), i)) }
  if (d.type === 'img') { box.append(el('div', { className: 'two' }, btn('배경 지우기', c => c.cut = !c.cut, !!d.cut), el('button', { type: 'button', textContent: '지우개로 다듬기', onclick: () => openEraser(cur()) }))); if (d.cut) { const r = range('d-tol', '지우는 세기', 4, 120, c => c.tol, (c, v) => c.tol = Math.round(v)); r.className = 'f side'; box.append(r) } }
  if (open2 === 'color') box.append(el('div', { className: 'dots', role: 'group', 'aria-label': '색' }, ...[['메인 색', 'theme', S.c], ['흰색', 'white', '#fff'], ['회색', 'grey', '#dadada'], ...Object.entries(PAL).filter(([c]) => c !== S.c).map(([c, [ko]]) => [ko, c, c])].map(([ko, v, c]) => { const b = btn('', x => x.col = v, col === v); b.className = 'dot'; b.style.background = c; b.setAttribute('aria-label', ko); b.title = ko; return b })));
  if (open2 === 'more') {
    const r = range('d-r', '각도', -180, 180, c => c.r, (c, v) => c.r = Math.abs(v) < 3 ? 0 : v); r.className = 'f side'; box.append(r);
    if (d.type === 'img') box.append(group('모양', ...[['raw', '원본'], ['round', '둥근 네모'], ['circle', '동그라미'], ['star', '별']].map(([v, t]) => btn(t, c => { c.shape = v; frame(c) }, d.shape === v))));
    if (d.type === 'bubble') box.append(group('말풍선 모양', ...STICKERS.filter(([t]) => t === 'bubble').map(([type, , ko, more]) => {
      const to = more || {}, any = to.bub === 'shout', b = el('button', { type: 'button', className: 'swap', title: ko || '말풍선' }, thumb({ ...d, r: 0, t: ' ', bub: to.bub, flip: any ? d.flip : to.flip })); b.setAttribute('aria-label', ko || '말풍선'); b.setAttribute('aria-pressed', d.bub === to.bub && (any || !!d.flip === !!to.flip)); // 뾰족 말풍선은 한 칸뿐이라 뒤집혀 있어도 고른 것으로 본다
      b.onclick = () => { const c = cur(); if (!c) return; if (to.bub) c.bub = to.bub; else delete c.bub; if (!any) c.flip = !!to.flip; change(); insp() }; return b })));
    box.append(group(still ? '순서' : '순서와 빼기', btn('맨 앞으로', c => { S.decos = S.decos.filter(x => x !== c); c.front = true; delete c.back; S.decos.push(c) }), btn('맨 뒤로', c => { S.decos = S.decos.filter(x => x !== c); c.front = false; c.back = true; S.decos.unshift(c) }), ...(still ? [] : [el('button', { type: 'button', textContent: '빼기', onclick: () => drop(d.id) })])));
    if (!img && !T[d.type].t) { // 자리와 크기는 두고 다른 장식으로 바꾼다
      const isBall = t => /^ball/.test(t); box.append(group('다른 장식으로 바꾸기', ...STICKERS.filter(([t]) => !T[t].t).map(([type, col, ko]) => { const b = el('button', { type: 'button', className: 'swap', title: ko || T[type].ko }, thumb({ type, col, r: 0 })); b.setAttribute('aria-label', ko || T[type].ko); b.setAttribute('aria-pressed', d.type === type && (!isBall(type) || (d.col || null) === (col || null))); b.onclick = () => { const c = cur(); if (!c) return; if (isBall(type) || isBall(c.type)) c.col = col || null; c.type = type; change(); insp() }; return b })));
    }
  }
  live.forEach(f => f());
}
$('bClear').onclick = () => { S.decos = S.decos.filter(d => d.type === 'img' || d.type === 'memo'); selId = null; change(); insp(); };

// ── 캐릭터 그림 ──
const load = src => new Promise((ok, no) => { const i = new Image; i.onload = () => ok(i); i.onerror = no; i.src = src });
async function putPic(id, src) { const im = await load(src), c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); pics.set(id, { src, el: c }) }
function frame(d) { const e = pics.get(d.img)?.el; if (!e) return; const k = d.shape === 'circle' || d.shape === 'star' ? 0 : 400 / Math.max(e.width, e.height); d.w = k ? e.width * k : 400; d.h = k ? e.height * k : 400 }
async function addFiles(files, cut = false) {
  let n = 0, hard = 0;
  for (const f of files) {
    const url = URL.createObjectURL(f);
    try {
      const im = await load(url), k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); const g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
      const px = g.getImageData(0, 0, c.width, c.height).data; let clear = false; for (let i = 3; i < px.length; i += 4) if (px[i] < 250) { clear = true; break }
      const id = uid(), src = clear ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .92); pics.set(id, { src, el: c });
      const d = { id: uid(), type: 'img', img: id, x: 1330 + n * 60, y: 1180 + n * 30, s: .95, r: 0, front: true, shape: 'raw', cut: cut && !clear, tol: 36, edge: 'none' }; if (d.cut && !plainEdge(px, c.width, c.height)) hard++; frame(d); S.decos.push(d); selId = d.id; n++;
    } catch { toast(`${f.name} 파일은 열 수 없어요. PNG나 JPG로 바꿔서 올려 주세요`) } finally { URL.revokeObjectURL(url) }
  }
  if (n) { change(); show('img'); insp(); $('panes').scrollTop = 0; if (hard) toast('배경이 복잡해서 깨끗하게 안 지워졌을 수 있어요. 지우는 세기를 조절해 보세요') }
}
// 가장자리 대부분이 한 가지 색이면 배경을 깨끗하게 지울 수 있다
function plainEdge(a, w, h) {
  const pts = []; for (let i = 0; i < 100; i++) { const x = Math.round(i / 99 * (w - 1)), y = Math.round(i / 99 * (h - 1)); pts.push([x, 0], [x, h - 1], [0, y], [w - 1, y]) }
  const px = pts.map(([x, y]) => (y * w + x) * 4), near = (i, j) => [0, 1, 2].every(k => Math.abs(a[i + k] - a[j + k]) <= 36);
  return Math.max(...[0, 1, 2, px.length - 1].map(c => px.filter(i => near(i, px[c])).length)) > px.length * .6;
}
fillBar($('eSize')); if (!coarse()) $('eTip').textContent = '마우스로 문질러 지우고, + 버튼으로 확대해요.'; let cutNext = false; $('bPick').onclick = () => { cutNext = false; $('file').click() }; $('bCut').onclick = () => { cutNext = true; $('file').click() }; $('file').onchange = e => { addFiles([...e.target.files], cutNext); e.target.value = '' };
$('bDrop').onclick = () => $('bPick').click(); if (/Mac/.test(navigator.platform)) $('bDrop').lastElementChild.textContent = '복사한 그림은 ⌘V로 붙여넣어도 돼요';
let dragT = 0; const dragOn = on => { clearTimeout(dragT); document.documentElement.classList.toggle('drag', on); if (on) dragT = setTimeout(dragOn, 250, false) }; // 끌고 있는 동안만 상자를 강조한다
addEventListener('dragover', e => { e.preventDefault(); if ([...e.dataTransfer?.types || []].includes('Files')) { if (tab !== 'img') show('img'); dragOn(true) } }); addEventListener('drop', e => { e.preventDefault(); dragOn(false); const f = [...e.dataTransfer?.files || []].filter(f => f.type.startsWith('image/')); if (f.length) addFiles(f) });
addEventListener('paste', e => { const f = [...e.clipboardData?.files || []].filter(f => f.type.startsWith('image/')); if (f.length) { e.preventDefault(); addFiles(f) } });

// ── 지우개 ──
const E = {}, eg = () => E.c.getContext('2d'), ecv = $('eCv'), copy = c => { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d').drawImage(c, 0, 0); return n };
function openEraser(d) {
  const src = pics.get(d?.img)?.el; if (!src) return; const orig = pics.get(d.orig)?.el;
  E.d = d.id; E.orig = orig && orig.width === src.width && orig.height === src.height ? orig : src; E.origId = E.orig === src ? d.img : d.orig; E.c = copy(src); E.past = []; E.mode = 'cut'; E.changed = false; E.ptr = new Map(); E.stroke = false; E.view = { z: 1, x: 0, y: 0 };
  if (d.cut) { erase(E.c.getContext('2d', { willReadFrequently: true }), E.c.width, E.c.height, d.tol); E.changed = true } eModes(); $('dErase').showModal(); eDraw();
}
function eModes() { $('eCut').setAttribute('aria-pressed', E.mode === 'cut'); $('eBack').setAttribute('aria-pressed', E.mode === 'back'); $('eUndo').disabled = !E.past.length }
const eFit = () => { const w = ecv.clientWidth, h = ecv.clientHeight, k = Math.min(w / E.c.width, h / E.c.height) * E.view.z; return { w, h, k, x: (w - E.c.width * k) / 2 + E.view.x, y: (h - E.c.height * k) / 2 + E.view.y } };
function eDraw(at) {
  const r = Math.min(devicePixelRatio || 1, 2), f = eFit(); if (ecv.width !== Math.round(f.w * r)) ecv.width = Math.round(f.w * r); if (ecv.height !== Math.round(f.h * r)) ecv.height = Math.round(f.h * r);
  const g = ecv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, f.w, f.h); g.drawImage(E.c, f.x, f.y, E.c.width * f.k, E.c.height * f.k); g.strokeStyle = '#8888'; g.strokeRect(f.x, f.y, E.c.width * f.k, E.c.height * f.k);
  if (at) { g.beginPath(); g.arc(at[0], at[1], $('eSize').value / 2, 0, TAU); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.lineWidth = 1.5; g.strokeStyle = '#111'; g.stroke() }
}
const eAt = e => { const r = ecv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] };
function eLine(a, b) { // 붓 크기는 화면 기준이라 확대하면 더 섬세해진다
  const f = eFit(), g = eg(), p = q => [(q[0] - f.x) / f.k, (q[1] - f.y) / f.k]; g.save(); g.lineCap = 'round'; g.lineWidth = $('eSize').value / f.k; if (E.mode === 'cut') g.globalCompositeOperation = 'destination-out'; g.strokeStyle = E.mode === 'cut' ? '#000' : g.createPattern(E.orig, 'no-repeat');
  g.beginPath(); g.moveTo(...p(a)); const [x, y] = p(b); g.lineTo(x + .01, y); g.stroke(); g.restore(); E.changed = true;
}
const eBackOut = () => { if (E.past.length) E.c = E.past.pop() };
ecv.onpointerdown = e => {
  const q = eAt(e); try { ecv.setPointerCapture(e.pointerId) } catch {} E.ptr.set(e.pointerId, q);
  if (E.ptr.size === 1) { E.past.push(copy(E.c)); if (E.past.length > 8) E.past.shift(); E.stroke = true; E.t = Date.now(); eLine(q, q); eDraw(q) }
  else if (E.ptr.size === 2) { if (E.stroke && Date.now() - E.t < 400) eBackOut(); E.stroke = false; const [a, b] = [...E.ptr.values()]; E.pin = { l: Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v: { ...E.view } }; eDraw() }
  eModes();
};
ecv.onpointermove = e => {
  const q = eAt(e), o = E.ptr.get(e.pointerId); if (!o) { if (e.pointerType === 'mouse' && E.c) eDraw(q); return } E.ptr.set(e.pointerId, q);
  if (E.stroke) { eLine(o, q); eDraw(q) }
  else if (E.ptr.size === 2 && E.pin) { const [a, b] = [...E.ptr.values()], z = clamp(E.pin.v.z * Math.hypot(b[0] - a[0], b[1] - a[1]) / E.pin.l, 1, 8), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k = z / E.pin.v.z, cx = ecv.clientWidth / 2, cy = ecv.clientHeight / 2; E.view = { z, x: m[0] - cx - (E.pin.m[0] - cx - E.pin.v.x) * k, y: m[1] - cy - (E.pin.m[1] - cy - E.pin.v.y) * k }; eDraw() }
};
ecv.onpointerup = ecv.onpointercancel = e => { E.ptr.delete(e.pointerId); if (!E.ptr.size) { E.stroke = false; E.pin = null; eDraw() } };
const eZoom = k => { const z = clamp(E.view.z * k, 1, 8), q = z / E.view.z; E.view = z === 1 ? { z, x: 0, y: 0 } : { z, x: E.view.x * q, y: E.view.y * q }; eDraw() };
$('eIn').onclick = () => eZoom(1.6); $('eOut').onclick = () => eZoom(1 / 1.6);
$('eCut').onclick = () => { E.mode = 'cut'; eModes() }; $('eBack').onclick = () => { E.mode = 'back'; eModes() }; $('eUndo').onclick = () => { eBackOut(); eModes(); eDraw() };
$('eDone').onclick = () => {
  const d = S.decos.find(x => x.id === E.d); if (d && E.changed) { const id = uid(); pics.set(id, { src: E.c.toDataURL('image/png'), el: E.c }); if (!pics.get(E.origId)) E.origId = d.img; d.orig = E.origId; d.img = id; d.cut = false; change(); insp() } $('dErase').close();
};

// ── 초기화 ──
$('bReset0').onclick = () => $('dReset').showModal();
$('bWipe').onclick = () => { $('dReset').close(); S = blank(); selId = null; change(); sync(); insp(); fonts(); lists(); show('form'); };

// ── 화면 맞추기 ──
function sync() {
  inputs.forEach(i => i.sync()); toggles.forEach(([b, on]) => b.setAttribute('aria-pressed', on())); live.forEach(f => f());
  $('bUndo').disabled = !undo.length; $('bRedo').disabled = !redo.length;
  const r = document.documentElement.style; r.setProperty('--c', S.c); r.setProperty('--edge', S.bg); r.setProperty('--out', lum(S.c) > .35 ? '#101416' : S.c); r.setProperty('--sv', lum(S.c) < .02 ? '#fff' : '#111417'); r.setProperty('--svOn', lum(S.c) < .02 ? '#111417' : '#fff'); r.setProperty('--on', lum(S.c) > .35 ? '#101416' : '#ffffff');
  const pk = S.c; if (pk !== palKey) { palKey = pk; palette(); insp() }
  if (tab === 'deco' || tab === 'img') lists();
}
let lt; function lists() { clearTimeout(lt); lt = setTimeout(() => {
  const tile = d => { const b = el('button', { type: 'button', 'aria-pressed': d.id === selId }, thumb(d), el('span', { textContent: (d.type !== 'memo' && d.t) || (d.type === 'char' ? charName(d.img.slice(5)) : T[d.type].ko) })); b.onclick = () => select(d.id === selId ? null : d.id); return b };
  const a = S.decos.filter(d => d.type !== 'img'); $('now').replaceChildren(...a.map(tile)); $('none').hidden = !!a.length; $('bClear').hidden = $('bClear').nextElementSibling.hidden = !a.length; nowBtn.lastChild.textContent = a.length || ''; $('nowImg').replaceChildren(...S.decos.filter(d => d.type === 'img').map(tile)) }, 60) }
const TABS = ['form', 'look', 'deco', 'img'];
// 항목 목록: 탭마다 들어 있는 항목을 한 줄로 보여 준다. 장식 탭에서는 끝의 "붙인 장식"이 다른 화면을 연다
const secOf = q => [...document.querySelectorAll(q)], NAV = { form: [secOf('#fields > section'), ['글씨', '기본 정보', '트위터', '최애', '하고 싶은 말']], look: [secOf('#p-look > section'), ['학교', '로고', '메인 색', '테두리 색', '왼쪽 칸 색']], deco: [secOf('#vNew > section'), ['캐릭터', '스티커']], img: [[], []] };
const nowBtn = el('button', { id: 'sNow', type: 'button' }, '붙인 장식 ', el('span')); let pin = null; // pin: 방금 누른 항목. 직접 스크롤하기 전까지 그 항목을 고른 것으로 보여 준다
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
function deco(now) { $('vNew').hidden = !!now; $('vNow').hidden = !now }
function goSec(i) {
  const p = $('panes'); if (tab === 'deco') deco(false); pin = i; spy();
  p.scrollTo({ top: i ? p.scrollTop + NAV[tab][0][i].getBoundingClientRect().top - p.getBoundingClientRect().top : 0, behavior: calm() });
}
function nav() {
  const box = $('nav'); pin = null; box.hidden = !NAV[tab][1].length;
  box.replaceChildren(...NAV[tab][1].map((ko, i) => { const b = el('button', { type: 'button', textContent: ko }); b.onclick = () => goSec(i); return b }), ...(tab === 'deco' ? [nowBtn] : [])); box.scrollLeft = 0; spy();
}
function spy() { // 지금 보고 있는 항목과, 아래에 더 있는지를 표시한다
  const p = $('panes'), rest = p.scrollHeight - p.clientHeight, r = p.getBoundingClientRect(); $('side').classList.toggle('below', rest - p.scrollTop > 12); if ($('nav').hidden) return;
  const line = r.top + 24 + (rest > 0 ? p.scrollTop / rest : 0) * (p.clientHeight - 48), at = pin ?? Math.max(0, NAV[tab][0].findLastIndex(s => s.getBoundingClientRect().top <= line)); // 맨 아래에서는 마지막 항목이 되도록 기준선이 함께 내려간다
  const on = tab === 'deco' && !$('vNow').hidden ? nowBtn : $('nav').children[at];
  for (const b of $('nav').children) if ((b === on) !== (b.getAttribute('aria-current') === 'true')) { b.setAttribute('aria-current', b === on); if (b === on) { const n = $('nav'), x = b.offsetLeft; if (x < n.scrollLeft || x + b.offsetWidth > n.scrollLeft + n.clientWidth) n.scrollLeft = x - 20 } }
}
nowBtn.onclick = () => { deco(true); $('panes').scrollTop = 0; spy() }; deco(false);
$('panes').addEventListener('scroll', spy, { passive: true }); for (const e of ['wheel', 'touchmove', 'pointerdown', 'keydown']) $('panes').addEventListener(e, () => { pin = null }, { passive: true });
{ const o = new ResizeObserver(spy); [$('panes'), ...TABS.map(n => $('p-' + n))].forEach(e => o.observe(e)) } // 창 크기나 내용이 바뀔 때
function show(t) { tab = t; for (const n of TABS) { $('t-' + n).setAttribute('aria-selected', n === t); $('t-' + n).tabIndex = n === t ? 0 : -1; $('p-' + n).hidden = n !== t } nav(); $('panes').scrollTop = 0; barH = $('panes').offsetTop; if (t === 'deco' || t === 'img') lists() }
TABS.forEach((n, i, a) => { $('t-' + n).onclick = () => { if (cur() && (cur().type === 'img' ? 'img' : 'deco') !== n) select(null); show(n) }; $('t-' + n).onkeydown = e => { const k = { ArrowRight: 1, ArrowLeft: 3 }[e.key]; if (k) { const m = 't-' + a[(i + k) % 4]; $(m).click(); $(m).focus() } } });

// ── 소개표 위에서 직접 움직이기 ──
const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H] };
function over(d, x, y) {
  const a = -d.r * Math.PI / 180, dx = x - d.x, dy = y - d.y, lx = (dx * Math.cos(a) - dy * Math.sin(a)) / d.s * (d.flip ? -1 : 1), ly = (dx * Math.sin(a) + dy * Math.cos(a)) / d.s, t = T[d.type], [w, h] = dsize(d, S);
  if ((d.type === 'corner' || d.type === 'side' || t.p === T.ball.p)) return mctx.isPointInPath(t.p, lx, ly);
  const pad = Math.max(0, (22 / (cv.clientWidth / W) - Math.min(w, h) * d.s / 2) / d.s); return Math.abs(lx) <= w / 2 + pad && Math.abs(ly) <= h / 2 + pad;
}
const onForm = (x, y) => hits.findLast(h => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
const find = (x, y) => { const c = cur(); if (c && over(c, x, y)) return c; const top = l => S.decos.findLast(d => d.front === l && over(d, x, y)); return top(true) || (['pick', 'field', 'team'].includes(onForm(x, y)?.act) ? null : top(false)) };
const lift = d => { if (!d.back) d.front = true }; // 기본 장식은 흰 칸 뒤에 있어서, 옮기면 가려지지 않게 앞으로 꺼낸다. 직접 맨 뒤로 보낸 것은 둔다
const ptr = new Map(); let again = false, drag = null, moved = false, pinch = null;
cv.onpointerdown = e => {
  const [x, y] = at(e); ptr.set(e.pointerId, [x, y]); try { cv.setPointerCapture(e.pointerId) } catch {}
  if (ptr.size === 1) { moved = false; const d = find(x, y); if (d) { again = d.id === selId; if (!again) select(d.id, true); drag = { dx: d.x - x, dy: d.y - y, x, y } } else drag = null }
  else if (ptr.size === 2 && cur()) { const [a, b] = [...ptr.values()], d = cur(); drag = null; moved = true; pinch = { l: Math.hypot(b[0] - a[0], b[1] - a[1]), a: Math.atan2(b[1] - a[1], b[0] - a[0]), s: d.s, r: d.r } }
};
const lim = (d, s) => { const m = Math.max(...dsize(d, S)); return clamp(s, 30 / m, 1800 / m) }, norm = r => ((r + 180) % 360 + 360) % 360 - 180, snap = r => { const n = Math.round(r / 90) * 90; return norm(Math.abs(r - n) < 3 ? n : r) };
cv.onpointermove = e => {
  if (!ptr.has(e.pointerId)) { if (e.pointerType === 'mouse') { const [x, y] = at(e); cv.style.cursor = find(x, y) ? 'move' : 'default' } return }
  const [x, y] = at(e), d = cur(); ptr.set(e.pointerId, [x, y]);
  if (pinch && d && ptr.size === 2) { const [a, b] = [...ptr.values()]; lift(d); d.s = lim(d, pinch.s * Math.hypot(b[0] - a[0], b[1] - a[1]) / pinch.l); d.r = snap(pinch.r + (Math.atan2(b[1] - a[1], b[0] - a[0]) - pinch.a) * 180 / Math.PI); draw() }
  else if (drag && d) { if (!moved && Math.hypot(x - drag.x, y - drag.y) * cv.clientWidth / W < 4) return; moved = true; lift(d); d.x = clamp(x + drag.dx, -60, W + 60); d.y = clamp(y + drag.dy, -60, H + 60); draw() }
};
cv.onpointerup = cv.onpointercancel = e => { ptr.delete(e.pointerId); if (ptr.size < 2) pinch = null; if (!ptr.size) { drag = drag && !moved ? 'tap' : null; change() } };
cv.onclick = e => {
  if (moved) return; if (drag === 'tap') { drag = null; if (again && $('d-t')) { show('deco'); $('d-t').focus() } return }
  if (selId) select(null); // 표의 칸은 눌러도 아무 일이 없다. 꾸미는 중에 탭이 바뀌지 않게 한다
};
const hr = $('hr'); let turn = null;
hr.onpointerdown = e => { const d = cur(); if (!d) return; e.preventDefault(); hr.setPointerCapture(e.pointerId); const [x, y] = at(e); turn = { l: Math.hypot(x - d.x, y - d.y) || 1, a: Math.atan2(y - d.y, x - d.x), s: d.s, r: d.r } };
hr.onpointermove = e => { const d = cur(); if (!turn || !d) return; const [x, y] = at(e); lift(d); d.s = lim(d, turn.s * Math.hypot(x - d.x, y - d.y) / turn.l); d.r = snap(turn.r + (Math.atan2(y - d.y, x - d.x) - turn.a) * 180 / Math.PI); draw() };
hr.onpointerup = hr.onpointercancel = () => { turn = null; change() };
$('hd').onclick = () => selId && drop(selId);
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]')) return; const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName), d = cur();
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); return e.shiftKey ? $('bRedo').click() : $('bUndo').click() }
  if (e.ctrlKey && e.key.toLowerCase() === 'y' && !typing) { e.preventDefault(); return $('bRedo').click() }
  if (typing || !d) return; const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (m && !document.activeElement?.role) { e.preventDefault(); const n = e.shiftKey ? 30 : 4; lift(d); d.x = clamp(d.x + m[0] * n, -60, W + 60); d.y = clamp(d.y + m[1] * n, -60, H + 60); change('mv' + d.id) } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); drop(d.id) } else if (e.key === 'Escape') select(null);
});

// ── 이미지로 저장 ──
let outBlob = null, outUrl = '', downloads = null; use('downloads').then(d => downloads = d);
const fileName = () => ('소개표-' + (S.f.name.trim() || '이름없음')).replace(/[\\/:*?"<>|\s]+/g, '_');
$('bOut').onclick = async () => {
  await fonts(); const c = document.createElement('canvas'); c.width = 2048; c.height = 1546; const g = c.getContext('2d'); g.scale(2048 / W, 1546 / H); render(g, S);
  outBlob = await new Promise(r => c.toBlob(r, 'image/png')); if (!outBlob) return toast('이미지를 만들지 못했어요. 다시 눌러 주세요');
  URL.revokeObjectURL(outUrl); outUrl = URL.createObjectURL(outBlob); $('outImg').src = outUrl; $('bSave').hidden = !canSave(); $('bSave').textContent = shareable() ? '사진에 저장' : 'PNG 저장'; $('bCopy').hidden = !(window.ClipboardItem && navigator.clipboard?.write);
  $('outNote').textContent = !canSave() ? '' : coarse() ? '모바일에선 길게 눌러 저장할 수도 있어요' : $('bCopy').hidden ? '' : '복사해서 트윗 창에 바로 붙여넣을 수 있어요';
  $('outHow').hidden = canSave(); $('outHow').textContent = native ? '아래 그림을 길게 눌러 저장해 주세요. 안 되면 이 링크를 사파리나 크롬에서 열어 주세요.' : matchMedia('(pointer:coarse)').matches ? '아래 그림을 길게 눌러 사진에 저장해 주세요' : '아래 그림을 오른쪽 버튼으로 눌러 저장해 주세요'; $('dOut').showModal();
};
// Claude 밖에 따로 올린 사이트에서는 로그인 없이 브라우저 기능으로 바로 저장한다
const native = !window.claude && self === top;
// X 같은 앱 안에서 열린 창은 파일 저장이 막힐 수 있어서, 공유 저장이 안 되면 길게 누르는 방법을 알린다
const ua = navigator.userAgent, inApp = /Twitter|Instagram|KAKAOTALK|FBA[NV]|Line\/|; wv\)/i.test(ua) || /iPhone|iPad/.test(ua) && !/Safari\//.test(ua), canSave = () => !!downloads || native && (!inApp || shareable());
function logo(id) { const g = $(id).getContext('2d'); g.setTransform(.42, 0, 0, .42, 45, 45); g.clearRect(-200, -200, 400, 400); crown(g, LOGO.crown) } // 창 제목 옆 왕관
const shareable = () => { try { return native && matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [new File([outBlob], 'a.png', { type: 'image/png' })] }) } catch { return false } };
async function give(name, data) {
  if (native) { const blob = data instanceof Blob ? data : new Blob([data], { type: 'application/json' }); if (blob === outBlob && shareable()) { try { await navigator.share({ files: [new File([blob], name, { type: 'image/png' })] }); return true } catch (e) { if (e.name === 'AbortError') return false } } const u = URL.createObjectURL(blob); el('a', { href: u, download: name }).click(); setTimeout(() => URL.revokeObjectURL(u), 20000); return true }
  try { await downloads.save({ filename: name, data }); return true } catch (e) { if (e?.code !== 'declined') toast(e?.code === 'rate_limited' ? '잠시 뒤에 다시 눌러 주세요' : '여기서는 파일로 저장할 수 없어요'); return false } }
$('bSave').onclick = async () => { if (await give(fileName() + '.png', outBlob)) $('outNote').textContent = '이미지를 저장했어요.' };
$('bCopy').onclick = async () => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': outBlob })]); $('outNote').textContent = '이미지를 복사했어요. 트윗 창에 붙여넣으면 돼요.' } catch { $('outNote').textContent = '이 브라우저에서는 복사할 수 없어요. 그림을 길게 누르거나 파일로 저장해 주세요.' } };
document.querySelectorAll('[data-x]').forEach(b => b.onclick = () => b.closest('dialog').close());

// ── 작업 저장: 이 기기(IndexedDB) + 로그인한 계정(db) ──
let idb = null, cloud = null, assets = null, remote = new Map(), remoteOk = false;
const idbReady = new Promise(ok => { try { const r = indexedDB.open('sogaepyo', 1); r.onupgradeneeded = () => r.result.createObjectStore('cards', { keyPath: 'id' }); r.onsuccess = () => ok(idb = r.result); r.onerror = r.onblocked = () => ok(null) } catch { ok(null) } });
const box2 = (mode, fn) => idb ? new Promise((ok, no) => { const t = idb.transaction('cards', mode), q = fn(t.objectStore('cards')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error) }) : Promise.reject(new Error('no idb'));
const L = { all: () => box2('readonly', s => s.getAll()).catch(() => []), get: id => box2('readonly', s => s.get(id)).catch(() => null), put: r => box2('readwrite', s => s.put(r)), del: id => box2('readwrite', s => s.delete(id)).catch(() => {}) };
const remember = id => { try { localStorage.setItem('sogaepyo-last', id) } catch {} };
const usedPics = s => [...new Set(s.decos.filter(d => d.type === 'img').flatMap(d => d.orig ? [d.img, d.orig] : [d.img]))];
const mini = () => { const c = document.createElement('canvas'); c.width = 400; c.height = 302; const g = c.getContext('2d'); g.scale(.2, .2); render(g, S); return c.toDataURL('image/jpeg', .75) };
const titleOf = s => s.f.name.trim() || '이름 없는 소개표';
let timer, busy = null, dirty = false;
const saveSoon = () => { dirty = true; clearTimeout(timer); timer = setTimeout(flush, 700) };
function flush() { clearTimeout(timer); if (busy) return busy.then(() => dirty ? flush() : 0); if (!dirty) return Promise.resolve(); dirty = false; return busy = save().finally(() => busy = null).then(() => { if (dirty) return flush() }) }
async function save() {
  const id = cardId, state = clone(S), updated = Date.now(), ids = usedPics(state), old = remote.get(id)?.assets || {}, map = {}, thumbUrl = mini(), pic = {}; let okL = false, okC = false, lost = false;
  for (const i of ids) if (pics.get(i)) pic[i] = pics.get(i).src;
  const rec = { id, name: titleOf(state), updated, state, pics: pic, thumb: thumbUrl, synced: false };
  try { await L.put(rec); okL = true; remember(id) } catch {}
  if (cloud) try {
    for (const i of ids) { if (old[i]) map[i] = old[i]; else if (assets && pic[i]) { const b = blobOf(pic[i]); map[i] = (await assets.upload(b, { type: b.type })).id } else lost = true }
    const doc = { name: rec.name, updated, state, assets: map, thumb: thumbUrl }; await cloud.doc(id).set(doc); remote.set(id, doc); okC = true; if (okL) await L.put({ ...rec, synced: true });
  } catch (e) { console.warn('cloud save', e?.code || e); if (['invalid_argument', 'not_granted', 'revoked', 'capability_disabled'].includes(e?.code)) cloud = null; if (Object.keys(map).length) remote.set(id, { ...(remote.get(id) || { name: rec.name, updated: 0, state, thumb: thumbUrl }), assets: { ...old, ...map } }) }
  if (id === cardId && !dirty) $('status').textContent = okC || okL ? '' : '이 브라우저에는 저장할 수 없어요. 완성하면 이미지로 저장해 주세요.'; // 저장이 안 될 때만 알린다
}
const blobOf = url => { const [h, b] = url.split(','), s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: h.match(/:(.*?);/)[1] }) };
const hex = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? MOVED[v.toLowerCase()] || v.toLowerCase() : d, num = (v, d) => Number.isFinite(v) ? v : d, str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
function clean(o) { // 저장본을 안전한 모양으로 맞춘다
  const b = blank(), old = (o?.v || 1) < 2, big = old && Array.isArray(o?.decos) && o.decos.find(d => d?.type === 'ball' && d.s > 2);
  if (old && Array.isArray(o?.decos)) o = { ...o, decos: o.decos.filter(d => d && !['corner', 'side', 'emblem'].includes(d.type) && d !== big && !(d.type === 'text' && d.t === 'GOGO' && d.col === 'white')) }; // 예전 저장본: 이제 고정된 장식은 기본형이 그린다
  const s = { ...b, side: ['grey', 'black', 'theme', 'bg', 'soft'].includes(o?.side) ? o.side : 'none', c: hex(o?.c, b.c), bg: hex(o?.bg, b.bg), emblem: ['cloud', 'crown', 'ball', 'none'].includes(o?.emblem) ? o.emblem : 'cloud', font: Object.hasOwn(FONTS, o?.font) ? o.font : 'gothic', mark: ['hi', 'color'].includes(o?.mark) ? o.mark : 'hi' };
  for (const k in b.f) s.f[k] = str(o?.f?.[k], 400);
  for (const { k, o: list } of [...ROWS, ...BOXES]) if (Array.isArray(o?.pick?.[k])) s.pick[k] = o.pick[k].filter(x => (list ? list.flat() : ['O', 'X']).includes(x)); // 없앤 항목은 예전 저장본에서도 뺀다
  if (Array.isArray(o?.decos)) s.decos = o.decos.filter(d => d && Object.hasOwn(T, d.type) && (d.type !== 'char' || Object.hasOwn(ART.chars, String(d.img).slice(5)))).slice(0, 200).map(({ shadow, ...d }) => ({ ...d, id: str(d.id, 40) || uid(), x: num(d.x, 1000), y: num(d.y, 700), s: clamp(num(d.s, 1), .02, 20), r: num(d.r, 0), front: !!d.front, col: ['theme', 'white', 'grey', 'ink'].includes(d.col) ? d.col : hex(d.col, null), ...(T[d.type].t ? { t: str(d.t, T[d.type].max || 30) } : {}), ...(isPic(d) ? { w: clamp(num(d.w, 400), 1, 400), h: clamp(num(d.h, 400), 1, 400), tol: num(d.tol, 36), shape: ['raw', 'round', 'circle', 'star'].includes(d.shape) ? d.shape : 'raw', edge: ['white', 'theme'].includes(d.edge) ? d.edge : 'none' } : {}) }));
  for (const d of s.decos) if (d.type === 'star') { if (d.x === 392 && d.y === 1209 && d.s === .75 || d.x === 338 && d.y === 1226 && d.s === .7) Object.assign(d, { x: 349, y: 1210, s: .62, r: 20 }); if (d.x === 134 && d.y === 787 && d.s === .45) d.x = 141;
    if (s.c === TEAMS.jeongsang.c && s.bg === TEAMS.jeongsang.bg && d.team === '#1b1d20' && d.col === d.team) d.col = d.team = TEAMS.jeongsang.star;
    if (s.c === TEAMS.sasa.c && s.bg === TEAMS.sasa.bg && !d.col && (d.x === 141 && d.y === 787 || d.x === 349 && d.y === 1210)) d.col = d.team = TEAMS.sasa.star } // 손대지 않은 기본 별만 새 자리로 옮긴다
  if (s.f.free.trim() && !s.decos.some(d => d.type === 'memo')) newMemo(s.f.free, s, 1224); s.f.free = ''; // 예전 저장본의 아래 칸 글을 옮길 수 있는 글로 바꾼다
  return s;
}
const toUrl = b => new Promise((ok, no) => { const r = new FileReader; r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b) });
async function open(id, state, local = {}, map = {}, keep) {
  cardId = id; S = clean(state); if (!keep) { undo = []; redo = [] } selId = null; last = JSON.stringify(S); touched = false; draw(); fonts(); sync(); insp(); remember(id);
  await Promise.all(usedPics(S).map(async i => { if (pics.get(i)) return; try { if (local[i]?.startsWith('data:image/')) return await putPic(i, local[i]); if (/^[\w-]+$/.test(map[i] || '')) { const r = await fetch('/_blob/' + map[i]); if (!r.ok) throw r.status; await putPic(i, await toUrl(await r.blob())) } } catch (e) { console.warn('그림 불러오기', e) } }));
  draw(); lists();
}
async function openBest(id) { const l = await L.get(id), r = remote.get(id); if (!l && !r) return false; const n = r && (!l || r.updated > l.updated) ? r : l; await open(id, n.state, l?.pics, r?.assets); return true }

// 메뉴: 이용방법과 안내사항만 둔다. 새로 시작하기는 상단 바의 초기화로 한다. 쓰던 소개표는 자동으로 저장되고 다시 열면 이어진다
$('bList').onclick = () => { const kept = !!(cloud || idb); $('where').hidden = kept; $('keep').hidden = !kept; $('keep').textContent = cloud ? '입력한 내용과 올린 그림은 내 기기와 내 Claude 계정에만 저장돼요.' : '입력한 내용과 올린 그림은 내 기기에서만 저장돼요.'; logo('mLogo'); $('dList').showModal() };
const ring = on => document.documentElement.classList.toggle('ptr', on); addEventListener('pointerdown', () => ring(true), true); addEventListener('keydown', e => e.key === 'Tab' && ring(false), true); ring(true);
addEventListener('visibilitychange', () => document.hidden && flush()); addEventListener('pagehide', () => flush());

let want = null; // 이 기기에서 마지막에 열어 둔 소개표
async function connect() {
  const [db, user, as] = await Promise.all([use('db'), use('user'), use('assets')]); const me = db && user ? await user.id() : null; if (!me) return;
  const col = db.collection('data/users/' + me); let first = true;
  col.onSnapshot(async q => {
    const next = new Map(q.docs.map(d => [d.id, clone(d.data())])); if (first || !busy) remote = next; if (q.metadata.fromCache) return;
    if (!first) return; first = false; remoteOk = true; assets = as; cloud = col;
    for (const l of await L.all()) if (l.synced && !next.has(l.id) && l.id !== cardId) L.del(l.id); // 다른 기기에서 지운 소개표
    if (!touched) { const mine = next.get(cardId), l = await L.get(cardId); if (mine && (!l || mine.updated > l.updated)) await openBest(cardId); else if (!mine && !l && want && next.has(want)) await openBest(want); else if (!mine && !l && !want && next.size) await openBest([...next].sort((a, b) => b[1].updated - a[1].updated)[0][0]) }
    if (dirty || (await L.get(cardId))?.synced === false) { dirty = true; flush() }
  }, e => { console.warn('db', e.code); cloud = null });
}
async function start(d) {
  show('form'); sync(); insp(); fonts(); draw(); art(); if (!toured) tour(); // 저장본을 불러오다 막혀도 안내는 뜨게 먼저 연다
  await idbReady;
  if (d?.state) { const l = await L.get(d.id); await open(d.id, d.state, l?.pics); touched = true; saveSoon() } else { let id; try { id = want = localStorage.getItem('sogaepyo-last') } catch {} if (id && !touched) { const l = await L.get(id); if (l && !touched) await openBest(id) } }
  connect(); tourPlace();
}
const hot = window.claude?.hot; hot?.snapshot?.(() => touched ? { id: cardId, state: S } : {}); hot?.ready ? hot.ready(start) : start(hot?.data);
}
