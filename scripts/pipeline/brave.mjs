import { loadEnv } from './env.mjs';

const BRAVE_BASE_URL = 'https://api.search.brave.com/res/v1';
const MIN_REQUEST_INTERVAL_MS = 1100;

let lastRequestAt = 0;

export const BRAVE_DOMAIN_GROUPS = {
  revenue:
    '(site:hbr.org OR site:gartner.com OR site:mckinsey.com OR site:bain.com OR site:forrester.com OR site:bcg.com OR site:deloitte.com OR site:salesforce.com)',
  markets:
    '(site:trade.gov OR site:jetro.go.jp OR site:oecd.org OR site:worldbank.org OR site:ifr.org OR site:census.gov OR site:mckinsey.com OR site:hbr.org OR site:bain.com)',
  systems:
    '(site:hbr.org OR site:gartner.com OR site:mckinsey.com OR site:sloanreview.mit.edu OR site:deloitte.com OR site:salesforce.com OR site:bls.gov OR site:forrester.com)',
};

export const CLUSTER_NEWS_QUERIES = {
  revenue: 'B2B positioning OR demand generation OR enterprise pricing OR sales pipeline',
  markets: 'US Japan trade OR international B2B marketing OR partner channels OR industrial robotics',
  systems: 'B2B marketing attribution OR sales marketing alignment OR ABM OR AI sales automation',
};

function stripHtml(text) {
  return String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function getApiKey() {
  loadEnv();
  return (process.env.BRAVE_API_KEY || '').trim();
}

async function braveFetch(endpoint, params = {}, timeoutMs = 10000) {
  const apiKey = getApiKey();
  if (!apiKey) return null;

  // Polite throttle so sequential calls never trip 1 req/sec free-tier caps
  const now = Date.now();
  const waitMs = MIN_REQUEST_INTERVAL_MS - (now - lastRequestAt);
  if (waitMs > 0) {
    await new Promise((r) => setTimeout(r, waitMs));
  }
  lastRequestAt = Date.now();

  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      qs.set(k, String(v));
    }
  }

  const url = `${BRAVE_BASE_URL}/${endpoint}?${qs.toString()}`;
  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'X-Subscription-Token': apiKey,
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      console.warn(`[brave] ${endpoint} HTTP ${res.status}; falling back gracefully.`);
      return null;
    }
    return await res.json();
  } catch (err) {
    console.warn(`[brave] ${endpoint} failed (${err.message}); falling back gracefully.`);
    return null;
  }
}

/**
 * Option 1: Domain-scoped primary source discovery with extra text excerpts
 * so the writer gets real verifiable numbers and publication dates.
 */
export async function searchAuthoritySources(cluster, targetQuery, count = 8) {
  const domainFilter = BRAVE_DOMAIN_GROUPS[cluster] || BRAVE_DOMAIN_GROUPS.revenue;
  const data = await braveFetch('web/search', {
    q: `${targetQuery} ${domainFilter}`,
    count,
    search_lang: 'en',
    extra_snippets: 'true',
  });
  if (!data) return [];

  const results = data?.web?.results || [];
  return results
    .filter((r) => Boolean(r?.url))
    .map((r) => {
      const extraSnippets = Array.isArray(r.extra_snippets)
        ? r.extra_snippets.map(stripHtml).filter(Boolean).slice(0, 3)
        : [];
      return {
        url: r.url,
        label: stripHtml(r.title),
        snippet: stripHtml(r.description),
        extraSnippets,
        publishedAge: r.page_age || r.age || '',
      };
    });
}

/**
 * Option 2: Live SERP landscape + discussion/FAQ signals for a target query
 * so Stage 1 deliberately differentiates from generic page-1 content.
 */
export async function searchSerpBrief(targetQuery, count = 6) {
  const data = await braveFetch('web/search', {
    q: targetQuery,
    count,
    search_lang: 'en',
  });
  if (!data) return null;

  const topResults = (data?.web?.results || [])
    .filter((r) => r?.url && !String(r.url).includes('vladgolovin.com'))
    .slice(0, count)
    .map((r) => ({
      title: stripHtml(r.title),
      url: r.url,
      description: stripHtml(r.description).slice(0, 220),
    }));

  const discussions = (data?.discussions?.results || [])
    .slice(0, 4)
    .map((d) => ({
      title: stripHtml(d.title || d.data?.question),
      snippet: stripHtml(d.description || d.data?.top_comment).slice(0, 180),
    }))
    .filter((d) => d.title);

  const faq = (data?.faq?.results || [])
    .slice(0, 4)
    .map((f) => ({
      question: stripHtml(f.question),
      answer: stripHtml(f.answer).slice(0, 180),
    }))
    .filter((f) => f.question);

  if (topResults.length === 0 && discussions.length === 0 && faq.length === 0) {
    return null;
  }

  return { topResults, discussions, faq };
}

/**
 * Option 3: Timely news scan per cluster (past month) for topic-radar.mjs.
 */
export async function searchClusterNews(cluster, count = 6) {
  const query = CLUSTER_NEWS_QUERIES[cluster];
  if (!query) return [];

  const data = await braveFetch('news/search', {
    q: query,
    count,
    freshness: 'pm',
    search_lang: 'en',
  });
  if (!data) return [];

  return (data?.results || [])
    .slice(0, count)
    .map((r) => ({
      title: stripHtml(r.title),
      description: stripHtml(r.description).slice(0, 180),
      source: stripHtml(r.meta_url?.hostname || r.source || ''),
      age: r.age || r.page_age || '',
    }))
    .filter((r) => r.title);
}
