"""[선박판] 새 사고 행(JSON 배열)을 maritime incidents.csv에 중복 없이 추가한다.
선박판 컬럼: industry 대신 vessel_type(V01~V10), 추가 sea_area(해역·항만, 육상만이면 빈칸)·sea_lon·sea_lat(해역 대표 좌표, 경도·위도 소수 2자리)·vessel_name·imo(특정 선박만).
GNSS 교란 행: org는 "GNSS 교란: 해역명", surface S7(AIS는 S8), method M8, crisis_type G, affected는 원문의 영향 선박 수.
사용: python3 -I append_incidents.py new.json [incidents.csv]
JSON 행 필드: date, org, vessel_type, sea_area, vessel_name, imo, surface, trust, method, affected, note, source_url, source_name, crisis_type(C/G), country(ISO2), duration_h,
  outage_start, outage_end(YYYY-MM-DD, 원문에 있을 때만), outage_status(진행중/복구/미상, 서비스 중단이 있었던 사고만),
  outage_service(중단된 서비스 이름, 한국어), outage_scope(영향 범위·지역, 한국어)
followup_at(YYYY-MM-DD): 진행중 장애의 복구 관련 후속 보도 날짜(기존 행 date·org로 넣으면 더 늦은 날짜로 갱신).
진행중 행은 마지막 보도(date·outage_start·followup_at 중 최신) 후 14일 동안 후속 보도가 없으면 실행 때 '종결'로 바뀐다.
entry_type(신규/소급): 스크립트가 채운다. 공개일이 추가일보다 2일 넘게 이르면 소급('오늘의 업데이트'·속보 띠에서 분리). JSON에 "소급"을 주면 강제.
status_at은 스크립트가 채운다(장애 상태가 처음 기록되거나 바뀐 날, 상황판 '오늘의 업데이트' 카드용).
중복 판정: 조직명 정규화(공백·괄호·㈜·주식회사 제거) 일치 + 공개일 7일 이내, 또는 source_url 일치.
중복이면 기존 행의 빈 affected·duration_h·source·outage_start만 채우고, outage_status·outage_end는 새 값이 있으면 덮어쓴다(진행중→복구 갱신용)."""
import csv, json, re, sys, datetime as dt
COLS=['date','month','org','vessel_type','surface','trust','method','affected','note','source_url','source_name','added_at','crisis_type','country','sea_area','sea_lon','sea_lat','vessel_name','imo','duration_h','outage_start','outage_end','outage_status','outage_service','outage_scope','status_at','followup_at','entry_type']
new_path=sys.argv[1]; path=sys.argv[2] if len(sys.argv)>2 else '/mnt/project-files/maritime/incidents.csv'
norm=lambda s: re.sub(r'\(.*?\)|㈜|주식회사|\s','',s or '').lower()
def d(s):
    try: return dt.date.fromisoformat(s[:10]) if len(s)>=10 else dt.date.fromisoformat(s+'-15')
    except Exception: return None
rows=list(csv.DictReader(open(path,encoding='utf-8')))
today=(dt.datetime.now(dt.timezone.utc)+dt.timedelta(hours=9)).date().isoformat();  # KST
added=[]; merged=[]
for n in json.load(open(new_path,encoding='utf-8')):
    n={k:('' if n.get(k) is None else str(n.get(k))) for k in COLS}
    if not n['date'] or not n['org']: continue
    nd=d(n['date']); hit=None
    for r in rows:
        rd=d(r['date'])
        if (n['source_url'] and n['source_url']==r['source_url']) or (norm(r['org'])==norm(n['org']) and rd and nd and abs((rd-nd).days)<=7):
            hit=r; break
    if hit:
        ch=False
        for k in ('affected','duration_h','source_url','source_name','outage_start','sea_area','sea_lon','sea_lat','vessel_name','imo'):
            if not hit.get(k) and n[k]: hit[k]=n[k]; ch=True
        if n['outage_status'] and hit.get('outage_status')!=n['outage_status']: hit['status_at']=today
        for k in ('outage_status','outage_end','outage_service','outage_scope'):
            if n[k] and hit.get(k)!=n[k]: hit[k]=n[k]; ch=True
        if n['followup_at'] and n['followup_at']>(hit.get('followup_at') or ''): hit['followup_at']=n['followup_at']; ch=True
        if ch: merged.append(hit['org'])
        continue
    n['month']=n['date'][:7]; n['added_at']=today
    # 신규/소급(사용자 승인 12-18): 공개일이 추가일보다 2일 넘게 이르면 소급 등록. JSON에서 entry_type:"소급"으로 강제 가능(정리·회고 기사 출처 등).
    if n['entry_type']!='소급':
        nd2=d(n['date']); n['entry_type']='소급' if (nd2 and (dt.date.fromisoformat(today)-nd2).days>2) else '신규'
    if n['outage_status']: n['status_at']=today
    for k in ('vessel_type','surface','trust','method','crisis_type'):
        n[k]=n[k] or 'UNK'
    rows.append(n); added.append(n['org'])
# 종결 처리(사용자 규칙 12-17): 진행중인데 마지막 보도(공개일·장애 시작일·후속 보도일 중 가장 늦은 날) 후 14일이 지나도록 복구 관련 후속 보도가 없으면 '종결'
closed=[]
cut=(dt.date.fromisoformat(today)-dt.timedelta(days=14)).isoformat()
for r in rows:
    if r.get('outage_status')=='진행중':
        last=max(x for x in (r.get('date',''),r.get('outage_start',''),r.get('followup_at','')) if x)
        if last<cut: r['outage_status']='종결'; r['status_at']=today; closed.append(r['org'])
rows.sort(key=lambda r:r['date'],reverse=True)
w=csv.DictWriter(open(path,'w',encoding='utf-8',newline=''),fieldnames=COLS,extrasaction='ignore',restval=''); w.writeheader(); w.writerows(rows)
print(json.dumps({'added':added,'merged':merged,'closed':closed,'total':len(rows)},ensure_ascii=False))
