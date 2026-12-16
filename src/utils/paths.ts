import path from 'path';
import fs from 'fs';

export const ROOT_DIR = process.cwd();
export const OUTPUT_DIR = path.resolve(ROOT_DIR, process.env.OUTPUT_DIR || 'output');
export const ASSETS_DIR = path.resolve(ROOT_DIR, 'assets');
export const TEMP_DIR = path.resolve(OUTPUT_DIR, 'temp');

// Ensure necessary directories exist
export function ensureDirs() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
  if (!fs.existsSync(ASSETS_DIR)) {
    fs.mkdirSync(ASSETS_DIR, { recursive: true });
  }
  if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
  }
}

ensureDirs();
