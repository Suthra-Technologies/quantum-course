/**
 * Minimal OpenRouter chat client. Used instead of LangChain for OpenRouter calls because
 * OpenRouter can answer HTTP 200 with an `error` body (upstream failure), which LangChain
 * turns into "Cannot read properties of undefined (reading 'message')". Here every failure
 * becomes an Error with a real `status`, so key/model rotation can classify it.
 */
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | Array<{ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }>;
}

export class OpenRouterError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

/** The reply hit max_tokens. Carries the partial text so callers can ask for a shorter answer. */
export class TruncatedReplyError extends Error {
  constructor(public readonly partial: string) {
    super('reply was cut off at the token limit');
  }
}

/** Token counts and dollar cost of one request, as reported by OpenRouter (reasoning tokens are part of outputTokens). */
export interface LlmUsage {
  inputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  costUsd: number;
}

export async function openRouterChat(
  model: string,
  apiKey: string,
  messages: ChatMessage[],
  options: { temperature?: number; maxTokens?: number; timeoutMs?: number; reasoningEffort?: string; onUsage?: (u: LlmUsage) => void } = {}
): Promise<string> {
  const thinking = !!options.reasoningEffort && options.reasoningEffort !== 'none';
  const timeoutMs = options.timeoutMs ?? (Number(process.env.LLM_TIMEOUT_MS) || (thinking ? 600000 : 180000));
  let res: Response;
  try {
    res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
                'X-Title': 'Quantum Course Video Agent',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: options.temperature,
        // Reasoning tokens count toward max_tokens: respect options.maxTokens or OPENROUTER_MAX_TOKENS, avoiding excessive 32k pre-auth holds.
        usage: { include: true }, // asks OpenRouter to report the dollar cost with the token counts
        max_tokens: Number(process.env.OPENROUTER_MAX_TOKENS) || options.maxTokens || 4000,
        // OpenRouter's unified reasoning switch (ignored by models that cannot think); thinking stays out of the content.
        ...(options.reasoningEffort && options.reasoningEffort !== 'none' && { reasoning: { effort: options.reasoningEffort, exclude: true } }),
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err: any) {
    throw new OpenRouterError(`request failed: ${err?.name === 'TimeoutError' ? 'timed out' : err?.message || err}`, 0);
  }

  const body: any = await res.json().catch(() => null);
  if (!res.ok || body?.error) {
    const status = Number(body?.error?.code) || res.status || 0;
    const meta = body?.error?.metadata?.raw ? ` (${String(body.error.metadata.raw).slice(0, 120)})` : '';
    throw new OpenRouterError(`${status} ${body?.error?.message || res.statusText || 'unknown error'}${meta}`, status);
  }
  if (body?.usage && options.onUsage) {
    options.onUsage({
      inputTokens: Number(body.usage.prompt_tokens) || 0,
      outputTokens: Number(body.usage.completion_tokens) || 0,
      reasoningTokens: Number(body.usage.completion_tokens_details?.reasoning_tokens) || 0,
      costUsd: Number(body.usage.cost) || 0,
    });
  }
  const choice = body?.choices?.[0];
  if (choice?.error) {
    throw new OpenRouterError(`${choice.error.code || 502} ${choice.error.message || 'provider error'}`, Number(choice.error.code) || 502);
  }
  const content = choice?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    // Reasoning models occasionally spend the whole budget thinking and return no answer.
    throw new OpenRouterError(`502 empty completion (finish_reason=${choice?.finish_reason || 'unknown'})`, 502);
  }
  if (choice?.finish_reason === 'length') {
    // Cut off by max_tokens: a half JSON object is worse than no answer.
    throw new TruncatedReplyError(content);
  }
  return content;
}
