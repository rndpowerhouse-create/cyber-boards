# 사이버 위기 상황판

국내 개인정보 침해사고 현황, 해외 사이버 위기(침해·IT 장애), 선박 사이버 위기 상황판을 담은 정적 웹사이트입니다. GitHub Pages로 배포합니다.

## 구조

| 경로 | 내용 |
|---|---|
| `index.html` | 첫 화면 (두 상황판으로 가는 카드) |
| `kr/` | 국내 개인정보 침해사고 현황. 데이터 `kr/data/incidents.csv`, `items.csv` |
| `global/` | 해외 사이버 위기 상황판. 스크립트 `bd.js`, `calc.js`, `draw.js`, 데이터 `global/data/*.csv` |
| `maritime/` | 선박 사이버 위기 상황판(해운·항만·선박 침해, 장애·GNSS 교란). 해외판 스크립트를 선박 분류(V·S·T·M·F)로 바꾼 것. 데이터 `maritime/data/*.csv`, 추가 도구 `tools/maritime/` |
| `maritime/transit/` | 통항량 지도(3D·2D). 본문은 `src/maritime-transit.html`, 통항 자료 `transit.js`는 `tools/maritime/build_transit.py`로 만들고 사고는 `maritime/data/incidents.csv`를 읽습니다. globe.gl(MIT) 사용 |
| `assets/` | 공통 테마(`theme.css`), d3 v7(ISC 라이선스), 페이지 런타임(`dash-shim.js`) |
| `src/` | 상황판 본문 HTML 원본. `python3 tools/build.py`로 `kr/`, `global/`, `maritime/`의 `index.html`을 다시 만듭니다 |
| `tools/sync_data.sh` | 프로젝트 폴더의 마스터 CSV를 복사해 커밋·푸시 (일일 갱신 작업용) |

서버나 DB 없이 브라우저가 CSV를 직접 읽어 그립니다. `main`에 푸시하면 `.github/workflows/pages.yml`이 사이트를 다시 배포합니다.

## 로컬에서 보기

```
python3 -m http.server 8000
```

후 http://localhost:8000 을 엽니다.

## 데이터와 고지

공개된 언론 보도와 기관 발표를 바탕으로 정리한 자료이며 정확성이나 완전성을 보장하지 않습니다. 국가 깃발은 flag-icons(MIT), 기업 파비콘은 각 권리자에게 귀속됩니다.
