import { ChatMessage, OpenRouterError, TruncatedReplyError } from './openRouterClient.js';

/**
 * Ollama chat client (native /api/chat, non-streaming).
 *
 * - With OLLAMA_API_KEY: calls Ollama Cloud directly at https://ollama.com (model names as listed,
 *   e.g. "glm-5.3-flash").
 * - Without a key: calls the local Ollama app at OLLAMA_HOST (default http://localhost:11434). Cloud
 *   models then need `ollama signin` and the ":cloud" name form (e.g. "glm-5.3-flash:cloud"), which
 *   is added automatically for names without a tag.
 *
 * Failures become errors with an HTTP `status`, so the existing key/model rotation can classify them.
 */
export function ollamaBaseUrl(): string {
  if (process.env.OLLAMA_NO_CLOUD === '1') {
    return (process.env.OLLAMA_HOST?.trim() || 'http://localhost:11434').replace(/\/+$/, '');
  }
  if (process.env.OLLAMA_API_KEY?.trim()) return 'https://ollama.com';
  return (process.env.OLLAMA_HOST?.trim() || 'http://localhost:11434').replace(/\/+$/, '');
}

export function ollamaModelName(model: string): string {
  if (process.env.OLLAMA_NO_CLOUD === '1' || process.env.OLLAMA_LOCAL_CLOUD === 'off') {
    return model.replace(/:cloud$/, '').replace(/-cloud$/, '');
  }
  const local = !process.env.OLLAMA_API_KEY?.trim();
  // Local app + cloud model: "glm-5.3-flash" → "glm-5.3-flash:cloud", "gemma4:31b" → "gemma4:31b-cloud".
  // Set OLLAMA_LOCAL_CLOUD=off to use models pulled onto this machine under their plain names.
  if (!local || /cloud$/.test(model)) return model;
  return model.includes(':') ? `${model}-cloud` : `${model}:cloud`;
}

export async function ollamaChat(
  model: string,
  messages: ChatMessage[],
  options: { temperature?: number; maxTokens?: number; timeoutMs?: number } = {}
): Promise<string> {
  const timeoutMs = options.timeoutMs ?? (Number(process.env.LLM_TIMEOUT_MS) || 300000);
  const key = process.env.OLLAMA_API_KEY?.trim();

  // Ollama takes images as raw base64 on the message, not as content parts.
  const converted = messages.map((m) => {
    if (typeof m.content === 'string') return { role: m.role, content: m.content };
    const text = m.content.filter((p): p is { type: 'text'; text: string } => p.type === 'text').map((p) => p.text).join('\n');
    const images = m.content
      .filter((p): p is { type: 'image_url'; image_url: { url: string } } => p.type === 'image_url')
      .map((p) => p.image_url.url.replace(/^data:[^;]+;base64,/, ''));
    return { role: m.role, content: text, ...(images.length ? { images } : {}) };
  });

  let res: Response;
  try {
    res = await fetch(`${ollamaBaseUrl()}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
      body: JSON.stringify({
        model: ollamaModelName(model),
        messages: converted,
        stream: false,
        options: { temperature: options.temperature, num_predict: options.maxTokens },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err: any) {
    const reason = err?.name === 'TimeoutError' ? 'timed out' : err?.cause?.code === 'ECONNREFUSED' ? 'connection refused (is Ollama running?)' : err?.message || err;
    throw new OpenRouterError(`request failed: ${reason}`, 0);
  }

  const body: any = await res.json().catch(() => null);
  if (!res.ok || body?.error) {
    const msg = String(body?.error || res.statusText || 'unknown error');
    // Missing local model/signin should rotate to the next model, not retry forever.
    const status = res.status === 200 ? 502 : res.status;
    throw new OpenRouterError(`${status} ${msg}`, status);
  }
  const content = body?.message?.content;
  if (body?.done_reason === 'length') throw new TruncatedReplyError(String(content || ''));
  if (typeof content !== 'string' || !content.trim()) {
    throw new OpenRouterError(`502 empty completion (done_reason=${body?.done_reason || 'unknown'})`, 502);
  }
  return content;
}
