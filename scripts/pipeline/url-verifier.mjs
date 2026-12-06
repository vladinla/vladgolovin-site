/**
 * Authority-domain filter + live HTTP URL verifier.
 * Ensures every external citation points to a real, alive (HTTP 200),
 * high-authority page (government, enterprise, academic, or tier-1 publication).
 */

export const BANNED_DOMAINS = [
  'medium.com',
  'substack.com',
  'quora.com',
  'reddit.com',
  'linkedin.com',
  'facebook.com',
  'twitter.com',
  'x.com',
  'wikipedia.org',
  'neilpatel.com',
  'hubspot.com/blog',
  'forbes.com/sites',
  'youtube.com',
  'youtu.be',
  'tiktok.com',
  'instagram.com',
  'pinterest.com',
  'blogspot.com',
  'wordpress.com',
];

export const HIGH_AUTHORITY_DOMAINS = [
  // Tier-1 research, consulting & business publications
  'gartner.com',
  'mckinsey.com',
  'hbr.org',
  'forrester.com',
  'bain.com',
  'bcg.com',
  'deloitte.com',
  'pwc.com',
  'ey.com',
  'kpmg.com',
  'accenture.com',
  'sloanreview.mit.edu',
  'knowledge.wharton.upenn.edu',
  'gsb.stanford.edu',
  'hbswk.hbs.edu',
  'economist.com',
  'ft.com',
  'reuters.com',
  'bloomberg.com',
  'wsj.com',
  // International institutions & federations
  'oecd.org',
  'nber.org',
  'imf.org',
  'worldbank.org',
  'wto.org',
  'ifr.org',
  'weforum.org',
  'jetro.go.jp',
  'meti.go.jp',
  'trade.gov',
  'census.gov',
  'bls.gov',
  'sba.gov',
  'sec.gov',
  'ftc.gov',
  'nist.gov',
  // Major enterprise primary research
  'salesforce.com',
  'microsoft.com',
  'ibm.com',
  'oracle.com',
  'sap.com',
  'stripe.com',
  'shopify.com',
  'cloudflare.com',
  'aws.amazon.com',
];

/**
 * Curated bank of verified high-authority primary research URLs per cluster.
 * Every candidate is still live-checked via verifyUrl() before use.
 */
export const AUTHORITY_SEED_BANK = {
  revenue: [
    {
      url: 'https://www.gartner.com/en/sales/insights/b2b-buying-journey',
      label: 'Gartner B2B Buying Journey Research',
      topics: ['buying journey', 'pipeline', 'sales rep', 'consensus', 'b2b buyers', 'stalled deals'],
    },
    {
      url: 'https://hbr.org/2018/12/why-crm-projects-fail-and-how-to-make-them-more-successful',
      label: 'Harvard Business Review: Why CRM Projects Fail',
      topics: ['crm', 'pipeline', 'sales management', 'forecasting', 'adoption'],
    },
    {
      url: 'https://www.mckinsey.com/capabilities/growth-marketing-and-sales/our-insights/future-of-b2b-sales-the-big-reframe',
      label: 'McKinsey: Future of B2B Sales',
      topics: ['b2b sales', 'omnichannel', 'pricing', 'deal size', 'commercial model', 'gtm'],
    },
    {
      url: 'https://www.salesforce.com/resources/research-reports/state-of-sales/',
      label: 'Salesforce State of Sales Report',
      topics: ['sales ops', 'quota', 'selling time', 'rep productivity', 'ai sales', 'pipeline'],
    },
    {
      url: 'https://www.bain.com/insights/topics/b2b-commercial-excellence/',
      label: 'Bain & Company: B2B Commercial Excellence',
      topics: ['commercial excellence', 'pricing', 'margin', 'sales productivity', 'account management'],
    },
    {
      url: 'https://hbr.org/2015/03/making-the-consensus-sale',
      label: 'Harvard Business Review: Making the Consensus Sale',
      topics: ['enterprise negotiation', 'stakeholders', 'buying committee', 'consensus', 'deal structuring'],
    },
  ],
  markets: [
    {
      url: 'https://www.trade.gov/country-commercial-guides',
      label: 'U.S. International Trade Administration Country Commercial Guides',
      topics: ['market entry', 'export', 'distribution', 'tariffs', 'local compliance', 'country risk'],
    },
    {
      url: 'https://www.jetro.go.jp/en/invest/',
      label: 'JETRO Investing in Japan Guide',
      topics: ['japan', 'market entry', 'local partner', 'entity setup', 'distribution', 'asia'],
    },
    {
      url: 'https://www.oecd.org/en/topics/sub-issues/trade-facilitation.html',
      label: 'OECD Trade Facilitation Indicators',
      topics: ['cross-border', 'trade', 'customs', 'supply chain', 'international expansion'],
    },
    {
      url: 'https://www.worldbank.org/en/programs/businessready',
      label: 'World Bank Business Ready (B-READY)',
      topics: ['regulatory', 'market entry', 'ease of doing business', 'emerging markets', 'frontier'],
    },
    {
      url: 'https://ifr.org/worldrobotics/',
      label: 'International Federation of Robotics: World Robotics Report',
      topics: ['robotics', 'amr', 'industrial', 'automation', 'manufacturing', 'us market'],
    },
    {
      url: 'https://www.census.gov/foreign-trade/index.html',
      label: 'U.S. Census Bureau International Trade Data',
      topics: ['us market', 'imports', 'trade volume', 'b2b demand', 'industrial'],
    },
  ],
  systems: [
    {
      url: 'https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-state-of-ai',
      label: 'McKinsey State of AI Report',
      topics: ['ai', 'automation', 'workflow', 'productivity', 'sales ai', 'operations'],
    },
    {
      url: 'https://www.salesforce.com/resources/research-reports/state-of-sales/',
      label: 'Salesforce State of Sales Report',
      topics: ['crm', 'sales ops', 'automation', 'ai adoption', 'enablement', 'handoffs'],
    },
    {
      url: 'https://www.gartner.com/en/sales/insights/sales-operations',
      label: 'Gartner Sales Operations Insights',
      topics: ['sales ops', 'revops', 'crm', 'process', 'forecasting', 'territory'],
    },
    {
      url: 'https://hbr.org/2018/12/why-crm-projects-fail-and-how-to-make-them-more-successful',
      label: 'Harvard Business Review: Why CRM Projects Fail',
      topics: ['crm', 'process design', 'adoption', 'sales systems', 'data hygiene'],
    },
    {
      url: 'https://sloanreview.mit.edu/tag/artificial-intelligence/',
      label: 'MIT Sloan Management Review: AI and Operations',
      topics: ['ai workflows', 'management', 'systems', 'process redesign', 'automation'],
    },
    {
      url: 'https://www.bls.gov/productivity/',
      label: 'U.S. Bureau of Labor Statistics Productivity Data',
      topics: ['productivity', 'labor', 'output', 'efficiency', 'operations'],
    },
  ],
};

export function isHighAuthorityUrl(urlString) {
  let parsed;
  try {
    parsed = new URL(urlString);
  } catch {
    return { ok: false, reason: 'Invalid URL syntax' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, reason: 'Must use https://' };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const full = `${host}${parsed.pathname}`.toLowerCase();

  for (const banned of BANNED_DOMAINS) {
    if (full.includes(banned)) {
      return { ok: false, reason: `Banned low-authority/UGC domain (${banned})` };
    }
  }

  if (host.endsWith('.gov') || host.endsWith('.edu') || host.endsWith('.go.jp') || host.endsWith('.europa.eu')) {
    return { ok: true, reason: 'Government/academic TLD' };
  }

  for (const allowed of HIGH_AUTHORITY_DOMAINS) {
    if (host === allowed || host.endsWith(`.${allowed}`)) {
      return { ok: true, reason: `Approved authority domain (${allowed})` };
    }
  }

  return { ok: false, reason: `Domain "${host}" is not in approved high-authority list` };
}

function extractTitle(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? m[1].replace(/\s+/g, ' ').trim() : '';
}

function extractMetaDescription(html) {
  const m =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i);
  return m ? m[1].replace(/\s+/g, ' ').trim() : '';
}

const SOFT_404_REGEX = /\b(404|page not found|cannot be found|no longer exists|error 404|not found)\b/i;

/**
 * Physically fetches the URL ("clicks it") and verifies:
 * 1. It passes high-authority domain rules.
 * 2. It resolves to a real live page (HTTP 200, not 404/410/soft-404).
 * 3. Returns the live page title and meta description so the LLM cites real content.
 */
export async function verifyUrl(urlString, timeoutMs = 12000) {
  const auth = isHighAuthorityUrl(urlString);
  if (!auth.ok) {
    return { ok: false, url: urlString, status: 0, reason: auth.reason, title: '', description: '' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(urlString, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    const finalUrl = res.url || urlString;
    const finalAuth = isHighAuthorityUrl(finalUrl);
    if (!finalAuth.ok) {
      return {
        ok: false,
        url: urlString,
        finalUrl,
        status: res.status,
        reason: `Redirected to non-authority URL (${finalAuth.reason})`,
        title: '',
        description: '',
      };
    }

    if (res.status !== 200) {
      return {
        ok: false,
        url: urlString,
        finalUrl,
        status: res.status,
        reason: `HTTP ${res.status} (not 200 OK)`,
        title: '',
        description: '',
      };
    }

    const html = (await res.text()).slice(0, 60000);
    const title = extractTitle(html);
    const description = extractMetaDescription(html);

    if (title && SOFT_404_REGEX.test(title)) {
      return {
        ok: false,
        url: urlString,
        finalUrl,
        status: res.status,
        reason: `Soft 404 detected in title ("${title}")`,
        title,
        description,
      };
    }

    return {
      ok: true,
      url: urlString,
      finalUrl,
      status: res.status,
      reason: 'Verified live HTTP 200',
      title,
      description,
    };
  } catch (err) {
    return {
      ok: false,
      url: urlString,
      status: 0,
      reason: err.name === 'AbortError' ? `Timed out after ${timeoutMs}ms` : err.message,
      title: '',
      description: '',
    };
  } finally {
    clearTimeout(timer);
  }
}

const BRAVE_DOMAIN_GROUPS = {
  revenue: '(site:hbr.org OR site:gartner.com OR site:mckinsey.com OR site:bain.com OR site:forrester.com OR site:bcg.com OR site:deloitte.com OR site:salesforce.com)',
  markets: '(site:trade.gov OR site:jetro.go.jp OR site:oecd.org OR site:worldbank.org OR site:ifr.org OR site:census.gov OR site:mckinsey.com OR site:hbr.org OR site:bain.com)',
  systems: '(site:hbr.org OR site:gartner.com OR site:mckinsey.com OR site:sloanreview.mit.edu OR site:deloitte.com OR site:salesforce.com OR site:bls.gov OR site:forrester.com)',
};

async function searchBraveAuthorityCandidates(cluster, targetQuery) {
  const apiKey = process.env.BRAVE_API_KEY;
  if (!apiKey) return [];

  const domainFilter = BRAVE_DOMAIN_GROUPS[cluster] || BRAVE_DOMAIN_GROUPS.revenue;
  const q = `${targetQuery} ${domainFilter}`;
  const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(q)}&count=8&search_lang=en`;

  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'X-Subscription-Token': apiKey,
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      console.warn(`[brave] HTTP ${res.status}; falling back to curated authority bank.`);
      return [];
    }
    const data = await res.json();
    const results = data?.web?.results || [];
    return results
      .filter((r) => r?.url && isHighAuthorityUrl(r.url).ok)
      .map((r) => ({
        url: r.url,
        label: String(r.title || '').trim(),
        snippet: String(r.description || '').replace(/<[^>]+>/g, '').trim(),
      }));
  } catch (err) {
    console.warn(`[brave] Search failed (${err.message}); falling back to curated authority bank.`);
    return [];
  }
}

/**
 * Selects and live-verifies 2 to 4 high-authority URLs relevant to the cluster and topic.
 * Tries Brave Search API first (domain-restricted to tier-1/gov/enterprise sources),
 * verifies every URL live (HTTP 200), and fills any remaining slots from AUTHORITY_SEED_BANK.
 */
export async function getVerifiedAuthoritySources(cluster, targetQuery, count = 3) {
  const seen = new Set();
  const verified = [];

  // 1. Live Brave Search discovery (fresh, topic-specific authority sources)
  const braveCandidates = await searchBraveAuthorityCandidates(cluster, targetQuery);
  for (const candidate of braveCandidates) {
    if (seen.has(candidate.url)) continue;
    seen.add(candidate.url);
    const check = await verifyUrl(candidate.url);
    if (check.ok) {
      verified.push({
        url: check.finalUrl || candidate.url,
        label: candidate.label || check.title,
        title: check.title || candidate.label,
        description: candidate.snippet || check.description || '',
        origin: 'brave-live',
      });
      if (verified.length >= count) return verified;
    }
  }

  // 2. Fallback to curated high-authority bank if Brave returned fewer than `count` live HTTP 200 URLs
  const pool = [
    ...(AUTHORITY_SEED_BANK[cluster] || []),
    ...Object.entries(AUTHORITY_SEED_BANK)
      .filter(([k]) => k !== cluster)
      .flatMap(([, list]) => list),
  ];

  const qWords = targetQuery
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);

  const scored = pool.map((item) => {
    const hay = `${item.label} ${item.topics.join(' ')}`.toLowerCase();
    let score = 0;
    for (const w of qWords) {
      if (hay.includes(w)) score += 2;
    }
    if ((AUTHORITY_SEED_BANK[cluster] || []).includes(item)) score += 3;
    return { ...item, score };
  });

  scored.sort((a, b) => b.score - a.score);

  for (const candidate of scored) {
    if (seen.has(candidate.url)) continue;
    seen.add(candidate.url);
    const check = await verifyUrl(candidate.url);
    if (check.ok) {
      verified.push({
        url: check.finalUrl || candidate.url,
        label: candidate.label,
        title: check.title || candidate.label,
        description: check.description || '',
        origin: 'curated-fallback',
      });
      if (verified.length >= count) break;
    }
  }

  return verified;
}
