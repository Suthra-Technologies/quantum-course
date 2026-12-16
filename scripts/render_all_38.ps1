$ErrorActionPreference = "Stop"
Set-Location "D:\charan_technologies\qnova genai"
Remove-Item Env:STILLS -ErrorAction SilentlyContinue
$env:OUT_DIR = "output/redesign_2026-12-04"
$env:OUT_TAG = "redesign_2026-12-04"
if (-not $env:RENDER_CONCURRENCY) { $env:RENDER_CONCURRENCY = "2" }

$targets = @(
  "B1_01","B1_02","B1_03","B1_04",
  "B2_01","B2_02",
  "B3_01","B3_02","B3_03",
  "B4_01","B4_02","B4_03","B4_04",
  "B5_01","B5_02","B5_03",
  "B6_01","B6_02","B6_03",
  "B7_01","B7_02","B7_03",
  "B8_01","B8_02","B8_03",
  "B9_01","B9_02","B9_03",
  "B10_01","B10_02","B10_03",
  "B11_01","B11_02","B11_03",
  "B12_01","B12_02","B12_03","B12_04"
)

foreach ($id in $targets) {
  $outFile = "output\redesign_2026-12-04\${id}_redesign_2026-12-04.mp4"
  if (Test-Path $outFile) {
    Write-Host "Skipping $id (already exists)"
    continue
  }
  Write-Host "=== Rendering $id -> $outFile ==="
  try {
    npx tsx scripts/render_masterclass.ts $id
  } catch {
    Write-Warning "Render failed for ${id}: $_"
  }
}
