# Cost Estimation: Lecture Generation Variants and Models

Course scope: **Beginner level, 38 classes, 7.49 hours** of narration (whole course: 101 classes).
Prepared 2026-10-27. Prices are the per-token and per-second rates from the OpenRouter listings
supplied for this estimate; check them again before buying, because prices change.

## 1. Summary

| Variant | Per video | 38 Beginner videos | 101 classes |
|---|---:|---:|---:|
| **A. Current setup, cash cost:** Claude Opus 5.5 in Claude Code writes (on the Claude plan), free Ollama models review, local render | **$0 extra** | **$0 extra** | **$0 extra** |
| A. Current setup, API-equivalent (measured, section 2A) | $5.13 | $195.07 | ~$518 |
| B. LLM pipeline, Llama 4 Scout | $0.08 | $3.01 | $7.99 |
| B. LLM pipeline, GPT-6 Luna | $0.10 | $3.62 | $9.62 |
| B. LLM pipeline, GPT-5.6 Luna | $0.21 | $7.85 | $20.87 |
| B. LLM pipeline, Claude Opus 5.5 | $3.81 | $144.78 | $384.81 |
| C. AI video generation, HeyGen Video (50% off) | $7.08 | $269.04 | $715.08 |
| C. AI video generation, HeyGen Video (full price) | $14.16 | $538.08 | $1,430.16 |
| C. AI video generation, Grok Imagine Video 1.5 Lite | $14.16 | $538.08 | $1,430.16 |

Video-generation rows are charged per second of output: 708 s per video × the listed rate
(HeyGen $0.01/s at 50% off, $0.02/s full; Grok Imagine Video 1.5 Lite from $0.02/s).

Variant A costs nothing beyond the Claude plan you already pay for, plus electricity for rendering.
The API-equivalent row is what the same Claude Code work would have cost on pay-per-token API billing.
It is measured from the session logs, not estimated (section 2A). It is an upper bound for script
writing, because those sessions also built the pipeline, set up the LMS and wrote this document.

**Recommendation:** keep variant A for writing and rendering. If a paid reviewer is wanted, use a
cheap model for review only: about **$2–3** for the 38 videos. Do not use AI video generation for
the lectures themselves (section 5).

## 2. How the numbers were built

### Measured (from this project)

| Fact | Value | Source |
|---|---|---|
| Classes in the Beginner level | 38 | `src/agent/sectionCatalog.ts` |
| Narration across the 38 scripts | 7.49 h | `course_content/*/plan.json` |
| Average length of rendered videos | 11.8 min (708 s) | 7 published videos, `library.json` |
| Average video file size | ~34 MB | same |
| LLM calls made so far | ~800 ok, ~200 failed | `logs/*/llm.txt`, 292 runs |
| Voice | Microsoft Edge TTS | free |
| Rendering | Remotion + FFmpeg on the local PC | electricity only |

### Estimated (the pipeline does not log token counts)

Per video, one attempt, plus about 30% for retries:

| Step | Calls | Input tokens | Output tokens |
|---|---:|---:|---:|
| 1. Lesson plan | 1 | 6,000 | 3,000 |
| 2. Segment writing | 11 | 88,000 | 22,000 |
| 3. Reviewers (accuracy, teaching, visuals) | 33 | 297,000 | 33,000 |
| 4. Whole-lecture check | 1 | 25,000 | 2,000 |
| **Subtotal, one attempt** | 46 | 416,000 | 60,000 |
| **With ~30% retries** | ~60 | **~540,000** | **~80,000** |
| 5. Visual check of the finished video (frames) | 1 | 10,000 | 500 |
| **Total per video** | | **~550,000** | **~80,500** |

- *Full pipeline* = steps 1–5.
- *Review only* = steps 3–5. This is the realistic paid option, because the scripts already exist:
  about 428,600 input and 46,000 output tokens per video.
- *Heavy reasoning* = the full pipeline with output ×3, for models that bill hidden reasoning as output.

Cost = input tokens × input price + output tokens × output price.

## 2A. Variant A in detail (measured)

### Who does what, and the tariff for each

| Step | Model | Where it runs | Input tariff / 1M | Output tariff / 1M | Billed to |
|---|---|---|---:|---:|---|
| Write the 38 scripts, fix checks, run the pipeline | **Claude Opus 5.5** (`claude-opus-5-5`) | Claude Code | $4.00 (cache write 1 h: $8.00; cache read: $0.20) | $20.00 | Claude plan (flat fee) |
| A few short side tasks | Claude Sonnet 4.6 (`claude-sonnet-4-6`) | Claude Code | $3.00 (cache write 1 h: $6.00; cache read: $0.30) | $15.00 | Claude plan |
| Segment and lecture review (accuracy, teaching, visuals) | nemotron-3-super | Ollama Cloud, free plan | $0 | $0 | free |
| Backup writer and reviewer | gpt-oss:120b, nemotron-3-ultra, gpt-oss:20b | Ollama Cloud, free plan | $0 | $0 | free |
| Planned writer (not reached) | glm-5.3-flash | Ollama Cloud | $0 | $0 | free |
| Visual check of finished videos | gemma4:31b | Ollama Cloud, free plan | $0 | $0 | free |
| OpenRouter fallbacks | nemotron `:free` models | OpenRouter | $0 | $0 | free |
| Voice | Microsoft Edge TTS | online, free | — | — | free |
| Video | Remotion + FFmpeg | this PC | — | — | electricity |

Cache prices use Anthropic's standard multipliers: a 1-hour cache write costs 2 × input and a cache
read costs 0.1 × input (Opus 5.5 lists cache reads at $0.20). Claude Code caches the conversation, so
most input is billed at the cheap cache-read rate.

### Claude usage, measured from Claude Code session logs

Source: the usage figures in the 7 Claude Code session logs for this project (2026-10-14 to 2026-10-27),
with each reply counted once.

| Token type | Claude Opus 5.5 tokens | Tariff / 1M | Cost | Claude Sonnet 4.6 tokens | Cost |
|---|---:|---:|---:|---:|---:|
| Input, not cached | 2,054 | $4.00 | $0.01 | 15 | $0.00 |
| Input, cache write (1 h) | 9,522,394 | $8.00 | $76.18 | 83,684 | $0.50 |
| Input, cache read | 449,153,462 | $0.20 | $89.83 | 510,517 | $0.15 |
| **All input** | **458,677,910** | | **$166.02** | **594,216** | **$0.65** |
| **Output** (includes thinking) | **1,417,011** | $20.00 | **$28.34** | **4,026** | **$0.06** |
| **Total** | 984 replies | | **$194.36** | 11 replies | **$0.72** |

| | API-equivalent |
|---|---:|
| All Claude Code work, both models | **$195.07** |
| Per Beginner video (÷ 38) | **$5.13** |
| Whole course at the same rate (× 101) | **~$518** (rough; the remaining classes reuse the pipeline) |
| What you actually paid | **$0 beyond the Claude plan** |

Where the money would go: cache reads 46%, cache writes 39%, output 15%. Re-reading the long
conversation on every reply dominates, not the writing itself.

### Free-model calls, measured from `logs/*/llm.txt`

| Model | Role | OK | Failed (rate limit, cut off, unavailable, other) | Cost |
|---|---|---:|---:|---:|
| nemotron-3-super | reviewer | 398 | 31 | $0 |
| gpt-oss:120b | writer / reviewer fallback | 185 | 62 | $0 |
| nemotron-3-ultra | writer fallback | 34 | 27 | $0 |
| gemma4:31b | visual check | 8 | 76 | $0 |
| gpt-oss:20b | fallback | 1 | 22 | $0 |
| glm-5.3-flash | planned writer | 0 | 11 | $0 |
| OpenRouter `:free` nemotron models | fallback | 0 | 6 | $0 |
| **Total** | | **626** | **235** | **$0** |

The free models cost nothing but failed on about 27% of calls. The Ollama account has now reached its
monthly limit, so reviews pause until it resets or a key is added (section 8).

## 3. Price matrix: models

### 3.1 Listed prices

| Model | Input / 1M | Output / 1M | Context | Images in | Tier |
|---|---:|---:|---:|---|---|
| Free tier (Ollama Cloud free, OpenRouter `:free`) | $0 | $0 | varies | some | free, rate-limited |
| Anthropic Claude Opus 5.5 in Claude Code (variant A) | $4.00 (cache read $0.20) | $20.00 | 1.0M | yes | flagship; covered by the Claude plan |
| Meta Llama 4 Scout | $0.10 | $0.30 | 10M | yes | small, fast |
| OpenAI GPT-6 Luna | $0.10 | $0.50 | 1.1M | not stated | small, fast |
| OpenAI GPT-5.6 Luna | $0.20 | $1.20 | 1.1M | not stated | small, fast |
| Anthropic Claude Opus 5.5 | $4.00 | $20.00 | 1.0M | yes | flagship |

### 3.2 Cost per video

| Model | Full pipeline | Review only | Heavy reasoning |
|---|---:|---:|---:|
| Free tier | $0 | $0 | $0 |
| Llama 4 Scout | $0.08 | $0.06 | $0.13 |
| GPT-6 Luna | $0.10 | $0.07 | $0.18 |
| GPT-5.6 Luna | $0.21 | $0.14 | $0.40 |
| Claude Opus 5.5 | $3.81 | $2.63 | $7.03 |

### 3.3 Cost for 38 Beginner videos and for the whole course

| Model | 38 full | 38 review only | 38 heavy | 101 full | 101 review only |
|---|---:|---:|---:|---:|---:|
| Free tier | $0 | $0 | $0 | $0 | $0 |
| Llama 4 Scout | $3.01 | $2.15 | $4.84 | $7.99 | $5.72 |
| GPT-6 Luna | $3.62 | $2.50 | $6.68 | $9.62 | $6.65 |
| GPT-5.6 Luna | $7.85 | $5.35 | $15.19 | $20.87 | $14.23 |
| Claude Opus 5.5 | $144.78 | $100.11 | $267.14 | $384.81 | $266.07 |

### 3.4 Where the money goes (full pipeline, per video, with retries)

| Step | Llama 4 Scout | GPT-6 Luna | GPT-5.6 Luna | Claude Opus 5.5 |
|---|---:|---:|---:|---:|
| 1. Lesson plan | $0.002 | $0.003 | $0.006 | $0.109 |
| 2. Segment writing | $0.020 | $0.026 | $0.057 | $1.030 |
| 3. Reviewers | $0.052 | $0.060 | $0.129 | $2.402 |
| 4. Whole-lecture check | $0.004 | $0.005 | $0.010 | $0.182 |
| 5. Visual check | $0.001 | $0.001 | $0.003 | $0.050 |
| **Sum of steps** | **$0.079** | **$0.094** | **$0.204** | **$3.773** |
| Headline (section 3.2) | $0.08 | $0.10 | $0.21 | $3.81 |

The headline figures round the retry-inflated output up from 78,000 to 80,000 tokens, so they sit about
1–4% above the step sum; both are within the accuracy of the estimate.

The reviewers are about two-thirds of every bill: three reviewers read the same slides for every segment.

## 4. Charts

Each chart has one axis. The cheap models get their own chart, because next to Opus and HeyGen
their bars would be invisible. The tables above hold the same numbers.

### 4.1 Cost per video, all variants (USD)

```mermaid
xychart-beta
    title "Cost per video, all variants (USD)"
    x-axis ["Current (cash)", "Current (API eq.)", "Scout", "GPT-6 Luna", "GPT-5.6 Luna", "Opus 5.5", "HeyGen 50%", "HeyGen full", "Grok Lite"]
    y-axis "USD per video" 0 --> 15
    bar [0, 5.13, 0.08, 0.10, 0.21, 3.81, 7.08, 14.16, 14.16]
```

### 4.2 Cost per video, low-cost models only (USD)

```mermaid
xychart-beta
    title "Cost per video, low-cost models (USD)"
    x-axis ["Current", "Scout", "GPT-6 Luna", "GPT-5.6 Luna"]
    y-axis "USD per video" 0 --> 0.25
    bar [0, 0.08, 0.10, 0.21]
```

### 4.3 Cost for all 38 Beginner videos (USD)

```mermaid
xychart-beta
    title "Cost for 38 Beginner videos (USD)"
    x-axis ["Current (cash)", "Current (API eq.)", "Scout", "GPT-6 Luna", "GPT-5.6 Luna", "Opus 5.5", "HeyGen 50%", "HeyGen full", "Grok Lite"]
    y-axis "USD for 38 videos" 0 --> 550
    bar [0, 195.07, 3.01, 3.62, 7.85, 144.78, 269.04, 538.08, 538.08]
```

### 4.4 Text version (for viewers that do not render Mermaid)

```
Cost for 38 Beginner videos (USD), each █ ≈ $10
Current (A), cash   $0.00  ·
Current (A), API eq. $195.07 ███████████████████▌
Llama 4 Scout      $3.01   ▏
GPT-6 Luna         $3.62   ▏
GPT-5.6 Luna       $7.85   ▊
Claude Opus 5.5  $144.78   ██████████████▌
HeyGen 50% off   $269.04   ██████████████████████████▉
HeyGen full      $538.08   █████████████████████████████████████████████████████▊
Grok Imagine Lite $538.08  █████████████████████████████████████████████████████▊
```

## 5. Variant matrix: how the video gets made

| | A. Current setup | B. LLM pipeline (paid model) | C. AI video generation (HeyGen Video, Grok Imagine Video 1.5 Lite) |
|---|---|---|---|
| Who writes the script | Claude Opus 5.5, in Claude Code | the chosen model | none (prompt only) |
| Who reviews it | free Ollama models (nemotron-3-super, gpt-oss:120b) when quota allows, plus offline checks | the chosen model, plus offline checks | nobody |
| Visuals | drawn exactly from data: equations, matrices, circuits, Bloch sphere | same | generated images; text and diagrams drawn by imitation |
| Voice and sync | Edge TTS, each sentence synced to its on-screen item | same | generated audio, no script or lip-sync step |
| Clip length | full 12-minute lectures | full lectures | short clips (seconds), stitched |
| Accuracy of on-screen maths | exact (from checked scripts) | exact | not guaranteed: numbers and symbols can be wrong |
| Grounded in the course slides | yes, every scene cites slides | yes | no |
| Cost for 38 videos | $0 extra on the Claude plan ($195.07 API-equivalent, measured) | $2–145 | $269–538 |
| Fit for this course | **best** | good as a reviewer | only for decorative intro clips |

HeyGen fit: about 100 short clips per lecture would be needed, the generated frames can't be checked
automatically, and the output can't show a correct matrix or circuit on demand. A sensible limited use
is one 8-second animated intro per module: 12 × 8 s × $0.01 ≈ **$1**.

Grok Imagine Video 1.5 Lite has the same fit problems. It turns text or an image into a short clip, and
its listing says it trades "some quality for speed and price": 1080p output is rendered at 720p and
upscaled, so small text such as matrix entries and kets gets softer. It also costs twice HeyGen's
discounted rate. The same 12 module intros would cost 12 × 8 s × $0.02 ≈ **$1.92**. Its image-to-video
mode could animate a still frame from our own render (for example a title card), which keeps the
content exact while adding motion.

The pipeline does not use LangChain for model calls. It calls Ollama and OpenRouter directly
(`src/agentic/ollamaClient.ts`, `src/agentic/openRouterClient.ts`), which is why those reply
errors are handled cleanly.

## 6. Content-quality matrix

The "vendor statement" column quotes the provider's own listing; it is a claim, not a measurement.
Expected roles are based on tier and on what this project has observed; test before relying on them.

| Model | Vendor statement (from the listing) | Observed in this project | Suggested role |
|---|---|---|---|
| Claude (Opus 5.5 tier; Claude Code wrote the scripts) | "more careful … about only stating figures and citing sources it can back up" | wrote all 38 scripts; all pass the hard gate and the progression check | writer; top-tier reviewer for maths- and physics-heavy classes |
| Llama 4 Scout | multimodal, 10M context, "designed for assistant-style interaction and visual reasoning" | not tested yet | low-cost reviewer and visual check |
| GPT-6 Luna | shares the GPT-6 family's "gains in factual reliability" | not tested yet | low-cost reviewer (use low or medium effort) |
| GPT-5.6 Luna | "capable reasoning for its price tier" | not tested yet | backup reviewer; GPT-6 Luna is cheaper |
| Free tier (nemotron, gpt-oss, gemma) | — | 626 calls ok, 235 failed (section 2A); visual check 8 ok, 76 failed | usable when quota is available; unreliable |
| HeyGen Video | short-form business video "with a lot of motion in frame" | not used | decorative intros only |
| Grok Imagine Video 1.5 Lite | "faster, lower-cost" model distilled from Grok Imagine Video 1.5, "trading some quality for speed and price"; 720p upscaled to 1080p | not used | decorative intros only, or animating our own title stills |

### What the pipeline itself guarantees, whatever the model

| Check | What it enforces | Where |
|---|---|---|
| Grounding | every content scene cites slides from its own section; citations must exist | `src/agentic/grounding.ts`, `SchemaValidator` |
| Level fidelity | each class uses only its own section's slides and vocabulary | `ClassProducer.buildBrief`, `SchemaValidator` |
| Learning order | no class uses a concept before the class that teaches it | `scripts/check_progression.mjs` |
| Visual correctness | probabilities sum to 1, Bloch angles match amplitudes, no repeated visuals | `SchemaValidator` |
| Media checks | resolution, audio present, audio and video in sync | `MediaQA` |
| Unbranded | no organisation names in narration or visuals | `branding.ts`, `SchemaValidator` |

These checks test structure, sources, level and order. They cannot prove that every physics statement is
correct. That is what an LLM reviewer adds, and why a paid reviewer is worth its small cost.

## 7. Other costs (all variants)

| Item | Cost | Note |
|---|---|---|
| Voice (Edge TTS) | $0 | free |
| Rendering | electricity only | about 15–20 min of PC time per video |
| Storage | ~34 MB per video | ~1.3 GB for 38 videos |
| LMS (Frappe LMS in Docker) | $0 locally | hosting cost depends on where it is deployed |
| Claude Code | your Claude plan | flat fee; the same work on API billing measured $195.07 (section 2A); `/cost` in Claude Code shows the spend |

## 8. Caveats

- Variant A's Claude figures are measured (section 2A). They cover all Claude Code work on the project,
  not only script writing, so the true per-video writing cost is lower than $5.13.
- Token counts for variants B and C are estimates (section 2). A two-class test run would replace them with measured numbers
  for any model, for well under $1.
- Prices are the listed rates supplied on 2026-10-27; providers change them.
- Reasoning models may bill hidden reasoning as output; the heavy-reasoning column shows that range.
- HeyGen's "from $0.01/second" is the cheapest setting at a 50% discount; higher quality, longer clips
  and regenerated clips cost more.
- Grok Imagine Video 1.5 Lite's "from $0.02/second" is also the cheapest setting; the full Grok Imagine
  Video 1.5 model, other resolutions and regenerated clips cost more. Video-generation figures assume
  every second is generated once; in practice failed clips are regenerated, so budget extra.
