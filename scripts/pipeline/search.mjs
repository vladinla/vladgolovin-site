import {
  searchAuthoritySources as braveAuthoritySources,
  searchSerpBrief as braveSerpBrief,
  searchClusterNews as braveClusterNews,
} from './brave.mjs';
import {
  serperSerpBrief,
  serperAuthoritySources,
  serperClusterNews,
  serperClusterPaa,
} from './serper.mjs';

/**
 * Stage 1 SERP Brief: Serper (live Google Page 1 + PAA + Related + Answer Box) PRIMARY,
 * automatic fallback to Brave Search if Serper is unavailable or out of credits.
 */
export async function searchSerpBrief(targetQuery, count = 6) {
  const serperResult = await serperSerpBrief(targetQuery, count);
  if (serperResult) return serperResult;

  const braveResult = await braveSerpBrief(targetQuery, count);
  if (braveResult) {
    return {
      provider: 'brave',
      ...braveResult,
      relatedSearches: [],
      answerBox: null,
    };
  }
  return null;
}

/**
 * Primary Authority Source Discovery: Brave Search PRIMARY (extra_snippets gives richer
 * paragraph excerpts from paywalled/enterprise sites), automatic fallback to Serper.
 */
export async function searchAuthoritySources(cluster, targetQuery, count = 8) {
  const braveResults = await braveAuthoritySources(cluster, targetQuery, count);
  if (braveResults.length > 0) {
    return braveResults.map((r) => ({ ...r, origin: 'brave-live' }));
  }

  return await serperAuthoritySources(cluster, targetQuery, count);
}

/**
 * Cluster News Scan: Brave News PRIMARY (recurring monthly quota),
 * automatic fallback to Serper Google News if Brave fails or returns empty.
 */
export async function searchClusterNews(cluster, count = 6) {
  const braveNews = await braveClusterNews(cluster, count);
  if (braveNews.length > 0) return braveNews;

  return await serperClusterNews(cluster, count);
}

/**
 * Google People Also Ask + Related Searches mining for topic-radar.mjs.
 */
export async function searchClusterPaa(cluster) {
  return await serperClusterPaa(cluster);
}
