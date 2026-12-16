#!/usr/bin/env bash
# Re-renders every Beginner module (B1..B12) with the current visual design, one module after another.
# Safe to stop (Ctrl+C) and rerun: finished renders are published to the library; add --force only to modules you want redone.
cd "$(dirname "$0")/.."
export JUDGE_CONCURRENCY=1
for m in B1 B2 B3 B4 B5 B6 B7 B8 B9 B10 B11 B12; do
  echo "=== $(date '+%F %T') module $m ==="
  npx tsx src/lectures-cli.ts --enqueue-authored --module="$m" --force 2>&1 | grep -v "Remotion Render Progress"
done
echo "=== $(date '+%F %T') all modules done ==="
