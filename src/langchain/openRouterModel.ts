import { ChatOpenAI } from '@langchain/openai';
import type { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { loadOpenRouterKeys } from '../agentic/KeyPool.js';
import { logLlmCall, runCostUsd } from '../utils/runLogger.js';

/** Hard dollar cap for one run (--max-usd / LANGCHAIN_MAX_USD). No request is sent once the run has spent it. */
export const spendCapUsd = () => Number(process.env.LANGCHAIN_MAX_USD) || 0;
export const overSpendCap = () => spendCapUsd() > 0 && runCostUsd() >= spendCapUsd();
export class SpendCapError extends Error {}

/**
 * LangChain chat models for OpenRouter, configured only from .env:
 *   OPENROUTER_MODEL            writer model (first choice)
 *   OPENROUTER_FALLBACK_MODELS  comma-separated models tried next, in order
 *   JUDGE_MODEL                 reviewer model (defaults to the first fallback, so the writer never grades itself)
 *   OPENROUTER_API_KEY / OPENROUTER_KEYS / openrouter_keys.txt   keys (rotated on failure)
 *   OPENROUTER_REASONING_EFFORT writer/planner thinking: high (default) | medium | low | none
 *   JUDGE_REASONING_EFFORT      reviewer thinking: medium (default) | high | low | none
 *   OPENROUTER_MAX_TOKENS       reply budget incl. reasoning tokens (default 32000)
 *
 * Every (model, key) pair is one ChatOpenAI; they are chained with LangChain's withFallbacks, so a rate limit,
 * outage or empty reply on one pair moves to the next key, then the next model.
 */
export const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

export type ModelRole = 'writer' | 'judge';

/** OpenRouter ids look like "vendor/model[:variant]"; anything else (e.g. a pasted placeholder) is a config mistake. */
function checkId(variable: string, id: string): string {
  if (!/^[\w.-]+\/[\w.:-]+$/.test(id)) throw new Error(`${variable} in .env is not an OpenRouter model id: "${id}" (expected vendor/model, see openrouter.ai/models)`);
  return id;
}

/** Free-tier ids (":free") are never used unless ALLOW_FREE_MODELS=true: a paid run must not degrade silently. */
export const allowFree = () => /^(1|true|yes)$/i.test(process.env.ALLOW_FREE_MODELS?.trim() || '');

function list(variable: string, value: string | undefined): string[] {
  return (value || '').split(',').map((m) => m.trim()).filter(Boolean).map((m) => checkId(variable, m))
    .filter((m) => allowFree() || !m.endsWith(':free'));
}

/** Model ids for a role, from .env only. */
export function openRouterModels(role: ModelRole): string[] {
  const writer = process.env.OPENROUTER_MODEL?.trim();
  if (!writer) throw new Error('OPENROUTER_MODEL is not set in .env');
  checkId('OPENROUTER_MODEL', writer);
  const fallbacks = list('OPENROUTER_FALLBACK_MODELS', process.env.OPENROUTER_FALLBACK_MODELS);
  if (role === 'judge') {
    const judgeEnv = process.env.JUDGE_MODEL?.trim();
    const judge = (judgeEnv && checkId('JUDGE_MODEL', judgeEnv)) || fallbacks[0] || writer;
    return [...new Set([judge, ...fallbacks, writer])];
  }
  return [...new Set([writer, ...fallbacks])];
}

/**
 * OpenRouter sometimes answers HTTP 200 with { "error": {...} } (upstream failure) or with no choices.
 * LangChain then crashes on a missing field instead of failing over, so such replies are rewritten
 * into real HTTP errors here, with the upstream status (429 stays 429, everything else becomes 502).
 */
const openRouterFetch: typeof fetch = async (input, init) => {
  if (overSpendCap()) throw new SpendCapError(`Spend cap reached: $${runCostUsd().toFixed(4)} of $${spendCapUsd().toFixed(2)}`);
  // Ask OpenRouter to report the dollar cost of the request with its token counts.
  let model = '';
  if (typeof init?.body === 'string') {
    try {
      const req = JSON.parse(init.body);
      model = req.model || '';
      init = { ...init, body: JSON.stringify({ ...req, usage: { include: true } }) };
    } catch { /* not JSON: send as is */ }
  }
  const started = Date.now();
  const res = await fetch(input, init);
  if (!res.ok || !(res.headers.get('content-type') || '').includes('application/json')) return res;
  const text = await res.text();
  let body: any;
  try {
    body = JSON.parse(text);
  } catch {
    return new Response(text, { status: 502, statusText: 'invalid JSON from OpenRouter' });
  }
  const u = body?.usage;
  logLlmCall({
    agent: 'LangChain', model: body?.model || model, keyId: '', ms: Date.now() - started, outcome: body?.error ? 'error' : 'ok',
    usage: u ? { inputTokens: Number(u.prompt_tokens) || 0, outputTokens: Number(u.completion_tokens) || 0, reasoningTokens: Number(u.completion_tokens_details?.reasoning_tokens) || 0, costUsd: Number(u.cost) || 0 } : undefined,
  });
  const choice = body?.choices?.[0];
  const content = choice?.message?.content;
  const empty = typeof content !== 'string' || !content.trim();
  const truncated = choice?.finish_reason === 'length';

  if (body?.error || !Array.isArray(body?.choices) || !body.choices.length || choice?.error || empty || (truncated && !content.includes('}'))) {
    const code = Number(body?.error?.code) || Number(choice?.error?.code);
    const status = code === 429 ? 429 : code >= 400 && code < 600 ? code : 502;
    const reason = empty
      ? `OpenRouter returned empty completion (finish_reason=${choice?.finish_reason || 'unknown'})`
      : truncated
      ? 'OpenRouter reply cut off at max_tokens limit'
      : 'OpenRouter returned no choices';
    const message = body?.error?.message || choice?.error?.message || reason;
    return new Response(JSON.stringify({ error: { message, code: status } }), { status, headers: { 'content-type': 'application/json' } });
  }
  // The body is already decoded: drop the original encoding/length headers or the client waits for bytes that never come.
  const headers = new Headers(res.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  return new Response(text, { status: res.status, headers });
};

export interface ModelOptions {
  temperature?: number;
  maxTokens?: number;
}

export type ReasoningEffort = 'high' | 'medium' | 'low' | 'none';

/** Reasoning effort for a role, from .env. OpenRouter passes it to models that can think and ignores it elsewhere. */
export function reasoningEffort(role: ModelRole): ReasoningEffort {
  const raw = (role === 'judge' ? process.env.JUDGE_REASONING_EFFORT : process.env.OPENROUTER_REASONING_EFFORT)?.trim().toLowerCase();
  const fallback: ReasoningEffort = role === 'judge' ? 'medium' : 'high';
  return (['high', 'medium', 'low', 'none'] as const).find((e) => e === raw) ?? fallback;
}

/** A single runnable chat model for a role: every model × every key, as one fallback chain. */
export function openRouterChat(role: ModelRole, options: ModelOptions = {}): BaseChatModel {
  const keys = loadOpenRouterKeys();
  if (!keys.length) throw new Error('No OpenRouter key: set OPENROUTER_API_KEY in .env or add keys to openrouter_keys.txt');
  const effort = reasoningEffort(role);
  // Thinking models need room for both reasoning and completion tokens.
  const defaultTokens = role === 'judge' ? 6000 : effort === 'high' ? 24000 : 16000;
  const maxTokens = options.maxTokens ?? (Number(process.env.OPENROUTER_MAX_TOKENS) || defaultTokens);
  const timeout = Number(process.env.LLM_TIMEOUT_MS) || (effort === 'none' ? 120000 : 300000);

  const pairs = openRouterModels(role).flatMap((model) =>
    keys.map(
      (key) =>
        new ChatOpenAI({
          model,
          apiKey: key.value,
          temperature: options.temperature ?? (role === 'judge' ? 0.1 : 0.5),
          maxTokens,
          timeout,
          // OpenRouter's unified reasoning switch; the thinking stays out of the reply content.
          modelKwargs: effort === 'none' ? {} : { reasoning: { effort, exclude: true } },
          // One attempt per pair: failing over to the next key/model beats retrying a rate-limited one.
          maxRetries: 0,
          configuration: {
            baseURL: OPENROUTER_BASE_URL,
            fetch: openRouterFetch,
            defaultHeaders: { 'X-Title': 'Quantum Course Video Agent' },
            timeout,
          },
        })
    )
  );
  const [first, ...rest] = pairs;
  return (rest.length ? first.withFallbacks({ fallbacks: rest }) : first) as unknown as BaseChatModel;
}
