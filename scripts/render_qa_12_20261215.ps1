$ErrorActionPreference = "Continue"
Set-Location "D:\charan_technologies\qnova genai"
Remove-Item Env:STILLS -ErrorAction SilentlyContinue
Remove-Item Env:PLAN_ONLY -ErrorAction SilentlyContinue
$env:OUT_DIR = "output/qa_2026-12-15/renders"
$env:OUT_TAG = "qa_v2"
$env:RENDER_CONCURRENCY = "1"

$ids = @("B3_03","B6_01","B9_03","B10_03","B1_04","B2_02","B4_04","B5_02","B7_01","B8_01","B11_01","B12_02")
foreach ($id in $ids) {
  $out = "output\qa_2026-12-15\renders\${id}_qa_v2.mp4"
  if (Test-Path $out) { Write-Host "SKIP $id (already exists)"; continue }
  Remove-Item "output\qa_2026-12-15\renders\${id}_qa_v2_silent.mp4" -Force -ErrorAction SilentlyContinue
  Write-Host "=== Rendering $id ==="
  npx tsx scripts/render_masterclass.ts $id
  Write-Host "=== ExitCode($id)=$LASTEXITCODE ==="
}
Write-Host "ALL_12_RENDERS_FINISHED"
