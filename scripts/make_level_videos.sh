#!/usr/bin/env bash
# Generates one ~10-minute lecture per course level with the local Ollama models and leaves
# exactly four videos in output/: 01_Prerequisite_*, 02_Beginner_*, 03_Intermediate_*, 04_Advanced_*.
# Each class: plan → segment write/judge loops (grounded in the knowledge base) → coherence review
# → slow-pace voiceover → render → media + vision QA. A class the judges reject is NOT published.
cd "$(dirname "$0")/.." || exit 1
export JUDGE_CONCURRENCY=1

curl -s -m 3 http://localhost:11434/api/version >/dev/null || { echo "Ollama is not running: start the Ollama app first."; exit 1; }

run_class() { # $1 module  $2 class number  $3 class id  $4 output name
  echo "===== START $3 ($4) $(date +%H:%M)"
  npx tsx src/lectures-cli.ts --module="$1" --class="$2" --force --max-iter=4 2>&1 |
    grep -E "Run log|📐|seg_[0-9]+ +[0-9]+s|✅ seg|⚠️  seg|🧩|Coherence round|Kept the previous|ACCEPTED|NOT ACCEPTED|Paused|Published|Video judge|❌|💥|Pace:|scenes timed|Held for review|Answered by fallback"
  if [ -f "output/${3}_master_lecture.mp4" ]; then
    prefix="${4%%_*}"                                   # 01, 02, ...
    for old in output/"${prefix}"_*.mp4; do [ -e "$old" ] && [ "$old" != "output/$4.mp4" ] && rm -f -- "$old"; done
    mv -f "output/${3}_master_lecture.mp4" "output/$4.mp4"
    rm -f "output/${3}_raw.mp4"
    echo "🎬 Saved output/$4.mp4"
  else
    echo "⚠️  No video for $3 (see lectures_workspace/review/$3.json or the run log)."
  fi
  echo "===== END $3 $(date +%H:%M)"
}

run_class P1 1 P1_01 "01_Prerequisite_Complex_Numbers_and_Quantum_Phase"
run_class B1 3 B1_03 "02_Beginner_Measurement_and_the_Born_Rule"
run_class I3 1 I3_01 "03_Intermediate_Unstructured_Search_Grover"
run_class A2 1 A2_01 "04_Advanced_Quantum_Error_Correction_Shor_Code"
echo "Done. Videos in output/:"; ls -1 output/*.mp4
