$ErrorActionPreference = "Stop"

$qnovaOut = "D:\charan_technologies\qnova genai\output"
$redesign04 = Join-Path $qnovaOut "redesign_2026-12-04"
$lmsVideos = "D:\charan_technologies\charan-technologies-course-content-react-be\course_runtimes\quantum\videos"

$allLessons = @(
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

function Convert-SrtToVtt([string]$srtPath, [string]$vttPath) {
  $raw = [System.IO.File]::ReadAllText($srtPath, [System.Text.Encoding]::UTF8)
  $norm = ($raw -replace "`r`n", "`n" -replace "`r", "`n").Trim()
  $vttBody = [System.Text.RegularExpressions.Regex]::Replace(
    $norm,
    '(\d{2}:\d{2}:\d{2}),(\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}),(\d{3})',
    '$1.$2 --> $3.$4'
  )
  [System.IO.File]::WriteAllText($vttPath, "WEBVTT`n`n$vttBody`n", (New-Object System.Text.UTF8Encoding($false)))
}

$upgraded = 0
$missing = @()

foreach ($id in $allLessons) {
  $srcMp4 = Join-Path $redesign04 "${id}_redesign_2026-12-04.mp4"
  $srcSrt = Join-Path $redesign04 "${id}_redesign_2026-12-04.srt"

  if (-not (Test-Path $srcMp4)) {
    $missing += $id
    continue
  }

  $mcOut = Join-Path $qnovaOut "${id}_masterclass.mp4"
  $mlOut = Join-Path $qnovaOut "${id}_master_lecture.mp4"
  $lmsMp4 = Join-Path $lmsVideos "${id}_masterclass.mp4"

  Copy-Item -Path $srcMp4 -Destination $mcOut -Force
  Copy-Item -Path $srcMp4 -Destination $mlOut -Force
  Copy-Item -Path $srcMp4 -Destination $lmsMp4 -Force

  if (Test-Path $srcSrt) {
    $mcSrt = Join-Path $qnovaOut "${id}_masterclass.srt"
    $mlSrt = Join-Path $qnovaOut "${id}_master_lecture.srt"
    $lmsSrt = Join-Path $lmsVideos "${id}_masterclass.srt"
    $lmsVtt = Join-Path $lmsVideos "${id}_masterclass.vtt"

    Copy-Item -Path $srcSrt -Destination $mcSrt -Force
    Copy-Item -Path $srcSrt -Destination $mlSrt -Force
    Copy-Item -Path $srcSrt -Destination $lmsSrt -Force
    Convert-SrtToVtt -srtPath $srcSrt -vttPath $lmsVtt
  }

  $upgraded++
}

Write-Output "UPGRADED=$upgraded"
Write-Output "MISSING_COUNT=$($missing.Count)"
if ($missing.Count -gt 0) {
  Write-Output ("MISSING=" + ($missing -join ","))
}
