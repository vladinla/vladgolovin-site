import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPipelineConfig } from './env.mjs';
import { callOps, extractJson } from './llm.mjs';
import { searchClusterNews, searchClusterPaa } from './search.mjs';

const NOTES_DIR = path.resolve('src/content/notes');
const FACTS_PATH = path.resolve('src/data/facts.json');
const QUEUE_PATH = path.resolve('src/data/topics-queue.json');
const GSC_PATH = path.resolve('src/data/gsc-queries.json');
const SOCIAL_POSTS_DIR = path.resolve('../social media posts');

const STOPWORDS = new Set([
  'a', 'an', 'the', 'of', 'for', 'to', 'in', 'on', 'at', 'by', 'with', 'how', 'your', 'is', 'not',
]);

const AUTOCOMPLETE_SEEDS = {
  revenue: [
    'b2b sales pipeline',
    'b2b deals stuck',
    'b2b pricing strategy',
    'enterprise sales negotiation',
    'b2b positioning strategy',
    'b2b demand generation strategy',
    'b2b value proposition messaging',
    'b2b icp definition',
  ],
  markets: [
    'us market entry',
    'japan market entry',
    'b2b international expansion',
    'find b2b distributors',
    'international b2b marketing strategy',
    'b2b partner marketing',
    'localize b2b messaging',
  ],
  systems: [
    'why crm fails',
    'sales marketing alignment',
    'ai sales automation',
    'b2b marketing attribution',
    'mql vs sql handoff',
    'b2b content marketing roi',
    'account based marketing b2b',
    'founder led sales',
  ],
};

function sanitizeSlug(raw) {
  const words = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter((w) => w && !STOPWORDS.has(w) && !/^20\d\d$/.test(w));
  const trimmed = words.slice(0, 6);
  if (trimmed.length < 3) return null;
  return trimmed.join('-');
}

function readExistingNotes() {
  if (!fs.existsSync(NOTES_DIR)) return [];
  return fs
    .readdirSync(NOTES_DIR)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const content = fs.readFileSync(path.join(NOTES_DIR, f), 'utf8');
      const slug = (content.match(/^noteSlug:\s*["']?([^"'\r\n]+)["']?/m) || [])[1] || f.replace(/\.md$/, '');
      const h1 = (content.match(/^h1:\s*["']?([^"'\r\n]+)["']?/m) || [])[1] || '';
      const cluster = (content.match(/^cluster:\s*["']?([^"'\r\n]+)["']?/m) || [])[1] || '';
      return { slug: slug.trim(), h1: h1.trim(), cluster: cluster.trim() };
    });
}

function readQueue() {
  if (!fs.existsSync(QUEUE_PATH)) return { updatedAt: null, topics: [] };
  try {
    return JSON.parse(fs.readFileSync(QUEUE_PATH, 'utf8'));
  } catch {
    return { updatedAt: null, topics: [] };
  }
}

function mineSocialPosts(limit = 25) {
  if (!fs.existsSync(SOCIAL_POSTS_DIR)) return [];
  const files = fs
    .readdirSync(SOCIAL_POSTS_DIR)
    .filter((f) => f.endsWith('.txt') || f.endsWith('.md'))
    .slice(0, limit);

  return files.map((f) => {
    const text = fs.readFileSync(path.join(SOCIAL_POSTS_DIR, f), 'utf8').replace(/\s+/g, ' ').trim();
    return {
      source: 'social-archive',
      title: f.replace(/\.(txt|md)$/i, ''),
      snippet: text.slice(0, 220),
    };
  });
}

async function fetchGoogleAutocomplete(prefix) {
  try {
    const url = `https://suggestqueries.google.com/complete/search?client=firefox&q=${encodeURIComponent(prefix)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.[1]) ? data[1].slice(0, 6) : [];
  } catch {
    return [];
  }
}

async function fetchRedditPainPoints(subreddit) {
  try {
    const url = `https://www.reddit.com/r/${subreddit}/hot.rss?limit=15`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'application/atom+xml,application/xml,text/xml',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const titles = [...xml.matchAll(/<entry>[\s\S]*?<title>([\s\S]*?)<\/title>/gi)]
      .map((m) => m[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim())
      .filter((t) => t.length > 20 && t.length < 180)
      .slice(0, 10);
    return titles;
  } catch {
    return [];
  }
}

async function fetchHnPainPoints(query) {
  try {
    const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=10`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const data = await res.json();
    return (data?.hits || [])
      .map((h) => h?.title)
      .filter((t) => typeof t === 'string' && t.length > 20 && t.length < 180);
  } catch {
    return [];
  }
}

function readGscOpportunities() {
  if (!fs.existsSync(GSC_PATH)) return [];
  try {
    const rows = JSON.parse(fs.readFileSync(GSC_PATH, 'utf8'));
    return (Array.isArray(rows) ? rows : [])
      .filter((r) => Number(r.position) >= 8 && Number(r.position) <= 25 && Number(r.impressions) >= 10)
      .slice(0, 20);
  } catch {
    return [];
  }
}

export async function runTopicRadar({ countPerCluster = 5, dryRun = false } = {}) {
  const facts = JSON.parse(fs.readFileSync(FACTS_PATH, 'utf8'));
  const validFactIds = Object.keys(facts.verifiedFacts);
  const existingNotes = readExistingNotes();
  const queue = readQueue();

  const usedSlugs = new Set([
    ...existingNotes.map((n) => n.slug),
    ...queue.topics.map((t) => t.suggestedSlug),
  ]);

  console.log('[radar] Collecting raw seeds (Google Autocomplete, Reddit, social archive, GSC)...');

  const autocompleteResults = {};
  for (const [cluster, prefixes] of Object.entries(AUTOCOMPLETE_SEEDS)) {
    const collected = new Set();
    for (const prefix of prefixes) {
      const suggestions = await fetchGoogleAutocomplete(prefix);
      for (const s of suggestions) collected.add(s);
    }
    autocompleteResults[cluster] = [...collected];
  }

  const [redditSales, redditMarketing, redditEnt, hnSales, hnGtm, hnMarketing] = await Promise.all([
    fetchRedditPainPoints('sales'),
    fetchRedditPainPoints('b2bmarketing'),
    fetchRedditPainPoints('Entrepreneur'),
    fetchHnPainPoints('B2B sales pipeline'),
    fetchHnPainPoints('enterprise GTM CRM'),
    fetchHnPainPoints('B2B marketing positioning demand generation'),
  ]);

  const communitySeeds = [...redditSales, ...redditMarketing, ...redditEnt, ...hnSales, ...hnGtm, ...hnMarketing];
  const socialSeeds = mineSocialPosts(25);
  const gscSeeds = readGscOpportunities();

  const newsResults = {};
  const paaResults = {};
  for (const cluster of ['revenue', 'markets', 'systems']) {
    newsResults[cluster] = await searchClusterNews(cluster, 6);
    paaResults[cluster] = await searchClusterPaa(cluster);
  }
  const newsTotal = Object.values(newsResults).flat().length;
  const paaTotal = Object.values(paaResults).reduce(
    (sum, item) => sum + item.questions.length + item.related.length,
    0
  );

  console.log(
    `[radar] Gathered: autocomplete(${Object.values(autocompleteResults).flat().length}), community(${communitySeeds.length}), news(${newsTotal}), google-paa(${paaTotal}), social(${socialSeeds.length}), gsc(${gscSeeds.length})`
  );

  if (dryRun) {
    console.log(
      JSON.stringify(
        {
          autocompleteSample: {
            revenue: autocompleteResults.revenue.slice(0, 6),
            markets: autocompleteResults.markets.slice(0, 6),
            systems: autocompleteResults.systems.slice(0, 6),
          },
          communitySample: communitySeeds.slice(0, 8),
          newsSample: {
            revenue: newsResults.revenue.slice(0, 3),
            markets: newsResults.markets.slice(0, 3),
            systems: newsResults.systems.slice(0, 3),
          },
          googlePaaSample: paaResults,
          socialCount: socialSeeds.length,
          gscCount: gscSeeds.length,
        },
        null,
        2
      )
    );
    return { added: 0, totalPending: queue.topics.filter((t) => t.status === 'pending').length };
  }

  const systemPrompt = `You are a B2B SEO and commercial content strategist for Vlad Golovin (vladgolovin.com).
Your job is to turn raw search queries, buyer pain points, and commercial notes into a tight, high-intent publishing queue.

STRICT RULES:
1. Return ONLY valid JSON with key "topics": an array of objects.
2. Generate exactly ${countPerCluster} topics for "revenue", ${countPerCluster} for "markets", and ${countPerCluster} for "systems" (${countPerCluster * 3} total).
3. Every topic must target a real B2B decision-maker search query (CEO, founder, VP Sales, CRO, CMO, VP Marketing, commercial director) with zero fluff.
4. Topic diversity requirement: At least 40% of generated topics (roughly 2 of ${countPerCluster} per cluster) MUST be B2B marketing topics tied directly to commercial revenue (such as B2B positioning, messaging, ICP focus, demand generation, category differentiation, regional/partner marketing, MQL-to-SQL handoff, marketing attribution, ABM, or B2B content ROI). Do not generate a queue of only sales-pipeline or CRM topics.
5. NEVER use em dashes or guillemets anywhere. NEVER mention Russia or OKA (use CIS or Eastern Europe if referencing that region).
6. "suggestedSlug" must be 3 to 6 lowercase hyphenated words, NO 4-digit years, NO stopwords (a, an, the, of, for, to, in, on, at, by, with, how, your, is, not), and MUST NOT match any existing slug.
7. "articleType" must be one of: "answer" (700-1100w, direct diagnostic answer), "standard" (1200-2000w, deep operational teardown), or "comparison" (1000-2200w, X vs Y commercial verdict). Mix mostly "answer" and "standard", with 1 "comparison" per cluster.
8. "factIds" must contain 1 to 2 exact keys from this allowed list: ${JSON.stringify(validFactIds)}.
9. "h2Questions" must be 3 to 4 real search questions ending in "?".

JSON schema per item:
{
  "cluster": "revenue" | "markets" | "systems",
  "articleType": "answer" | "standard" | "comparison",
  "targetQuery": "exact search query phrase",
  "angle": "1-sentence contrarian commercial thesis (no em dashes)",
  "suggestedSlug": "three-to-six-words",
  "h2Questions": ["Question 1?", "Question 2?", "Question 3?"],
  "factIds": ["valid-fact-id"],
  "sourceType": "autocomplete" | "google-paa" | "reddit" | "news" | "social-archive" | "gsc"
}`;

  const userPrompt = `EXISTING PUBLISHED & QUEUED SLUGS (DO NOT DUPLICATE):
${JSON.stringify([...usedSlugs])}

EXISTING TITLES (DO NOT REPEAT SAME ANGLE):
${JSON.stringify(existingNotes.map((n) => n.h1))}

RAW SEEDS:
- Google Autocomplete: ${JSON.stringify(autocompleteResults)}
- Google People Also Ask and Related Searches (live Google SERP buyer questions): ${JSON.stringify(paaResults)}
- Community buyer pain threads (Reddit + HN): ${JSON.stringify(communitySeeds)}
- Timely B2B/market news (past 30 days; turn relevant shifts into evergreen-slug operator angles when strong): ${JSON.stringify(newsResults)}
- Social post archive themes: ${JSON.stringify(socialSeeds.map((s) => s.title))}
- GSC opportunities (pos 8-25): ${JSON.stringify(gscSeeds)}

Return the JSON object with "topics" now.`;

  const cfg = getPipelineConfig();
  console.log(`[radar] Filtering and structuring topics via OPS_MODEL (${cfg.primary.name}/${cfg.primary.model})...`);
  const res = await callOps({
    system: systemPrompt,
    user: userPrompt,
    temperature: 0.35,
    maxTokens: 16000,
    json: true,
  });
  console.log(`[radar] Topic structuring complete via ${res.provider}/${res.model}.`);

  const parsed = extractJson(res.text);
  const rawTopics = Array.isArray(parsed?.topics) ? parsed.topics : [];

  let added = 0;
  for (const item of rawTopics) {
    if (!['revenue', 'markets', 'systems'].includes(item.cluster)) continue;
    const slug = sanitizeSlug(item.suggestedSlug);
    if (!slug || usedSlugs.has(slug)) continue;

    const cleanFactIds = (Array.isArray(item.factIds) ? item.factIds : []).filter((id) =>
      validFactIds.includes(id)
    );
    if (cleanFactIds.length === 0) cleanFactIds.push('career-totals');

    const articleType = ['answer', 'standard', 'comparison', 'pillar'].includes(item.articleType)
      ? item.articleType
      : 'answer';

    const h2Questions = (Array.isArray(item.h2Questions) ? item.h2Questions : [])
      .map((q) => String(q).replace(/\u2014/g, ', ').trim())
      .filter((q) => q.endsWith('?'))
      .slice(0, 4);

    if (h2Questions.length < 2) continue;

    usedSlugs.add(slug);
    queue.topics.push({
      id: `${item.cluster}-${slug}`,
      cluster: item.cluster,
      articleType,
      targetQuery: String(item.targetQuery || '').replace(/\u2014/g, ', ').trim(),
      angle: String(item.angle || '').replace(/\u2014/g, ', ').trim(),
      suggestedSlug: slug,
      h2Questions,
      factIds: cleanFactIds.slice(0, 2),
      sourceType: item.sourceType || 'radar',
      status: 'pending',
      createdAt: new Date().toISOString().slice(0, 10),
    });
    added++;
  }

  queue.updatedAt = new Date().toISOString();
  fs.writeFileSync(QUEUE_PATH, `${JSON.stringify(queue, null, 2)}\n`, 'utf8');

  const pendingCount = queue.topics.filter((t) => t.status === 'pending').length;
  console.log(`[radar] Added ${added} validated topics to src/data/topics-queue.json (total pending: ${pendingCount}).`);
  return { added, totalPending: pendingCount };
}

// CLI entry point
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const dryRun = process.argv.includes('--dry-run');
  const countArg = process.argv.find((a) => a.startsWith('--count='));
  const countPerCluster = countArg ? Math.max(1, Number(countArg.split('=')[1]) || 5) : 5;
  runTopicRadar({ countPerCluster, dryRun }).catch((err) => {
    console.error('[radar] FAILED:', err.message);
    process.exit(1);
  });
}
