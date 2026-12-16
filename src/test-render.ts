import { prepareGraphicSlidesTool } from './tools/graphicSlideTool.js';
import { remotionRenderTool } from './tools/remotionRenderTool.js';
import { generateAudioTrackTool } from './tools/audioTool.js';
import { generateTTSVoiceoverTool } from './tools/ttsTool.js';
import { ffmpegProcessTool } from './tools/ffmpegTool.js';

async function main() {
  console.log('🚀 Running End-to-End Video Generation Pipeline Test...\n');

  // 1. Prepare graphic slides
  console.log('--- Step 1: Preparing Graphic Slides ---');
  const slidePrepResultRaw = await prepareGraphicSlidesTool.invoke({
    projectTitle: 'quantum_course_intro',
    scenes: [
      {
        type: 'title',
        title: 'Quantum Next-Gen AI',
        subtitle: 'Autonomous video generation powered by LangChain & Remotion',
        badge: 'QUANTUM COURSE',
        theme: 'tech-dark',
        durationInSeconds: 3,
      },
      {
        type: 'slide',
        heading: 'Intelligent Agent Tool Calling',
        subheading: 'Seamless coordination between AI and rendering engines',
        points: [
          'Remotion: Code-driven React motion graphics',
          'FFmpeg: Audio mastering and video post-processing',
          'LangChain: Autonomous multi-step orchestration',
        ],
        metricNumber: '100%',
        metricLabel: 'Programmatic Video',
        theme: 'tech-dark',
        durationInSeconds: 4,
      },
      {
        type: 'outro',
        headline: 'Automate Video at Scale',
        subtext: 'Built for enterprise AI workflows',
        callToAction: 'Start the course',
        theme: 'tech-dark',
        durationInSeconds: 3,
      },
    ],
  });

  const slidePrepResult = JSON.parse(slidePrepResultRaw);
  console.log('✅ Slides Config Saved to:', slidePrepResult.configFilePath);

  // 2. Render Remotion video
  console.log('\n--- Step 2: Remotion Video Rendering ---');
  const renderResultRaw = await remotionRenderTool.invoke({
    outputFileName: 'test_pipeline_video.mp4',
    scenesConfigFile: slidePrepResult.configFilePath,
  });
  const renderResult = JSON.parse(renderResultRaw);

  if (renderResult.status !== 'success') {
    console.error('❌ Remotion Render Error:', renderResult.message);
    return;
  }
  console.log('✅ Video Rendered at:', renderResult.outputPath);

  // 3. Generate Microsoft Neural TTS Voiceover
  console.log('\n--- Step 3: Microsoft Neural TTS Voiceover Generation ---');
  const ttsResultRaw = await generateTTSVoiceoverTool.invoke({
    text: 'Welcome to the quantum computing course. Leveraging autonomous Remotion rendering, FFmpeg mastering, and Microsoft Neural speech synthesis for next generation video creation.',
    fileName: 'course_intro_voiceover',
    provider: 'microsoft-neural',
    voice: 'en-US-JennyNeural',
  });
  const ttsResult = JSON.parse(ttsResultRaw);
  if (ttsResult.status !== 'success') {
    console.error('❌ TTS Generation Error:', ttsResult.message);
    return;
  }
  console.log(`✅ Voiceover Generated (${ttsResult.durationSeconds}s) at:`, ttsResult.audioPath);

  // 4. Merge Voiceover and Video with FFmpeg
  console.log('\n--- Step 4: FFmpeg Post-Processing (Merge Voiceover & Video) ---');
  const ffmpegResultRaw = await ffmpegProcessTool.invoke({
    action: 'merge_audio',
    videoPath: renderResult.outputPath,
    audioPath: ttsResult.audioPath,
    outputFileName: 'test_pipeline_final_with_voiceover.mp4',
    audioVolume: 0.9,
  });
  const ffmpegResult = JSON.parse(ffmpegResultRaw);

  if (ffmpegResult.status === 'success') {
    console.log('✅ Final Video With Audio Mastered at:', ffmpegResult.outputPath);
    console.log('🎉 PIPELINE COMPLETED SUCCESSFULLY!');
  } else {
    console.error('❌ FFmpeg Error:', ffmpegResult.message);
  }
}

main().catch((err) => {
  console.error('Fatal Pipeline Error:', err);
});
