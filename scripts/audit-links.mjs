import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const factsPath = path.resolve('src/data/facts.json');

if (!fs.existsSync(distDir)) {
  console.error('dist/ directory not found. Run "npm run build" first.');
  process.exit(1);
}

const facts = JSON.parse(fs.readFileSync(factsPath, 'utf8'));

function walk(dir, exts) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, exts));
    else if (exts.some((ext) => entry.name.endsWith(ext))) out.push(full);
  }
  return out;
}

function resolveDistTarget(pathname) {
  const clean = pathname.split('#')[0].split('?')[0];
  if (!clean || clean === '/') {
    return fs.existsSync(path.join(distDir, 'index.html'));
  }
  const relPath = clean.replace(/^\//, '');
  const asFile = path.join(distDir, relPath);
  if (fs.existsSync(asFile) && fs.statSync(asFile).isFile()) return true;
  if (fs.existsSync(path.join(distDir, relPath, 'index.html'))) return true;
  return false;
}

function decodeHtmlEntities(s) {
  return s.replace(/&#x26;/gi, '&').replace(/&amp;/gi, '&');
}

function stripTags(html) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

const htmlFiles = walk(distDir, ['.html']);
const brokenInternal = [];
const externalUrlMap = new Map();
let totalInternalChecks = 0;

for (const file of htmlFiles) {
  const rel = path.relative(distDir, file).replace(/\\/g, '/');
  const html = fs.readFileSync(file, 'utf8');

  for (const m of html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = decodeHtmlEntities(m[1].trim());
    const anchor = stripTags(m[2]);
    if (
      !href ||
      href.startsWith('#') ||
      href.startsWith('mailto:') ||
      href.startsWith('tel:') ||
      href.startsWith('javascript:')
    ) {
      continue;
    }

    if (href.startsWith('/')) {
      totalInternalChecks++;
      const clean = href.split('#')[0].split('?')[0];
      if (!resolveDistTarget(clean)) {
        brokenInternal.push({ page: rel, href, anchor, reason: 'Target missing in dist/' });
      } else if (clean !== '/' && !/\.[a-z0-9]+$/i.test(clean) && !clean.endsWith('/')) {
        brokenInternal.push({ page: rel, href, anchor, reason: 'Missing trailing slash' });
      }
    } else if (/^https?:\/\/vladgolovin\.com(\/|$)/i.test(href)) {
      totalInternalChecks++;
      try {
        const u = new URL(href);
        if (!resolveDistTarget(u.pathname)) {
          brokenInternal.push({ page: rel, href, anchor, reason: 'Absolute self-link target missing in dist/' });
        } else if (u.pathname !== '/' && !/\.[a-z0-9]+$/i.test(u.pathname) && !u.pathname.endsWith('/')) {
          brokenInternal.push({ page: rel, href, anchor, reason: 'Absolute self-link missing trailing slash' });
        }
      } catch {
        brokenInternal.push({ page: rel, href, anchor, reason: 'Malformed self-link URL' });
      }
    } else if (/^https?:\/\//i.test(href)) {
      if (!externalUrlMap.has(href)) externalUrlMap.set(href, new Set());
      externalUrlMap.get(href).add(rel);
    } else {
      totalInternalChecks++;
      brokenInternal.push({ page: rel, href, anchor, reason: 'Malformed or relative href' });
    }
  }

  for (const m of html.matchAll(/<(?:img|script|link)\b[^>]*(?:src|href)="(\/[^"#?]+)"/gi)) {
    const ref = m[1].trim();
    if (ref === '/') continue;
    totalInternalChecks++;
    if (!resolveDistTarget(ref)) {
      brokenInternal.push({ page: rel, href: ref, anchor: '(asset/head ref)', reason: 'Asset missing in dist/' });
    }
  }
}

for (const manifestName of ['llms.txt', 'rss.xml']) {
  const manifestPath = path.join(distDir, manifestName);
  if (!fs.existsSync(manifestPath)) continue;
  const content = fs.readFileSync(manifestPath, 'utf8');
  for (const m of content.matchAll(/https?:\/\/vladgolovin\.com(\/[^\s)"'<]*)/gi)) {
    totalInternalChecks++;
    const pathname = m[1].split('#')[0].split('?')[0] || '/';
    if (!resolveDistTarget(pathname)) {
      brokenInternal.push({
        page: manifestName,
        href: `https://vladgolovin.com${m[1]}`,
        anchor: '(manifest)',
        reason: 'Target missing in dist/',
      });
    }
  }
}

for (const u of facts.entity?.sameAs || []) {
  if (!externalUrlMap.has(u)) externalUrlMap.set(u, new Set());
  externalUrlMap.get(u).add('src/data/facts.json:sameAs');
}

const SOFT_404_REGEX = /\b(404|page not found|cannot be found|no longer exists|error 404|not found)\b/i;
const BOT_WALL_TITLE_REGEX = /\b(just a moment|access denied|attention required|checking your browser|403 forbidden)\b/i;
const BOT_PROTECTED_HOSTS = [
  'gartner.com',
  'mckinsey.com',
  'bcg.com',
  'bain.com',
  'nber.org',
  'bbvacib.com',
  'winningbydesign.com',
  'atlashxm.com',
  'scotwork.com',
  'salesforce.com',
  'linkedin.com',
  'crunchbase.com',
  'producthunt.com',
  'medium.com',
  'f6s.com',
  'quora.com',
  'reddit.com',
  'matchmaker.fm',
  'indiehackers.com',
  'wellfound.com',
  'qwoted.com',
  'substack.com',
];

function isKnownBotProtectedHost(urlString) {
  try {
    const host = new URL(urlString).hostname.toLowerCase().replace(/^www\./, '');
    return BOT_PROTECTED_HOSTS.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

function checkExternalUrl(url) {
  const ctrl = new AbortController();
  const work = (async () => {
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return { url, state: 'BROKEN', status: 0, reason: 'Invalid URL syntax' };
    }
    if (parsed.protocol !== 'https:') {
      return { url, state: 'BROKEN', status: 0, reason: `Non-HTTPS protocol (${parsed.protocol})` };
    }

    try {
      const res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        signal: ctrl.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });

      const ct = res.headers.get('content-type') || '';
      let title = '';
      let soft404 = false;
      if (ct.includes('text/html') && res.body) {
        const reader = res.body.getReader();
        const dec = new TextDecoder();
        let chunks = '';
        while (chunks.length < 24000) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks += dec.decode(value, { stream: true });
          if (/<\/head>/i.test(chunks)) break;
        }
        reader.cancel().catch(() => {});
        const tm = chunks.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        title = tm ? tm[1].replace(/\s+/g, ' ').trim() : '';
        if (title && SOFT_404_REGEX.test(title)) soft404 = true;
      } else {
        res.body?.cancel().catch(() => {});
      }

      if (res.status >= 200 && res.status < 300) {
        if (soft404) {
          return { url, state: 'BROKEN', status: res.status, finalUrl: res.url, reason: `Soft 404 title: "${title}"` };
        }
        return { url, state: 'OK', status: res.status, finalUrl: res.url, title: title.slice(0, 80) };
      }

      if ((res.status === 403 || res.status === 405 || res.status === 429) && (BOT_WALL_TITLE_REGEX.test(title) || isKnownBotProtectedHost(url))) {
        return {
          url,
          state: 'WARN',
          status: res.status,
          finalUrl: res.url,
          reason: `Bot/WAF protected (HTTP ${res.status}${title ? `: ${title.slice(0, 50)}` : ''})`,
        };
      }

      return {
        url,
        state: 'BROKEN',
        status: res.status,
        finalUrl: res.url,
        reason: `HTTP ${res.status}${title ? ` (${title.slice(0, 50)})` : ''}`,
      };
    } catch (err) {
      const msg = err.name === 'AbortError' ? 'Timeout after 10s' : err.message;
      const code = err.cause?.code || '';
      if (code === 'ENOTFOUND' || code === 'ERR_TLS_CERT_ALTNAME_INVALID') {
        return { url, state: 'BROKEN', status: 0, reason: `${code}: ${msg}` };
      }
      if (isKnownBotProtectedHost(url)) {
        return { url, state: 'WARN', status: 0, reason: `WAF/bot-protected or network stall (${msg})` };
      }
      return { url, state: 'BROKEN', status: 0, reason: msg };
    }
  })();

  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => {
      ctrl.abort();
      if (isKnownBotProtectedHost(url)) {
        resolve({ url, state: 'WARN', status: 0, reason: 'Bot-protected or stalled response (>15s)' });
      } else {
        resolve({ url, state: 'BROKEN', status: 0, reason: 'Hard timeout (>15s)' });
      }
    }, 15000);
  });

  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

async function checkExternalWithRetry(url) {
  const first = await checkExternalUrl(url);
  if (first.state === 'BROKEN' && /timeout|fetch failed|ENOTFOUND|EAI_AGAIN|ECONNRESET/i.test(first.reason)) {
    await new Promise((r) => setTimeout(r, 600));
    return checkExternalUrl(url);
  }
  return first;
}

const externalUrls = [...externalUrlMap.keys()];
const extResults = [];
const CONCURRENCY = 6;
for (let i = 0; i < externalUrls.length; i += CONCURRENCY) {
  const batch = externalUrls.slice(i, i + CONCURRENCY);
  const res = await Promise.all(batch.map(checkExternalWithRetry));
  extResults.push(...res);
}

// Sequential final verification pass for any transient network/DNS failures
for (let i = 0; i < extResults.length; i++) {
  const r = extResults[i];
  if (r.state === 'BROKEN' && /timeout|fetch failed|ENOTFOUND|EAI_AGAIN|ECONNRESET/i.test(r.reason)) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    extResults[i] = await checkExternalUrl(r.url);
  }
}

const okList = extResults.filter((r) => r.state === 'OK');
const warnList = extResults.filter((r) => r.state === 'WARN');
const brokenExtList = extResults.filter((r) => r.state === 'BROKEN');

const pathRedirects = okList.filter((r) => {
  if (!r.finalUrl || r.finalUrl === r.url) return false;
  try {
    const a = new URL(r.url);
    const b = new URL(r.finalUrl);
    return a.pathname.replace(/\/$/, '') !== b.pathname.replace(/\/$/, '');
  } catch {
    return false;
  }
});

console.log('=== LINK AUDIT SUMMARY ===');
console.log(`HTML pages scanned: ${htmlFiles.length}`);
console.log(`Internal link & asset checks: ${totalInternalChecks}`);
console.log(`Broken internal links: ${brokenInternal.length}`);
console.log(`Unique external URLs checked: ${externalUrls.length}`);
console.log(`External OK (HTTP 2xx): ${okList.length}`);
console.log(`External WARN (bot/WAF-protected): ${warnList.length}`);
console.log(`External BROKEN: ${brokenExtList.length}`);

if (brokenInternal.length > 0) {
  console.log('\n=== BROKEN INTERNAL LINKS ===');
  for (const b of brokenInternal) {
    console.log(` - [${b.page}] ${b.href} ("${b.anchor}") -> ${b.reason}`);
  }
}

if (brokenExtList.length > 0) {
  console.log('\n=== BROKEN EXTERNAL LINKS ===');
  for (const r of brokenExtList) {
    console.log(` - ${r.url} -> ${r.reason} | pages: ${[...externalUrlMap.get(r.url)].join(', ')}`);
  }
}

if (warnList.length > 0) {
  console.log('\n=== BOT/WAF-PROTECTED EXTERNAL LINKS (WARN) ===');
  for (const r of warnList) {
    console.log(` - ${r.url} -> ${r.reason} | pages: ${[...externalUrlMap.get(r.url)].join(', ')}`);
  }
}

if (pathRedirects.length > 0) {
  console.log('\n=== EXTERNAL PATH REDIRECTS ===');
  for (const r of pathRedirects) {
    console.log(` - ${r.url} -> ${r.finalUrl} | pages: ${[...externalUrlMap.get(r.url)].join(', ')}`);
  }
}

const exitCode = brokenInternal.length > 0 || brokenExtList.length > 0 ? 1 : 0;
process.exit(exitCode);
