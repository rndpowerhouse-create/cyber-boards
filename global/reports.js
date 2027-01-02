/* 해외 사이버 위기 보고서 카드: datasets/reports(reports.csv) → 월·발행처·종류·형식·검색으로 걸러 보는 목록 */
dash.calc('reports_sum', { title: '해외 보고서 수록 현황', description: '2026년 이후 해외에서 발행된 공개 사고 분석 보고서 수와 발행처별 건수, 최근 추가일', inputs: ['reports'], fn: (reports) => {
  const n = (g) => reports.filter((r) => r.group === g).length;
  return [{ total: reports.length, us_n: n('us'), sec_n: n('sec'), gov_n: n('gov'), org_n: n('org'), last_added: reports.map((r) => r.added_at || '').sort().pop() || '' }];
} });
(function () {
  const BD = window.BD, PAGE = 10;
  const GROUP = { us: '미국 정부기관', sec: '사이버보안기업', gov: '각국 정부·국제기구', org: '사고 당사 기업' };
  const KIND = { case: '개별 사고 분석', campaign: '공격 조직·캠페인 분석', trend: '정기 동향' };
  const S = { group: '', year: '', month: '', kind: '', fmt: '', q: '', all: false };
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const PARTS = ['rp-year', 'rp-months', 'rp-groups', 'rp-count', 'rp-list', 'rp-more'];
  const redraw = () => PARTS.forEach((p) => dash.draw(p));
  const set = (patch) => { Object.assign(S, { all: false }, patch); redraw(); };
  const month = (r) => String(r.published).slice(0, 7);
  // 막대 12개: 연도를 고르면 그 해 1~12월, 전체면 가장 최근 발행 월까지의 12개월
  const months = () => {
    const d = dash.data('reports'), last = d.status === 'ok' ? d.data.map(month).sort().pop() : '';
    const end = S.year ? Number(S.year) * 12 + 11 : last ? Number(last.slice(0, 4)) * 12 + Number(last.slice(5)) - 1 : 0;
    return end ? Array.from({ length: 12 }, (_, i) => { const m = end - 11 + i; return Math.floor(m / 12) + '-' + String(m % 12 + 1).padStart(2, '0'); }) : [];
  };
  // skip: 막대·칩이 자기 자신의 필터를 뺀 건수를 보여 주도록 제외할 조건
  const hit = (r, skip) => (skip === 'group' || !S.group || r.group === S.group)
    && (!S.year || month(r).slice(0, 4) === S.year)
    && (skip === 'month' || !S.month || month(r) === S.month)
    && (!S.kind || r.kind === S.kind)
    && (!S.fmt || (S.fmt === 'pdf') === !!r.url_pdf)
    && (!S.q || [r.title, r.title_ko, r.publisher, r.summary_ko, r.board_link].join(' ').toLowerCase().includes(S.q));
  const rows = (skip) => { const d = dash.data('reports'); return d.status === 'ok' ? d.data.filter((r) => hit(r, skip)) : null; };

  [['rp-total', 'total'], ['rp-us', 'us_n'], ['rp-sec', 'sec_n'], ['rp-added', 'last_added']].forEach(([name, field]) => dash.draw(name, (el) => {
    const d = dash.data('reports_sum'); el.textContent = d.status === 'ok' && d.data[0] ? String(d.data[0][field]) : '—';
  }));

  // 버튼을 다시 그려도 키보드 초점이 남도록 누른 버튼의 값을 기억해 되돌린다
  const buttons = (el, items, pick) => {
    const at = el.contains(document.activeElement) ? document.activeElement.dataset.v : null;
    el.replaceChildren(...items.map((it) => { const b = mk('button'); b.type = 'button'; b.dataset.v = it.v; b.setAttribute('aria-pressed', String(it.on)); if (it.label) b.setAttribute('aria-label', it.label); b.append(...it.kids); b.onclick = () => pick(it.v); return b; }));
    if (at != null) { const b = Array.from(el.children).find((x) => x.dataset.v === at); if (b) b.focus(); }
  };
  dash.draw('rp-months', (el) => {
    const l = rows('month'); if (!l) return el.replaceChildren();
    const ms = months().map((v) => ({ v, n: l.filter((r) => month(r) === v).length })), split = ms.length && ms[0].v.slice(0, 4) !== ms[11].v.slice(0, 4);
    const max = Math.max(1, ...ms.map((m) => m.n));
    buttons(el, ms.map((m, i) => { const y = m.v.slice(0, 4), n = Number(m.v.slice(5)); const bar = mk('i'); bar.style.background = dash.colors[0]; bar.style.height = Math.round(m.n / max * 38) + 'px'; return { v: m.v, on: S.month === m.v, label: `${y}년 ${n}월 ${m.n}건`, kids: [mk('b', '', m.n || ''), bar, split && (i === 0 || n === 1) ? `${y.slice(2)}.${n}` : `${n}월`] }; }), (v) => set({ month: S.month === v ? '' : v }));
  });
  dash.draw('rp-year', (el) => {
    const d = dash.data('reports'), years = d.status === 'ok' ? Array.from(new Set(d.data.map((r) => month(r).slice(0, 4)))).sort().reverse() : [];
    el.replaceChildren(new Option('전체 연도', ''), ...years.map((y) => new Option(y + '년', y)));
    el.value = S.year; el.onchange = () => set({ year: el.value, month: '' });
  });
  dash.draw('rp-groups', (el) => {
    const l = rows('group'); if (!l) return el.replaceChildren();
    buttons(el, [['', '전체'], ...Object.entries(GROUP)].map(([v, t]) => ({ v, on: S.group === v, kids: [t + ' ', mk('b', '', String(v ? l.filter((r) => r.group === v).length : l.length))] })), (v) => set({ group: v }));
  });
  dash.draw('rp-count', (el) => { const l = rows(); el.textContent = l ? String(l.length) : '—'; });
  dash.draw('rp-list', (el) => {
    const d = dash.data('reports'); if (d.status === 'loading') return; if (d.status !== 'ok') return BD.failed(el, d);
    const l = rows();
    if (!l.length) { el.replaceChildren(mk('li', 'bd-rp-none', '조건에 맞는 보고서가 없습니다. 필터를 풀어 보세요.')); return; }
    const fl = dash.data('flags'); const FL = {}; if (fl.status === 'ok') fl.data.forEach((x) => { if (String(x.flag || '').startsWith('data:image/')) FL[x.country] = x.flag; });
    const link = (url, cls, txt, label) => { const a = mk('a', cls, txt); a.href = url; a.target = '_blank'; a.rel = 'noopener'; if (label) a.setAttribute('aria-label', label); return a; };
    el.replaceChildren(...(S.all ? l : l.slice(0, PAGE)).map((r) => {
      const pdf = BD.okUrl(r.url_pdf) ? r.url_pdf : '', web = BD.okUrl(r.url_html) ? r.url_html : '';
      const li = mk('li'), body = mk('div'), meta = mk('div', 'bd-rp-meta'), go = mk('div', 'bd-rp-go');
      const org = mk('div', 'bd-rp-o', r.title); if (/^[\x00-\u024f\u2010-\u2027]*$/.test(r.title)) org.lang = 'en';
      if (FL[r.country]) { const im = mk('img'); im.src = FL[r.country]; im.alt = ''; meta.appendChild(im); }
      meta.append(mk('span', '', r.publisher), mk('span', 'bd-tag' + (r.kind === 'case' ? ' c' : r.kind === 'campaign' ? ' g' : ''), KIND[r.kind] || r.kind));
      if (r.crisis_type === 'G') meta.appendChild(mk('span', 'bd-tag', 'IT 장애'));
      body.append(pdf || web ? link(pdf || web, 'bd-rp-t', r.title_ko) : mk('span', 'bd-rp-t', r.title_ko), org, meta, mk('p', 'bd-rp-s', r.summary_ko));
      if (r.board_link) body.appendChild(mk('p', 'bd-rp-x', '상황판 수록 사고: ' + r.board_link));
      if (r.note) body.appendChild(mk('p', 'bd-rp-x', r.note));
      if (pdf) go.appendChild(link(pdf, '', 'PDF', r.title_ko + ' PDF'));
      if (web) go.appendChild(link(web, '', pdf ? '소개' : 'HTML', r.title_ko + (pdf ? ' 소개 페이지' : ' HTML')));
      li.append(mk('time', '', r.published), body, go);
      return li;
    }));
  });
  dash.draw('rp-more', (el) => {
    const l = rows(), rest = l ? l.length - PAGE : 0;
    el.style.display = rest > 0 ? '' : 'none';
    el.textContent = S.all ? '접기' : `나머지 ${Math.max(0, rest)}건 더 보기`;
    el.onclick = () => { S.all = !S.all; redraw(); };
  });
  const site = (url) => { const p = new URL(url).hostname.split('.'); return p.slice(p.length > 2 && p[p.length - 2].length <= 3 ? -3 : -2).join('.'); };
  // 유료 보고서는 제목·가격·링크만 보여 준다
  dash.draw('rp-paid', (el) => {
    const d = dash.data('reports_paid'); if (d.status !== 'ok') return el.replaceChildren();
    el.replaceChildren(...d.data.map((r) => {
      const tr = mk('tr'), td = mk('td');
      if (BD.okUrl(r.url)) { const a = mk('a', '', site(r.url)); a.href = r.url; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', r.title + ' 판매·소개 페이지'); td.appendChild(a); }
      tr.append(mk('td', '', r.title), mk('td', '', r.price), td);
      return tr;
    }));
  });
  document.querySelectorAll('#rp-kind').forEach((e) => e.addEventListener('change', () => set({ kind: e.value })));
  document.querySelectorAll('#rp-fmt').forEach((e) => e.addEventListener('change', () => set({ fmt: e.value })));
  document.querySelectorAll('#rp-q').forEach((e) => e.addEventListener('input', () => set({ q: e.value.trim().toLowerCase() })));
})();
