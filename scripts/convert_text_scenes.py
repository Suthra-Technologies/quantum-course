"""Converts text-list scenes (steps / slide) of every Beginner class except B1_01 into the animated
equation-build, pause-question and recap scenes. Visual type only: heading, subheading, lines, sources,
beat and narration are kept exactly as authored."""
import json, glob, os, re, shutil, collections

os.chdir(r'd:\qnova genai')
bak = r'C:\Users\ASUSF1~1\AppData\Local\Temp\claude\7dfe0fc39a08ad5c\193283fd-4613-4617-8b82-7c5b15a8edc7\scratchpad\course_content_before_convert'
if not os.path.exists(bak):
    shutil.copytree('course_content', bak)


def sentences(t):
    return [x for x in re.split(r'(?<=[.!?])\s+', t.strip()) if x]


stats = collections.Counter()
for f in sorted(glob.glob('course_content/B*/B*_*/seg_*.json')):
    if '/B1_01/' in f.replace('\\', '/'):
        continue
    d = json.load(open(f, encoding='utf8'))
    changed = False
    for s in d['scenes']:
        m = max(1, len(sentences(s.get('narration', ''))))
        t = s['type']
        if t == 'steps' and s.get('steps'):
            n = len(s['steps'])
            if s.get('beat') == 'check' and s.get('subheading'):
                s['type'] = 'pause_question'
                # stage 0 = the question (sentence 0); line i follows sentence 1 + floor(i*(m-1)/n)
                s['stageCues'] = [0] + [min(m - 1, 1 + (i * max(1, m - 1)) // n) for i in range(n)]
                stats['steps->pause_question'] += 1
            else:
                s['type'] = 'equation_build'
                s['stageCues'] = [min(m - 1, (i * m) // n) for i in range(n)]
                stats['steps->equation_build'] += 1
            changed = True
        elif t == 'slide' and s.get('points') and not s.get('metricNumber'):
            pts = s.pop('points')
            n = len(pts)
            s['type'] = 'equation_build'
            s['variant'] = 'recap'
            s['steps'] = pts
            s['stageCues'] = [min(m - 1, (i * m) // n) for i in range(n)]
            stats['slide->recap'] += 1
            changed = True
    if changed:
        json.dump(d, open(f, 'w', encoding='utf8'), ensure_ascii=False, indent=2)
print(dict(stats))
