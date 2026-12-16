import { getLLM, getModelChain, getProvider, LLMOptions } from '../agent/videoAgent.js';
import { ollamaChat } from './ollamaClient.js';
import { classifyFailure, modelHealth } from './ModelHealth.js';
import { ApiKey, keysInRotation, loadOpenRouterKeys } from './KeyPool.js';
import { ChatMessage, LlmUsage, openRouterChat, TruncatedReplyError } from './openRouterClient.js';
import { logLlmCall } from '../utils/runLogger.js';

/** Pulls the first balanced JSON object out of model output (handles <think> tags, fences and chatter). */
export function extractJson<T = unknown>(raw: string): T {
  // Strip reasoning/thinking tags emitted by models like Nemotron, DeepSeek, Qwen
  let text = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

  // If wrapped in markdown code fence, extract fence content
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    text = fenceMatch[1].trim();
  } else {
    text = text.replace(/```(?:json)?/gi, '').trim();
  }

  if (text.indexOf('{') === -1) throw new Error('No JSON object found in model output');

  // Try each '{' as a start; the first balanced segment that parses wins.
  for (let start = text.indexOf('{'); start !== -1; start = text.indexOf('{', start + 1)) {
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === '{') depth++;
      else if (ch === '}' && --depth === 0) {
        try {
          return JSON.parse(text.slice(start, i + 1)) as T;
        } catch {
          break;
        }
      }
    }
  }
  throw new Error('Unterminated or invalid JSON object in model output');
}

/** Thrown when no model/key returned any response at all (quota, outage, bad keys). */
export class LLMUnavailableError extends Error {}

export abstract class BaseAgent {
  constructor(
    public readonly name: string,
    protected readonly llmOptions: LLMOptions = {},
    /** Attempts per model before moving to the next model in the chain. */
    protected readonly maxAttempts = 2
  ) {}

  /**
   * Calls the LLM and parses a JSON object. For each model in the chain (primary + fallbacks)
   * it rotates through every OpenRouter key before moving to the next model:
   * - invalid key → key disabled; daily free quota → key's free models skipped until 00:00 UTC
   * - rate limit → next key; model down → next model; timeout → one backoff retry
   * - unparseable reply → re-asked once with the parse error
   */
  /**
   * `validate` checks the parsed object's shape (return an error message, or null when fine);
   * a wrong shape is treated like unparseable output and re-asked with the reason.
   */
  protected async invokeJson<T>(
    systemPrompt: string,
    userPrompt: string,
    images: string[] = [],
    validate?: (value: T) => string | null
  ): Promise<T> {
    const chain = getModelChain(this.llmOptions.role);
    const provider = getProvider();
    // Ollama has one account (API key or the local signed-in app), so it gets a single pseudo-key.
    const keys: Array<ApiKey | undefined> =
      provider === 'ollama' ? [{ id: 'ollama', value: '' }] : provider === 'openrouter' ? keysInRotation() : [undefined];
    const failures: string[] = [];
    let gotResponse = false;

    for (const model of chain) {
      for (const key of keys) {
        const keyId = key?.id ?? 'default';
        // Re-checked per pair: another agent may have tripped a breaker meanwhile.
        if (!modelHealth.isModelUp(model)) break;
        if (!modelHealth.isAvailable(keyId, model)) continue;

        // OpenRouter keys go through the direct client; other providers use LangChain.
        const llm = provider === 'langchain' ? getLLM({ ...this.llmOptions, model }) : null;
        let parseError = '';

        for (let attempt = 1; attempt <= this.maxAttempts; attempt++) {
          const prompt = parseError
            ? `${userPrompt}\n\nYour previous reply could not be parsed (${parseError}). Reply with ONLY one valid JSON object.`
            : userPrompt;
          // Images (data URLs) are sent as OpenAI-style content parts for vision models.
          const userContent: ChatMessage['content'] = images.length
            ? [{ type: 'text', text: prompt }, ...images.map((url) => ({ type: 'image_url' as const, image_url: { url } }))]
            : prompt;

          let raw: string;
          const startedAt = Date.now();
          let usage: LlmUsage | undefined;
          const log = (outcome: string, detail?: string) =>
            logLlmCall({ agent: this.name, model, keyId, ms: Date.now() - startedAt, outcome, detail, usage });
          try {
            if (provider === 'ollama') {
              raw = await ollamaChat(model, [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userContent },
              ], { temperature: this.llmOptions.temperature, maxTokens: this.llmOptions.maxTokens });
            } else if (key) {
              // Judges think at JUDGE_REASONING_EFFORT, writers at OPENROUTER_REASONING_EFFORT (both unset = no reasoning here).
              const reasoningEffort = this.llmOptions.role === 'judge' ? process.env.JUDGE_REASONING_EFFORT : process.env.OPENROUTER_REASONING_EFFORT;
              raw = await openRouterChat(model, key.value, [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userContent },
              ], { temperature: this.llmOptions.temperature, maxTokens: this.llmOptions.maxTokens, reasoningEffort: reasoningEffort?.trim().toLowerCase(), onUsage: (u) => { usage = u; } });
            } else {
              const response = await llm!.invoke([
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userContent as any },
              ]);
              raw = typeof response.content === 'string' ? response.content : JSON.stringify(response.content);
            }
          } catch (err: any) {
            if (err instanceof TruncatedReplyError) {
              gotResponse = true;
              parseError = 'your reply was cut off at the length limit; keep every field but be more concise';
              failures.push(`${model}/${keyId}: truncated`);
              log('truncated');
              console.warn(`[${this.name}] ${model} reply truncated at max tokens (attempt ${attempt}/${this.maxAttempts})`);
              continue;
            }
            const kind = classifyFailure(err);
            modelHealth.markFailure(keyId, model, kind);
            const msg = String(err?.message || err).split('\n')[0].slice(0, 140);
            console.warn(`[${this.name}] ${model} via ${keyId} failed (${kind}): ${msg}`);
            failures.push(`${model}/${keyId}: ${kind}`);
            log(kind, msg);
            if (kind !== 'transient' && kind !== 'other') break; // next key or model
            if (attempt < this.maxAttempts) await new Promise((r) => setTimeout(r, 1500 * 2 ** (attempt - 1)));
            continue;
          }

          gotResponse = true;
          try {
            const parsed = extractJson<T>(raw);
            const shapeError = validate?.(parsed);
            if (shapeError) throw new Error(`wrong JSON shape: ${shapeError}`);
            modelHealth.markSuccess(keyId, model);
            log('ok', `${raw.length} chars`);
            if (model !== chain[0]) console.log(`[${this.name}] Answered by fallback model ${model} via ${keyId}`);
            return parsed;
          } catch (err: any) {
            parseError = err.message;
            failures.push(`${model}/${keyId}: unparseable`);
            log('unparseable', parseError);
            console.warn(`[${this.name}] ${model} JSON parse failed (attempt ${attempt}/${this.maxAttempts}): ${parseError} | Snippet: ${raw.slice(0, 150).replace(/\n/g, ' ')}`);
          }
        }
        // Bad JSON is a model problem, not a key problem: don't burn other keys on it.
        if (parseError) break;
      }
    }

    const summary = `${this.name}: no model/key produced valid JSON (${failures.join('; ') || 'all keys and models cooling down'})`;
    throw gotResponse ? new Error(summary) : new LLMUnavailableError(summary);
  }
}
