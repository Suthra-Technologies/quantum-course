import dotenv from 'dotenv';
dotenv.config();

import readline from 'readline';
import { runVideoAgent } from './agent/videoAgent.js';

async function promptUser(query: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(query, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function main() {
  console.log(`\n======================================================`);
  console.log(`  🎬 QUANTUM COURSE: VIDEO GENERATION AGENT (LANGCHAIN) `);
  console.log(`  Powered by Remotion, FFmpeg, and Tool Calling`);
  console.log(`======================================================\n`);

  const hasApiKey = Boolean(
    process.env.OPENROUTERKEY ||
    process.env.OPENROUTER_API_KEY ||
    process.env.OPENAI_API_KEY ||
    process.env.GOOGLE_API_KEY
  );

  if (!hasApiKey) {
    console.warn(`⚠️  NOTICE: No LLM API key (OPENROUTERKEY, OPENAI_API_KEY, or GOOGLE_API_KEY) found in .env`);
    console.log(`\nTo run the autonomous AI Director Agent:`);
    console.log(`1. Add your OPENROUTERKEY, OPENAI_API_KEY, or GOOGLE_API_KEY to the .env file.`);
    console.log(`\n💡 To test the Remotion & FFmpeg rendering pipeline without an API key right now:`);
    console.log(`   Run: npm run test:render\n`);
    return;
  }

  // Check command line arguments first
  const cliArgs = process.argv.slice(2).join(' ').trim();
  let prompt = cliArgs;

  if (!prompt) {
    console.log(`Example video ideas:`);
    console.log(`- "Create a 10s video announcing our new Quantum AI product with tech-dark theme"`);
    console.log(`- "Make a 3-scene video highlighting 99.9% uptime and 10x developer velocity"`);
    console.log(`- "Generate a cyberpunk style promo video for the quantum computing course with audio"\n`);
    
    prompt = await promptUser('🎥 Enter your video concept or prompt: ');
  }

  if (!prompt) {
    console.log('No prompt entered. Exiting.');
    return;
  }

  try {
    const { finalResponse } = await runVideoAgent(prompt);
    console.log(`\n======================================================`);
    console.log(`✨ DIRECTOR AGENT RESPONSE:`);
    console.log(`======================================================\n`);
    console.log(finalResponse);
  } catch (error: any) {
    console.error(`\n❌ Error running video agent:`, error?.message || error);
  }
}

main().catch(console.error);
