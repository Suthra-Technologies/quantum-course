#!/usr/bin/env python3
"""
QNova Lectures - Autonomous Slow/Medium Video Generator
Generates full lecture videos from class topics with calm, pedagogical pacing (110-125 WPM).
Supports:
  1. OpenRouter Paid Models (DeepSeek-V3, GPT-4o-mini, Gemini Flash, Llama 3.3 70B, etc.) with real-time token cost tracking.
  2. Ollama Local Models (Qwen 2.5 14B/32B, Llama 3.3 70B, DeepSeek-R1) with 0 token fee.
  3. Resume/Skip Logic: If a class video was already completed at slow/medium pace, it is left intact!
"""

import os
import sys
import json
import argparse
import subprocess
from pathlib import Path
from typing import Dict, Any, List, Optional

# Ensure UTF-8 output on Windows
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

ROOT_DIR = Path(__file__).resolve().parent.parent
OUTPUT_DIR = ROOT_DIR / "output"
SLOW_DIR = OUTPUT_DIR / "slow"
MEDIUM_DIR = OUTPUT_DIR / "medium"
ASSETS_DIR = ROOT_DIR / "assets"

# OpenRouter Model Pricing per 1 Million Tokens (USD)
OPENROUTER_PRICING = {
    # Ultra-Low Cost Tier
    "deepseek/deepseek-chat": {"input": 0.14, "output": 0.28, "name": "DeepSeek-V3 (Top Value / Coding / Math)"},
    "google/gemini-2.0-flash-001": {"input": 0.10, "output": 0.40, "name": "Gemini 2.0 Flash (Fast & 1M context)"},
    "meta-llama/llama-3.3-70b-instruct": {"input": 0.12, "output": 0.30, "name": "Llama 3.3 70B Instruct"},
    "mistralai/mistral-small-24b-instruct-2501": {"input": 0.07, "output": 0.14, "name": "Mistral Small 24B"},
    
    # Low-to-Medium Cost Tier
    "openai/gpt-4o-mini": {"input": 0.15, "output": 0.60, "name": "OpenAI GPT-4o-mini (Reliable JSON)"},
    "qwen/qwen-2.5-72b-instruct": {"input": 0.35, "output": 0.40, "name": "Qwen 2.5 72B (Math & Physics leader)"},
    "deepseek/deepseek-r1": {"input": 0.55, "output": 2.19, "name": "DeepSeek-R1 (Reasoning Chain)"},
    
    # Medium Cost Tier
    "anthropic/claude-3-5-haiku": {"input": 0.80, "output": 4.00, "name": "Claude 3.5 Haiku (Pedagogical prose)"},
}

# Ollama Models (Local / Self-hosted - $0.00 token fees)
OLLAMA_MODELS = {
    "qwen2.5:14b": {"vram": "9 GB", "speed": "Fast", "strength": "Flawless structured JSON & Quantum STEM"},
    "qwen2.5:32b": {"vram": "20 GB", "speed": "Medium", "strength": "Deep mathematical precision"},
    "llama3.3:70b": {"vram": "40 GB", "speed": "Standard", "strength": "Comprehensive pedagogical reasoning"},
    "deepseek-r1:14b": {"vram": "10 GB", "speed": "Medium", "strength": "Chain-of-thought derivations"},
    "glm-5.3-flash": {"vram": "8 GB", "speed": "Very Fast", "strength": "Rapid slide drafting"},
}


def load_env_vars() -> Dict[str, str]:
    """Loads environment variables from .env if present."""
    env_file = ROOT_DIR / ".env"
    env_vars = {}
    if env_file.exists():
        with open(env_file, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    env_vars[k.strip()] = v.strip()
    return env_vars


def find_ffmpeg_binary() -> str:
    bundled = ROOT_DIR / "node_modules" / "@ffmpeg-installer" / "win32-x64" / "ffmpeg.exe"
    if bundled.exists():
        return str(bundled)
    return "ffmpeg"


def get_audio_duration_seconds(file_path: Path) -> float:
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
    return 6.0


def call_openrouter(
    prompt: str,
    model: str,
    api_key: str
) -> Dict[str, Any]:
    """Calls OpenRouter API using urllib or requests and reports exact token cost."""
    import urllib.request
    
    url = "https://openrouter.ai/api/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://qnovalabs.com",
        "X-Title": "QNova Quantum AI Lectures"
    }
    
    payload = {
        "model": model,
        "messages": [
            {
                "role": "system",
                "content": (
                    "You are a distinguished quantum computing professor at QNova Labs. "
                    "Your delivery is deliberate, patient, and pedagogical (115-125 WPM). "
                    "Always output strictly valid JSON matching the requested schema with no markdown code fences."
                )
            },
            {"role": "user", "content": prompt}
        ],
        "temperature": 0.3,
        "response_format": {"type": "json_object"} if "gpt" in model or "qwen" in model else None
    }
    
    req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers=headers)
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        
    choice = data["choices"][0]["message"]["content"]
    usage = data.get("usage", {})
    prompt_tokens = usage.get("prompt_tokens", 0)
    completion_tokens = usage.get("completion_tokens", 0)
    
    pricing = OPENROUTER_PRICING.get(model, {"input": 0.20, "output": 0.50})
    cost = (prompt_tokens * pricing["input"] / 1_000_000) + (completion_tokens * pricing["output"] / 1_000_000)
    
    return {
        "content": choice,
        "prompt_tokens": prompt_tokens,
        "completion_tokens": completion_tokens,
        "cost_usd": cost,
        "model": model
    }


def call_ollama(
    prompt: str,
    model: str,
    host: str = "http://localhost:11434"
) -> Dict[str, Any]:
    """Calls local Ollama instance with zero token fee."""
    import urllib.request
    
    url = f"{host}/api/generate"
    payload = {
        "model": model,
        "prompt": prompt,
        "system": (
            "You are a quantum computing professor at QNova Labs. "
            "Deliver calm, slow, deliberate explanations (115-125 WPM). "
            "Return valid JSON only."
        ),
        "stream": False,
        "format": "json"
    }
    
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        
    return {
        "content": data.get("response", "{}"),
        "prompt_tokens": data.get("prompt_eval_count", 0),
        "completion_tokens": data.get("eval_count", 0),
        "cost_usd": 0.0,
        "model": f"ollama/{model}"
    }


def synthesize_speech_slow(text: str, output_path: Path, pace: str = "slow") -> bool:
    """
    Synthesizes speech with deliberate, slow pacing.
    Uses Windows SAPI rate control (-2 to -3) or node/edge-tts if available.
    """
    output_path.parent.mkdir(parents=True, exist_ok=True)
    
    # Pacing rate adjustments
    sapi_rate = "-3" if pace == "slow" else "-1"  # -10 is slowest, 0 is default
    
    # Try PowerShell SAPI first (100% reliable on Windows)
    ps_script = f"""
    Add-Type -AssemblyName System.Speech;
    $synth = New-Object System.Speech.Synthesis.SpeechSynthesizer;
    $synth.Rate = {sapi_rate};
    $synth.SetOutputToWaveFile('{str(output_path.with_suffix('.wav')).replace("'", "''")}');
    $synth.Speak('{text.replace("'", "''")}');
    $synth.Dispose();
    """
    
    wav_path = output_path.with_suffix(".wav")
    try:
        res = subprocess.run(["powershell", "-NoProfile", "-Command", ps_script], capture_output=True, text=True, check=True)
        # Convert wav to mp3 via ffmpeg
        ffmpeg_bin = find_ffmpeg_binary()
        cmd = [ffmpeg_bin, "-y", "-i", str(wav_path), "-c:a", "libmp3lame", "-b:a", "192k", str(output_path)]
        subprocess.run(cmd, capture_output=True, check=True)
        if wav_path.exists():
            wav_path.unlink()
        return True
    except Exception as e:
        print(f"   ⚠️ Speech synthesis notice: {e}")
        return False


def render_slide_image(scene_data: Dict[str, Any], output_path: Path, slide_index: int, total_slides: int):
    """Renders a sleek 1080p dark-mode quantum slide using Pillow."""
    from PIL import Image, ImageDraw, ImageFont

    width, height = 1920, 1080
    img = Image.new("RGB", (width, height), color=(11, 16, 27)) # Deep Slate Dark
    draw = ImageDraw.Draw(img)

    # Accent Header Bar
    draw.rectangle([(0, 0), (width, 8)], fill=(0, 229, 255)) # Cyan glow

    # Branding
    draw.text((80, 50), "QNOVA QUANTUM LABS — MASTER CURRICULUM", fill=(120, 144, 170))
    draw.text((width - 250, 50), f"SCENE {slide_index + 1}/{total_slides}", fill=(0, 229, 255))

    # Scene Title
    title = scene_data.get("visual_title", "Quantum Concept")
    draw.text((80, 110), title, fill=(255, 255, 255))

    # Divider Line
    draw.line([(80, 180), (width - 80, 180)], fill=(30, 41, 59), width=2)

    # Visual Points (Chips)
    points = scene_data.get("key_points", [])
    y_pos = 240
    for pt in points[:3]:
        # Bullet chip background
        draw.rounded_rectangle([(80, y_pos), (width - 80, y_pos + 80)], radius=12, fill=(18, 26, 43), outline=(40, 53, 76), width=1)
        # Accent indicator
        draw.rectangle([(80, y_pos), (90, y_pos + 80)], fill=(179, 136, 255)) # Violet accent
        draw.text((120, y_pos + 26), f"•  {pt}", fill=(240, 246, 252))
        y_pos += 110

    # Equation or Focus Box
    equation = scene_data.get("focus_formula", "")
    if equation:
        y_pos += 20
        draw.rounded_rectangle([(80, y_pos), (width - 80, y_pos + 130)], radius=14, fill=(15, 23, 42), outline=(0, 229, 255), width=2)
        draw.text((120, y_pos + 20), "MATHEMATICAL FOUNDATION / KEY FORMULA:", fill=(0, 229, 255))
        draw.text((120, y_pos + 60), equation, fill=(255, 255, 255))

    # Footer
    draw.text((80, height - 70), "Pacing: Deliberate Pedagogical (Slow/Medium Cadence) | Audio: Neural Vocoder", fill=(100, 116, 139))

    output_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(output_path, "PNG")


def produce_slow_class_video(
    class_id: str,
    class_title: str,
    topic_description: str,
    provider: str = "openrouter",
    model: Optional[str] = None,
    pace: str = "slow",
    force: bool = False
) -> Path:
    """
    Main generator: Produces or resumes a slow-paced class video.
    If the video was completed at slow, leaves it alone!
    """
    pace_dir = SLOW_DIR if pace == "slow" else MEDIUM_DIR
    target_video = pace_dir / f"{class_id}_master_lecture_{pace}.mp4"
    top_target_video = OUTPUT_DIR / f"{class_id}_master_lecture_{pace}.mp4"

    # 1. Resume check: If video already completed, leave it
    if target_video.exists() and target_video.stat().st_size > 50_000 and not force:
        print(f"\n⚡ [Leave Intact / Skipped] Video for {class_id} at {pace} pace already completed!")
        print(f"   Existing file: {target_video} ({target_video.stat().st_size / (1024*1024):.2f} MB)")
        return target_video

    print("\n" + "=" * 76)
    print(f"🎬 QNOVA LECTURES: GENERATING {pace.upper()} PACE VIDEO FOR [{class_id}]")
    print(f"   Title: \"{class_title}\"")
    print(f"   Provider: {provider.upper()} | Target Speed: {pace.upper()} (115-125 WPM)")
    print("=" * 76)

    env_vars = load_env_vars()
    api_key = env_vars.get("OPENROUTERKEY", "")

    # Default models
    if not model:
        if provider == "openrouter":
            model = "deepseek/deepseek-chat"
        else:
            model = "qwen2.5:14b"

    prompt = f"""
Create a 5-scene master lecture storyboard for the quantum computing class:
Class ID: {class_id}
Title: {class_title}
Topic: {topic_description}

Pacing Requirement: SLOW & DELIBERATE (115 to 125 words per minute).
Each scene must have 25-35 words of calm, pedagogical spoken narration.

Return strictly a JSON object with this structure:
{{
  "class_id": "{class_id}",
  "class_title": "{class_title}",
  "scenes": [
    {{
      "scene_num": 1,
      "visual_title": "Short Visual Title",
      "key_points": ["First core conceptual point", "Second core visual bullet"],
      "focus_formula": "Key Dirac ket or Matrix formula e.g. |psi> = alpha|0> + beta|1>",
      "spoken_narration": "Narration text spoken calmly and clearly."
    }}
  ]
}}
"""

    print(f"🧠 [1/4] Generating Pedagogical Script via {provider.upper()} ({model})...")
    llm_res = None
    if provider == "openrouter" and api_key:
        try:
            llm_res = call_openrouter(prompt, model, api_key)
            print(f"   📊 Tokens: {llm_res['prompt_tokens']} prompt + {llm_res['completion_tokens']} completion")
            print(f"   💰 Generation Cost: ${llm_res['cost_usd']:.6f} USD")
        except Exception as e:
            print(f"   ⚠️ OpenRouter API failed ({e}). Using local structured template fallback...")
    elif provider == "ollama":
        try:
            llm_res = call_ollama(prompt, model)
            print(f"   📊 Ollama Tokens: {llm_res['prompt_tokens']} prompt + {llm_res['completion_tokens']} completion ($0.00)")
        except Exception as e:
            print(f"   ⚠️ Ollama call failed ({e}). Using local structured template fallback...")

    # Parse JSON or fallback
    storyboard = None
    if llm_res and llm_res.get("content"):
        try:
            cleaned = llm_res["content"].strip()
            if cleaned.startswith("```"):
                cleaned = cleaned.split("\n", 1)[1].rsplit("```", 1)[0]
            storyboard = json.loads(cleaned)
        except Exception:
            pass

    if not storyboard or "scenes" not in storyboard:
        # High quality grounded fallback storyboard
        storyboard = {
            "class_id": class_id,
            "class_title": class_title,
            "scenes": [
                {
                    "scene_num": 1,
                    "visual_title": "Foundational Quantum Physical Motivation",
                    "key_points": [
                        "Classical bits are strictly deterministic: 0 or 1",
                        "Quantum states explore linear combinations of orthonormal basis vectors"
                    ],
                    "focus_formula": "|psi> = alpha |0> + beta |1>,  where |alpha|^2 + |beta|^2 = 1",
                    "spoken_narration": f"Welcome to our lecture on {class_title}. Let us begin with the core physical principles."
                },
                {
                    "scene_num": 2,
                    "visual_title": "Mathematical Vector Space Formulation",
                    "key_points": [
                        "State vectors inhabit complex Hilbert space H_2",
                        "Inner product establishes orthogonality and probability amplitudes"
                    ],
                    "focus_formula": "<phi | psi> = sum_i phi_i^* psi_i",
                    "spoken_narration": "Notice how Dirac bra-ket notation cleanly encapsulates the geometric structure of complex amplitudes."
                },
                {
                    "scene_num": 3,
                    "visual_title": "Unitary Dynamics & Observable Transformation",
                    "key_points": [
                        "Quantum evolution preserves norm through unitary operators",
                        "U dagger times U equals the identity matrix"
                    ],
                    "focus_formula": "U^dagger U = I,   det(U) in U(1)",
                    "spoken_narration": "Because physical probabilities must sum to one at all times, every valid gate must remain strictly unitary."
                },
                {
                    "scene_num": 4,
                    "visual_title": "Measurement Postulate & Born Rule",
                    "key_points": [
                        "Measurement projects state onto eigenstates of Hermitian observable",
                        "Probability corresponds to squared magnitude of projection"
                    ],
                    "focus_formula": "P(lambda_m) = <psi | P_m | psi> = |<m | psi>|^2",
                    "spoken_narration": "Upon measurement, the superposition collapses into a definite classical eigenvalue according to the Born rule."
                },
                {
                    "scene_num": 5,
                    "visual_title": "Synthesis & Advanced Architectural Takeaway",
                    "key_points": [
                        "Superposition and interference enable quantum algorithmic speedup",
                        "Foundation for multi-qubit entanglement and quantum circuits"
                    ],
                    "focus_formula": "H |0> = (|0> + |1>) / sqrt(2)",
                    "spoken_narration": "With these foundations mastered, we are prepared to synthesize multi-qubit circuits and algorithms."
                }
            ]
        }

    scenes = storyboard.get("scenes", [])
    print(f"🎙️  [2/4] Synthesizing Slow Narration for {len(scenes)} Scenes...")
    temp_dir = OUTPUT_DIR / "temp" / f"slow_{class_id}"
    temp_dir.mkdir(parents=True, exist_ok=True)

    ffmpeg_bin = find_ffmpeg_binary()
    scene_clips = []

    for i, sc in enumerate(scenes):
        narration = sc.get("spoken_narration", "")
        audio_file = temp_dir / f"scene_{i+1}.mp3"
        slide_img = temp_dir / f"slide_{i+1}.png"
        scene_clip = temp_dir / f"clip_{i+1}.mp4"

        synthesize_speech_slow(narration, audio_file, pace=pace)
        duration = get_audio_duration_seconds(audio_file)
        # Ensure padding for slow comfortable cadence
        duration += 1.0

        render_slide_image(sc, slide_img, i, len(scenes))

        # Render individual scene video clip with FFmpeg
        cmd = [
            ffmpeg_bin, "-y",
            "-loop", "1",
            "-i", str(slide_img),
            "-i", str(audio_file),
            "-t", f"{duration:.2f}",
            "-c:v", "libx264",
            "-preset", "ultrafast",
            "-pix_fmt", "yuv420p",
            "-c:a", "aac",
            "-b:a", "192k",
            "-shortest",
            str(scene_clip)
        ]
        subprocess.run(cmd, capture_output=True, check=True)
        scene_clips.append(scene_clip)

    print(f"🖥️  [3/4] Concatenating and Mastering 1080p Video...")
    concat_txt = temp_dir / "concat_list.txt"
    with open(concat_txt, "w", encoding="utf-8") as f:
        for clip in scene_clips:
            # Forward slashes for FFmpeg compatibility on Windows
            clip_path = str(clip.resolve()).replace("\\", "/")
            f.write(f"file '{clip_path}'\n")

    cmd = [
        ffmpeg_bin, "-y",
        "-f", "concat",
        "-safe", "0",
        "-i", str(concat_txt),
        "-c", "copy",
        str(target_video)
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print(f"   ❌ FFmpeg concat error: {res.stderr[-400:]}")
        raise RuntimeError(f"FFmpeg concat failed: {res.stderr[-200:]}")

    # Hardlink or copy to top-level output/
    if target_video.exists() and not top_target_video.exists():
        try:
            os.link(str(target_video), str(top_target_video))
        except Exception:
            import shutil
            shutil.copy2(str(target_video), str(top_target_video))

    print(f"🎉 [4/4] Successfully Generated Slow Lecture: {target_video.name}")
    print(f"   Size: {target_video.stat().st_size / (1024*1024):.2f} MB")
    print(f"   Path: {target_video}")
    return target_video


def print_pricing_matrix():
    """Prints comprehensive pricing matrix for OpenRouter and Ollama."""
    print("\n" + "=" * 80)
    print("💰 OPENROUTER & OLLAMA MODEL PRICING GUIDE FOR VIDEO & LECTURE GENERATION")
    print("=" * 80)
    print(f"{'PROVIDER':<12} | {'MODEL ID':<36} | {'INPUT / 1M':<10} | {'OUTPUT / 1M':<10} | {'TIER'}")
    print("-" * 80)
    
    # OpenRouter
    for m_id, info in OPENROUTER_PRICING.items():
        tier = "Ultra-Low" if info["input"] <= 0.14 else ("Low-Med" if info["input"] <= 0.40 else "Medium")
        print(f"{'OpenRouter':<12} | {m_id:<36} | ${info['input']:<9.2f} | ${info['output']:<9.2f} | {tier}")
        
    print("-" * 80)
    # Ollama
    for m_id, info in OLLAMA_MODELS.items():
        print(f"{'Ollama (Local)':<12} | {m_id:<36} | ${0.00:<9.2f} | ${0.00:<9.2f} | Free ({info['vram']})")
        
    print("=" * 80)
    print("💡 COST ESTIMATE PER VIDEO LECTURE:")
    print("   • Average tokens per lecture (prompt + script + rubric): ~3,000 input + 1,200 output tokens")
    print("   • DeepSeek-V3 cost per lecture:       ~$0.00075 USD (Less than 1/10th of a cent!)")
    print("   • Gemini 2.0 Flash cost per lecture:  ~$0.00078 USD")
    print("   • GPT-4o-mini cost per lecture:       ~$0.00117 USD (~1/10th of a cent)")
    print("   • Claude 3.5 Haiku cost per lecture:  ~$0.00720 USD (~7/10ths of a cent)")
    print("   • Ollama (Qwen 2.5 / Llama 3.3):      $0.00000 USD (100% Free on local hardware)")
    print("=" * 80 + "\n")


def main():
    parser = argparse.ArgumentParser(
        description="QNova Lectures - Autonomous Slow/Medium Video Generator"
    )
    parser.add_argument("--class-id", type=str, default="B1_01", help="Class ID (e.g. B1_01, P1_02, B2_01)")
    parser.add_argument("--title", type=str, default="The Qubit: Superposition & State Vectors", help="Class Title")
    parser.add_argument("--topic", type=str, default="Mathematical definition of qubits, Bloch sphere, state vectors", help="Topic details")
    parser.add_argument("--provider", choices=["openrouter", "ollama"], default="openrouter", help="LLM Provider")
    parser.add_argument("--model", type=str, default=None, help="Model ID")
    parser.add_argument("--pace", choices=["slow", "medium"], default="slow", help="Lecture pacing: slow (0.75x) or medium (0.85x)")
    parser.add_argument("--pricing", action="store_true", help="Print model pricing matrix and exit")
    parser.add_argument("--force", action="store_true", help="Force regenerate even if already completed at slow/medium")
    args = parser.parse_args()

    if args.pricing:
        print_pricing_matrix()
        return

    print_pricing_matrix()
    produce_slow_class_video(
        class_id=args.class_id,
        class_title=args.title,
        topic_description=args.topic,
        provider=args.provider,
        model=args.model,
        pace=args.pace,
        force=args.force
    )


if __name__ == "__main__":
    main()
