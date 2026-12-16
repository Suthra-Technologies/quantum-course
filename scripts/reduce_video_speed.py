#!/usr/bin/env python3
"""
QNova Lectures - Video Speed Reducer
Reduces the playback speed of existing master lecture videos to 'slow' (0.75x) 
and 'medium' (0.85x) pacing while preserving natural audio pitch via FFmpeg.

Supports autonomous resume/skip:
  If a slowed video is already completed, it leaves it alone and skips re-rendering.
"""

import os
import sys
import argparse
import subprocess
import json
from pathlib import Path

# Paths
ROOT_DIR = Path(__file__).resolve().parent.parent
OUTPUT_DIR = ROOT_DIR / "output"
SLOW_DIR = OUTPUT_DIR / "slow"
MEDIUM_DIR = OUTPUT_DIR / "medium"

# Default speed ratios
SPEED_CONFIGS = {
    "slow": {
        "speed": 0.75,         # 0.75x speed (1.33x longer runtime, calm, deliberate lecture)
        "dir": SLOW_DIR,
        "suffix": "_slow",
        "desc": "Slow Pace (0.75x) - Deep pedagogical focus, comfortable note-taking"
    },
    "medium": {
        "speed": 0.85,         # 0.85x speed (1.18x longer runtime, balanced cadence)
        "dir": MEDIUM_DIR,
        "suffix": "_medium",
        "desc": "Medium Pace (0.85x) - Clear conversational pacing without rushing"
    }
}


def find_ffmpeg_binary() -> str:
    """Locates ffmpeg executable from node_modules @ffmpeg-installer or system PATH."""
    bundled = ROOT_DIR / "node_modules" / "@ffmpeg-installer" / "win32-x64" / "ffmpeg.exe"
    if bundled.exists():
        return str(bundled)
    
    # Try system PATH
    try:
        res = subprocess.run(["where", "ffmpeg"], capture_output=True, text=True, check=False)
        if res.returncode == 0 and res.stdout.strip():
            return res.stdout.strip().splitlines()[0]
    except Exception:
        pass
        
    raise FileNotFoundError(
        "Could not locate ffmpeg executable. Looked in bundled node_modules and system PATH."
    )


def get_video_duration(ffmpeg_bin: str, file_path: Path) -> float:
    """Probes media duration in seconds using ffprobe or ffmpeg."""
    ffprobe_bundled = ROOT_DIR / "node_modules" / "@ffprobe-installer" / "win32-x64" / "ffprobe.exe"
    if ffprobe_bundled.exists():
        cmd = [
            str(ffprobe_bundled),
            "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(file_path)
        ]
        try:
            res = subprocess.run(cmd, capture_output=True, text=True, check=True)
            return float(res.stdout.strip())
        except Exception:
            pass
    return 0.0


def process_video_speed(
    ffmpeg_bin: str,
    input_path: Path,
    output_path: Path,
    speed: float,
    force: bool = False
) -> bool:
    """
    Renders slowed down version using FFmpeg setpts & atempo filters.
    Leaves the video alone if already completed unless force=True.
    """
    # 1. Resume check: If video already completed, leave it
    if output_path.exists() and output_path.stat().st_size > 50_000 and not force:
        print(f"   ⚡ [Leave Intact / Skipped] Already completed: {output_path.name} ({output_path.stat().st_size / (1024*1024):.2f} MB)")
        return False

    output_path.parent.mkdir(parents=True, exist_ok=True)
    temp_output = output_path.with_suffix(".tmp.mp4")

    # Audio atempo filter maintains pitch while stretching duration
    # Video setpts filter stretches timestamp intervals
    pts_multiplier = 1.0 / speed
    filter_complex = f"[0:v]setpts={pts_multiplier:.6f}*PTS[v];[0:a]atempo={speed:.4f}[a]"

    cmd = [
        ffmpeg_bin,
        "-y",
        "-i", str(input_path),
        "-filter_complex", filter_complex,
        "-map", "[v]",
        "-map", "[a]",
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "20",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-movflags", "+faststart",
        str(temp_output)
    ]

    print(f"   🎬 Rendering {output_path.name} (Speed: {speed}x)...")
    result = subprocess.run(cmd, capture_output=True, text=True)

    if result.returncode != 0:
        if temp_output.exists():
            temp_output.unlink()
        print(f"   ❌ FFmpeg Error: {result.stderr[-400:]}")
        return False

    if temp_output.exists():
        temp_output.replace(output_path)
        size_mb = output_path.stat().st_size / (1024 * 1024)
        print(f"   ✅ [Completed] Saved: {output_path.name} ({size_mb:.2f} MB)")
        return True

    return False


def main():
    parser = argparse.ArgumentParser(
        description="QNova Lectures - Autonomous Video Speed Reducer (Slow & Medium Pace)"
    )
    parser.add_argument(
        "--pace",
        choices=["slow", "medium", "both"],
        default="both",
        help="Target pacing: 'slow' (0.75x), 'medium' (0.85x), or 'both' (default: both)"
    )
    parser.add_argument(
        "--file",
        type=str,
        default=None,
        help="Process a specific video file inside output/ (e.g. B1_01_master_lecture.mp4)"
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Force re-rendering even if slow/medium video is already completed"
    )
    args = parser.parse_args()

    # Ensure UTF-8 stdout on Windows console
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")

    ffmpeg_bin = find_ffmpeg_binary()
    print("=" * 72)
    print("🚀 QNOVA VIDEO SPEED REDUCER: SLOW & MEDIUM PACING PIPELINE")
    print(f"   FFmpeg Binary: {ffmpeg_bin}")
    print(f"   Source Folder: {OUTPUT_DIR}")
    print(f"   Mode: {args.pace.upper()} | Force Re-render: {args.force}")
    print("=" * 72)

    # Determine which videos to process
    if args.file:
        target_file = OUTPUT_DIR / args.file
        if not target_file.exists():
            print(f"❌ Error: Specified file does not exist: {target_file}")
            sys.exit(1)
        video_files = [target_file]
    else:
        # All master lecture videos
        video_files = sorted(
            [f for f in OUTPUT_DIR.glob("*_master_lecture.mp4") if not f.name.endswith(("_slow.mp4", "_medium.mp4"))]
        )

    if not video_files:
        print(f"No master lecture videos found in {OUTPUT_DIR}")
        return

    # Determine paces to execute
    paces_to_run = ["slow", "medium"] if args.pace == "both" else [args.pace]

    total_processed = 0
    total_skipped = 0

    for idx, video_path in enumerate(video_files, 1):
        orig_dur = get_video_duration(ffmpeg_bin, video_path)
        dur_str = f" ({orig_dur:.1f}s)" if orig_dur > 0 else ""
        print(f"\n[{idx}/{len(video_files)}] Processing: {video_path.name}{dur_str}")

        stem = video_path.stem  # e.g. B1_01_master_lecture

        for pace_key in paces_to_run:
            cfg = SPEED_CONFIGS[pace_key]
            out_file = cfg["dir"] / f"{stem}{cfg['suffix']}.mp4"
            # Also write directly in output/ for quick top-level accessibility
            top_out_file = OUTPUT_DIR / f"{stem}{cfg['suffix']}.mp4"

            print(f" -> Mode: [{pace_key.upper()}] ({cfg['speed']}x speed)")
            completed = process_video_speed(
                ffmpeg_bin=ffmpeg_bin,
                input_path=video_path,
                output_path=out_file,
                speed=cfg["speed"],
                force=args.force
            )

            # Ensure top-level copy/hardlink exists for convenience
            if out_file.exists() and not top_out_file.exists():
                try:
                    os.link(str(out_file), str(top_out_file))
                except Exception:
                    import shutil
                    shutil.copy2(str(out_file), str(top_out_file))

            if completed:
                total_processed += 1
            else:
                total_skipped += 1

    print("\n" + "=" * 72)
    print("🎉 VIDEO SPEED REDUCTION BATCH COMPLETE!")
    print(f"   Processed New: {total_processed} | Skipped/Already Intact: {total_skipped}")
    print(f"   Slow Videos Directory:   {SLOW_DIR}")
    print(f"   Medium Videos Directory: {MEDIUM_DIR}")
    print("=" * 72)


if __name__ == "__main__":
    main()
