#!/usr/bin/env bash
# 프로젝트 폴더의 마스터 CSV를 사이트 저장소로 복사하고, 바뀐 것이 있으면 커밋·푸시한다.
#   사용: tools/sync_data.sh kr       (국내판: incidents, items, logos)
#         tools/sync_data.sh global   (해외판: incidents, items, logos, flags, sources, reports, reports_paid)
#         tools/sync_data.sh maritime (선박판: incidents, items, logos, flags, vulns)
#         tools/sync_data.sh all
# 저장소 루트에서 실행한다. 푸시되면 GitHub Actions가 몇 분 안에 사이트를 다시 배포한다.
set -euo pipefail
PF=/mnt/project-files
which=${1:-all}
cd "$(dirname "$0")/.."
git pull --rebase --quiet origin main || true
copy() { cp "$1" "$2"; }
if [[ $which == kr || $which == all ]]; then
  for f in incidents items logos; do copy "$PF/breach-forecast/$f.csv" "kr/data/$f.csv"; done
fi
if [[ $which == global || $which == all ]]; then
  for f in incidents items logos flags sources reports reports_paid; do copy "$PF/cyber-crisis-global/$f.csv" "global/data/$f.csv"; done
fi
if [[ $which == maritime || $which == all ]]; then
  for f in incidents items logos flags vulns; do copy "$PF/maritime/$f.csv" "maritime/data/$f.csv"; done
fi
git add kr/data global/data maritime/data
if git diff --cached --quiet; then echo "no data change"; exit 0; fi
git commit --quiet -m "data: ${which} 일일 갱신 $(TZ=Asia/Seoul date +%F)"
for i in 1 2 3; do git push --quiet origin HEAD:main && { echo "pushed"; exit 0; }; git pull --rebase --quiet origin main; done
echo "push failed" >&2; exit 1
