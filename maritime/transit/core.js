/* 공통: 날짜, 사고, 해협 통항, 아래 패널과 카드. 지도는 globe.js와 flat.js가 그린다 */
const $ = (i) => document.getElementById(i), esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, DAY = 864e5, T0 = Date.UTC(2026, 0, 1);
const iso = (i) => new Date(T0 + i * DAY).toISOString().slice(0, 10), idx = (d) => Math.round((Date.parse(d) - T0) / DAY), LAST = Math.min(idx(ASOF), ST[0].p.length - 1), TL = idx(TEND);
const kd = (i) => { const d = new Date(T0 + i * DAY), y = d.getUTCFullYear(); return `${y > 2026 ? y + '년 ' : ''}${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
const C = '#ff5d73', G = '#ffc05c', small = () => innerWidth < 820;
// 주요 항로 개략도 [경도, 위도]. s는 그 항로를 대표하는 해협 번호(없으면 빛의 양이 일정하다)
const LANES = [
  { s: 1, l: [[122.5,31],[120,25.5],[114.5,21],[110.5,12],[105.5,4],[104.2,1.3],[101,2.8],[97,5.9],[88,5.7],[80.5,5.4],[70,8.5],[58,12.5],[50,12.6],[45,11.9],[43.3,12.6],[41,16],[37.5,22],[34.5,27],[32.6,29.8],[32.3,31.4],[27,33.3],[18,35.2],[11.2,37.6],[3,37.4],[-5.5,35.95],[-9.8,36.8],[-10,43.5],[-6,48.4],[-1,50],[1.5,51],[3.6,52.1]] },
  { s: 6, l: [[50,28],[53,26],[56.4,26.4],[59,24.5],[64,19],[72,10],[80,5.2]] },
  { s: 6, l: [[56.6,26.2],[60.5,22],[57,10],[50,-5],[41.5,-17],[36,-28],[27,-35],[18,-35.3],[8,-22],[-10,2],[-18.5,14],[-16,28],[-11,38],[-9.8,43.5]] },
  { s: 13, l: [[129.3,34.9],[133,37],[140.3,41.4],[150,44],[170,49],[-170,50.5],[-150,48],[-130,40],[-119.5,33.8]] },
  { s: 0, l: [[122.8,30.8],[131,30.5],[142,34],[160,38.5],[180,40],[-160,38],[-140,35.5],[-121,33.6]] },
  { s: 9, l: [[3.4,52],[1.4,51],[-5,49.2],[-20,49.5],[-40,45],[-55,41.8],[-73.5,40.3]] },
  { s: 2, l: [[-73.5,40],[-74,30],[-74.2,20],[-76.5,15],[-79.7,9.6],[-79.6,8.2],[-81,6.6],[-95,12],[-115,20],[-140,28],[-170,33],[160,33.5],[141,34]] },
  { s: 7, l: [[-46,-24.5],[-25,-31],[0,-35.5],[18,-35.8],[35,-34],[60,-22],[85,-6],[95,3.5],[97.5,5.8]] },
  { s: 10, l: [[4,53.2],[7.5,57.3],[10.8,57.9],[11.2,56.5],[12.7,55.9],[13,54.9],[17,55.6],[20,58],[23,59.4],[27.5,60]] },
  { s: 15, l: [[104.4,1.1],[108,-3],[115.8,-8.6],[114.5,-15],[117.5,-20]] }];
const rnd = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
function smooth(p) { // 경도 180도를 넘는 구간을 펴고 부드러운 곡선으로 잇는다
  const q = p.map((a) => [...a]); for (let i = 1; i < q.length; i++) { while (q[i][0] - q[i - 1][0] > 180) q[i][0] -= 360; while (q[i][0] - q[i - 1][0] < -180) q[i][0] += 360; }
  const o = []; for (let i = 0; i < q.length - 1; i++) { const a = q[i - 1] || q[i], b = q[i], c = q[i + 1], d = q[i + 2] || c, k = Math.max(4, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.5));
    for (let j = 0; j < k; j++) { const t = j / k; o.push([0, 1].map((m) => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t))); } }
  o.push(q.at(-1)); return o; }
// 육지 판정: 날짜변경선을 넘는 고리는 경도를 이어 편 뒤 본다
const RINGS = LAND.features.flatMap((f) => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map((c) => c.map((r) => { const o = [[...r[0]]]; for (let i = 1; i < r.length; i++) { const p = o[i - 1][0]; let x = r[i][0]; while (x - p > 180) x -= 360; while (x - p < -180) x += 360; o.push([x, r[i][1]]); } return o; }))
  .map((r) => { const X = r[0].map((q) => q[0]), Y = r[0].map((q) => q[1]); return { r, a: Math.min(...X), b: Math.max(...X), c: Math.min(...Y), d: Math.max(...Y) }; });
const inR = (x, y, r) => { let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) k = !k; return k; };
const isLand = (x, y, L = RINGS) => L.some((p) => y >= p.c && y <= p.d && [x, x - 360, x + 360].some((u) => u >= p.a && u <= p.b && inR(u, y, p.r[0]) && !p.r.slice(1).some((h) => inR(u, y, h))));

/* 해협 통항: 최근 7일 하루 평균을 1년 전 같은 무렵(앞뒤 2주) 평균과 견준다. 자료가 끝난 뒤에는 마지막 값을 쓴다 */
let day = LAST, sel = null, cs = 6, timer = 0, V = null;
const byId = new Map(ST.map((s) => [s.id, s]));
function now(s, d = Math.min(day, TL)) { const y = s.y[d], p = s.p[d], r = p ? y / p : 1; return { y, p, r, c: Math.round((r - 1) * 100), big: p >= 10 && Math.abs(r - 1) >= .3 }; }
const pct = (c) => (c > 0 ? '+' : c < 0 ? '−' : '') + Math.abs(c) + '%', num = (v) => v < 10 ? v.toFixed(1) : Math.round(v).toString();
const ratio = (l) => l.s ? now(byId.get(l.s)).r : 1;
function areas() { const m = new Map(), d = iso(day);
  for (const r of ROWS) { if (r.lon == null || r.date > d) continue; const a = m.get(r.area) || { key: r.area, lng: r.lon, lat: r.lat, n: 0, c: 0 }; a.n++; if (r.t === 'C') a.c++; if (r.gnss) a.gnss = 1; m.set(r.area, a); }
  return [...m.values()]; }
const dist = (a, b) => { const R = Math.PI / 180, x = Math.sin((a.lat - b.lat) * R / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin((a.lng - b.lng) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
const nearRows = (s) => ROWS.filter((r) => r.lon != null && dist(s, { lng: r.lon, lat: r.lat }) < 700);

/* 지도 위 표식: 사고 불빛과 해협 고리 */
function beacon(a) { const w = document.createElement('div'), b = document.createElement('button'); b.className = 'bc' + (a.gnss ? ' gn' : ''); b.style.setProperty('--k', a.c ? C : G); b.style.setProperty('--n', a.n);
  b.innerHTML = (a.gnss ? '<em></em><em></em>' : '') + '<span></span>'; b.lastChild.textContent = a.key; b.setAttribute('aria-label', `${a.key} 사고 ${a.n}건`); b.onclick = () => pick('a', a.key); w.append(b); return w; }
function gate(s) { const w = document.createElement('div'), b = document.createElement('button'); b.className = 'sg'; b.innerHTML = '<i></i><span></span>'; b.style.setProperty('--z', 13 + Math.sqrt(s.p.slice(0, 365).reduce((a, c) => a + c, 0) / 365) * .9 + 'px'); b.onclick = () => pick('s', s.id); w.append(b); return w; }
function setGate(w, s) { const b = w.firstChild, n = now(s), t = `${s.name} ${pct(n.c)}`; b.style.setProperty('--p', Math.min(100, n.r * 100) + '%'); b.classList.toggle('up', n.r > 1.3); if (b._t !== t) { b._t = t; b.lastChild.textContent = t; b.setAttribute('aria-label', `${s.name}, 하루 평균 ${num(n.y)}척, 전년 대비 ${pct(n.c)}`); } b.classList.toggle('on', sel?.k === 's' && sel.v === s.id); }
// 이름표 배치: 사고 → 해협 → 도시 순으로 놓고 겹치면 숨긴다. xy는 화면 좌표(안 보이면 null)
function layout(A, xyA, xyS) { const box = [], hit = (b) => box.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  A.forEach((a) => { const q = xyA(a); if (!q) return; const [x, y] = q; box.push([x - 7, y - 7, x + 7, y + 7]); if (a.gnss || (sel?.k === 'a' && a.key === sel.v)) box.push([x + 14, y - 38, x + 34 + a.key.length * 13, y - 12]); });
  const S = ST.map((s) => ({ s, n: now(s), q: xyS(s) })).filter((o) => o.q); S.forEach(({ q: [x, y] }) => box.push([x - 9, y - 9, x + 9, y + 9]));
  const show = new Map(), on = (o) => sel?.k === 's' && sel.v === o.s.id;
  S.filter((o) => o.n.big || on(o)).sort((a, b) => on(b) - on(a) || Math.abs(b.n.c) - Math.abs(a.n.c)).forEach((o) => { const [x, y] = o.q, w = (o.s.name.length + 4) * 11;
    for (const [c, b] of [['d', [x - w / 2, y + 10, x + w / 2, y + 28]], ['r', [x + 12, y - 9, x + 14 + w, y + 9]], ['l', [x - 14 - w, y - 9, x - 12, y + 9]], ['u', [x - w / 2, y - 28, x + w / 2, y - 10]]]) if (!hit(b)) { box.push(b); show.set(o.s.id, c); break; } });
  return { box, hit, show }; }
const sides = (x, y, w) => [[x - 3, y - 8, x + 9 + w, y + 8], [x - 9 - w, y - 8, x + 3, y + 8], [x - w / 2, y + 9, x + w / 2, y + 25], [x - w / 2, y - 25, x + w / 2, y - 9]];
const showGate = (w, c) => { const b = w.firstChild; for (const k of 'drlu') b.classList.toggle(k, c === k); };

/* 아래 패널: 그래프와 날짜 막대가 같은 가로축을 쓴다 */
const PX = (i) => 8 + (chartW() - 16) * i / LAST; let cw = 0; const chartW = () => cw ||= $('tr').clientWidth;
function chart() { const s = byId.get(cs), w = chartW(), H = small() ? 62 : 78, hi = Math.max(...s.y, ...s.p.slice(0, LAST + 1), 1), Y = (v) => H - 3 - (H - 14) * v / hi, line = (a, n) => a.slice(0, n).map((v, i) => `${i ? 'L' : 'M'}${PX(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  const m = Array.from({ length: Math.floor(LAST / 28) + 2 }, (_, i) => Math.round((Date.UTC(2026, i, 1) - T0) / DAY)), I = nearRows(s);
  $('ch').innerHTML = `<svg width="${w}" height="${H}" role="img" aria-label="${s.name} 하루 평균 통항 척수, 올해와 1년 전 비교"><g stroke="rgba(150,185,240,.13)">${m.map((i) => `<path d="M${PX(i)} 8V${H - 3}"/>`).join('')}<path d="M8 ${H - 3}H${w - 8}" stroke="rgba(150,185,240,.35)"/></g>
  <rect x="${PX(TL)}" y="8" width="${PX(LAST) - PX(TL)}" height="${H - 11}" fill="rgba(150,185,240,.10)"/>
  ${I.map((r) => `<path d="M${PX(idx(r.date))} 8V${H - 3}" stroke="${r.t === 'C' ? C : G}" stroke-dasharray="2 3"/>`).join('')}
  <path d="${line(s.p, LAST + 1)}" fill="none" stroke="#8597b5" stroke-width="1.5"/><path d="${line(s.y, TL + 1)}V${H - 3}H8Z" fill="rgba(90,200,255,.13)"/><path d="${line(s.y, TL + 1)}" fill="none" stroke="#6fd3ff" stroke-width="2" stroke-linejoin="round"/>
  <path id="cu" stroke="#fff" stroke-opacity=".7"/><circle id="cd" r="4" fill="#6fd3ff" stroke="#07101f" stroke-width="2"/><text x="10" y="9" fill="#9fb2d0" font-size="11">${num(hi)}척</text></svg>`;
  $('mo').innerHTML = m.filter((i) => i <= LAST).map((i, k) => small() && k % 2 ? '' : `<span style="left:${PX(i)}px">${k && k % 12 === 0 ? 26 + k / 12 + '.' : ''}${k % 12 + 1}월</span>`).join('');
  chart.Y = Y; chart.H = H; cursor(); }
function cursor() { const s = byId.get(cs), n = now(s), d = Math.min(day, TL); $('cu')?.setAttribute('d', `M${PX(day)} 8V${chart.H - 3}`); $('cd')?.setAttribute('transform', `translate(${PX(d)} ${chart.Y(s.y[d])})`);
  $('rd').innerHTML = `<b>${num(n.y)}척</b> <span>1년 전 ${num(n.p)}척</span> <b class="pc">${pct(n.c)}</b>${day > TL ? `<span class="nt">통항 자료는 ${kd(TL)}까지</span>` : ''}`; }
function card() { const c = $('card'), up = ROWS.filter((r) => r.date <= iso(day)); document.body.classList.toggle('pk', !!sel);
  const inc = (L) => L.map((r) => `<div><p>${r.date} · ${r.t === 'C' ? '침해' : r.gnss ? 'GNSS 교란' : '장애'}</p><b>${esc(r.org)}</b><p>${esc(r.note)}</p><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.src)}</a></div>`).join('');
  if (!sel) { c.hidden = $('ls').getAttribute('aria-expanded') !== 'true'; const L = ST.map((s) => ({ s, n: now(s) })).filter((o) => o.n.p >= 10).sort((a, b) => Math.abs(b.n.c) - Math.abs(a.n.c)), all = card.all;
    c.innerHTML = `<h2>1년 전보다 많이 바뀐 해협</h2><p>${kd(Math.min(day, TL))}까지 7일 평균, 1년 전 같은 무렵과 비교</p><ul>${L.slice(0, all ? 99 : 6).map(({ s, n }) => `<li><button data-s="${s.id}"><span>${s.name}</span><i>${num(n.y)}척</i><b>${pct(n.c)}</b></button></li>`).join('')}</ul><button id="al">${all ? '접기' : `${L.length}곳 모두 보기`}</button><p class="ft">1년 전 하루 10척 미만인 해협은 뺐습니다.</p>`;
    $('al').onclick = () => { card.all = !all; card(); }; c.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => pick('s', +b.dataset.s); }); return; }
  c.hidden = false; const x = '<button id="x" aria-label="닫기">✕</button>';
  if (sel.k === 'a') c.innerHTML = `${x}<h2>${esc(sel.v)}</h2>` + inc(up.filter((r) => r.area === sel.v));
  else { const s = byId.get(sel.v), n = now(s), I = nearRows(s).filter((r) => r.date <= iso(day)); c.innerHTML = `${x}<h2>${s.name}</h2><p>${kd(Math.min(day, TL))}까지 7일간 하루 평균</p><p class="bg"><b>${num(n.y)}척</b> 1년 전 ${num(n.p)}척, ${pct(n.c)}</p><p>AIS 신호로 센 상선 수입니다. 신호를 끄거나 전파가 교란되면 실제보다 적게 잡힙니다.</p>` + (I.length ? `<h3>700km 안에서 난 사고</h3>${inc(I)}<p class="ft">날짜를 나란히 보여 줄 뿐, 사고가 통항을 바꿨다는 뜻은 아닙니다.</p>` : ''); }
  $('x').onclick = () => { sel = null; draw(); V.home(); }; }
function draw() { const A = areas(); if (sel?.k === 'a' && !A.some((a) => a.key === sel.v)) sel = null;
  const up = ROWS.filter((r) => r.date <= iso(day)); $('d').textContent = iso(day).replaceAll('-', '. '); $('n').textContent = `사고 누적 ${up.length}건`; $('t').value = day; cursor(); card(); V?.draw(A); }
function setS(id) { cs = id; $('sl').value = id; chart(); }
function pick(k, v) { sel = { k, v }; const o = k === 's' ? byId.get(v) : areas().find((a) => a.key === v);
  if (k === 's') setS(v); else { const s = ST.map((q) => [dist(q, o), q.id]).sort((a, b) => a[0] - b[0])[0]; if (s[0] < 700) setS(s[1]); }
  draw(); V.fly(o); }
function play(on) { clearInterval(timer); timer = 0; $('pl').textContent = on ? '멈춤' : '재생'; if (!on) return; if (day >= LAST) day = 0; timer = setInterval(() => { day = Math.min(LAST, day + 1); draw(); if (day >= LAST) play(false); }, 70); }
const seek = (e) => { play(false); const r = $('ch').getBoundingClientRect(); day = Math.max(0, Math.min(LAST, Math.round((e.clientX - r.left - 8) / (r.width - 16) * LAST))); draw(); };
$('ch').onpointerdown = (e) => { $('ch').setPointerCapture(e.pointerId); seek(e); }; $('ch').onpointermove = (e) => { if (e.buttons) seek(e); };
$('pl').onclick = () => play(!timer); $('t').max = LAST; $('t').oninput = (e) => { play(false); day = +e.target.value; draw(); };
$('sl').innerHTML = ST.map((s) => [s.name, s.id]).sort((a, b) => a[0].localeCompare(b[0], 'ko')).map(([n, i]) => `<option value="${i}">${n}</option>`).join(''); $('sl').onchange = (e) => pick('s', +e.target.value);
$('zi').onclick = () => V.zoom(1.6); $('zo').onclick = () => V.zoom(1 / 1.6);
$('ls').onclick = () => { const o = $('ls').getAttribute('aria-expanded') !== 'true'; $('ls').setAttribute('aria-expanded', o); sel = null; draw(); };
$('tk').innerHTML = ROWS.filter((r) => r.lon != null).map((r) => `<i style="left:calc(8px + (100% - 16px)*${idx(r.date) / LAST});color:${r.t === 'C' ? C : G}"></i>`).join('');
/* 3D와 2D 전환. 고른 날짜와 해협은 그대로 이어진다 */
const VIEWS = {};
function mode(m) { for (const k of ['globe', 'flat']) $(k).hidden = k !== m; $('sky').hidden = m !== 'globe'; [...$('st').children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === m)); V?.off?.(); $('ls').setAttribute('aria-expanded', m === 'globe' && !small()); V = VIEWS[m] ||= (m === 'globe' ? GlobeView : FlatView)(); $('rt').textContent = V.label(); V.on(); draw(); }
function start() { $('src').querySelector('b').textContent = kd(TL); setS(6); mode('globe'); $('st').onclick = (e) => { const b = e.target.closest('button'); if (b) { mode(b.dataset.m); if (sel) V.fly(sel.k === 's' ? byId.get(sel.v) : areas().find((a) => a.key === sel.v)); } }; $('rt').onclick = () => { V.act(); $('rt').textContent = V.label(); };
  // 화면 밖에 있을 때는 그리기를 멈춘다
  let seen = true; new IntersectionObserver(([e]) => { if (e.isIntersecting === seen) return; seen = e.isIntersecting; if (seen) V.on(); else { play(false); V.off(); } }).observe($('veil'));
  // 상황판 안에서는 휠이 페이지를 넘기고, Ctrl을 누르면 지도를 확대한다
  if (EMBED) addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey && !e.target.closest('#card')) e.stopImmediatePropagation(); }, { capture: true, passive: true }); }
addEventListener('resize', () => { cw = 0; chart(); card(); });
