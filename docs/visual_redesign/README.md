# B1_01 visual redesign sample

## What changed

This is a targeted Remotion extension. It adds one reusable `ConceptMotionScene` component and two scene types:

- `complex_number_motion`: draws a complex number as a vector on the Argand plane, with real/imaginary projections and a magnitude/angle readout.
- `unit_circle_motion`: animates a point around the unit circle and updates its angle and coordinates while showing Euler's relationship.

The sample storyboard `b1_01_visual_redesign.json` uses those scenes alongside the existing title, formula, and outro scenes. It also includes a worked multiplication example. Existing scene types and the existing pipeline remain intact.

## Files changed / added

- Added `src/remotion/compositions/ConceptMotionScene.tsx`
- Updated `src/remotion/compositions/DynamicVideo.tsx` to register the two new scene types
- Added `b1_01_visual_redesign.json`
- Added `preview_scenes.ts` and the `preview:storyboard` npm script

## How to preview in the full project

1. Merge the `src/` folder from this package into the project, preserving existing files.
2. Keep the project's existing `.env` file private; do not replace it with `.env.example`.
3. Run `npm ci` in the project root.
4. Run `npm run preview:storyboard` to render one still per scene into `previews/b1_01/`.
5. If the stills look correct, render the full composition through the project's normal Remotion/FFmpeg pipeline with the storyboard JSON as input.

## Important accuracy / scope notes

- The sample is a visual-design prototype, not a verified replacement for the full B1_01 narration or final video.
- The sample includes the complex-number representation, unit-circle/Euler visualization, and multiplication example previously discussed. Confirm each item against the approved B1_01 lesson script and knowledge-base references before production.
- This patch does not change the lesson-generation prompts, course taxonomy, review scores, audio pipeline, or source-grounding logic.
- The sample's `unit_circle_motion` scene animates angle from the configured start to end. It is explanatory motion, not a quantum-state simulation.

## Validation status in this environment

- Source integration: edited in the supplied Remotion source tree.
- Runtime build/render: **not verified**. `npm ci` did not finish within the available execution window, so no claim is made that TypeScript compilation, Remotion bundling, still rendering, or full video rendering passed.
- Before production use, run the preview command and inspect the rendered PNGs and a complete MP4, including the narration synchronization.
