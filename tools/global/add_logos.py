"""순위 차트 조직 로고 추가: python3 -I add_logos.py "조직명=도메인" ...
logos.csv(org,domain,logo)에 없는 조직만 파비콘을 받아 data URL로 추가한다.
Google 파비콘(t0.gstatic.com)에서 404(기본 지구본)면 www.도메인으로 한 번 더 시도, 그래도 없으면 건너뛴다."""
import csv, sys, base64, subprocess, tempfile, os
P = '/mnt/project-files/cyber-crisis-global/logos.csv'
rows = list(csv.DictReader(open(P, encoding='utf-8')))
have = {r['org'] for r in rows}
def fetch(d):
    for host in (d, 'www.' + d):
        fd, f = tempfile.mkstemp(dir=tempfile.mkdtemp()); os.close(fd)
        url = 'https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://%s&size=64' % host
        code = subprocess.run(['curl', '-s', '-o', f, '-w', '%{http_code}', url], capture_output=True, text=True).stdout
        b = open(f, 'rb').read()
        if code == '200' and (b[:8] == b'\x89PNG\r\n\x1a\n' or b[:2] == b'\xff\xd8'):
            return 'data:%s;base64,%s' % ('image/jpeg' if b[:2] == b'\xff\xd8' else 'image/png', base64.b64encode(b).decode())
    return None
added = []
for a in sys.argv[1:]:
    org, d = a.rsplit('=', 1)
    if org in have: continue
    u = fetch(d.strip())
    if u: rows.append({'org': org, 'domain': d.strip(), 'logo': u}); have.add(org); added.append(org)
    else: print('no logo:', org, d)
w = csv.DictWriter(open(P, 'w', newline='', encoding='utf-8'), fieldnames=['org', 'domain', 'logo'])
w.writeheader(); w.writerows(rows)
print('added', len(added), added)
