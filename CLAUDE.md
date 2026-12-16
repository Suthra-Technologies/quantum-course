# Quantum Course — guide for AI assistants

Autonomous pipeline that turns the knowledge base in `qnova lectures/knowledge base/` (PPTX + PDFs) into
~10-minute quantum-computing video lectures: 34 modules, 101 classes. The Beginner level (B1-B12, 38 classes) starts from
scratch: the former Prerequisite modules P1-P4 are folded in where first needed (`course_content/PROGRESSION.md`).

**Start every session by reading `PROGRESS.md`** (auto-generated: what is published, in flight, held for review, next up).
Rebuild it with `npm run lectures:progress`. Never edit it by hand.

## Commands (PowerShell, from the project root)

```powershell
$env:JUDGE_CONCURRENCY = "1"                         # judges one at a time (free-tier rate limits)
npm run lectures:master -- --daemon --workers=1      # full autonomous run; resumes from the last saved step
npx tsx src/lectures-cli.ts --module=B1 --class=3 --force --no-render   # one class, script only
npm run lectures:worker -- --workers=1               # render queued jobs only
npm run lectures:progress | npm run lectures:library | npm run lectures:queue
npx tsx src/lectures-cli.ts --build-course --rebuild-course   # re-extract the knowledge base
npx tsc --noEmit                                     # typecheck (3 known errors: Root.tsx, audioTool.ts)
node scripts/export_lms.mjs B                        # published videos → output/LMS/<level>/<module>/ + manifest.csv
node scripts/check_progression.mjs [B1_02 ...]       # no class may use a concept before the class that teaches it
```

Safe to Ctrl+C at any point: plans, accepted segments, voice clips and renders are reused; a dead worker's
job is reclaimed on the next start. Do not run two master processes at once.

## Authored content (preferred over free-tier LLM writing)

`course_content/<module>/<class>/plan.json` + `seg_NN.json` are hand-written scripts (format: `course_content/README.md`).
Loader `src/agentic/authored.ts` (`provenance: 'authored'`). `--validate-authored` runs the SchemaValidator offline;
`--enqueue-authored` assembles `visual_concentration.json` and queues the render (hard gate only, no LLM judges).
In a normal run, `LectureProducer` uses the authored plan and segments, reviews them once and never rewrites them with the writer model.
Changing an authored file invalidates the class's saved acceptance (`authoredHash` in `state.json`).

## Notepad lectures in the presenter's (CEO's) voice ($0, local)

User's decision 2026-11-18: lectures can be re-made as a handwritten notepad (`NotepadLesson` composition,
`src/remotion/compositions/Notepad.tsx`) spoken in the CEO's cloned voice. The CEO consented to the voice cloning.
1. Voice sample: `tools/voice/extract_main_speaker.py <wav> tools/voice/ceo` keeps only the main speaker of
   `Videos/Screen Recordings/ceo_sir.mp4` → `reference.wav` (minor voices dropped; `pieces.csv` lists them).
2. `npx tsx scripts/ceo_voice_prep.ts B1_01` → sentence list (thinking pauses kept), then
   `tools/voice/speak.py tools/voice/ceo/reference.wav <out.wav> <sentences.json> [...]` (Chatterbox, GPU, ~real time)
   → `tools/voice/ceo/<class>_ceo.wav` + `.cues.json`. Python: run the uv-managed 3.11 interpreter directly with
   `PYTHONPATH=tools/voice/site` and `HF_HOME=tools/voice/hf` (Windows app control blocks venv launchers).
3. `npx tsx scripts/render_notepad.ts B1_01` → `output/B1_01_notepad_ceo.mp4`. Notes come from the episode's own scene
   data (`scripts/notepad/sceneNotes.ts`, one page per scene, nothing invented). Check layouts first with
   `STILLS=all` (end of every page → `output/notepad_review/<class>/`); `NOTEPAD_VOICE=episode` uses the old voice/timing.
4. Woman presenter (user's decision 2026-11-19, B1_01/B1_02): `npx tsx scripts/edge_voice.ts B1_01` (free Edge voice
   en-US-JennyNeural at the course pace → `tools/voice/woman/`), then `NOTEPAD_PRESENTER=woman npx tsx scripts/render_notepad.ts B1_01`
   → `output/B1_01_notepad_woman.mp4`: no captions (page uses the band), translucent watermark logo top right
   (`assets/brand/watermark.png` → `src/remotion/brand/watermark.ts`), portrait `assets/brand/presenter_woman.jpg` = a
   woman who does not exist, generated locally with SDXL base 1.0 (`tools/imagegen/presenter_face.py`, Open RAIL++-M,
   commercial use allowed; candidates in `assets/brand/woman_candidates/`). The "CEO" badge only shows under the CEO's photo.

5. Whole Beginner level (user's decision 2026-11-20, "option A": hand-written scripts, **no LLM, $0**):
   `npx tsx scripts/beginner_notepad.ts build` assembles every B class from `course_content/` with the offline
   SchemaValidator gate (`LectureProducer.validateAuthored`) → `lectures_workspace/notepad/<class>_scenes.json` and the
   sentence list (4.6 s thinking pause after each knowledge-check question); `... run [classIds]` voices (free Edge
   voice) and renders `output/<class>_notepad_woman.mp4` (also copied to `<class>_master_lecture.mp4`), resumable;
   log in `logs/<time>_beginner_notepad/`. Layout stills before voicing: `NOTEPAD_VOICE=estimate STILLS=all`.
   No video heading may say Foundations / Basics / Prerequisites (B1 = "The Mathematics of Quantum States",
   B3 = "Quantum Physics for Computing").

## Talking presenter (user's decision 2026-11-23)

- **Recorded into the video ($0, MIT):** the open-source 3D presenter `@interviewflowai/talking-avatar` (Rocketbox avatars,
  MIT, no watermark) in `tools/avatar3d/`. `node tools/avatar3d/record.mjs <narration.wav> <out.webm> [female|male]`
  records her speaking the lesson in headless Edge (muted, local only; `<out>.json` = speech offset), then
  `node tools/avatar3d/compose.mjs output/<class>_masterclass.mp4 <out.webm> output/<class>_masterclass_avatar.mp4`
  puts her into the presenter card (x 50, y 114, 508×636). `LIPSYNC_SHIFT_MS` (default 400, measured on B1_01) corrects
  the recorder's fixed picture delay; check with the mouth-vs-loudness correlation (peak must be at lag 0).
  **Into the course files:** `node tools/avatar3d/integrate.mjs B1_01 [B1_02 ...]` does record → compose → lip-sync check at
  5 points → backup → replace `<class>_masterclass.mp4` + `<class>_master_lecture.mp4`; originals stay in
  `output/avatar_work/base/`. Re-rendering a master class removes the presenter: run it again afterwards.
  Installed: B1_01-B1_04 (2026-11-25, after correcting and re-rendering them: scene plans in `scripts/masterclass/B1_0N.ts`, `rows`/`bars` stages).
  B2-B12 still use `autoMasterSpecs` (empty axes in many scenes): write a plan per class before rendering. Other classes wait for the user's OK.
- **Photo presenter with lip-sync ($0, local; user's decision 2026-11-27: face **E1** (`tools/lipsync/faces/E1.png`, SDXL text prompt only,
  `tools/imagegen/presenter_choices_warm.py`) on all 38 Beginner classes, replacing face A, via `output/lipsync_work/run_e1.sh`
  (resumable, done list `output/lipsync_work/E1/installed.txt`, previous videos in `archive/2026-11-27_before_E1_presenter/`).
  B2-B12 have the old full-card photo, so `CARD_PLATE=tools/lipsync/plates/card_beginner.png` covers it with the B1 card.
  The Talking Avatar frames in `output/avatar_work/lk_*.png`, `m_*.png` must never be used in videos):** MuseTalk 1.5 in `tools/lipsync/`
  (`lipsync.py <face.png> <face.json> <wav> <out.mp4> [--start --dur]` -> `compose.mjs <lesson> <presenter> <out> [seconds]` puts it in the
  circle; `closed_eyes.py` makes the blink picture). Run the uv Python 3.11 with
  `PYTHONPATH=tools/lipsync/purepy;tools/imagegen/site;tools/voice/site` (`purepy/regex.py` replaces a native file Windows app control blocks).
  Faces: SDXL women who do not exist (`output/presenter_choices/`). Never ava7/ava29. About 3.5x real time on the RTX 4060.
  B1_01: do not run `avatar3d/integrate.mjs` on it again; 3D version kept in `archive/2026-11-25_B1_01_3d_presenter/`,
  presenter track in `output/lipsync_work/`. Lips lead the loudness by about 3 frames over the whole lesson (measured).
- **Paid Realistic Avatars must NOT be recorded into videos:** Talking Avatar Terms §5 forbid recording or reusing the
  avatars' likenesses outside the Service. They are used live only: `tools/live_avatar/server.mjs [B1_01]` → class page
  with the lesson video, the live presenter ($0.02/min while connected, auto-closes after 60 s idle) and an
  "Ask the tutor" panel for the user's voice agent ($0.06/min) through private one-call links (`createAgentLink`).
  `.env`: `TALKING_AVATAR_API_KEY`, `TALKING_AVATAR_AGENT_ID`, optional `TALKING_AVATAR_AVATAR` (default ava7). The key
  stays on the server; never put it in a page.

## LangChain pipeline (OpenRouter)

`npm run lectures:langchain -- --module=I1 [--class=N] [--force] [--no-judges] [--no-plan-review] [--render] [--max-attempts=3]` (`src/langchain/`).
LangGraph per class: plan → plan critique (judge model) → revise plan → per segment write → `SchemaValidator` gate → LLM judges
(`ReviewPanel`) → revise (≤ N attempts) → save `course_content/<module>/<class>/` (all passed; `plan.json.generatedBy` marks it as
LLM-written) or `lectures_workspace/review/langchain/<class>/` (held). `--render` then runs `enqueueAuthored` + workers.
`templates.ts` = LangChain `ChatPromptTemplate`s (mustache: prompts contain literal JSON braces); rule text stays in `prompts.ts`
(`AUTHORING_CRAFT`, `PLAN_CRITIC_PROMPT`). `goldExamples.ts` feeds 2 hand-written published segments as few-shot references.
Models only from `.env`: `OPENROUTER_MODEL`, `OPENROUTER_FALLBACK_MODELS`, `JUDGE_MODEL`; keys from `KeyPool`; reasoning via
`OPENROUTER_REASONING_EFFORT` (default high) / `JUDGE_REASONING_EFFORT` (default medium), budget `OPENROUTER_MAX_TOKENS` (32000);
`openRouterClient.ts` passes the same reasoning setting to the agentic judges. The script forces `LLM_PROVIDER=openrouter` for the judges. `openRouterModel.ts` wraps fetch so OpenRouter's 200-with-error replies become real HTTP errors
(and strips stale `content-encoding`/`content-length` after decoding — without that every call hangs). Prompts stay in `prompts.ts`.

## Run logs

Every CLI run writes `logs/<YYYY-MM-DD_HH-mm-ss>_<mode>/` (`logs/LATEST.txt` names the newest):
`run.txt` (all console output, timestamped), `errors.txt` (warnings/errors), `llm.txt` (one line per LLM call:
agent, model, key id, latency, outcome), `summary.txt` (status, duration, counts; also written on Ctrl+C).
When debugging a run, read `summary.txt` and `errors.txt` of the latest folder first. Logger: `src/utils/runLogger.ts`.

## Pipeline

1. **Course** (`src/agentic/CourseBuilder.ts`): plan from `qnova_lectures_plan.md` + `CORE_CATALOG`
   (`src/agent/curriculumMasterAgent.ts`), PPTX extraction per module → `lectures_workspace/course/curriculum.json`.
2. **Class** (`ClassProducer` → `LectureProducer` for classes ≥ 180 s):
   `LessonPlannerAgent` → per segment `SegmentWriterAgent` ⇄ `ReviewPanel` (`SchemaValidator` hard gate +
   Accuracy/Pedagogy/Visual `LLMJudge`s → `ConsensusEngine`) in `RefinementLoop` → assemble → `CoherenceJudge`
   → rewrite flagged segments once. Accepted classes feed `CourseMemory` and are enqueued as render jobs;
   rejected ones go to `lectures_workspace/review/`.
3. **Render** (`src/workers/`): `WorkerPool` → `VideoExportWorker`: per-scene TTS (`SceneVoiceover`, scene length =
   its own speech) → Remotion (`src/remotion/`) → FFmpeg → `MediaQA` → `VideoJudge` (vision, yes/no defect checks)
   → `VideoLibrary` (`lectures_workspace/library/`).

## LLM access

- Provider: `LLM_PROVIDER=ollama` → `src/agentic/ollamaClient.ts` (GLM 5.3 Flash writer; local app or Ollama Cloud key;
  free-plan fallbacks nemotron-3-ultra / gpt-oss:120b, judge nemotron-3-super); otherwise OpenRouter.
- OpenRouter via `src/agentic/openRouterClient.ts` (not LangChain, which crashes on OpenRouter's 200-with-error replies).
- `BaseAgent.invokeJson`: model chain × key rotation (`KeyPool`, keys in `openrouter_keys.txt` + `.env`),
  circuit breaker in `ModelHealth`, truncation detection, shape validation, `LLMUnavailableError` on outage.
- Writer chain starts at `OPENROUTER_MODEL`; judges start on a different model (cross-model review); vision uses `VISION_MODEL`.
- On quota exhaustion classes PAUSE (nothing saved); `--daemon` sleeps until a key/model is available.

## Rules that must hold

- Scripts are **unbranded**: no company/lab name ("Quantum Nova Labs", "QNova") in prompts, narration or scene text.
  Source text is cleaned by `stripBranding` (`src/agentic/branding.ts`); `SchemaValidator` rejects any brand mention.
  The **video frame** carries branding only through the renderer (user's decision, 2026-11-18): the logo top-right on
  every frame (`assets/brand/logo_original.webp` → light variant embedded in `src/remotion/brand/logo.ts`) and the
  presenter portrait in a circle bottom-left (`assets/brand/presenter_photo.jpg` → `src/remotion/brand/presenter.ts`,
  `Presenter.tsx`; no lip-sync, the ring pulses with the voiceover loudness from `src/utils/voiceLevels.ts`).
  Captions keep clear of the circle (`PRESENTER_CAPTION_INSET`). `presenter: false` in the props turns it off.
- Nothing is published without a real LLM review: template storyboards (`provenance: 'template'`) and heuristic
  judge reports (marked `error`) can never be accepted. `--audit` demotes any that slipped through.
- Judge scores are computed from rubric sums, never the model's headline number. Don't fabricate fallback scores.
- The PPTX has **no real figures** (every image is the same logo); visuals are drawn from data:
  `circuit`, `bloch`, `bar_chart`, `matrix`, `comparison`, `steps`, `complex_plane`, `measurement`
  (`src/remotion/compositions/VisualScenes.tsx`).
- Pace: `LECTURE_PACE` (or `--pace=`) in `src/agentic/pace.ts`: slow −20% + 0.65 s sentence pauses (106 wpm, **default — chosen by the user**),
  medium −10% + 0.4 s (122 wpm), fast +0% (146 wpm). Sentence pauses are real silence between per-sentence
  TTS clips (Edge rejects SSML `<break/>`). Script word targets follow the pace; renders apply it at render time.
- Visuals follow the speech: each scene's sentences are voiced separately (`synthesizeWithCues`), their timings are
  saved as `scene.cues` (sidecar `*.cues.json`), and `CueContext` in Remotion reveals/highlights one item per sentence
  (`useReveal`/`useActiveItem` in `VisualScenes.tsx`); captions follow the same cues. Order on-screen items in speaking order.
  `slide` → `KeyPointsScene` ("term – definition" bullets render as definition cards), `math_formula` → `EquationScene`,
  `measurement` → `MeasurementScene` (state, outcome probabilities, 100 runs filling a grid with live tallies);
  `comparison` shows paired rows (left k ↔ right k). `LectureChrome` shows the section, `ProgressBar` the class progress.
  Captions show the whole spoken sentence in the theme font.
- Visual variety: `SchemaValidator` rejects (critical, hard gate) a visual already shown earlier in the lecture (`visualFingerprint`, passed as
  `segment.usedVisuals` and listed to the writer as VISUALS ALREADY SHOWN), unbalanced comparisons, empty slides, plane points
  without numeric `re`/`im`, and text-only segments. Saved segments are re-checked on reuse; one that fails today's rules is rewritten.
  Check layouts without TTS: `npx tsx scripts/preview_scenes.ts [storyboard.json] [outDir]` (one still per scene;
  `PREVIEW_CAPTIONS=1` burns captions, `PREVIEW_FRACTIONS=0.2,0.6,0.97` several moments, `PREVIEW_ONLY=3,7` some scenes).
  Test a renderer change on real timing before a full render: `npx tsx scripts/preview_clip.ts B1_02 6,7,20 [out.mp4]`
  renders those scenes of a published lecture with its episode cues, burned captions and real voiceover (no TTS, no LLM).
- Design system: colours (cyan/pink/amber/green by meaning), type scale, motion timings and scene padding live in
  `src/remotion/styles/designSystem.ts`; change looks there. After any renderer look change, bump `layout` in the
  `renderHash` of `VideoExportWorker.ts`, or unchanged storyboards are skipped as already rendered.
- Scripts: `levelGuide()` keeps each level within what learners know (Level 1 = Beginner; B1-B3 stay maths and physics, no circuits or code); every scene has a
  teaching `beat`; segments define `newTerms`; spoken style = 8-20-word sentences, one learner question per segment.
  `SchemaValidator` enforces sentence length, questions, beat variety, no "here is a chart" narration, non-trivial visuals.
- **Strict grounding (no hallucination):** `src/agentic/grounding.ts` gives each segment's writer and judges the
  knowledge blocks most relevant to it, labelled `<<Slide N>>` / `<<Notes pN>>`. Content scenes must cite them in
  `sources`; `SchemaValidator` rejects citations not in the context and segments where most scenes cite nothing;
  `AccuracyJudge` treats unsupported specifics as critical. Bibliography/TOC pages are excluded by `pull_class_context.py`.
- **Level fidelity:** a class with `kbSection` (e.g. `P1.1`) in `src/agent/sectionCatalog.ts` is locked to exactly that PPTX
  section's slides (`ClassProducer.buildBrief`; slides come from the section's own KB module, `P4.1` → `assets/extracted/P4/`),
  with a strict SCOPE rule in the brief. `SchemaValidator` rejects Level 0/1 segments
  that use later-level vocabulary (Hadamard, tensor product, projector, …) not present in the class's own section.
  Old IDs P1_01…P4_03 and B1_01…B8_03 were renumbered to B1_01…B12_04 (map in `PROGRESSION.md`); old builds are archived
  in `lectures_workspace/backup/pre_merge_20261027/`.
- Never use the course-brochure images (fees/ads) or images extracted from the PPTX; they are excluded from extraction.
  The only logo is the user-supplied one in `assets/brand/`.
- All prompts live in `src/agentic/prompts.ts` (shared `CONVENTIONS`, one-shot `SEGMENT_EXAMPLE`) and
  `src/agentic/judges/LLMJudge.ts` (review protocol, rubrics). Change prompts there, not inline.
- A class counts as done only if published, quality ≥ threshold, and ≥ 80% of its target length.

## Legacy (unused, kept because the folder is not a git repo)

`src/engine/lecturePipeline.ts`, `src/engine/renderWorker.ts`, `src/agent/evaluationLoopAgent.ts`,
`generateLectureScriptAndVisuals` in `src/agent/lectureScriptAgent.ts`.
