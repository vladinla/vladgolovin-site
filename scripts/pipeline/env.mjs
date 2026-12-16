import fs from 'node:fs';
import path from 'node:path';

/**
 * Zero-dependency .env loader. Loads astro-site/.env into process.env
 * without overriding variables already set in the shell environment.
 */
export function loadEnv(envPath = path.resolve('.env')) {
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

function resolveProviderApiKey(providerName) {
  const normalized = String(providerName || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_');
  if (!normalized) return '';
  return process.env[`${normalized}_API_KEY`] || '';
}

export function getPipelineConfig() {
  loadEnv();
  const primaryName = process.env.PRIMARY_PROVIDER || 'refuseless';
  const fallback1Name = process.env.FALLBACK1_PROVIDER || 'plusvibe';
  const fallback2Name = process.env.FALLBACK2_PROVIDER || 'closerouter';

  const providers = [
    {
      name: primaryName,
      baseUrl: (process.env.PRIMARY_BASE_URL || 'https://api.refuseless.com/v1').replace(/\/+$/, ''),
      model: process.env.PRIMARY_MODEL || 'deepseek-v4.1-flash-1214',
      apiKey: resolveProviderApiKey(primaryName),
    },
    {
      name: fallback1Name,
      baseUrl: (process.env.FALLBACK1_BASE_URL || 'https://plusvibeapi.ru/v1').replace(/\/+$/, ''),
      model: process.env.FALLBACK1_MODEL || 'deepseek-v4.1-flash-1214',
      apiKey: resolveProviderApiKey(fallback1Name),
    },
    {
      name: fallback2Name,
      baseUrl: (process.env.FALLBACK2_BASE_URL || 'https://api.closerouter.dev/v1').replace(/\/+$/, ''),
      model: process.env.FALLBACK2_MODEL || 'deepseek/deepseek-v4.1-flash-1214',
      apiKey: resolveProviderApiKey(fallback2Name),
    },
  ];

  return {
    providers,
    primary: providers[0],
    copyTemperature: Number(process.env.COPY_TEMPERATURE || 1.0),
    timeoutMs: Number(process.env.LLM_TIMEOUT_MS || 180000),
    maxRepairAttempts: Number(process.env.MAX_REPAIR_ATTEMPTS || 3),
    autoGitPush: String(process.env.AUTO_GIT_PUSH || 'false').toLowerCase() === 'true',
  };
}
