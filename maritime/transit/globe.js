/* 3D 지구본 */
function GlobeView() {
  const len = (p) => p.reduce((s, a, i) => i ? s + Math.hypot((a[0] - p[i - 1][0]) * Math.cos(a[1] * .01745), a[1] - p[i - 1][1]) : 0, 0);
  // 항로마다 빛줄기를 6개까지 준비하고 통항 비율만큼만 켠다(지난해와 같으면 4개)
  const PL = LANES.map((l) => { const p = smooth(l.l), n = len(p); return { l, base: { p, base: 1 }, t: Array.from({ length: 6 }, (_, i) => { const w = (rnd() - .5) * 1.1, q = p.map((a) => [a[0], a[1] + w]); return { p: i % 2 ? q.reverse() : q, len: n, gap: rnd(), ms: n * (330 + rnd() * 160) }; }) }; });
  const ALT = () => small() ? 4.3 : 2.75, els = new Map(), wrap = new Map(ST.map((s) => [s.id, gate(s)])), vis = new Map();
  const CT = CITIES.map(([n, lng, lat, t]) => { const w = document.createElement('div'), e = document.createElement('div'); e.className = 'ct x'; e.textContent = n; w.append(e); return { lng, lat, t, w, e }; });
  const GT = ST.map((s) => ({ lng: s.lng, lat: s.lat, w: wrap.get(s.id) }));
  const DOTS = Array.from({ length: 46000 }, (_, i) => ({ lat: Math.asin(1 - 2 * (i + .5) / 46000) * 57.29578, lng: ((i * 137.50776) % 360) - 180 })).filter((d) => d.lat > -62 && isLand(d.lng, d.lat));
  let spin = !still, last = '', lanes = '', tick = 0;
  const g = new Globe($('globe'), { animateIn: false }).backgroundColor('rgba(0,0,0,0)').atmosphereAltitude(.2).atmosphereColor('#39b6ff')
    .pathPoints('p').pathPointLat((q) => q[1]).pathPointLng((q) => q[0]).pathPointAlt(.004).pathTransitionDuration(0)
    .pathStroke((d) => d.base ? null : .5).pathColor((d) => d.base ? 'rgba(90,190,255,.34)' : ['rgba(80,200,255,0)', 'rgba(200,248,255,1)'])
    .pathDashLength((d) => d.base ? 1 : 5 / d.len).pathDashGap((d) => d.base ? 0 : 13 / d.len).pathDashInitialGap((d) => d.base ? 0 : d.gap).pathDashAnimateTime((d) => d.base || still ? 0 : d.ms)
    .pointsMerge(true).pointResolution(6).pointsTransitionDuration(0).pointLat('lat').pointLng('lng').pointAltitude(.0015).pointRadius(.2).pointColor(() => '#4a80bf').pointsData(DOTS)
    .htmlLat('lat').htmlLng('lng').htmlAltitude(.006).htmlTransitionDuration(0).htmlElement((a) => { if (a.w) return a.w; const w = beacon(a); els.set(a.key, w); return w; })
    .htmlElementVisibilityModifier((e, v) => { vis.set(e, v); e.style.opacity = v ? 1 : 0; e.style.visibility = v ? 'visible' : 'hidden'; });
  const mat = g.globeMaterial(), ctl = g.controls(); mat.shininess = 0; mat.specular.set('#000000'); mat.color.set('#051226'); ctl.autoRotateSpeed = .35; ctl.minDistance = 112; ctl.enableDamping = true;
  const xy = (w) => { if (!w || !vis.get(w)) return null; const m = new DOMMatrixReadOnly(getComputedStyle(w).transform); return [m.e + w.offsetWidth / 2, m.f + w.offsetHeight / 2]; };
  function labels() { const alt = g.pointOfView().altitude, tier = alt < .8 ? 3 : alt < 1.6 ? 2 : 1, A = [...els].map(([key, w]) => ({ key, w, gnss: w.firstChild.classList.contains('gn') }));
    const L = layout(A, (a) => xy(a.w), (s) => xy(wrap.get(s.id))); for (const [id, w] of wrap) showGate(w, L.show.get(id));
    for (const c of CT) { let cls = 'x'; const q = c.t <= tier && xy(c.w); if (q) { const b = sides(...q, c.pw ||= c.e.offsetWidth), i = b.findIndex((r) => !L.hit(r)); if (i >= 0) { cls = ['', 'l', 'd', 'u'][i]; L.box.push(b[i]); } } c.e.className = 'ct ' + cls; } }
  const size = () => { g.width(innerWidth).height(innerHeight).globeOffset(small() ? [0, -92] : [innerWidth > 1100 ? -70 : 0, -112]); }, rot = (v) => { spin = v; ctl.autoRotate = v; $('rt').textContent = me.label(); };
  const me = { g, label: () => spin ? '회전 멈춤' : '자동 회전', act: () => rot(!spin),
    draw(A) { const k = A.map((a) => a.key + a.n).join(); if (k !== last) { last = k; els.clear(); g.htmlElementsData([...A, ...GT, ...CT]); }
      els.forEach((w, q) => w.firstChild.classList.toggle('on', sel?.k === 'a' && q === sel.v)); for (const s of ST) setGate(wrap.get(s.id), s);
      const n = PL.map((p) => Math.min(6, Math.round(ratio(p.l) * 4))), j = n.join(); if (j !== lanes) { lanes = j; g.pathsData(PL.flatMap((p, i) => [p.base, ...p.t.slice(0, n[i])])); } me.lanes = n; },
    fly(o) { rot(false); g.pointOfView({ lat: o.lat - (small() ? 14 : 7), lng: o.lng, altitude: small() ? 1.3 : .95 }, still ? 0 : 1800); },
    zoom(f) { const p = g.pointOfView(); g.pointOfView({ altitude: Math.max(.15, Math.min(5, p.altitude / f)) }, still ? 0 : 500); },
    home() { g.pointOfView({ altitude: ALT() }, still ? 0 : 1200); },
    on() { size(); g.resumeAnimation(); clearInterval(tick); tick = setInterval(labels, 120); }, off() { g.pauseAnimation(); clearInterval(tick); } };
  addEventListener('resize', size); ctl.autoRotate = spin; g.pointOfView({ lat: 20, lng: 66, altitude: ALT() }, 0);
  const x = $('sky').getContext('2d'); $('sky').width = 2400; $('sky').height = 1400; for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(200,220,255,${.12 + rnd() * .6 * rnd()})`; x.beginPath(); x.arc(rnd() * 2400, rnd() * 1400, .4 + rnd() * .9, 0, 7); x.fill(); }
  return me;
}
