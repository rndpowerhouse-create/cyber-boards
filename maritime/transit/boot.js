/* 상황판의 사고 CSV와 육지 자료를 읽은 뒤 지도를 띄운다. 사고는 매일 갱신되는 파일을 그대로 쓴다 */
(async () => {
  const embed = window.self !== window.top; if (embed) document.documentElement.classList.add('emb');
  try {
    const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r; };
    const [csv, land] = await Promise.all([get('../data/incidents.csv').then((r) => r.text()), get('../data/land.json').then((r) => r.json())]);
    window.EMBED = embed; window.LAND = land;
    window.ROWS = d3.csvParse(csv.replace(/^\uFEFF/, '')).filter((r) => r.date >= '2026-01-01').map((r) => { const ok = r.sea_lon !== '' && r.sea_lat !== '';
      return { date: r.date, org: r.org, t: r.crisis_type, area: r.sea_area, note: r.note, url: /^https?:\/\//.test(r.source_url) ? r.source_url : '#', src: r.source_name, lon: ok ? +r.sea_lon : null, lat: ok ? +r.sea_lat : null, gnss: r.method === 'M8' || r.surface === 'S7' || r.surface === 'S8' }; });
    const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10); window.ASOF = ROWS.reduce((a, r) => r.date > a ? r.date : a, today);
    for (const l of document.querySelectorAll('link[data-js]')) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = l.href; s.onload = ok; s.onerror = () => no(new Error(l.href)); document.body.append(s); });
    start();
  } catch (e) { console.error(e); document.getElementById('tm').innerHTML = '<p>지도를 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.</p>'; }
})();
