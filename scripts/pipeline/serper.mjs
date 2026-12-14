import { loadEnv } from './env.mjs';
import { BRAVE_DOMAIN_GROUPS, CLUSTER_NEWS_QUERIES } from './brave.mjs';

const SERPER_BASE_URL = 'https://google.serper.dev';

export const CLUSTER_PAA_SEEDS = {
  revenue: 'B2B positioning demand generation why enterprise deals stall',
  markets: 'international B2B market entry local positioning partner marketing',
  systems: 'B2B marketing attribution MQL SQL handoff sales marketing alignment',
};

function cleanText(text) {
  return String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getApiKey() {
  loadEnv();
  return (process.env.SERPER_API_KEY || '').trim();
}

export async function serperFetch(endpoint, payload = {}, timeoutMs = 12000) {
  const apiKey = getApiKey();
  if (!apiKey) return null;

  const url = `${SERPER_BASE_URL}/${endpoint}`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': apiKey,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      console.warn(`[serper] ${endpoint} HTTP ${res.status}; falling back gracefully.`);
      return null;
    }
    return await res.json();
  } catch (err) {
    console.warn(`[serper] ${endpoint} failed (${err.message}); falling back gracefully.`);
    return null;
  }
}

/**
 * Primary engine for Stage 1 SERP Brief: live Google Page 1 organic results,
 * People Also Ask questions, Related Searches, and Answer Box / Featured Snippet.
 */
export async function serperSerpBrief(targetQuery, count = 6) {
  const data = await serperFetch('search', {
    q: targetQuery,
    num: Math.max(count + 2, 8),
    gl: 'us',
    hl: 'en',
  });
  if (!data) return null;

  const topResults = (data.organic || [])
    .filter((r) => r?.link && !String(r.link).includes('vladgolovin.com'))
    .slice(0, count)
    .map((r) => ({
      title: cleanText(r.title),
      url: r.link,
      description: cleanText(r.snippet).slice(0, 220),
    }));

  const faq = (data.peopleAlsoAsk || [])
    .slice(0, 6)
    .map((p) => ({
      question: cleanText(p.question),
      answer: cleanText(p.snippet).slice(0, 200),
    }))
    .filter((p) => p.question);

  const relatedSearches = (data.relatedSearches || [])
    .slice(0, 8)
    .map((r) => cleanText(r.query))
    .filter(Boolean);

  const answerBox = data.answerBox
    ? {
        title: cleanText(data.answerBox.title),
        snippet: cleanText(data.answerBox.snippet || data.answerBox.answer).slice(0, 260),
        link: data.answerBox.link || '',
      }
    : null;

  if (topResults.length === 0 && faq.length === 0 && relatedSearches.length === 0) {
    return null;
  }

  return {
    provider: 'serper',
    topResults,
    discussions: [],
    faq,
    relatedSearches,
    answerBox,
  };
}

/**
 * Fallback engine for domain-scoped primary authority source discovery.
 */
export async function serperAuthoritySources(cluster, targetQuery, count = 8) {
  const domainFilter = BRAVE_DOMAIN_GROUPS[cluster] || BRAVE_DOMAIN_GROUPS.revenue;
  const data = await serperFetch('search', {
    q: `${targetQuery} ${domainFilter}`,
    num: count,
    gl: 'us',
    hl: 'en',
  });
  if (!data) return [];

  return (data.organic || [])
    .filter((r) => Boolean(r?.link))
    .slice(0, count)
    .map((r) => ({
      url: r.link,
      label: cleanText(r.title),
      snippet: cleanText(r.snippet),
      extraSnippets: [],
      publishedAge: r.date || '',
      origin: 'serper-live',
    }));
}

/**
 * Fallback engine for timely cluster news (past month via Google News).
 */
export async function serperClusterNews(cluster, count = 6) {
  const query = CLUSTER_NEWS_QUERIES[cluster];
  if (!query) return [];

  const data = await serperFetch('news', {
    q: query,
    num: count,
    tbs: 'qdr:m',
    gl: 'us',
    hl: 'en',
  });
  if (!data) return [];

  return (data.news || [])
    .slice(0, count)
    .map((r) => ({
      title: cleanText(r.title),
      description: cleanText(r.snippet).slice(0, 180),
      source: cleanText(r.source),
      age: r.date || '',
    }))
    .filter((r) => r.title);
}

/**
 * Lightweight Google People Also Ask + Related Searches mining for topic-radar.mjs.
 * Uses 1 Serper credit per cluster.
 */
export async function serperClusterPaa(cluster) {
  const query = CLUSTER_PAA_SEEDS[cluster];
  if (!query) return { questions: [], related: [] };

  const data = await serperFetch('search', {
    q: query,
    num: 5,
    gl: 'us',
    hl: 'en',
  });
  if (!data) return { questions: [], related: [] };

  const questions = (data.peopleAlsoAsk || [])
    .map((p) => cleanText(p.question))
    .filter(Boolean)
    .slice(0, 6);

  const related = (data.relatedSearches || [])
    .map((r) => cleanText(r.query))
    .filter(Boolean)
    .slice(0, 6);

  return { questions, related };
}
