import dotenv from 'dotenv';
dotenv.config();
import fs from 'fs';
import path from 'path';

export const KEYS_FILE = path.resolve(process.cwd(), 'openrouter_keys.txt');

export interface ApiKey {
  /** Short label for logs; never print the key itself. */
  id: string;
  value: string;
}

let cached: ApiKey[] | null = null;

/**
 * OpenRouter keys. If OPENROUTER_API_KEY or OPENROUTERKEY is set in .env,
 * it uses ONLY that key (no external files, no rotation).
 * Otherwise falls back to openrouter_keys.txt.
 */
export function loadOpenRouterKeys(): ApiKey[] {
  if (cached) return cached;

  const envKey = (process.env.OPENROUTER_API_KEY || process.env.OPENROUTERKEY || '').trim();
  if (envKey && envKey.startsWith('sk-')) {
    cached = [{ id: `envKey…${envKey.slice(-4)}`, value: envKey }];
    return cached;
  }

  const raw: string[] = [];
  if (fs.existsSync(KEYS_FILE)) {
    raw.push(...fs.readFileSync(KEYS_FILE, 'utf-8').split(/\r?\n/).map((l) => l.replace(/#.*$/, '')));
  }
  raw.push(...(process.env.OPENROUTER_KEYS || '').split(/[,\n]/));

  const values = [...new Set(raw.map((k) => k.trim()).filter((k) => k.startsWith('sk-')))];
  cached = values.map((value, i) => ({ id: `key${i + 1}…${value.slice(-4)}`, value }));
  return cached;
}

let cursor = 0;

/** All keys, starting from a rotating offset so load spreads across keys between calls. */
export function keysInRotation(): ApiKey[] {
  const keys = loadOpenRouterKeys();
  if (keys.length < 2) return keys;
  const start = cursor++ % keys.length;
  return [...keys.slice(start), ...keys.slice(0, start)];
}
