export type FailureKind = 'invalid_key' | 'daily_quota' | 'rate_limit' | 'unavailable' | 'transient' | 'other';

const COOLDOWN_MS: Record<Exclude<FailureKind, 'invalid_key' | 'daily_quota'>, number> = {
  rate_limit: 60 * 1000,
  unavailable: 5 * 60 * 1000, // model removed, no endpoints, provider down
  transient: 20 * 1000, // timeouts, dropped connections
  other: 0,
};

export function classifyFailure(err: any): FailureKind {
  const msg = String(err?.message || err || '').toLowerCase();
  const status = Number(err?.status ?? err?.response?.status);
  if (status === 401 || msg.includes('401') || msg.includes('user not found') || msg.includes('invalid api key') || msg.includes('no auth credentials')) {
    return 'invalid_key';
  }
  if (msg.includes('free-models-per-day')) return 'daily_quota';
  if (status === 429 || msg.includes('429') || msg.includes('rate limit')) return 'rate_limit';
  if ([400, 402, 403, 404].includes(status) || msg.includes('no endpoints') || msg.includes('not a valid model') || msg.includes('not found')) {
    return 'unavailable';
  }
  if (status >= 500 || msg.includes('timeout') || msg.includes('timed out') || msg.includes('econnreset') || msg.includes('aborted') || msg.includes("reading 'message'")) {
    return 'transient';
  }
  return 'other';
}

/** OpenRouter's free daily quota resets at 00:00 UTC. */
function nextUtcMidnight(): number {
  const d = new Date();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
}

/**
 * Process-wide circuit breaker shared by every agent. Tracks cooldowns per key+model
 * (rate limits), per key (daily free quota, invalid key) and per model (model down for everyone).
 */
class ModelHealthRegistry {
  private readonly until = new Map<string, number>();

  private blocked(slot: string) {
    return (this.until.get(slot) ?? 0) > Date.now();
  }

  private block(slot: string, at: number) {
    this.until.set(slot, Math.max(at, this.until.get(slot) ?? 0));
  }

  public isAvailable(keyId: string, model: string): boolean {
    if (this.blocked(`key:${keyId}`) || this.blocked(`model:${model}`) || this.blocked(`pair:${keyId}|${model}`)) return false;
    return !(model.endsWith(':free') && this.blocked(`freequota:${keyId}`));
  }

  public isModelUp(model: string): boolean {
    return !this.blocked(`model:${model}`);
  }

  public markFailure(keyId: string, model: string, kind: FailureKind) {
    const now = Date.now();
    switch (kind) {
      case 'invalid_key':
        this.block(`key:${keyId}`, Number.MAX_SAFE_INTEGER);
        break;
      case 'daily_quota':
        // The free quota belongs to the key's account: block its ':free' models until reset.
        this.block(`freequota:${keyId}`, nextUtcMidnight());
        break;
      case 'unavailable':
        this.block(`model:${model}`, now + COOLDOWN_MS.unavailable);
        break;
      case 'rate_limit':
      case 'transient':
        this.block(`pair:${keyId}|${model}`, now + COOLDOWN_MS[kind]);
        break;
    }
  }

  /** Milliseconds until at least one key+model pair is usable again (0 = usable now). */
  public msUntilAnyAvailable(keyIds: string[], models: string[]): number {
    const now = Date.now();
    const left = (slot: string) => Math.max(0, (this.until.get(slot) ?? 0) - now);
    let min = Infinity;
    for (const k of keyIds) {
      for (const m of models) {
        const wait = Math.max(
          left(`key:${k}`),
          left(`model:${m}`),
          left(`pair:${k}|${m}`),
          m.endsWith(':free') ? left(`freequota:${k}`) : 0
        );
        min = Math.min(min, wait);
      }
    }
    return min === Infinity ? 0 : min;
  }

  public markSuccess(keyId: string, model: string) {
    this.until.delete(`pair:${keyId}|${model}`);
    this.until.delete(`model:${model}`);
  }
}

export const modelHealth = new ModelHealthRegistry();
