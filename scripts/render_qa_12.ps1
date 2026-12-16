$ErrorActionPreference = "Continue"
Set-Location "D:\charan_technologies\qnova genai"
Remove-Item Env:STILLS -ErrorAction SilentlyContinue
Remove-Item Env:PLAN_ONLY -ErrorAction SilentlyContinue
$env:OUT_DIR = "output/qa_2026-12-14/renders"
$env:OUT_TAG = "qa_final"
$env:RENDER_CONCURRENCY = "1"

$ids = @("B6_01","B10_03","B11_01","B1_04","B2_02","B3_03","B4_04","B5_02","B7_01","B8_01","B9_03","B12_02")
foreach ($id in $ids) {
  $out = "output\qa_2026-12-14\renders\${id}_qa_final.mp4"
  if (Test-Path $out) { Write-Host "Skipping $id"; continue }
  Remove-Item "output\qa_2026-12-14\renders\${id}_qa_final_silent.mp4" -Force -ErrorAction SilentlyContinue
  Write-Host "=== Rendering Final QA $id ==="
  npx tsx scripts/render_masterclass.ts $id
  Write-Host "=== ExitCode($id)=$LASTEXITCODE ==="
}
