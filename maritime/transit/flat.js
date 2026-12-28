/* 2D 펼친 지도(메르카토르): 가로로 끝없이 이어진다 */
function FlatView() {
const my = (lat) => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) * 180 / Math.PI, TOP = my(76), BOT = my(-58);
const base = $('base').getContext('2d'), fx = $('fx').getContext('2d'), els = new Map(), wrap = new Map(ST.map((s) => [s.id, gate(s)]));
let W, H, DPR, moved = false, live = false, v = { x: 150, y: my(18), k: 1 }, dirty = true, fly = null, last = '';
const pad = () => small() ? [136, 300] : [24, 262];
const kmin = () => { const [t, b] = pad(); return Math.min(W / 360, (H - t - b) / (TOP - BOT)); };
function fit(o) { o.k = Math.min(60, Math.max(kmin(), o.k)); const [t, b] = pad(), hi = TOP - (H / 2 - t) / o.k, lo = BOT + (H / 2 - b) / o.k; o.y = lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, o.y)); return o; }
function size() { if (!live) return; W = innerWidth; H = innerHeight; DPR = Math.min(2, devicePixelRatio || 1); for (const c of [$('base'), $('fx')]) { c.width = W * DPR; c.height = H * DPR; } if (!sel && !moved) v.k = kmin(); fit(v); dirty = true; }
const sy = (y) => H / 2 - (y - v.y) * v.k;
const near = (lng) => lng + Math.round((v.x - lng) / 360) * 360; // 화면 중심에서 가장 가까운 반복 위치
const px = (o) => [W / 2 + (near(o.lng) - v.x) * v.k, sy(my(o.lat))];
function cities(L) { const z = v.k / kmin(), tier = z > 3 ? 3 : z > 1.6 || W >= 1500 ? 2 : 1;
  base.font = '500 12px Pretendard,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'; base.textBaseline = 'middle'; base.lineJoin = 'round';
  for (const [n, lng, lat, t] of CITIES) { if (t > tier) continue; const x0 = W / 2 + (near(lng) - v.x) * v.k, y = sy(my(lat)), w = base.measureText(n).width; if (y < 0 || y > H) continue;
    for (const x of [x0, x0 - 360 * v.k, x0 + 360 * v.k]) { if (x < -80 || x > W + 80) continue; const S = sides(x, y, w), i = S.findIndex((r) => !L.hit(r)); if (i < 0) continue; L.box.push(S[i]);
      const tx = [x + 7, x - 7 - w, x - w / 2, x - w / 2][i], ty = (S[i][1] + S[i][3]) / 2;
      base.fillStyle = 'rgba(5,18,38,.86)'; base.beginPath(); base.roundRect(tx - 4, ty - 8, w + 8, 16, 6); base.fill();
      base.fillStyle = 'rgba(215,232,255,.95)'; base.beginPath(); base.arc(x, y, t === 1 ? 2 : 1.6, 0, 7); base.fill();
      base.fillStyle = t === 1 ? 'rgba(222,235,252,.92)' : 'rgba(180,202,232,.88)'; base.fillText(n, tx, ty); } } }
const GRID = {}, grid = (DOT) => GRID[DOT] ||= (() => { const o = [], n = Math.round(360 / DOT), h = DOT * .866; for (let j = 0, m = TOP - h / 2; m > BOT; j++, m -= h) { const y = (2 * Math.atan(Math.exp(m * Math.PI / 180)) - Math.PI / 2) * 180 / Math.PI, row = RINGS.filter((p) => y >= p.c && y <= p.d);
  for (let i = 0; i < n; i++) { const x = -180 + (i + (j % 2 ? .75 : .25)) * 360 / n; if (isLand(x, y, row)) o.push([x, m]); } } return o; })();
function dotland() { const DOT = v.k > 8.7 ? .575 : v.k > 2.1 ? 1.15 : 2.3, DOTS = grid(DOT), r = DOT * .29 * v.k, hw = W / 2 / v.k + 1; base.fillStyle = '#4376b2'; base.beginPath();
  for (const [x, m] of DOTS) { const y = sy(m); if (y < -9 || y > H + 9) continue; for (let q = x + Math.ceil((v.x - hw - x) / 360) * 360; q <= v.x + hw; q += 360) { const X = W / 2 + (q - v.x) * v.k; base.moveTo(X + r, y); base.arc(X, y, r, 0, 6.2832); } } base.fill(); }
function paint() { base.setTransform(DPR, 0, 0, DPR, 0, 0); base.fillStyle = '#051226'; base.fillRect(0, 0, W, H); dotland();
  const e = Math.min(60, 12 * v.k); for (const [y, d] of [[sy(TOP), 1], [sy(BOT), -1]]) { const q = base.createLinearGradient(0, y - d, 0, y + d * e); q.addColorStop(0, 'rgb(5,18,38)'); q.addColorStop(1, 'rgba(5,18,38,0)'); base.fillStyle = q; base.fillRect(0, d > 0 ? y - 2 : y - e, W, e + 2); }
  const L = layout([...els].map(([, w]) => w.a), px, px); cities(L);
  for (const [, w] of els) w.style.transform = `translate(${px(w.a).join('px,')}px)`; for (const s of ST) { const w = wrap.get(s.id); w.style.transform = `translate(${px(s).join('px,')}px)`; showGate(w, L.show.get(s.id)); } }
// 빛의 수는 통항 비율을 따른다. 지난해와 같으면 m개, 최대 1.5배까지
const PATHS = LANES.map((l) => { const p = smooth(l.l), d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot((p[i][0] - p[i - 1][0]) * Math.cos(p[i][1] * .01745), p[i][1] - p[i - 1][1])); return { l, p, d, len: d.at(-1) }; });
const LIT = PATHS.flatMap((l) => { const m = Math.max(3, Math.round(l.len / 13)), N = Math.ceil(m * 1.5); l.m = m; return Array.from({ length: N }, (_, n) => ({ l, n, u: (n * .618034 + rnd() * .05) % 1, s: (n % 2 ? -1 : 1) * (1.1 + rnd() * .7), o: (n % 2 ? -1 : 1) * (.7 + rnd() * 1.6) })); });
function at(l, d) { let a = 0, b = l.d.length - 1; while (b - a > 1) { const m = (a + b) >> 1; l.d[m] <= d ? a = m : b = m; } const f = (d - l.d[a]) / (l.d[b] - l.d[a] || 1), p = l.p[a], q = l.p[b]; return [p[0] + (q[0] - p[0]) * f, my(p[1] + (q[1] - p[1]) * f)]; }
PATHS.forEach((l) => { l.q = l.p.map((c) => [c[0], my(c[1])]); l.x0 = Math.min(...l.q.map((c) => c[0])); l.x1 = Math.max(...l.q.map((c) => c[0])); });
function copies(l) { const h = W / 2 / v.k, o = []; for (let s = Math.ceil((v.x - h - l.x1) / 360); l.x0 + s * 360 <= v.x + h; s++) o.push(s * 360); return o; }
function flow(t) {
  fx.setTransform(DPR, 0, 0, DPR, 0, 0); fx.clearRect(0, 0, W, H); fx.globalCompositeOperation = 'lighter'; fx.lineCap = fx.lineJoin = 'round';
  const X = (x, s) => W / 2 + (x + s - v.x) * v.k, z = Math.min(1.8, Math.sqrt(v.k / kmin())), tail = 7.5 / Math.pow(v.k / kmin(), .55);
  for (const l of PATHS) { l.c = copies(l); for (const s of l.c) { fx.beginPath(); l.q.forEach((c, i) => fx[i ? 'lineTo' : 'moveTo'](X(c[0], s), sy(c[1]))); fx.strokeStyle = 'rgba(70,170,255,.10)'; fx.lineWidth = 7 * z; fx.stroke(); fx.strokeStyle = 'rgba(110,200,255,.38)'; fx.lineWidth = 1; fx.stroke(); } }
  for (const e of LIT) { if (e.n >= Math.round(e.l.m * Math.min(1.5, ratio(e.l.l)))) continue; const l = e.l, d0 = (((e.u * l.len + (still ? 0 : t * .001 * e.s)) % l.len) + l.len) % l.len, dir = Math.sign(e.s), edge = Math.min(1, Math.min(d0, l.len - d0) / 3);
    for (const s of l.c) { let p = null; for (let i = 0; i <= 12; i++) { const d = d0 - dir * tail * (1 - i / 12); if (d < 0 || d > l.len) { p = null; continue; }
        const c = at(l, d), n = [X(c[0], s), sy(c[1]) + e.o * z]; if (p) { const a = (i / 12) ** 2.2 * edge; fx.beginPath(); fx.moveTo(...p); fx.lineTo(...n); fx.strokeStyle = `rgba(150,225,255,${a * .28})`; fx.lineWidth = 4.5 * z; fx.stroke(); fx.strokeStyle = `rgba(225,248,255,${a})`; fx.lineWidth = 1.3 * z; fx.stroke(); } p = n; } } }
}
function frame(t) {
  if (fly) { const f = Math.min(1, (t - fly.t) / fly.ms), e = f < .5 ? 4 * f ** 3 : 1 - (-2 * f + 2) ** 3 / 2; v.x = fly.a.x + (fly.b.x - fly.a.x) * e; v.k = fly.a.k * (fly.b.k / fly.a.k) ** e; v.y = fly.a.y + (fly.b.y - fly.a.y) * e; fit(v); dirty = true; if (f >= 1) fly = null; }
  if (dirty) { dirty = false; paint(); if (still) flow(0); }
  if (!still) flow(t); if (live) requestAnimationFrame(frame); }
function go(b) { fit(b); if (still) { v = b; dirty = true; } else fly = { a: { ...v }, b, t: performance.now(), ms: 1300 }; }
function zoom(f, x = W / 2, y = H / 2) { fly = null; moved = true; const gx = v.x + (x - W / 2) / v.k, gy = v.y - (y - H / 2) / v.k; v.k = Math.min(60, Math.max(kmin(), v.k * f)); v.x = gx - (x - W / 2) / v.k; v.y = gy + (y - H / 2) / v.k; fit(v); dirty = true; }
const pt = new Map(), G$ = $('flat');
G$.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0016)), e.clientX, e.clientY); }, { passive: false });
G$.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; fly = null; G$.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); });
G$.addEventListener('pointermove', (e) => { const o = pt.get(e.pointerId); if (!o) return; const n = [e.clientX, e.clientY];
  if (pt.size === 2) { const r = [...pt].find(([i]) => i !== e.pointerId)[1], d = (a) => Math.hypot(a[0] - r[0], a[1] - r[1]); zoom(d(n) / (d(o) || 1), (n[0] + r[0]) / 2, (n[1] + r[1]) / 2); }
  else { moved = true; v.x -= (n[0] - o[0]) / v.k; v.y += (n[1] - o[1]) / v.k; fit(v); dirty = true; } pt.set(e.pointerId, n); });
for (const n of ['pointerup', 'pointercancel']) G$.addEventListener(n, (e) => pt.delete(e.pointerId));
 addEventListener('resize', size);
const home = () => { moved = false; go({ x: v.x + ((150 - v.x + 540) % 360 + 360) % 360 - 180, y: my(18), k: kmin() }); };
return { label: () => '전체 보기', act: () => { sel = null; draw(); home(); }, home, zoom: (f) => { moved = true; go({ ...v, k: v.k * f }); }, view: () => ({ ...v, W, H }),
  draw(A) { const k = A.map((a) => a.key + a.n).join(); if (k !== last) { last = k; els.clear(); $('pins').replaceChildren(...ST.map((s) => { const w = wrap.get(s.id); w.className = 'pw'; return w; }), ...A.map((a) => { const w = beacon(a); w.className = 'pw'; w.a = a; els.set(a.key, w); return w; })); }
    els.forEach((w, q) => w.firstChild.classList.toggle('on', sel?.k === 'a' && q === sel.v)); for (const s of ST) setGate(wrap.get(s.id), s); dirty = true; },
  fly(o) { const z = Math.max(kmin() * 4.5, 13); go({ x: near(o.lng), y: my(o.lat) - (small() ? H * .25 : 60) / z, k: z }); },
  on() { if (live) return; live = true; document.body.classList.add('flat'); size(); requestAnimationFrame(frame); }, off() { live = false; document.body.classList.remove('flat'); } };
}
