import { getPipelineConfig } from './env.mjs';

const trippedProviders = new Set();

async function callOpenAICompatible({
  provider,
  system,
  user,
  temperature = 0.5,
  maxTokens = 16000,
  timeoutMs = 180000,
  json = false,
}) {
  if (!provider.apiKey) {
    throw new Error(`Missing API key for provider "${provider.name}" (${provider.baseUrl}).`);
  }

  const body = {
    model: provider.model,
    temperature,
    max_tokens: maxTokens,
    messages: [
      ...(system ? [{ role: 'system', content: system }] : []),
      { role: 'user', content: user },
    ],
  };

  if (json) {
    body.response_format = { type: 'json_object' };
  }

  for (let attempt = 1; attempt <= 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(`${provider.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${provider.apiKey}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(
          `[${provider.name}/${provider.model}] HTTP ${res.status}: ${errText.slice(0, 300)}`
        );
      }

      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (!content || typeof content !== 'string' || !content.trim()) {
        const finish = data?.choices?.[0]?.finish_reason || 'unknown';
        const usage = JSON.stringify(data?.usage || {});
        throw new Error(
          `[${provider.name}/${provider.model}] Empty completion content (finish_reason=${finish}, usage=${usage}).`
        );
      }

      return {
        text: content.trim(),
        provider: provider.name,
        model: provider.model,
        usage: data?.usage || null,
      };
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new Error(`[${provider.name}/${provider.model}] Timed out after ${timeoutMs}ms.`);
      }
      const isTransient =
        /fetch failed|ECONNRESET|ETIMEDOUT|socket|HTTP 502|HTTP 503|HTTP 504|model_unavailable|overloaded/i.test(
          err.message
        );
      if (isTransient && attempt < 2) {
        await new Promise((r) => setTimeout(r, 3000));
        continue;
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
}

/**
 * 3-tier failover chain:
 * 1. PlusVibe deepseek-v4.1-flash-1017
 * 2. Refuseless deepseek-v4.1-flash-fast
 * 3. CloseRouter deepseek/deepseek-v4.1-flash-1017
 */
async function callWithFallback({ system, user, temperature, maxTokens, json = false }) {
  const cfg = getPipelineConfig();
  const errors = [];

  for (const provider of cfg.providers) {
    if (!provider.apiKey) continue;
    if (trippedProviders.has(provider.name)) continue;

    try {
      return await callOpenAICompatible({
        provider,
        system,
        user,
        temperature,
        maxTokens,
        timeoutMs: cfg.timeoutMs,
        json,
      });
    } catch (err) {
      const isHardFailure = /HTTP 401|HTTP 402|HTTP 403|HTTP 404|insufficient|balance|credit|quota/i.test(
        err.message
      );
      if (isHardFailure) {
        trippedProviders.add(provider.name);
        console.warn(`[llm] ${provider.name} hit hard failure (${err.message}). Tripping circuit breaker and trying next provider...`);
      } else {
        console.warn(`[llm] ${provider.name} failed transiently (${err.message}). Trying next provider...`);
      }
      errors.push(err.message);
    }
  }

  throw new Error(`All configured LLM providers failed: ${errors.join(' | ')}`);
}

export async function callOps({ system, user, temperature = 0.3, maxTokens = 16000, json = false }) {
  return callWithFallback({ system, user, temperature, maxTokens, json });
}

export async function callCopy({ system, user, temperature, maxTokens = 16000, json = false }) {
  const cfg = getPipelineConfig();
  const temp = temperature !== undefined ? temperature : cfg.copyTemperature;
  return callWithFallback({ system, user, temperature: temp, maxTokens, json });
}

export function extractJson(rawText) {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    const arrStart = cleaned.indexOf('[');
    const arrEnd = cleaned.lastIndexOf(']');
    if (arrStart !== -1 && arrEnd > arrStart) {
      return JSON.parse(cleaned.slice(arrStart, arrEnd + 1));
    }
    throw new Error(`Could not parse JSON from model output: ${cleaned.slice(0, 200)}`);
  }
}
