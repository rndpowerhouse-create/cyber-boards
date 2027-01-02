#!/usr/bin/env python3
"""src/*.html(상황판 본문)을 사이트 머리글·바닥글·런타임으로 감싸 kr/, global/, maritime/ 의 index.html 을 만든다.

    python3 tools/build.py
"""
import json, re, pathlib, hashlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "사이버 위기 뉴스 상황판"

PAGES = {
    "kr": {
        "title": "국내 사이버 침해사고 뉴스 상황판",
        "desc": "2026년 9월 이후 뉴스로 공개된 국내 사이버 침해사고를 매일 모아 산업·침입 표면·신뢰 위치·기법으로 분류한 상황판",
        "sources": {"incidents": "data/incidents.csv", "items": "data/items.csv", "logos": "data/logos.csv"},
    },
    "global": {
        "title": "해외 사이버 위기 뉴스 상황판",
        "desc": "2026년 9월 1일부터 오늘까지 해외 언론에 공개된 사이버 침해와 IT 장애를 분류한 상황판",
        "sources": {"incidents": "data/incidents.csv", "items": "data/items.csv",
                    "logos": "data/logos.csv", "flags": "data/flags.csv", "sources": "data/sources.csv",
                    "reports": "data/reports.csv", "reports_paid": "data/reports_paid.csv"},
    },
    "maritime": {
        "title": "선박 사이버 위기 뉴스 상황판",
        "desc": "2026년 1월 1일부터 오늘까지 국내외에 공개된 해운·항만·선박 사이버 침해와 장애·GNSS 교란을 분류한 상황판",
        "sources": {"incidents": "data/incidents.csv", "items": "data/items.csv",
                    "logos": "data/logos.csv", "flags": "data/flags.csv", "vulns": "data/vulns.csv"},
    },
}

NAV = """<nav class="site-nav" aria-label="사이트">
  <a class="site-brand" href="{root}">{site}</a>
  <div class="site-links">
    <a href="{root}kr/"{kr}>국내 사이버 침해사고 뉴스 상황판</a>
    <a href="{root}global/"{gl}>해외 사이버 위기 뉴스 상황판</a>
    <a href="{root}maritime/"{mr}>선박 사이버 위기 뉴스 상황판</a>
  </div>
</nav>"""

FOOT = """<footer class="site-foot">
  <p>공개된 언론 보도와 기관 발표를 바탕으로 정리한 자료입니다. 분류와 수치는 보도 시점 기준이며 정확성이나 완전성을 보장하지 않습니다. 각 사고의 근거는 목록의 출처 링크(원문 기사)를 확인해 주세요.</p>
  <p>기업명과 로고는 사고 식별 목적으로만 표시하며, 각 권리자에게 귀속됩니다. 데이터는 매일 오전 갱신됩니다.</p>
</footer>"""


def nav(active, root="../"):
    cur = ' aria-current="page"'
    return NAV.format(root=root, site=SITE, kr=cur if active == "kr" else "", gl=cur if active == "global" else "", mr=cur if active == "maritime" else "")


def build(key, cfg):
    body = (ROOT / "src" / f"{key}.html").read_text(encoding="utf-8")
    body = re.sub(r"<meta name=['\"]dash-[^>]*>", "", body).strip()
    html = f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{cfg['title']} · {SITE}</title>
<meta name="description" content="{cfg['desc']}">
<meta property="og:title" content="{cfg['title']}">
<meta property="og:description" content="{cfg['desc']}">
<link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../assets/theme.css">
<script src="../assets/d3.min.js"></script>
<script>window.DASH_SOURCES = {json.dumps(cfg['sources'])};</script>
<script src="../assets/dash-shim.js"></script>
</head>
<body>
{nav(key)}
<main class="site-main" id="dash-root">
{body}
</main>
{FOOT}
</body>
</html>
"""
    write(key, html)


def write(key, html):
    # 브라우저·Pages 캐시(10분)가 옛 JS를 쓰지 않도록 스크립트·CSS 주소에 내용 해시를 붙인다
    def _v(m):
        f = (ROOT / key / m.group(2)).resolve()
        if not f.is_file():
            return m.group(0)
        return f'{m.group(1)}="{m.group(2)}?v={hashlib.md5(f.read_bytes()).hexdigest()[:8]}"'
    html = re.sub(r'(src|href)="((?:\.\./)*[\w/.-]+\.(?:js|css))"', _v, html)
    (ROOT / key / "index.html").write_text(html, encoding="utf-8")
    print("wrote", key + "/index.html")


if __name__ == "__main__":
    for k, c in PAGES.items():
        build(k, c)
    # 통항량 지도: 머리글 없이 카드 안(iframe)과 전체 화면에서 함께 쓴다
    write("maritime/transit", (ROOT / "src/maritime-transit.html").read_text(encoding="utf-8"))
