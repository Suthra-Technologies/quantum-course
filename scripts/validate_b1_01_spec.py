"""Automated validation of B1_01 against the 480 s production spec.
Reads the authored scripts, the episode record and the rendered master; writes nothing but a JSON/markdown report.
Usage: python scripts/validate_b1_01_spec.py <report_out_dir>
"""
import json, os, re, subprocess, sys

ROOT = r'd:\qnova genai'
FF = os.path.join(ROOT, 'node_modules', '@ffmpeg-installer', 'win32-x64', 'ffmpeg.exe')
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
CID = 'B1_01'
res = []  # (id, requirement, measured, pass)


def add(i, req, measured, ok):
    res.append({'id': i, 'requirement': req, 'measured': measured, 'status': 'PASS' if ok else 'FAIL'})


def ff(args):
    return subprocess.run([FF, '-hide_banner', '-nostats'] + args, capture_output=True, text=True, encoding='utf8', errors='replace').stderr


segs = []
for n in range(1, 11):
    segs.append(json.load(open(f'{ROOT}/course_content/B1/{CID}/seg_{n:02d}.json', encoding='utf8')))
ep = json.load(open(f'{ROOT}/lectures_workspace/episodes/{CID}_episode.json', encoding='utf8'))
master = f'{ROOT}/output/{CID}_master_lecture.mp4'

# --- word counts (script text that was voiced; one method: whitespace-separated tokens)
words = [sum(len(s['narration'].split()) for s in d['scenes']) for d in segs]
for i, w in enumerate(words, 1):
    add(f'W{i:02d}', 'segment 85-105 words, never above 110', f'{w} words', 85 <= w <= 105)
add('W-total', 'class total <= 1000 words', f'{sum(words)} words', sum(words) <= 1000)
add('S-seg', '10 segments', f'{len(segs)}', len(segs) == 10)
nsc = sum(len(d['scenes']) for d in segs)
add('S-scn', '30 scenes (source)', f'{nsc}', nsc == 30)
add('S-scn-r', '30 scenes (episode record)', f'{len(ep["scenes"])}', len(ep['scenes']) == 30)

# --- duration
info = ff(['-i', master])
m = re.search(r'Duration: (\d+):(\d+):([\d.]+)', info)
dur = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
add('D-total', 'duration 480 s (container, to 0.05 s)', f'{dur:.2f} s', abs(dur - 480) <= 0.05)
add('D-ep', 'episode duration 480 s', f'{ep["durationSeconds"]:.3f} s', abs(ep['durationSeconds'] - 480) <= 0.05)
vf = re.search(r'Video: .*?, (\d+x\d+).*?, (\d+) fps', info)
add('D-fmt', '1920x1080, 30 fps', vf.group(1) + ' ' + vf.group(2) + ' fps' if vf else 'n/a', bool(vf) and vf.group(1) == '1920x1080' and vf.group(2) == '30')
aud = re.search(r'Audio: aac.*?(\d+) Hz, (\w+)', info)
add('A-fmt', '48 kHz stereo AAC', aud.group(0) if aud else 'n/a', bool(aud) and aud.group(1) == '48000' and aud.group(2) == 'stereo')
ld = ff(['-i', master, '-af', 'ebur128=peak=true', '-f', 'null', '-'])
li = re.findall(r'I:\s+(-?[\d.]+) LUFS', ld)
tp = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', ld)
add('A-lufs', 'integrated loudness near -16 LUFS (+-1.5)', f'{li[-1]} LUFS, peak {tp[-1]} dBFS', bool(li) and abs(float(li[-1]) + 16) <= 1.5 and float(tp[-1]) <= -1.0)

# --- scene timing sheet
t = 0.0
sheet = []
for s in ep['scenes']:
    cues = s.get('cues') or []
    sheet.append({'id': s['id'], 'type': s['type'], 'start': round(t, 2), 'end': round(t + s['durationInSeconds'], 2), 'dur': round(s['durationInSeconds'], 2),
                  'narration_end': round(t + cues[-1]['end'], 2) if cues else None, 'hold': s.get('holdSeconds'), 'holdStart': s.get('holdStartSeconds')})
    t += s['durationInSeconds']
by = {x['id']: x for x in sheet}
title, outro = sheet[0], sheet[-1]
tn = title['narration_end'] - title['start']
on = outro['narration_end'] - outro['start']
add('T-title', 'title narration <= 10 s', f'{tn:.2f} s', tn <= 10)
add('T-outro', 'outro narration <= 10 s', f'{on:.2f} s', on <= 10)

# --- pause_check
for d in segs:
    for i, s in enumerate(d['scenes']):
        if s['type'] in ('pause_check', 'pause_question'):
            sid = f"{d['segmentId']}_s{i + 1}"
            e = by[sid]
            add(f'P-{sid}', 'template pause_check, 4.0 s hold', f"type={s['type']}, hold={e['hold']}", s['type'] == 'pause_check' and e['hold'] == 4)
# the hold must be silent in the mix voice track; check the voiceover file
vo = ff(['-i', f'{ROOT}/assets/{CID}_voiceover.mp3', '-af', 'silencedetect=n=-50dB:d=3.5', '-f', 'null', '-'])
sil = [(float(a), float(b)) for a, b in re.findall(r'silence_start: ([\d.]+)[\s\S]*?silence_duration: ([\d.]+)', vo)]
for e in sheet:
    if e['hold']:
        a, b = e['start'] + e['holdStart'], e['start'] + e['holdStart'] + e['hold']
        ok = any(s0 <= a + 0.6 and s0 + d0 >= b - 0.3 for s0, d0 in sil)
        add(f"P-silence-{e['id']}", 'voice silent for the whole 4 s countdown', f'{a:.1f}-{b:.1f} s ' + ('silent' if ok else 'speech or gap too short'), ok)

# --- dwell: freezes in the master
fz = ff(['-i', master, '-vf', 'freezedetect=n=0.003:d=6', '-an', '-f', 'null', '-'])
starts = [float(x) for x in re.findall(r'freeze_start: ([\d.]+)', fz)]
durs = [float(x) for x in re.findall(r'freeze_duration: ([\d.]+)', fz)]
worst = []
for a, d in zip(starts, durs):
    # does narration continue during the freeze? (any cue overlapping)
    talk = 0.0
    for e in ep['scenes']:
        pass
    worst.append((a, d))
over = [(a, d) for a, d in worst if d > 12.0]
add('V-dwell', 'no static visual > 12 s', 'longest static span ' + (f'{max(d for _, d in worst):.1f} s' if worst else 'none >= 6 s') + (f'; violations: {over}' if over else ''), not over)

# --- content / density
def alltext(d): return json.dumps(d, ensure_ascii=False)
full = ' '.join(alltext(d) for d in segs)
for key, pat in [('z = a + bi', r'z = a \+ bi'), ('i² = −1', r'i² = −1'), ('z = r · e^(iθ)', r'z = r · e\^\(iθ\)'), ('tan θ = b/a', r'tan θ = b/a'),
                 ('atan2', r'atan2'), ('quadrant', r'quadrant'), ('1/√2 + i/√2', r'1/√2 \+ i/√2'), ('1e^(i0°) + 1e^(i180°) = 0', r'1e\^\(i0°\) \+ 1e\^\(i180°\) = 0'),
                 ('opposite directions', r'opposite directions'), ('sizes must match', r'sizes must match')]:
    add(f'M-{key}', f'content contains "{key}"', 'present' if re.search(pat, full) else 'absent', bool(re.search(pat, full)))
for d in segs:
    for i, s in enumerate(d['scenes']):
        if 'steps' in s:
            add(f"E-{d['segmentId']}_s{i + 1}", 'at most 4 vertical equation steps', f"{len(s['steps'])}", len(s['steps']) <= 4)

json.dump({'results': res, 'sheet': sheet, 'words': words, 'freeze': worst}, open(os.path.join(OUT, 'validation.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
bad = [r for r in res if r['status'] == 'FAIL']
for r in res:
    print(f"{r['status']:4}  {r['id']:<22} {r['requirement']:<48} {r['measured']}")
print(f'\n{len(res) - len(bad)} passed, {len(bad)} failed')
sys.exit(1 if bad else 0)
