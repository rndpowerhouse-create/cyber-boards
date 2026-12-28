"""python3 tools/maritime/build_transit.py portwatch_daily.csv

해협별 통항 자료(IMF PortWatch, datahub.io 사본)를 화면용 transit.js로 바꾼다.
값은 그날까지 최근 7일의 하루 평균 척수. 전년은 1년 전 같은 날짜의 앞뒤 2주(29일) 평균이다.
한 주만 견주면 태풍 같은 짧은 결항이 큰 증감으로 보이기 때문이다.
수집되지 않은 날은 0으로 채우지 않고 배열을 거기서 끝낸다."""
import csv, json, sys, datetime as D, collections, pathlib
P = pathlib.Path(__file__).resolve().parents[2] / 'maritime/transit'
KO = {1:'수에즈 운하',2:'파나마 운하',3:'보스포루스 해협',4:'바브엘만데브 해협',5:'믈라카 해협',6:'호르무즈 해협',7:'희망봉',8:'지브롤터 해협',9:'도버 해협',10:'외레순 해협',11:'타이완 해협',12:'대한해협',13:'쓰가루 해협',14:'루손 해협',15:'롬복 해협',16:'옴바이 해협',17:'보하이 해협',18:'토러스 해협',19:'순다 해협',20:'마카사르 해협',21:'마젤란 해협',22:'유카탄 해협',23:'윈드워드 해협',24:'모나 해협',25:'발라바크 해협',26:'베링 해협',27:'민도로 해협',28:'케르치 해협'}
XY = {1:(32.4369,30.5933),2:(-79.7672,9.1205),3:(29.0915,41.1693),4:(43.3495,12.7886),5:(102.6651,1.517),6:(56.8598,26.2969),7:(20.8827,-34.9273),8:(-5.7549,35.9423),9:(1.5058,51.0302),10:(12.8508,55.5078),11:(119.8314,24.7235),12:(129.2092,34.1308),13:(140.3533,41.328),14:(121.3523,20.4889),15:(115.8014,-8.4191),16:(125.091,-8.3985),17:(120.9,38.373),18:(142.2475,-9.8625),19:(105.7752,-5.9668),20:(119.2571,.3523),21:(-69.5948,-52.6403),22:(-85.6473,21.8153),23:(-73.6975,19.9862),24:(-67.7114,18.4487),25:(117.1146,7.4136),26:(-165.5498,65.9665),27:(120.4034,12.4683),28:(36.5439,45.2668)}
src = sys.argv[1]
X = collections.defaultdict(dict)
for r in csv.DictReader(open(src)): X[int(r['chokepoint_id'])][D.date.fromisoformat(r['date'])] = int(float(r['total_ships']))
end = max(max(v) for v in X.values()); a = D.date(2026, 1, 1); n = (end - a).days + 1
def wk(i, d):
    v = [X[i].get(d - D.timedelta(k)) for k in range(7)]
    assert None not in v, (i, d)
    return round(sum(v) / 7, 1)
def yr(i, d):
    v = [X[i].get(d + D.timedelta(k)) for k in range(-14, 15)]
    assert None not in v, (i, d)
    return round(sum(v) / 29, 1)
out = [{'id': i, 'name': KO[i], 'lng': XY[i][0], 'lat': XY[i][1],
        'y': [wk(i, a + D.timedelta(k)) for k in range(n)],
        # 비교선은 1년 전 자료가 있는 데까지 이어 둔다(해가 바뀌어도 그릴 수 있게)
        'p': [yr(i, D.date(2025, 1, 1) + D.timedelta(k)) for k in range((end - D.timedelta(14) - D.date(2025, 1, 1)).days + 1)]} for i in sorted(X)]
(P / 'transit.js').write_text('const TEND=%s;\nconst ST=%s;\n' % (json.dumps(end.isoformat()), json.dumps(out, ensure_ascii=False, separators=(',', ':'))))
print(len(out), n, end)
