// IndexNow submitter. Pushes published or updated URLs to Bing, Yandex, and
// the shared IndexNow endpoint. Free replacement for paid indexing services.
// CLI usage:
//   npm run indexnow                  (submits 3 newest notes)
//   node scripts/indexnow.mjs all     (submits all URLs from dist/sitemap-0.xml)
//   node scripts/indexnow.mjs changed (submits URLs changed in latest git commit)
//   node scripts/indexnow.mjs https://vladgolovin.com/notes/example/
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const HOST = 'vladgolovin.com';
export const ORIGIN = `https://${HOST}`;
export const KEY = 'a7f3c9e2b14d48f6a5c2e9d17b3f60a4';
export const KEY_LOCATION = `${ORIGIN}/${KEY}.txt`;

const ENDPOINTS = [
  'https://api.indexnow.org/indexnow',
  'https://www.bing.com/indexnow',
  'https://yandex.com/indexnow',
];

const CORE_PAGE_URLS = [
  `${ORIGIN}/`,
  `${ORIGIN}/work/`,
  `${ORIGIN}/work/revenue/`,
  `${ORIGIN}/work/markets/`,
  `${ORIGIN}/work/systems/`,
  `${ORIGIN}/notes/`,
  `${ORIGIN}/notes/revenue/`,
  `${ORIGIN}/notes/markets/`,
  `${ORIGIN}/notes/systems/`,
  `${ORIGIN}/about/`,
  `${ORIGIN}/contact/`,
];

const sitemapPath = path.resolve('dist/sitemap-0.xml');
const sitemapIndexPath = path.resolve('dist/sitemap-index.xml');

export function urlsFromSitemap() {
  const file = fs.existsSync(sitemapPath) ? sitemapPath : sitemapIndexPath;
  if (!fs.existsSync(file)) {
    throw new Error('No sitemap in dist/. Run: npm run build');
  }
  const xml = fs.readFileSync(file, 'utf8');
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].trim());
  return urls.filter((u) => u.includes(HOST) && !/\/404\/?$/.test(u));
}

export function recentFromNotes(limit = 3) {
  const dir = path.resolve('src/content/notes');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const raw = fs.readFileSync(path.join(dir, f), 'utf8');
      const date = (raw.match(/datePublished:\s*"([^"]+)"/) || [])[1] || '';
      const slug = (raw.match(/noteSlug:\s*"([^"]+)"/) || [])[1];
      return { date, url: slug ? `${ORIGIN}/notes/${slug}/` : null };
    })
    .filter((n) => n.url)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit)
    .map((n) => n.url);
}

function noteUrlFromFile(relPath) {
  const fullPath = path.resolve(relPath);
  if (!fs.existsSync(fullPath)) return null;
  const raw = fs.readFileSync(fullPath, 'utf8');
  const slug = (raw.match(/noteSlug:\s*"([^"]+)"/) || [])[1];
  return slug ? `${ORIGIN}/notes/${slug}/` : null;
}

function pageUrlFromFile(relPath) {
  const normalized = relPath.replace(/\\/g, '/');
  if (!normalized.startsWith('src/pages/') || !normalized.endsWith('.astro')) return null;
  const rel = normalized.slice('src/pages/'.length);
  if (rel === '404.astro' || rel.includes('[')) return null;
  if (rel === 'index.astro') return `${ORIGIN}/`;
  const clean = rel.replace(/\/index\.astro$/, '').replace(/\.astro$/, '');
  return `${ORIGIN}/${clean}/`;
}

export function urlsFromLastCommit() {
  let output = '';
  try {
    output = execSync('git diff --name-only HEAD~1 HEAD', { encoding: 'utf8' });
  } catch {
    return recentFromNotes(3);
  }
  const files = output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const urls = new Set();
  let sharedSiteChanged = false;

  for (const file of files) {
    if (file.startsWith('src/content/notes/') && file.endsWith('.md')) {
      const u = noteUrlFromFile(file);
      if (u) {
        urls.add(u);
        urls.add(`${ORIGIN}/notes/`);
      }
    } else if (file.startsWith('src/pages/') && file.endsWith('.astro')) {
      const u = pageUrlFromFile(file);
      if (u) urls.add(u);
    } else if (
      file.startsWith('src/components/') ||
      file.startsWith('src/layouts/') ||
      file === 'src/data/facts.json'
    ) {
      sharedSiteChanged = true;
    }
  }

  if (sharedSiteChanged) {
    for (const u of CORE_PAGE_URLS) urls.add(u);
  }

  return [...urls];
}

async function isUrlLive(url) {
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: AbortSignal.timeout(10000),
    });
    if (res.ok) return true;
    // Some hosts reject HEAD; fall back to GET
    if (res.status === 405) {
      const getRes = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(10000),
      });
      return getRes.ok;
    }
    return false;
  } catch {
    return false;
  }
}

export async function waitForUrlsLive(urlList, { timeoutMs = 180000, intervalMs = 10000 } = {}) {
  const targets = [...new Set([KEY_LOCATION, ...urlList])];
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const checks = await Promise.all(targets.map((u) => isUrlLive(u)));
    if (checks.every(Boolean)) {
      return true;
    }
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    await new Promise((r) => setTimeout(r, Math.min(intervalMs, remaining)));
  }
  return false;
}

export async function submitIndexNow(urlList) {
  const uniqueUrls = [...new Set(urlList)].filter((u) => typeof u === 'string' && u.startsWith(ORIGIN));
  if (!uniqueUrls.length) return [];

  const body = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList: uniqueUrls,
  };

  const results = await Promise.all(
    ENDPOINTS.map(async (endpoint) => {
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(15000),
        });
        console.log(`${res.status} ${endpoint}`);
        return { endpoint, status: res.status, ok: res.ok };
      } catch (err) {
        console.warn(`ERR ${endpoint}: ${err.message}`);
        return { endpoint, status: 0, ok: false, error: err.message };
      }
    })
  );

  return results;
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const args = process.argv.slice(2);
  const waitFlag = args.includes('--wait');
  const positional = args.filter((a) => !a.startsWith('--'));
  const mode = positional[0] || 'all';

  let urlList = [];
  if (mode === 'recent') {
    urlList = recentFromNotes(3);
  } else if (mode === 'changed') {
    urlList = urlsFromLastCommit();
  } else if (mode === 'all') {
    urlList = urlsFromSitemap();
  } else if (mode.startsWith('http://') || mode.startsWith('https://')) {
    urlList = positional;
  } else {
    throw new Error(`Unknown mode: ${mode}. Use recent, changed, all, or explicit URLs.`);
  }

  if (!urlList.length) {
    console.log('Nothing to submit.');
    process.exit(0);
  }

  if (waitFlag) {
    console.log(`Waiting for ${urlList.length} URL(s) and IndexNow key to be live...`);
    const live = await waitForUrlsLive(urlList);
    if (!live) {
      console.warn('Timed out waiting for live URLs. Proceeding with IndexNow submission anyway.');
    }
  }

  console.log(`Submitting ${urlList.length} URL(s) via IndexNow:`);
  for (const u of urlList) console.log(`  - ${u}`);
  await submitIndexNow(urlList);
}
