"""
Prepare Intro & Outro audio clips for Kling AI Lip-Sync (klingai.com) and composite
any external lip-synced avatar video (Kling AI or LiveKit) into the MasterClass MP4.

Usage:
  1. Export Intro & Outro audio for Kling AI:
     python scripts/kling_avatar.py split B1_01
     -> creates output/avatar_work/B1_01_kling_intro.mp3 & B1_01_kling_outro.mp3

  2. Composite Kling AI lip-synced MP4s back into the MasterClass video:
     Place downloaded files at:
       output/avatar_work/B1_01_kling_intro.mp4
       output/avatar_work/B1_01_kling_outro.mp4
     (or a single full-length output/avatar_work/B1_01_kling_full.mp4)
     Then run:
     python scripts/kling_avatar.py composite B1_01
"""
import glob
import json
import os
import subprocess
import sys


def find_ffmpeg():
    matches = glob.glob('node_modules/@ffmpeg-installer/**/ffmpeg.exe', recursive=True)
    if not matches:
        raise FileNotFoundError('ffmpeg.exe not found in node_modules/@ffmpeg-installer')
    return matches[0]


def get_intro_outro_times(class_id: str):
    cues_path = os.path.join('tools', 'voice', 'woman', f'{class_id}_woman.cues.json')
    with open(cues_path, 'r', encoding='utf-8') as f:
        cues = json.load(f)
    max_sc = max(c['scene'] for c in cues)
    intro_end = max(c['end'] for c in cues if c['scene'] == 0)
    outro_start = min(c['start'] for c in cues if c['scene'] == max_sc)
    total_end = max(c['end'] for c in cues) + 2.0
    return intro_end, outro_start, total_end


def split_audio(class_id: str):
    ff = find_ffmpeg()
    wav = os.path.join('tools', 'voice', 'woman', f'{class_id}_woman.wav')
    if not os.path.exists(wav):
        raise FileNotFoundError(f'Missing {wav}')
    intro_end, outro_start, total_end = get_intro_outro_times(class_id)
    out_dir = os.path.join('output', 'avatar_work')
    os.makedirs(out_dir, exist_ok=True)

    intro_mp3 = os.path.join(out_dir, f'{class_id}_kling_intro.mp3')
    outro_mp3 = os.path.join(out_dir, f'{class_id}_kling_outro.mp3')
    intro_wav = os.path.join(out_dir, f'{class_id}_kling_intro.wav')
    outro_wav = os.path.join(out_dir, f'{class_id}_kling_outro.wav')

    subprocess.run([ff, '-y', '-v', 'error', '-ss', '0', '-t', f'{intro_end:.3f}', '-i', wav, '-ar', '44100', '-ac', '2', '-b:a', '192k', intro_mp3], check=True)
    subprocess.run([ff, '-y', '-v', 'error', '-ss', f'{outro_start:.3f}', '-t', f'{(total_end - outro_start):.3f}', '-i', wav, '-ar', '44100', '-ac', '2', '-b:a', '192k', outro_mp3], check=True)
    subprocess.run([ff, '-y', '-v', 'error', '-ss', '0', '-t', f'{intro_end:.3f}', '-i', wav, '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16le', intro_wav], check=True)
    subprocess.run([ff, '-y', '-v', 'error', '-ss', f'{outro_start:.3f}', '-t', f'{(total_end - outro_start):.3f}', '-i', wav, '-ar', '44100', '-ac', '2', '-c:a', 'pcm_s16le', outro_wav], check=True)
    print(f'Created Kling AI audio clips (44.1 kHz stereo) for {class_id}:')
    print(f'  Intro (0.00s -> {intro_end:.2f}s): {intro_mp3} / {intro_wav}')
    print(f'  Outro ({outro_start:.2f}s -> {total_end:.2f}s): {outro_mp3} / {outro_wav}')


def composite_kling(class_id: str):
    ff = find_ffmpeg()
    base_mp4 = os.path.join('output', f'{class_id}_masterclass.mp4')
    if not os.path.exists(base_mp4):
        raise FileNotFoundError(f'Missing {base_mp4}')

    intro_end, outro_start, _ = get_intro_outro_times(class_id)
    out_dir = os.path.join('output', 'avatar_work')
    full_vid = os.path.join(out_dir, f'{class_id}_kling_full.mp4')
    intro_vid = os.path.join(out_dir, f'{class_id}_kling_intro.mp4')
    outro_vid = os.path.join(out_dir, f'{class_id}_kling_outro.mp4')
    out_mp4 = os.path.join('output', f'{class_id}_masterclass_kling.mp4')

    if os.path.exists(full_vid):
        filter_complex = (
            "[1:v]setpts=PTS-STARTPTS,split=2[vfull_in][vcirc_in];"
            "[vfull_in]scale=1824:920:force_original_aspect_ratio=increase,crop=1824:920,format=yuva420p[ava_full];"
            "[vcirc_in]scale=420:420:force_original_aspect_ratio=increase,crop=420:420,format=yuva420p,"
            "geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(lte(hypot(X-210,Y-210),206),255,0)'[ava_circle];"
            f"[0:v][ava_circle]overlay=x=94:y=148:enable='between(t,{intro_end:.3f},{outro_start:.3f})':shortest=1[with_circle];"
            f"[with_circle][ava_full]overlay=x=48:y=112:enable='lt(t,{intro_end:.3f})+gte(t,{outro_start:.3f})':shortest=1[vout]"
        )
        cmd = [ff, '-y', '-i', base_mp4, '-i', full_vid, '-filter_complex', filter_complex, '-map', '[vout]', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', out_mp4]
    elif os.path.exists(intro_vid) or os.path.exists(outro_vid):
        if os.path.exists(intro_vid) and os.path.exists(outro_vid):
            filter_complex = (
                "[1:v]setpts=PTS-STARTPTS,scale=1824:920:force_original_aspect_ratio=increase,crop=1824:920,format=yuva420p[v_intro];"
                f"[2:v]setpts=PTS-STARTPTS+{outro_start:.3f}/TB,scale=1824:920:force_original_aspect_ratio=increase,crop=1824:920,format=yuva420p[v_outro];"
                f"[0:v][v_intro]overlay=x=48:y=112:enable='lt(t,{intro_end:.3f})':eof_action=pass[with_intro];"
                f"[with_intro][v_outro]overlay=x=48:y=112:enable='gte(t,{outro_start:.3f})':eof_action=pass[vout]"
            )
            cmd = [ff, '-y', '-i', base_mp4, '-i', intro_vid, '-i', outro_vid, '-filter_complex', filter_complex, '-map', '[vout]', '-map', '0:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'copy', out_mp4]
        elif os.path.exists(intro_vid):
            filter_complex = (
                "[1:v]setpts=PTS-STARTPTS,scale=1824:920:force_original_aspect_ratio=increase,crop=1824:920,format=yuva420p[v_intro];"
                f"[0:v][v_intro]overlay=x=48:y=112:enable='lt(t,{intro_end:.3f})':eof_action=pass[vout]"
            )
            cmd = [ff, '-y', '-i', base_mp4, '-i', intro_vid, '-filter_complex', filter_complex, '-map', '[vout]', '-map', '0:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'copy', out_mp4]
        else:
            filter_complex = (
                f"[1:v]setpts=PTS-STARTPTS+{outro_start:.3f}/TB,scale=1824:920:force_original_aspect_ratio=increase,crop=1824:920,format=yuva420p[v_outro];"
                f"[0:v][v_outro]overlay=x=48:y=112:enable='gte(t,{outro_start:.3f})':eof_action=pass[vout]"
            )
            cmd = [ff, '-y', '-i', base_mp4, '-i', outro_vid, '-filter_complex', filter_complex, '-map', '[vout]', '-map', '0:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'copy', out_mp4]
    else:
        print(f'No Kling AI video files found in {out_dir} for {class_id}.')
        print('Download your Kling AI video(s) and save them as:')
        print(f'  - {intro_vid}  (and/or {outro_vid})')
        print(f'  - OR {full_vid}')
        print(f'\nNote: Your LiveKit Maya (ava7) sample video is already rendered at:')
        print(f'  output/masterclass_review/{class_id}_ava7_masterclass_sample.mp4')
        return

    print('Running FFmpeg composite...')
    subprocess.run(cmd, check=True)
    print(f'Saved composited Kling AI MasterClass: {out_mp4}')


if __name__ == '__main__':
    if len(sys.argv) < 3:
        print('Usage: python scripts/kling_avatar.py <split|composite> <CLASS_ID>')
        sys.exit(1)
    action, cid = sys.argv[1], sys.argv[2]
    if action == 'split':
        split_audio(cid)
    elif action == 'composite':
        composite_kling(cid)
    else:
        print(f'Unknown action: {action}')
        sys.exit(1)
