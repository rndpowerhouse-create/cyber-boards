#!/usr/bin/env python3
"""선박 기자재 취약점(vulns.csv)에 새 CVE를 넣는다. 같은 CVE가 있으면 비어 있는 칸만 채운다.

사용: python3 -I tools/maritime/append_vulns.py new_vulns.json [경로]
JSON 필드: cve, published, vendor, product, device, domain(IT/OT), score, cvss_ver, kev, note, source_url, source_name
severity(점수로), month, added_at(오늘 KST)은 자동으로 채운다.
"""
import csv, json, sys, datetime

COLS = ['cve', 'published', 'month', 'vendor', 'product', 'device', 'domain', 'score', 'cvss_ver',
        'severity', 'kev', 'note', 'source_url', 'source_name', 'added_at']


def sev(s):
    try:
        s = float(s)
    except (TypeError, ValueError):
        return ''
    return 'CRITICAL' if s >= 9 else 'HIGH' if s >= 7 else 'MEDIUM' if s >= 4 else 'LOW' if s > 0 else 'NONE'


def main():
    new = json.load(open(sys.argv[1], encoding='utf-8'))
    path = sys.argv[2] if len(sys.argv) > 2 else '/mnt/project-files/maritime/vulns.csv'
    rows = list(csv.DictReader(open(path, encoding='utf-8')))
    idx = {r['cve']: r for r in rows}
    today = (datetime.datetime.utcnow() + datetime.timedelta(hours=9)).strftime('%Y-%m-%d')
    added = merged = 0
    for n in new:
        cve = (n.get('cve') or '').strip().upper()
        if not cve.startswith('CVE-'):
            print('건너뜀(CVE 없음):', n); continue
        if n.get('domain') not in ('IT', 'OT'):
            print('건너뜀(domain은 IT/OT):', cve); continue
        n['cve'] = cve
        n['month'] = (n.get('published') or '')[:7]
        n['severity'] = sev(n.get('score'))
        if cve in idx:
            r = idx[cve]
            for k in COLS:
                if not r.get(k) and n.get(k):
                    r[k] = str(n[k])
            merged += 1
        else:
            r = {k: str(n.get(k, '') or '') for k in COLS}
            r['added_at'] = today
            rows.append(r); idx[cve] = r; added += 1
    rows.sort(key=lambda r: (r['published'], r['cve']), reverse=True)
    with open(path, 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=COLS); w.writeheader()
        for r in rows:
            w.writerow({k: r.get(k, '') for k in COLS})
    print(f'추가 {added}건, 보강 {merged}건, 전체 {len(rows)}건')


if __name__ == '__main__':
    main()
