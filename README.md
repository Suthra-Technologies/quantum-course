# 🎬 Quantum Course: Video Generation with LangChain & Remotion

An autonomous Video Director AI Agent built with **LangChain (JS/TS)**, **Remotion**, and **FFmpeg**. The agent leverages **LLM Tool Calling** to script, design motion graphics, render high-definition videos, and perform post-processing (sound mastering, trimming, compression, GIF conversion).

---

## 🏗️ Architecture & Tool Calling Pipeline

```mermaid
graph TD
    A[User Prompt] --> B[LangChain Director Agent]
    B -->|Tool 1: prepare_graphic_slides| C[Slide & Storyboard Planner]
    C -->|Blueprint JSON| D[Remotion Dynamic Composition]
    B -->|Tool 2: remotion_render_video| E[Headless Chromium Render to MP4]
    B -->|Tool 3: generate_tts_voiceover| F[Microsoft Neural & SAPI Voiceover]
    B -->|Tool 4: generate_audio_track| G[Synthetic Audio & Sound Track]
    B -->|Tool 5: ffmpeg_video_processor| H[FFmpeg Audio Mastering & Post-Processing]
    H --> I[Final Mastered Video File]
```

### 🛠️ Built-in LangChain Tools

| Tool | Purpose | Key Inputs |
| :--- | :--- | :--- |
| `prepare_graphic_slides` | Plans visual scenes, typography, color themes, badges, key metrics, and scene durations. | `projectTitle`, `scenes` array |
| `remotion_render_video` | Bundles React Remotion compositions and renders them into an MP4 video. | `outputFileName`, `scenesConfigFile` or `scenes` |
| `generate_tts_voiceover` | Generates realistic human voiceovers using Microsoft Neural TTS (Jenny, Guy, Sonia, etc.), Windows System SAPI (offline), or OpenAI TTS. | `text`, `fileName`, `provider`, `voice` |
| `generate_audio_track` | Synthesizes an ambient or musical soundtrack matching the exact video length. | `fileName`, `durationSeconds`, `style` |
| `ffmpeg_video_processor` | Post-processes videos: merges voiceover/audio with volume control, trims, compresses, or converts to GIF. | `action`, `videoPath`, `audioPath`, `outputFileName` |

---

## 🎨 Themes & Remotion Compositions

The agent can dynamically choose from several visual aesthetic themes:
- **`tech-dark`**: Sleek navy/slate glassmorphism with cyan accents.
- **`cyberpunk`**: Neon magenta & electric blue with futuristic glow.
- **`sunset-gradient`**: Rich twilight purple and warm orange tones.
- **`corporate-blue`**: Professional enterprise aesthetic with clean typography.
- **`emerald-clean`**: High-tech emerald green with subtle glowing borders.

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js**: v18+ (tested on v20)
- **NPM**: v9+

### 2. Configure Environment (.env)
Copy `.env.example` to `.env` and add your API key (OpenAI or Google Gemini):

```env
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4o-mini

# Or Google Gemini:
# GOOGLE_API_KEY=your_gemini_api_key_here
# GEMINI_MODEL=gemini-1.5-flash
```

### 3. Quick Test (No API Key Required)
Run the end-to-end rendering pipeline test to verify Remotion bundling and FFmpeg:

```bash
npm run test:render
```
Outputs will be saved in `./output/`.

### 4. Run the Autonomous AI Director Agent
Start the agent interactive CLI:

```bash
npm start
```
Or pass a prompt directly:

```bash
npx tsx src/index.ts "Create a 15-second promo video for our new AI agent with cyberpunk theme and audio"
```

### 5. Remotion Live Preview & Studio
Launch the Remotion Studio in your browser to preview and fine-tune React animations live:

```bash
npm run remotion:preview
```

---

## 📂 Project Directory Structure

```
d:/qnova genai/
├── package.json               # Dependencies & scripts
├── tsconfig.json              # TypeScript configuration
├── remotion.config.ts         # Remotion engine settings
├── .env.example               # Environment variables template
├── src/
│   ├── index.ts               # CLI Entrypoint for the agent
│   ├── test-render.ts         # Direct pipeline test script
│   ├── agent/
│   │   ├── videoAgent.ts      # LangChain LangGraph agent setup
│   │   └── prompts.ts         # Executive Video Director system prompt
│   ├── tools/
│   │   ├── graphicSlideTool.ts    # Tool: Prepares slide configs & layouts
│   │   ├── remotionRenderTool.ts  # Tool: Renders Remotion to MP4
│   │   ├── audioTool.ts           # Tool: Generates matching audio tracks
│   │   ├── ffmpegTool.ts          # Tool: FFmpeg audio merge, trim, GIF
│   │   └── index.ts               # Aggregated tool exports
│   ├── remotion/
│   │   ├── Root.tsx               # Remotion Root registration
│   │   ├── index.ts               # Remotion bundler entrypoint
│   │   ├── styles/theme.ts        # Dynamic theme palette definitions
│   │   └── compositions/
│   │       ├── DynamicVideo.tsx   # Sequence orchestrator
│   │       ├── TitleScene.tsx     # Animated hero intro
│   │       ├── SlideScene.tsx     # Animated content & metrics
│   │       └── OutroScene.tsx     # Animated call-to-action
│   └── utils/
│       ├── ffmpegHelper.ts    # Bundled FFmpeg & FFprobe setup
│       └── paths.ts           # Project directories manager
├── output/                    # Generated videos (.mp4, .gif)
└── assets/                    # Generated audio & project assets
```

---

## 🤖 Agentic Lecture Production (Quantum Course)

Each class goes through an autonomous **generate → judge → revise** loop before any video is rendered.

```
ScriptWriterAgent ──draft/revise──▶ ReviewPanel ──▶ ConsensusEngine ──ACCEPT──▶ CourseMemory + Job Queue ──▶ WorkerPool ──▶ VideoLibrary
        ▲                            │ SchemaValidator (hard gate, rule-based)
        └──── merged repair plan ────┤ AccuracyJudge · PedagogyJudge · VisualJudge (LLM rubrics)
                                     └ REVISE / REJECT
```

| Piece | File | What it does |
| :--- | :--- | :--- |
| `ScriptWriterAgent` | `src/agentic/ScriptWriterAgent.ts` | Drafts a storyboard, or revises the best one so far using the panel's repair plan. |
| `SchemaValidator` | `src/agentic/judges/SchemaValidator.ts` | Deterministic hard gate: timing, narration length, scene fields, asset paths, text density. |
| `LLMJudge` ×3 | `src/agentic/judges/LLMJudge.ts` | Accuracy, pedagogy and visual rubrics. Score = rubric sum (not the model's headline number) plus a 0-1 self-confidence. |
| `ConsensusEngine` | `src/agentic/ConsensusEngine.ts` | Confidence-weighted quality, inter-judge agreement, per-judge floor, hard-gate veto → ACCEPT / REVISE / REJECT. |
| `RefinementLoop` | `src/agentic/RefinementLoop.ts` | Keeps the best candidate, stops on accept, plateau, or max iterations; trace in `checkpoints/<id>/loop_trace.json`. |
| `CourseMemory` | `src/agentic/CourseMemory.ts` | Only **accepted** classes propagate forward as "already taught" context for later classes. |
| `ClassProducer` | `src/agentic/ClassProducer.ts` | Context → loop → memory → render job. Rejected classes go to `lectures_workspace/review/`. |
| `VideoExportWorker` / `WorkerPool` | `src/workers/` | TTS → voiceover QA → frame-exact scene sync → Remotion → FFmpeg → media QA → library. |
| `VideoLibrary` | `src/library/VideoLibrary.ts` | `lectures_workspace/library/library.json` + `INDEX.md` with quality evidence per video. |

```bash
npm run lectures:master                                    # whole curriculum, autonomous conveyor
npx tsx src/lectures-cli.ts --module=B1 --workers=2        # one module, 2 export workers
npx tsx src/lectures-cli.ts --module=B1 --class=3 --force  # one class
npx tsx src/lectures-cli.ts --enqueue --module=B1 --max-iter=5 --min-score=88 --min-confidence=0.75
npm run lectures:worker -- --daemon --workers=2            # long-running export workers
npm run lectures:import-legacy                             # QA old episodes into the library
npm run lectures:library                                   # print library + write INDEX.md
```

`--best-effort` also renders classes the panel did not accept; they are published with status `needs_review`.

### 10-minute lecture mode (classes ≥ 180 s)

```
LessonPlanner → 7-9 segments ─┬─ per segment: SegmentWriter ⇄ SchemaValidator + Accuracy/Pedagogy/Visual judges
                              └─ assemble → CoherenceJudge → rewrite flagged segments once → accept / review
Worker: per-scene TTS (scene length = its own speech) → Remotion → FFmpeg → media QA → VideoJudge (frames) → library
```

- Visuals are drawn from data (`circuit`, `bloch`, `bar_chart`, `matrix`, `comparison`, `steps`); the PPTX has no real figures.
- Prompts (`src/agentic/prompts.ts`): shared notation conventions, one-shot example segment, task checklist restated after the context,
  judges verify-then-score with quoted evidence and calibration anchors; writer and judge use different models.
- Checkpoints: `lectures_workspace/checkpoints/<class>/lesson_plan.json` and `segments/seg_XX.json` (a quota pause resumes mid-class).
