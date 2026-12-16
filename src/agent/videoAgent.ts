import dotenv from 'dotenv';
dotenv.config();

import { ChatOpenAI } from '@langchain/openai';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { createReactAgent } from '@langchain/langgraph/prebuilt';
import { videoAgentTools } from '../tools/index.js';
import { VIDEO_DIRECTOR_SYSTEM_PROMPT } from './prompts.js';
import { loadOpenRouterKeys } from '../agentic/KeyPool.js';

export interface LLMOptions {
  temperature?: number;
  maxTokens?: number;
  /** 'judge' uses JUDGE_MODEL when set, so a different model grades the writer's output. */
  role?: 'writer' | 'judge' | 'vision';
  /** Explicit model id; overrides the env-configured model (used by the fallback chain). */
  model?: string;
  /** Explicit OpenRouter key (used by key rotation); defaults to the first configured key. */
  apiKey?: string;
}

/**
 * OpenRouter fallbacks come only from OPENROUTER_FALLBACK_MODELS: no built-in weaker defaults, and no ':free'
 * models unless ALLOW_FREE_MODELS=true. When the configured models fail, the class pauses instead of degrading.
 */
const allowFree = () => /^(1|true|yes)$/i.test(process.env.ALLOW_FREE_MODELS?.trim() || '');

/**
 * Ordered, de-duplicated model ids for a role. Only OpenRouter has a chain; OPENROUTER_FALLBACK_MODELS
 * (comma-separated) replaces the defaults. Other providers return their single configured model.
 */
export type LLMProvider = 'ollama' | 'openrouter' | 'langchain';

/** LLM_PROVIDER=ollama|openrouter selects the backend; default is OpenRouter when keys exist. */
export function getProvider(): LLMProvider {
  const p = (process.env.LLM_PROVIDER || '').trim().toLowerCase();
  if (p === 'ollama') return 'ollama';
  if (p === 'openrouter' || (!p && loadOpenRouterKeys().length)) return 'openrouter';
  return 'langchain';
}

const list = (v: string | undefined, fallback: string[]) =>
  v ? v.split(',').map((m) => m.trim()).filter(Boolean) : fallback;

export function getModelChain(role: LLMOptions['role'] = 'writer'): string[] {
  if (getProvider() === 'ollama') {
    if (process.env.OLLAMA_NO_CLOUD === '1') {
      const writer = process.env.OLLAMA_MODEL?.trim() || 'qwen3.5:4b';
      const coding = process.env.OLLAMA_CODING_MODEL?.trim() || 'qwen2.5-coder:3b';
      const judge = process.env.OLLAMA_JUDGE_MODEL?.trim() || 'deepseek-r1:7b';
      if (role === 'judge') return [judge, writer];
      if (role === 'vision') return [writer];
      return [writer, coding, judge];
    }
    const writer = process.env.OLLAMA_MODEL?.trim() || 'qwen3.5:4b';
    const fallbacks = list(process.env.OLLAMA_FALLBACK_MODELS, ['qwen2.5-coder:3b', 'deepseek-r1:7b']);
    if (role === 'vision') {
      return [...new Set([process.env.OLLAMA_VISION_MODEL?.trim() || 'qwen3.5:4b'])];
    }
    if (role === 'judge') {
      const judge = process.env.OLLAMA_JUDGE_MODEL?.trim() || 'deepseek-r1:7b';
      return [...new Set([judge, ...fallbacks, writer])];
    }
    return [...new Set([writer, ...fallbacks])];
  }
  if (role === 'vision') {
    // Multimodal model for frame review; defaults to the writer model (google/gemini-2.0-flash-001 was retired).
    return [process.env.VISION_MODEL?.trim() || process.env.OPENROUTER_MODEL?.trim() || 'openai/gpt-4o-mini'];
  }
  const judgeModel = role === 'judge' ? process.env.JUDGE_MODEL?.trim() : undefined;
  if (loadOpenRouterKeys().length === 0) {
    return [judgeModel || process.env.OPENAI_MODEL || process.env.GEMINI_MODEL || 'default'];
  }
  const fallbacks = list(process.env.OPENROUTER_FALLBACK_MODELS, []).filter((m) => allowFree() || !m.endsWith(':free'));
  const writerModel = process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini';
  if (role === 'judge') {
    // JUDGE_MODEL first, then the writer model, then only the fallbacks the user configured.
    const judgePrimary = judgeModel || writerModel;
    return [...new Set([judgePrimary, writerModel, ...fallbacks])];
  }
  return [...new Set([writerModel, ...fallbacks])];
}

const announcedModels = new Set<string>();
function announce(label: string) {
  if (!announcedModels.has(label)) {
    announcedModels.add(label);
    console.log(`[Agent] Initializing ${label}...`);
  }
}

export function getLLM(options: LLMOptions = {}) {
  const { temperature = 0.7, maxTokens = 3500, role = 'writer', model, apiKey } = options;
  const judgeModel = role === 'judge' ? process.env.JUDGE_MODEL?.trim() : undefined;
  const openRouterKey = apiKey || loadOpenRouterKeys()[0]?.value;

  if (openRouterKey) {
    const modelName = model || judgeModel || process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini';
    announce(`OpenRouter LLM (${modelName}) as ${role}`);
    return new ChatOpenAI({
      modelName,
      temperature,
      maxTokens,
      maxRetries: 1,
      timeout: Number(process.env.LLM_TIMEOUT_MS) || 120000,
      apiKey: openRouterKey,
      configuration: {
        baseURL: 'https://openrouter.ai/api/v1',
        defaultHeaders: {
                    'X-Title': 'Quantum Course Video Agent',
        },
      },
    });
  }

  if (process.env.OPENAI_API_KEY) {
    const modelName = model || judgeModel || process.env.OPENAI_MODEL || 'gpt-4o-mini';
    announce(`OpenAI LLM (${modelName}) as ${role}`);
    return new ChatOpenAI({
      modelName,
      temperature,
      maxTokens,
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  if (process.env.GOOGLE_API_KEY) {
    const modelName = model || judgeModel || process.env.GEMINI_MODEL || 'gemini-1.5-flash';
    announce(`Google Gemini LLM (${modelName}) as ${role}`);
    return new ChatGoogleGenerativeAI({
      model: modelName,
      temperature,
      maxOutputTokens: maxTokens,
      apiKey: process.env.GOOGLE_API_KEY,
    });
  }

  throw new Error(
    'No LLM API key provided! Please set OPENROUTERKEY, OPENAI_API_KEY, or GOOGLE_API_KEY in your .env file.'
  );
}

export function createVideoDirectorAgent() {
  const llm = getLLM();

  return createReactAgent({
    llm,
    tools: videoAgentTools,
    messageModifier: VIDEO_DIRECTOR_SYSTEM_PROMPT,
  });
}

export async function runVideoAgent(prompt: string) {
  console.log(`\n======================================================`);
  console.log(`[Director Agent Request]: "${prompt}"`);
  console.log(`======================================================\n`);

  const agent = createVideoDirectorAgent();

  const result = await agent.invoke(
    {
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    },
    {
      recursionLimit: 50,
    }
  );

  const lastMessage = result.messages[result.messages.length - 1];
  return {
    finalResponse: lastMessage.content,
    allMessages: result.messages,
  };
}
