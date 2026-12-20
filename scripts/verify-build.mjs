import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const facts = JSON.parse(fs.readFileSync(path.resolve('src/data/facts.json'), 'utf8'));
const slugLock = JSON.parse(fs.readFileSync(path.resolve('src/data/slug-lock.json'), 'utf8'));

const errors = [];
let checkedPages = 0;

const WORD_BANDS = {
  answer: [700, 1100],
  standard: [1200, 2000],
  pillar: [2000, 3500],
  comparison: [1000, 2200],
};

const BANNED_H2S = new Set([
  'overview',
  'background',
  'introduction',
  'conclusion',
  'key takeaways',
  'summary',
  'final thoughts',
]);

const BANNED_ANCHORS = new Set([
  'read more',
  'click here',
  'here',
  'this article',
  'this post',
  'learn more',
  'link',
]);

const BANNED_EXTERNAL_DOMAINS = [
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
];

const CORE_PATHS = new Set([
  '/',
  '/about/',
  '/contact/',
  '/work/',
  '/work/revenue/',
  '/work/markets/',
  '/work/systems/',
  '/notes/',
  '/notes/revenue/',
  '/notes/markets/',
  '/notes/systems/',
]);

const DEPENDENCY_REGEX = /\b(as mentioned above|as stated earlier|as noted above|see above|as discussed above)\b/i;
const STAT_TRIGGER_REGEX = /(\b\d+(\.\d+)?%|\$\d+(\.\d+)?\s*(billion|million|B|M)\b|\baccording to\b|\bsurvey\b|\bstudy\b)/i;
const FACTS_WHITELIST_REGEX = /\$10M\+|\$20B|\b20\+\s*years\b|\b6\s*(SE|Southeast)\b/i;

function walk(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walk(full));
    else if (entry.name.endsWith('.html')) results.push(full);
  }
  return results;
}

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function countWords(text) {
  const clean = text.trim();
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

function countSentences(text) {
  const clean = text.replace(/\b(Mr|Ms|Dr|St|vs|e\.g|i\.e|U\.S)\./gi, '$1').trim();
  const matches = clean.match(/[^.!?]+[.!?]+/g);
  return matches ? matches.length : clean ? 1 : 0;
}

function extractBalancedDiv(html, className) {
  const startMatch = new RegExp(`<div[^>]*class="[^"]*\\b${className}\\b[^"]*"[^>]*>`, 'i').exec(html);
  if (!startMatch) return null;
  const startIdx = startMatch.index + startMatch[0].length;
  let depth = 1;
  let pos = startIdx;
  const tagRe = /<\/?div\b[^>]*>/gi;
  tagRe.lastIndex = startIdx;
  let m;
  while ((m = tagRe.exec(html)) !== null) {
    if (m[0].startsWith('</')) depth--;
    else depth++;
    if (depth === 0) {
      return html.slice(startIdx, m.index);
    }
    pos = tagRe.lastIndex;
  }
  return null;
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

const files = walk(distDir);
const articleInboundCount = new Map();
const articleDates = new Map();
const globalAnchorTargetPairs = new Set();

// Initialize inbound tracker for all notes
for (const file of files) {
  const rel = path.relative(distDir, file).replace(/\\/g, '/');
  const noteMatch = rel.match(/^notes\/([a-z0-9-]+)\/index\.html$/);
  if (noteMatch && !['revenue', 'markets', 'systems'].includes(noteMatch[1])) {
    articleInboundCount.set(`/notes/${noteMatch[1]}/`, 0);
  }
}

for (const file of files) {
  const rel = path.relative(distDir, file).replace(/\\/g, '/');
  const html = fs.readFileSync(file, 'utf8');
  checkedPages++;

  const isArticle = /data-page-type="article"/i.test(html);
  const articleTypeMatch = html.match(/data-article-type="([^"]+)"/i);
  const articleType = articleTypeMatch ? articleTypeMatch[1] : 'answer';

  const is404 = rel === '404.html';
  const expectedPath = rel === 'index.html' ? '/' : `/${rel.replace(/index\.html$/, '')}`;
  const expectedCanonical = `${facts.entity.siteUrl}${expectedPath}`;

  // 0. Locale integrity
  const htmlLangMatch = html.match(/<html[^>]*\blang="([^"]+)"/i);
  const pageLang = htmlLangMatch ? htmlLangMatch[1] : null;
  const expectedLocale = rel.startsWith('ru/') ? 'ru' : rel.startsWith('ja/') ? 'ja' : 'en';
  if (!pageLang) {
    errors.push(`${rel}: missing <html lang>`);
  } else if (pageLang !== expectedLocale) {
    errors.push(`${rel}: <html lang="${pageLang}"> does not match expected locale "${expectedLocale}"`);
  }

  // 1. Title check
  const titleMatch = html.match(/<title>([^<]*)<\/title>/i);
  if (!titleMatch || !titleMatch[1].trim()) {
    errors.push(`${rel}: missing <title>`);
  } else {
    const t = titleMatch[1].trim();
    if (isArticle) {
      if (t.length < 50 || t.length > 60) {
        errors.push(`${rel}: article <title> must be 50-60 chars (got ${t.length}: "${t}")`);
      }
      if (t.toLowerCase().includes('vlad golovin')) {
        errors.push(`${rel}: article <title> must not append author/site name`);
      }
    } else if (pageLang === 'ja') {
      if (t.length < 20 || t.length > 40) {
        errors.push(`${rel}: JA page <title> must be 20-40 chars (got ${t.length}: "${t}")`);
      }
    } else if (t.length < 30 || t.length > 65) {
      errors.push(`${rel}: page <title> must be 30-65 chars (got ${t.length}: "${t}")`);
    }
  }

  // 2. Meta description check (locale-aware)
  const descMatch = html.match(/<meta name="description" content="([^"]*)"/i);
  if (!descMatch || !descMatch[1].trim()) {
    errors.push(`${rel}: missing meta description`);
  } else {
    const dLen = descMatch[1].trim().length;
    if (isArticle) {
      if (dLen < 140 || dLen > 160) {
        errors.push(`${rel}: article meta description must be 140-160 chars (got ${dLen})`);
      }
    } else if (pageLang === 'ja') {
      if (dLen < 65 || dLen > 115) {
        errors.push(`${rel}: JA page meta description must be 65-115 chars (got ${dLen})`);
      }
    } else if (dLen < 140 || dLen > 160) {
      errors.push(`${rel}: meta description must be 140-160 chars (got ${dLen})`);
    }
  }

  // 2b. Regression guard: legacy notes drawer must never render
  if (html.includes('id="notes-drawer"')) {
    errors.push(`${rel}: forbidden legacy notes drawer markup (id="notes-drawer") found`);
  }

  // 2c. hreflang alternate integrity
  const enEquivPath =
    expectedPath === '/ru/' || expectedPath === '/ja/'
      ? '/'
      : expectedPath.startsWith('/ru/') || expectedPath.startsWith('/ja/')
      ? expectedPath.slice(3)
      : expectedPath;
  const alts = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/gi)].map((m) => ({
    hreflang: m[1].trim(),
    href: m[2].trim(),
  }));
  const altsByLang = new Map();
  for (const a of alts) {
    if (!altsByLang.has(a.hreflang)) altsByLang.set(a.hreflang, []);
    altsByLang.get(a.hreflang).push(a.href);
  }
  if (!is404 && CORE_PATHS.has(enEquivPath)) {
    const expectedUrls = {
      en: `${facts.entity.siteUrl}${enEquivPath}`,
      'x-default': `${facts.entity.siteUrl}${enEquivPath}`,
      ru: `${facts.entity.siteUrl}${enEquivPath === '/' ? '/ru/' : '/ru' + enEquivPath}`,
      ja: `${facts.entity.siteUrl}${enEquivPath === '/' ? '/ja/' : '/ja' + enEquivPath}`,
    };
    for (const [lang, expectedHref] of Object.entries(expectedUrls)) {
      const got = altsByLang.get(lang);
      if (!got || got.length === 0) {
        errors.push(`${rel}: missing hreflang alternate for "${lang}" (expected ${expectedHref})`);
      } else if (!got.includes(expectedHref)) {
        errors.push(`${rel}: hreflang "${lang}" href mismatch (expected ${expectedHref}, got ${got.join(', ')})`);
      }
    }
    for (const a of alts) {
      try {
        const u = new URL(a.href);
        if (!resolveDistTarget(u.pathname)) {
          errors.push(`${rel}: hreflang "${a.hreflang}" points to missing dist target ${u.pathname}`);
        }
      } catch {
        errors.push(`${rel}: malformed hreflang href "${a.href}"`);
      }
    }
  } else if (alts.length > 0) {
    errors.push(`${rel}: expected 0 hreflang alternate links, found ${alts.length}`);
  }

  // 3. Canonical URL check (404 uses noindex instead of canonical)
  if (is404) {
    if (!/<meta name="robots" content="noindex/i.test(html)) {
      errors.push(`${rel}: 404 page must include noindex robots meta`);
    }
  } else {
    const canonMatch = html.match(/<link rel="canonical" href="([^"]+)"/i);
    if (!canonMatch || canonMatch[1] !== expectedCanonical) {
      errors.push(`${rel}: canonical mismatch (expected ${expectedCanonical}, got ${canonMatch ? canonMatch[1] : 'none'})`);
    }
  }

  // 4. Open Graph & Twitter card checks + OG image file check
  const ogRequired = ['og:title', 'og:description', 'og:url', 'og:image', 'og:type'];
  for (const prop of ogRequired) {
    if (!new RegExp(`<meta property="${prop}" content="[^"]+"`, 'i').test(html)) {
      errors.push(`${rel}: missing ${prop}`);
    }
  }
  const twRequired = ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image'];
  for (const name of twRequired) {
    if (!new RegExp(`<meta name="${name}" content="[^"]+"`, 'i').test(html)) {
      errors.push(`${rel}: missing ${name}`);
    }
  }
  const ogImgMatch = html.match(/<meta property="og:image" content="([^"]+)"/i);
  if (ogImgMatch) {
    const ogPath = ogImgMatch[1].replace(facts.entity.siteUrl, '');
    if (!fs.existsSync(path.join(distDir, ogPath.replace(/^\//, '')))) {
      errors.push(`${rel}: og:image file missing in dist (${ogPath})`);
    }
  }

  // 5. H1 count and heading hierarchy check
  const headings = [...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => ({
    level: Number(m[1]),
    text: stripTags(m[2]),
  }));
  const h1s = headings.filter((h) => h.level === 1);
  if (h1s.length !== 1) {
    errors.push(`${rel}: expected exactly 1 <h1>, found ${h1s.length}`);
  }
  for (let i = 1; i < headings.length; i++) {
    if (headings[i].level - headings[i - 1].level > 1) {
      errors.push(`${rel}: skipped heading level H${headings[i - 1].level} -> H${headings[i].level} ("${headings[i].text}")`);
    }
  }

  // 6. JSON-LD validation & Person entity consistency
  const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
  const schemas = [];
  for (const m of ldMatches) {
    try {
      schemas.push(JSON.parse(m[1]));
    } catch (e) {
      errors.push(`${rel}: invalid JSON-LD (${e.message})`);
    }
  }
  const person = schemas.find((s) => s['@type'] === 'Person');
  if (!person) {
    errors.push(`${rel}: missing canonical Person JSON-LD`);
  } else if (
    person['@id'] !== facts.entity.id ||
    person.name !== facts.entity.name ||
    person.description !== facts.entity.bio
  ) {
    errors.push(`${rel}: Person schema drifts from src/data/facts.json`);
  }

  // 7. Global cleanliness, analytics & safety rules
  if (!html.includes('data-website-id="3e57b38b-3ff8-45e3-891b-1a4dae46a065"')) {
    errors.push(`${rel}: missing Umami analytics script in <head>`);
  }
  if (html.includes('\u2014')) errors.push(`${rel}: contains forbidden em dash`);
  if (html.includes('\u00AB') || html.includes('\u00BB')) errors.push(`${rel}: contains forbidden guillemets`);
  if (html.includes('portrait.jpg')) errors.push(`${rel}: stale portrait.jpg reference`);
  if (html.includes('example.com')) errors.push(`${rel}: placeholder example.com found`);
  if (/\bRussia\b|\bРоссия\b|\bРоссии\b|\bРоссию\b|\bOKA\b|\bОКА\b/i.test(html)) {
    errors.push(`${rel}: contains forbidden location/agency mention`);
  }

  // 7b. Site-wide internal link, trailing slash, and local asset existence checks
  for (const m of html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = m[1].trim();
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
      const clean = href.split('#')[0].split('?')[0];
      if (!resolveDistTarget(clean)) {
        errors.push(`${rel}: broken internal link "${href}" (anchor: "${anchor}") -> target does not exist in dist/`);
      } else if (clean !== '/' && !/\.[a-z0-9]+$/i.test(clean) && !clean.endsWith('/')) {
        errors.push(`${rel}: internal link missing trailing slash "${href}" (expected "${clean}/")`);
      }
    } else if (/^https?:\/\/vladgolovin\.com(\/|$)/i.test(href)) {
      if (href.toLowerCase().startsWith('http://')) {
        errors.push(`${rel}: insecure http:// self-link "${href}" (use https:// or root-relative)`);
      }
      try {
        const u = new URL(href);
        if (!resolveDistTarget(u.pathname)) {
          errors.push(`${rel}: broken internal link "${href}" (anchor: "${anchor}") -> target does not exist in dist/`);
        } else if (u.pathname !== '/' && !/\.[a-z0-9]+$/i.test(u.pathname) && !u.pathname.endsWith('/')) {
          errors.push(`${rel}: internal link missing trailing slash "${href}" (expected "${u.pathname}/")`);
        }
      } catch {
        errors.push(`${rel}: malformed self-link "${href}"`);
      }
    } else if (!/^https?:\/\//i.test(href)) {
      errors.push(`${rel}: malformed or relative href "${href}" (use root-relative /path/ or full https:// URL)`);
    }
  }

  for (const m of html.matchAll(/<(?:img|script|link)\b[^>]*(?:src|href)="(\/[^"#?]+)"/gi)) {
    const ref = m[1].trim();
    if (ref === '/') continue;
    if (!resolveDistTarget(ref)) {
      errors.push(`${rel}: missing local asset or route reference "${ref}"`);
    }
  }

  // 8. Article-specific hard rules
  if (isArticle) {
    if (titleMatch && h1s[0] && titleMatch[1].trim().toLowerCase() === h1s[0].text.trim().toLowerCase()) {
      errors.push(`${rel}: <h1> duplicates <title> verbatim`);
    }

    // Schemas required on articles
    if (!schemas.some((s) => s['@type'] === 'Article')) {
      errors.push(`${rel}: missing Article JSON-LD`);
    }
    if (!schemas.some((s) => s['@type'] === 'BreadcrumbList')) {
      errors.push(`${rel}: missing BreadcrumbList JSON-LD`);
    }
    const faqSchema = schemas.find((s) => s['@type'] === 'FAQPage');
    if (faqSchema && (!Array.isArray(faqSchema.mainEntity) || faqSchema.mainEntity.length < 3)) {
      errors.push(`${rel}: FAQPage schema requires at least 3 questions`);
    }

    // E-E-A-T UI: author byline & breadcrumbs
    if (!/<a[^>]+href="\/about\/"[^>]*rel="author"[^>]*>Vlad Golovin<\/a>/i.test(html)) {
      errors.push(`${rel}: missing linked author byline to /about/`);
    }
    if (!/<nav[^>]+class="breadcrumbs"/i.test(html)) {
      errors.push(`${rel}: missing visible breadcrumbs`);
    }

    // Date tracking for orphan check
    const dateMatch = html.match(/data-date-published="(\d{4}-\d{2}-\d{2})"/i);
    if (dateMatch) articleDates.set(expectedPath, dateMatch[1]);

    // Answer-first block: 40-80 words
    const answerHtml = extractBalancedDiv(html, 'answer');
    if (!answerHtml) {
      errors.push(`${rel}: missing .answer block`);
    } else {
      const aWords = countWords(stripTags(answerHtml));
      if (aWords < 40 || aWords > 80) {
        errors.push(`${rel}: answer-first block must be 40-80 words (got ${aWords})`);
      }
    }

    // Article body checks
    const bodyHtml = extractBalancedDiv(html, 'article-body');
    const articleMatch = html.match(/<article\b[\s\S]*?<\/article>/i);
    if (!bodyHtml || !articleMatch) {
      errors.push(`${rel}: missing .article-body`);
    } else {
      const totalArticleWords = countWords(stripTags(articleMatch[0]));
      const [minW, maxW] = WORD_BANDS[articleType] || WORD_BANDS.answer;
      if (totalArticleWords < minW || totalArticleWords > maxW) {
        errors.push(
          `${rel}: article word count (${totalArticleWords}) outside ${articleType} band (${minW}-${maxW})`
        );
      }

      // H2 checks inside .article-body
      const bodyH2s = [...bodyHtml.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => stripTags(m[1]));
      if (bodyH2s.length < 2) {
        errors.push(`${rel}: article must have at least 2 H2 headings (found ${bodyH2s.length})`);
      } else {
        let questionH2s = 0;
        for (const h2 of bodyH2s) {
          if (BANNED_H2S.has(h2.toLowerCase())) {
            errors.push(`${rel}: forbidden generic H2 ("${h2}")`);
          }
          if (h2.trim().endsWith('?')) questionH2s++;
        }
        if (questionH2s / bodyH2s.length < 0.5) {
          errors.push(
            `${rel}: at least 50% of article H2s must be questions (got ${questionH2s}/${bodyH2s.length})`
          );
        }
      }

      // Anti-thin visual element: require semantic <figure> with <svg> or <img> AND <figcaption>
      const hasFigureVisual =
        /<figure\b[\s\S]*?<(svg|img)\b[\s\S]*?<\/figure>/i.test(bodyHtml) &&
        /<figcaption\b[\s\S]*?<\/figcaption>/i.test(bodyHtml);
      if (!hasFigureVisual) {
        errors.push(`${rel}: missing required <figure> visual (<svg> or <img> + <figcaption>)`);
      }

      // Theme consistency & CommonMark safety guard:
      // 1. Ban dark full-canvas background rects inside inline <svg>
      // 2. Ban broken CommonMark SVG-turned-into-<pre><code> blocks inside <figure> or escaped SVG tags anywhere
      const figureBlocks = [...bodyHtml.matchAll(/<figure\b[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
      for (const fig of figureBlocks) {
        if (/<pre\b|<code\b/i.test(fig)) {
          errors.push(`${rel}: broken <figure> contains <pre>/<code> block (blank line + 4-space indent inside <svg> broke CommonMark HTML parsing)`);
        }
      }
      if (/&lt;(svg|rect|text|path|line|circle|g)\b/i.test(bodyHtml)) {
        errors.push(`${rel}: escaped SVG markup (&lt;rect/&lt;text/etc.) detected in rendered HTML`);
      }
      const svgBlocks = [...bodyHtml.matchAll(/<svg\b[\s\S]*?<\/svg>/gi)].map((m) => m[0]);
      for (const svg of svgBlocks) {
        if (/<rect[^>]*width="(?:6\d\d|100%)"[^>]*height="(?:1[4-9]\d|[2-9]\d\d|100%)"[^>]*fill="#(?:0|1|2)[0-9a-f]{5}"/i.test(svg)) {
          errors.push(`${rel}: inline <svg> uses forbidden dark background rectangle (keep transparent/light theme)`);
        }
      }

      // Mandatory external authority links (1-5 per article, no low-authority blogs/UGC)
      const externalLinks = [...bodyHtml.matchAll(/<a\b[^>]*href="(https?:\/\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)].map(
        (m) => ({
          href: m[1],
          anchor: stripTags(m[2]),
        })
      );
      const maxExternalLinks = articleType === 'comparison' ? 20 : 5;
      if (externalLinks.length < 1 || externalLinks.length > maxExternalLinks) {
        errors.push(`${rel}: expected 1-${maxExternalLinks} external authority links in body, found ${externalLinks.length}`);
      }
      for (const ext of externalLinks) {
        const lowerHref = ext.href.toLowerCase();
        if (lowerHref.startsWith(facts.entity.siteUrl)) continue;
        for (const banned of BANNED_EXTERNAL_DOMAINS) {
          if (lowerHref.includes(banned)) {
            errors.push(`${rel}: forbidden low-authority/UGC external domain (${banned}) in ${ext.href}`);
          }
        }
        if (!ext.anchor || BANNED_ANCHORS.has(ext.anchor.toLowerCase()) || /^https?:\/\//i.test(ext.anchor)) {
          errors.push(`${rel}: weak external anchor text "${ext.anchor}" -> ${ext.href}`);
        }
      }

      // Comparison verdict table in first 300 words
      if (articleType === 'comparison') {
        const tableIdx = bodyHtml.search(/<table\b/i);
        if (tableIdx === -1) {
          errors.push(`${rel}: comparison article missing verdict table`);
        } else {
          const wordsBeforeTable = countWords(stripTags(bodyHtml.slice(0, tableIdx)));
          if (wordsBeforeTable > 300) {
            errors.push(`${rel}: comparison verdict table must appear within first 300 words (found at word ${wordsBeforeTable})`);
          }
        }
      }

      // Paragraph length & self-containment & stats citation checks
      const paragraphs = [...bodyHtml.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)];
      for (const pMatch of paragraphs) {
        const pHtml = pMatch[1];
        const pText = stripTags(pHtml);
        if (!pText) continue;

        const sentences = countSentences(pText);
        const words = countWords(pText);
        if (sentences > 5 || words > 95 || (sentences > 4 && words > 65)) {
          errors.push(
            `${rel}: paragraph exceeds limit (${sentences} sentences, ${words} words): "${pText.slice(0, 60)}..."`
          );
        }
        if (DEPENDENCY_REGEX.test(pText)) {
          errors.push(`${rel}: paragraph violates independent quotability ("${pText.match(DEPENDENCY_REGEX)[0]}")`);
        }
        if (
          STAT_TRIGGER_REGEX.test(pText) &&
          !FACTS_WHITELIST_REGEX.test(pText) &&
          !/<a[^>]+href="https?:\/\//i.test(pHtml)
        ) {
          errors.push(
            `${rel}: unsourced statistical claim in paragraph (add external https:// citation): "${pText.slice(0, 70)}..."`
          );
        }
      }

      // Contextual internal links inside .article-body
      const internalLinks = [...bodyHtml.matchAll(/<a\b[^>]*href="(\/[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi)].map((m) => {
        const rawHref = m[1].trim();
        const cleanHref = rawHref.split('#')[0].split('?')[0];
        const normalizedHref = cleanHref.endsWith('/') ? cleanHref : `${cleanHref}/`;
        return {
          rawHref,
          href: normalizedHref,
          anchor: stripTags(m[2]),
        };
      });

      const uniqueTargets = new Set(internalLinks.map((l) => l.href));
      if (internalLinks.length < 4 || internalLinks.length > 7) {
        errors.push(`${rel}: expected 4-7 contextual internal links in body, found ${internalLinks.length}`);
      }

      const hasHub = [...uniqueTargets].some((h) => /^\/notes\/(revenue|markets|systems)\/$/.test(h));
      const hasWork = [...uniqueTargets].some((h) => /^\/work\/(revenue|markets|systems)\/$/.test(h));
      const siblingLinks = [...uniqueTargets].filter(
        (h) => articleInboundCount.has(h) && h !== expectedPath
      );

      if (!hasHub) errors.push(`${rel}: missing contextual link up to cluster hub (/notes/{cluster}/)`);
      if (!hasWork) errors.push(`${rel}: missing contextual link down to service page (/work/{cluster}/)`);
      if (siblingLinks.length < 2) {
        errors.push(`${rel}: expected at least 2 contextual sibling note links, found ${siblingLinks.length}`);
      }

      for (const link of internalLinks) {
        const normAnchor = link.anchor.toLowerCase().trim();
        if (!normAnchor || BANNED_ANCHORS.has(normAnchor) || /^https?:\/\//i.test(normAnchor)) {
          errors.push(`${rel}: weak/banned anchor text "${link.anchor}" -> ${link.href}`);
        }
        const pairKey = `${normAnchor}||${link.href}`;
        if (globalAnchorTargetPairs.has(pairKey)) {
          errors.push(`${rel}: duplicate site-wide anchor/target pair "${link.anchor}" -> ${link.href}`);
        }
        globalAnchorTargetPairs.add(pairKey);

        if (articleInboundCount.has(link.href) && link.href !== expectedPath) {
          articleInboundCount.set(link.href, articleInboundCount.get(link.href) + 1);
        }
      }
    }
  }
}

// 9. Locked slugs check (permanent URLs)
for (const slug of slugLock.lockedSlugs || []) {
  const target = path.join(distDir, 'notes', slug, 'index.html');
  if (!fs.existsSync(target)) {
    errors.push(`Locked slug missing from build: /notes/${slug}/`);
  }
}

// 10. Orphan article check (hard fail if older than 48h with 0 inbound contextual links)
const nowMs = Date.now();
for (const [notePath, count] of articleInboundCount.entries()) {
  if (count === 0) {
    const pubDate = articleDates.get(notePath);
    const ageHours = pubDate ? (nowMs - Date.parse(`${pubDate}T00:00:00Z`)) / 36e5 : 999;
    if (ageHours > 48) {
      errors.push(`Orphan article (>48h old with 0 inbound contextual links): ${notePath}`);
    }
  }
}

// 11. Required generated manifests & assets
const requiredAssets = [
  'sitemap-index.xml',
  'robots.txt',
  'llms.txt',
  'rss.xml',
  'assets/vlad-golovin.jpg',
];
for (const asset of requiredAssets) {
  if (!fs.existsSync(path.join(distDir, asset))) {
    errors.push(`Missing required build output: dist/${asset}`);
  }
}

const robotsPath = path.join(distDir, 'robots.txt');
if (fs.existsSync(robotsPath)) {
  const robotsTxt = fs.readFileSync(robotsPath, 'utf8');
  for (const bot of ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'Bingbot']) {
    if (!robotsTxt.includes(bot)) {
      errors.push(`dist/robots.txt missing explicit crawler allow entry for ${bot}`);
    }
  }
}

for (const manifestName of ['llms.txt', 'rss.xml']) {
  const manifestPath = path.join(distDir, manifestName);
  if (!fs.existsSync(manifestPath)) continue;
  const manifestContent = fs.readFileSync(manifestPath, 'utf8');
  for (const m of manifestContent.matchAll(/https?:\/\/vladgolovin\.com(\/[^\s)"'<]*)/gi)) {
    const pathname = m[1].split('#')[0].split('?')[0] || '/';
    if (!resolveDistTarget(pathname)) {
      errors.push(`dist/${manifestName}: broken internal URL "https://vladgolovin.com${m[1]}" -> target does not exist in dist/`);
    }
  }
}

if (errors.length > 0) {
  console.error('BUILD VERIFICATION FAILED:');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}

console.log(`BUILD VERIFICATION PASSED: ${checkedPages} pages checked, 0 errors.`);
