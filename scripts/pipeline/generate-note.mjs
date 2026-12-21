import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { getPipelineConfig } from './env.mjs';
import { callCopy, callOps } from './llm.mjs';
import { getVerifiedAuthoritySources, verifyUrl } from './url-verifier.mjs';
import { searchSerpBrief } from './search.mjs';

const NOTES_DIR = path.resolve('src/content/notes');
const FACTS_PATH = path.resolve('src/data/facts.json');
const SLUG_LOCK_PATH = path.resolve('src/data/slug-lock.json');
const QUEUE_PATH = path.resolve('src/data/topics-queue.json');
const DNA_PATH = path.resolve('scripts/pipeline/prompts/01_LAYER1_COGNITIVE_DNA.md');
const VOICE_EN_PATH = path.resolve('scripts/pipeline/prompts/02_LAYER2_VOICE_EN.md');

const WORD_BANDS = {
  answer: '700 to 1,100 words (aim for ~780-900 words total so you never exceed 1,100)',
  standard: '1,200 to 2,000 words (aim for ~1,350-1,600 words total)',
  pillar: '2,000 to 3,500 words (aim for ~2,300-2,700 words total)',
  comparison: '1,000 to 2,200 words (aim for ~1,250-1,550 words total, with verdict table in first 300 words)',
};

function scanCorpus() {
  const notes = [];
  const usedAnchorPairs = new Set();

  for (const file of fs.readdirSync(NOTES_DIR).filter((f) => f.endsWith('.md'))) {
    const fullPath = path.join(NOTES_DIR, file);
    const raw = fs.readFileSync(fullPath, 'utf8');
    const slug = (raw.match(/^noteSlug:\s*["']?([^"'\r\n]+)["']?/m) || [])[1]?.trim() || file.replace(/\.md$/, '');
    const h1 = (raw.match(/^h1:\s*["']?([^"'\r\n]+)["']?/m) || [])[1]?.trim() || '';
    const cluster = (raw.match(/^cluster:\s*["']?([^"'\r\n]+)["']?/m) || [])[1]?.trim() || '';

    const body = raw.replace(/^---[\s\S]*?---\s*/, '');
    const internalLinks = [...body.matchAll(/\[([^\]]+)\]\((\/[^)]+)\)/g)].map((m) => ({
      anchor: m[1].trim(),
      href: m[2].endsWith('/') ? m[2] : `${m[2]}/`,
    }));

    for (const l of internalLinks) {
      usedAnchorPairs.add(`${l.anchor.toLowerCase()}||${l.href}`);
    }

    notes.push({
      file,
      fullPath,
      slug,
      h1,
      cluster,
      internalLinkCount: internalLinks.length,
    });
  }

  return { notes, usedAnchorPairs };
}

function stripMarkdownFences(text) {
  let out = text.trim();
  if (out.startsWith('```')) {
    out = out.replace(/^```(?:markdown|md|yaml)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  const fmIdx = out.indexOf('---\n');
  const fmIdxCrlf = out.indexOf('---\r\n');
  if (fmIdx > 0 && fmIdx < 200) out = out.slice(fmIdx);
  else if (fmIdxCrlf > 0 && fmIdxCrlf < 200) out = out.slice(fmIdxCrlf);
  return out;
}

function sanitizeTypography(md) {
  let clean = md
    .replace(/\u2014/g, ', ')
    .replace(/\u00AB/g, '"')
    .replace(/\u00BB/g, '"');

  // CommonMark terminates raw HTML blocks on blank lines and turns 4-space-indented lines into <pre><code>.
  // Deterministically strip blank lines and collapse indentation inside every <figure>...</figure> block.
  clean = clean.replace(/<figure\b[\s\S]*?<\/figure>/gi, (block) =>
    block
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .join('\n')
  );

  return clean;
}

function extractExternalUrls(md) {
  const body = md.replace(/^---[\s\S]*?---\s*/, '');
  const urls = new Set();
  for (const m of body.matchAll(/\]\((https?:\/\/[^)\s]+)\)/gi)) {
    urls.add(m[1]);
  }
  for (const m of body.matchAll(/href="(https?:\/\/[^"]+)"/gi)) {
    urls.add(m[1]);
  }
  return [...urls].filter((u) => !u.startsWith('https://vladgolovin.com'));
}

function runBuildCheck() {
  try {
    const out = execSync('npm run build', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 120000,
    });
    return { ok: true, output: out };
  } catch (err) {
    const stderr = (err.stderr || '').trim();
    const stdout = (err.stdout || '').trim();
    // Prioritize stderr (where verify-build.mjs and Zod print exact errors) + tail of stdout
    const errorTail = stderr || stdout.slice(-2500);
    return { ok: false, output: errorTail };
  }
}

async function addSiblingBacklink({ newSlug, newH1, cluster, corpusNotes, usedAnchorPairs }) {
  // Pick a sibling note that has fewer than 7 internal links (prefer same cluster)
  const candidates = corpusNotes
    .filter((n) => n.slug !== newSlug && n.internalLinkCount < 7)
    .sort((a, b) => {
      const aSame = a.cluster === cluster ? 0 : 1;
      const bSame = b.cluster === cluster ? 0 : 1;
      if (aSame !== bSame) return aSame - bSame;
      return a.internalLinkCount - b.internalLinkCount;
    });

  if (candidates.length === 0) {
    console.log('[backlink] No sibling note with <7 internal links available; skipping backlink.');
    return null;
  }

  const target = candidates[0];
  const originalContent = fs.readFileSync(target.fullPath, 'utf8');

  const system = `You are a surgical markdown editor. Insert exactly ONE natural contextual markdown link pointing to /notes/${newSlug}/ ("${newH1}") inside an existing body paragraph of the provided article.

HARD RULES:
1. Change ONLY one sentence in one body paragraph (do NOT touch YAML frontmatter, SVG, tables, or other links).
2. Keep the edited paragraph under 4 sentences and under 65 words.
3. Anchor text must be 3 to 7 descriptive lowercase words (never "read more", "click here", "here", "this article").
4. Never use em dashes or guillemets. Never add unsourced statistics.
5. Return the COMPLETE updated markdown file verbatim with zero commentary or code fences.`;

  const user = `TARGET LINK TO INSERT: /notes/${newSlug}/ (Topic: "${newH1}")
ALREADY USED ANCHOR PAIRS (DO NOT REUSE): ${JSON.stringify([...usedAnchorPairs].slice(-40))}

ORIGINAL MARKDOWN FILE:
${originalContent}`;

  console.log(`[backlink] Adding inbound link to /notes/${newSlug}/ inside ${target.file} via OPS_MODEL...`);
  const res = await callOps({ system, user, temperature: 0.25, maxTokens: 12000 });
  const updated = sanitizeTypography(stripMarkdownFences(res.text));

  if (!updated.includes(`/notes/${newSlug}/`) || !updated.startsWith('---')) {
    console.warn('[backlink] OPS_MODEL did not cleanly insert link; skipping backlink.');
    return null;
  }

  fs.writeFileSync(target.fullPath, `${updated}\n`, 'utf8');
  return { filePath: target.fullPath, originalContent, fileName: target.file };
}

export async function generateNextNote({ cluster = null, topicId = null, publish = undefined } = {}) {
  const cfg = getPipelineConfig();
  const facts = JSON.parse(fs.readFileSync(FACTS_PATH, 'utf8'));
  const queue = JSON.parse(fs.readFileSync(QUEUE_PATH, 'utf8'));
  const dna = fs.readFileSync(DNA_PATH, 'utf8');
  const voiceEn = fs.readFileSync(VOICE_EN_PATH, 'utf8');

  const topic = queue.topics.find((t) => {
    if (t.status !== 'pending') return false;
    if (topicId) return t.id === topicId;
    if (cluster) return t.cluster === cluster;
    return true;
  });

  if (!topic) {
    throw new Error(
      `No pending topic found in src/data/topics-queue.json${cluster ? ` for cluster "${cluster}"` : ''}. Run npm run pipeline:radar first.`
    );
  }

  const slug = topic.suggestedSlug;
  const notePath = path.join(NOTES_DIR, `${slug}.md`);
  if (fs.existsSync(notePath)) {
    throw new Error(`Note file already exists: ${notePath}`);
  }

  console.log(`\n========================================`);
  console.log(`[generate] Topic: "${topic.targetQuery}"`);
  console.log(`[generate] Cluster: ${topic.cluster} | Type: ${topic.articleType} | Slug: ${slug}`);
  console.log(`========================================`);

  const { notes: corpusNotes, usedAnchorPairs } = scanCorpus();
  const validInternalHrefs = [
    `/notes/${topic.cluster}/`,
    `/work/${topic.cluster}/`,
    ...corpusNotes.map((n) => `/notes/${n.slug}/`),
  ];

  // Step 1: Live-verify 3 high-authority external URLs
  console.log('[generate] Live-verifying high-authority external sources (HTTP 200 check)...');
  const verifiedSources = await getVerifiedAuthoritySources(topic.cluster, topic.targetQuery, 3);
  if (verifiedSources.length === 0) {
    throw new Error('Could not verify any live HTTP 200 high-authority source URLs. Check network connectivity.');
  }
  console.log(
    `[generate] Verified ${verifiedSources.length} live sources:\n` +
      verifiedSources.map((s) => `  - ${s.url} ("${s.title.slice(0, 70)}")`).join('\n')
  );

  // Step 1b: Live SERP competitor landscape (Serper Google SERP primary, Brave fallback)
  const serpBrief = await searchSerpBrief(topic.targetQuery, 6);
  if (serpBrief) {
    const relatedCount = Array.isArray(serpBrief.relatedSearches) ? serpBrief.relatedSearches.length : 0;
    console.log(
      `[generate] Live SERP brief (${serpBrief.provider || 'search'}): ${serpBrief.topResults.length} organic results, ${serpBrief.faq.length} FAQs/PAA, ${relatedCount} related searches${serpBrief.answerBox ? ', 1 answerBox' : ''}.`
    );
  }

  const selectedFacts = topic.factIds
    .filter((id) => facts.verifiedFacts[id])
    .map((id) => ({ id, ...facts.verifiedFacts[id] }));
  if (selectedFacts.length === 0) {
    selectedFacts.push({ id: 'career-totals', ...facts.verifiedFacts['career-totals'] });
  }

  const today = new Date().toISOString().slice(0, 10);

  // Step 2: Stage 1 Blueprint (Refuseless deepseek-v4.1-flash-1214 at temp 0.5, failover to PlusVibe)
  console.log(`[generate] Stage 1: Building commercial blueprint via ${cfg.primary.name}/${cfg.primary.model} (temp 0.5)...`);
  const stage1System = `You are Vlad Golovin's Stage 1 Commercial Architect.
Use this Cognitive DNA to structure a sharp, evidence-first B2B article blueprint (no prose yet):

${dna}

STRICT COMPLIANCE RULES:
- Never use em dashes or guillemets.
- Never mention Russia or OKA (use CIS or Eastern Europe when relevant).
- Never invent career years or chronological CV timelines.
- Never invent unverified statistics. Only reference numbers that come from the provided verified external sources or verified Vlad facts.`;

  const stage1User = `Build a complete Stage 1 Blueprint for this article:

TOPIC:
- Target query: ${topic.targetQuery}
- Commercial angle: ${topic.angle}
- Cluster: ${topic.cluster}
- Article type: ${topic.articleType} (${WORD_BANDS[topic.articleType] || WORD_BANDS.answer})
- Suggested H2 questions: ${JSON.stringify(topic.h2Questions)}
- Permanent slug: ${slug}

VERIFIED VLAD FACTS TO WEAVE IN (declare these exact factIds in frontmatter):
${JSON.stringify(selectedFacts, null, 2)}

CRITICAL: factIds (such as "lexxpluss-us-entry" or "nippon-oil-brazil") are ONLY YAML metadata keys from facts.json. They are NOT article URLs. NEVER link to /notes/<factId>/. Every internal link MUST be copied verbatim (including trailing slash) from EXISTING SITE PAGES below.

LIVE-VERIFIED HIGH-AUTHORITY EXTERNAL SOURCES (use 1 to 3 of these exact URLs; use their excerpts/descriptions for real verified numbers):
${JSON.stringify(verifiedSources, null, 2)}
${
  serpBrief
    ? `\nLIVE SERP COMPETITOR LANDSCAPE (what currently ranks on page 1 for "${topic.targetQuery}"; address the real buyer questions, but deliberately differentiate with a sharper operator diagnosis instead of repeating generic page-1 advice):\n${JSON.stringify(serpBrief, null, 2)}\n`
    : ''
}
EXISTING SITE PAGES FOR CONTEXTUAL INTERNAL LINKS (must include 4 to 7 total):
- Cluster hub (mandatory, 1 link): /notes/${topic.cluster}/
- Service page (mandatory, 1 link): /work/${topic.cluster}/
- Existing sibling notes (mandatory, at least 2 links): ${JSON.stringify(
    corpusNotes.map((n) => ({ href: `/notes/${n.slug}/`, h1: n.h1, cluster: n.cluster }))
  )}
- ALREADY USED ANCHOR PAIRS (NEVER REUSE THESE EXACT PAIRS): ${JSON.stringify([...usedAnchorPairs])}

Output a crisp blueprint containing:
1. Exact seoTitle (STRICTLY 50 to 60 characters, sentence case, NEVER includes "Vlad Golovin")
2. Exact h1 (15 to 90 chars, natural editorial headline, NOT identical to seoTitle)
3. Exact description (STRICTLY 140 to 160 characters)
4. Exact summary (40 to 180 chars)
5. Exact answer block (STRICTLY 45 to 75 words, direct answer, zero throat-clearing)
6. H2 outline (3 to 4 H2s, at least 50% ending in "?", zero banned generic H2s like Overview/Conclusion/Summary). Plan: a concrete 2-to-3-sentence scene in paragraph 1 right after the answer block, 1 fairness concession (1 to 2 sentences) before critique, plain-English incentive translation (who gets paid to protect what), and a two-part contrast closer right before the final service link.
7. Inline SVG diagram spec (MUST use light/transparent paper background matching the site theme, NEVER a dark background rectangle! Use clean horizontal bars, comparison blocks, or step diagrams on transparent background with #0B1221 primary ink/bars, #2563EB accent blue bars/highlights, #3B475C labels, #6B788E IBM Plex Mono footnotes, Manrope/Inter fonts, viewBox="0 0 680 180", plus a <figcaption>)
8. Rich 4-column markdown table plan (e.g., Signal | What Leadership Sees | What Is Actually Happening | Structural Fix) + one <div class="callout"> punchy diagnostic box (for comparison articles, place verdict table within first 300 words)
9. Exact 5 internal links with brand-new descriptive anchors (none in the used list)
10. Exact 3 FAQ pairs (q + a)`;

  const stage1Res = await callCopy({
    system: stage1System,
    user: stage1User,
    temperature: 0.5,
    maxTokens: 12000,
  });
  console.log(`[generate] Stage 1 complete via ${stage1Res.provider}/${stage1Res.model}.`);

  // Step 3: Stage 2 Native EN Prose (Refuseless deepseek-v4.1-flash-1214 at temp 1.0, failover to PlusVibe)
  console.log(`[generate] Stage 2: Rendering full Astro markdown article via ${cfg.primary.name}/${cfg.primary.model} (temp ${cfg.copyTemperature})...`);
  const stage2System = `You are writing as Vlad Golovin for vladgolovin.com. Follow this English voice spec natively:

${voiceEn}

OUTPUT FORMAT CONTRACT (Astro Content Collection Markdown):
Return ONLY the raw markdown file starting with "---" YAML frontmatter and ending with the final body paragraph. No code fences, no preamble, no notes.

EXACT FRONTMATTER FIELDS REQUIRED:
---
cluster: ${topic.cluster}
articleType: ${topic.articleType}
noteSlug: ${slug}
seoTitle: "..."   # STRICTLY 50 to 60 characters, never includes "Vlad Golovin"
h1: "..."         # 15 to 90 chars, must NOT match seoTitle verbatim
description: "..." # STRICTLY 140 to 160 characters
summary: "..."    # 40 to 190 characters
answer: "..."     # STRICTLY 45 to 75 words, direct answer, no "In this article" opener
factIds:
${selectedFacts.map((f) => `  - ${f.id}`).join('\n')}
datePublished: "${today}"
readingTime: 5
faqs:
  - q: "..."
    a: "..."
  - q: "..."
    a: "..."
  - q: "..."
    a: "..."
---

HARD BUILD-GATE RULES (YOUR OUTPUT IS TESTED BY AN AUTOMATED COMPILER):
1. Word count: ${WORD_BANDS[topic.articleType] || WORD_BANDS.answer} (includes answer + body + FAQs rendered inside <article>).
2. Paragraphs: MAX 4 sentences AND under 65 words per paragraph. Never exceed 5 sentences or 95 words.
3. Headings: Only H2 (##) and H3 (###) in body. Zero skipped levels. At least 50% of H2s MUST end in "?". Never use Overview, Background, Introduction, Conclusion, Key Takeaways, Summary, Final Thoughts.
4. Visuals: Include ONE semantic <figure> containing an inline <svg viewBox="0 0 680 180" role="img" xmlns="http://www.w3.org/2000/svg">...</svg> and a <figcaption>...</figcaption>, PLUS one rich 4-column markdown <table> (like Signal | What Leadership Sees | What Is Actually Happening | Structural Fix) AND one <div class="callout"> diagnostic box. HARD THEME RULE: NEVER put a dark background <rect> inside <svg> (keep SVG background transparent/white, use #0B1221 dark ink/primary bars, #2563EB accent blue bars, #3B475C labels, #6B788E IBM Plex Mono footnotes).
5. Voice calibration: Do NOT sound like a corporate memo or management consultant. Write like a sharp, slightly amused B2B operator talking over coffee: open paragraph 1 (right below the answer block) with a concrete 2-to-3-sentence scene, add a 1-to-2-sentence fairness concession before critique, echo any analogy introduced early, translate jargon into who gets paid to protect what, and land a crisp two-part contrast closer right before the final service link.
6. External links: Include 1 to 3 inline markdown links ONLY from the verified live URLs provided in the blueprint. NEVER invent or guess any other external URL. Any paragraph with a percentage (%), $M/$B figure (other than Vlad's $10M+ / $20B), or "survey"/"study"/"according to" MUST contain an inline https:// link in that same paragraph. If a specific statistic is not backed by the verified live URLs provided, do NOT include that number; instead either use a stat that IS in the verified URLs or state the point qualitatively without numbers or "survey"/"study"/"according to" phrasing.
7. Internal links: Include 4 to 6 contextual markdown links SPREAD NATURALLY ACROSS DIFFERENT SECTIONS (never dump multiple links into the final sentence): 1 to /notes/${topic.cluster}/, 1 to /work/${topic.cluster}/, and 2 to 3 to existing /notes/[slug]/ articles. Every internal href MUST include a trailing slash and MUST be copied verbatim from the VALID INTERNAL URLS list in the user prompt. NEVER invent a /notes/[slug]/ URL or turn a factId into a URL. Use fresh descriptive anchors (never "read more", "click here", "here", "this article").
8. Independent quotability: Never write "as mentioned above", "as stated earlier", "as noted above", "see above", or "as discussed above".
9. Language & formatting bans: Use American English spelling (behavior, organization, color, theater). ZERO em dashes (U+2014), ZERO guillemets (U+00AB / U+00BB), ZERO written spoken filler ("I mean", "kind of", "sort of", "right?", "you know", "basically"), ZERO crude gags or dead-end cynicism, ZERO mentions of Russia or OKA, ZERO career years/timelines, ZERO invented percentages in prose paragraphs.`;

  const stage2User = `Render the complete, publication-ready Astro markdown file from this Stage 1 Blueprint:

${stage1Res.text}

VALID INTERNAL URLS (COPY VERBATIM WITH TRAILING SLASH; NEVER INVENT SLUGS OR USE factIds AS URLS):
${JSON.stringify(validInternalHrefs)}`;

  const stage2Res = await callCopy({
    system: stage2System,
    user: stage2User,
    temperature: cfg.copyTemperature,
    maxTokens: 16000,
  });
  console.log(`[generate] Stage 2 complete via ${stage2Res.provider}/${stage2Res.model}.`);

  let markdown = sanitizeTypography(stripMarkdownFences(stage2Res.text));

  // Step 4: Live external URL verification ("click every external URL")
  const citedUrls = extractExternalUrls(markdown);
  console.log(`[generate] Verifying ${citedUrls.length} cited external URL(s) live...`);
  const badUrls = [];
  for (const url of citedUrls) {
    const check = await verifyUrl(url);
    if (!check.ok) {
      console.warn(`[url-check] FAILED: ${url} (${check.reason})`);
      badUrls.push({ url, reason: check.reason });
    } else {
      console.log(`[url-check] OK (200): ${url}`);
    }
  }

  if (badUrls.length > 0 || citedUrls.length === 0) {
    console.log('[generate] Repairing external citations via OPS_MODEL using live-verified URLs...');
    const fixRes = await callOps({
      system: `Fix the external links in this Astro markdown article. Remove any dead or unauthorized URLs and replace them ONLY with URLs from the LIVE VERIFIED SOURCES list so the article has 1 to 3 valid inline external https:// links. Do not change frontmatter or other content. Zero em dashes. Return ONLY the full markdown file.`,
      user: `BAD OR MISSING URLS: ${JSON.stringify(badUrls)}
LIVE VERIFIED SOURCES (USE ONLY THESE): ${JSON.stringify(verifiedSources)}

ARTICLE MARKDOWN:
${markdown}`,
      temperature: 0.2,
      maxTokens: 12000,
    });
    markdown = sanitizeTypography(stripMarkdownFences(fixRes.text));
  }

  // Step 5: Write article + add 1 sibling backlink + run build gate with auto-repair (with guaranteed rollback)
  fs.writeFileSync(notePath, `${markdown}\n`, 'utf8');
  let backlinkBackup = null;
  let buildResult = { ok: false, output: '' };

  try {
    backlinkBackup = await addSiblingBacklink({
      newSlug: slug,
      newH1: (markdown.match(/^h1:\s*["']?([^"'\r\n]+)["']?/m) || [])[1] || topic.targetQuery,
      cluster: topic.cluster,
      corpusNotes,
      usedAnchorPairs,
    });

    buildResult = runBuildCheck();
    let attempt = 0;

    while (!buildResult.ok && attempt < cfg.maxRepairAttempts) {
      attempt++;
      console.warn(`[build-gate] Build failed (attempt ${attempt}/${cfg.maxRepairAttempts}). Running auto-repair...`);
      console.warn(buildResult.output.slice(-1200));

      const currentMd = fs.readFileSync(notePath, 'utf8');
      const needsCopyModel = /word count|missing required <figure>|question|answer-first/i.test(buildResult.output);

      const repairSystem = `You are fixing build-verification errors in an Astro markdown article for vladgolovin.com.
Fix EVERY listed error cleanly while preserving Vlad's voice and all valid frontmatter/links/SVG.
HARD RULES:
- seoTitle: 50 to 60 characters (never includes "Vlad Golovin").
- description: 140 to 160 characters.
- answer: 40 to 80 words.
- Paragraphs: max 4 sentences and under 65 words.
- Zero em dashes, zero guillemets, zero Russia/OKA mentions.
- Only use external URLs from the verified list below.
- For any broken internal link or missing trailing slash error, replace the href with an exact valid URL (with trailing slash) from VALID INTERNAL URLS below. Never turn a factId into a /notes/ URL.
- For any "unsourced statistical claim" error: if a URL in LIVE VERIFIED EXTERNAL URLS directly supports that claim, add the inline https:// markdown link in that same paragraph. Otherwise, do NOT keep an unlinked statistic: either swap it for a verified fact + link from LIVE VERIFIED EXTERNAL URLS, or rewrite that sentence/paragraph into a qualitative operator point with zero percentages (%), zero $M/$B figures, and zero "according to" / "survey" / "study" phrasing.
Return ONLY the full corrected markdown file (no fences, no commentary).`;

      const repairUser = `EXACT BUILD ERRORS TO FIX:
${buildResult.output.slice(-2500)}

LIVE VERIFIED EXTERNAL URLS:
${JSON.stringify(verifiedSources)}

VALID INTERNAL URLS (COPY VERBATIM WITH TRAILING SLASH):
${JSON.stringify(validInternalHrefs)}

ALREADY USED SITE-WIDE ANCHOR PAIRS (DO NOT DUPLICATE):
${JSON.stringify([...usedAnchorPairs])}

CURRENT MARKDOWN FILE (${slug}.md):
${currentMd}`;

      const repairRes = needsCopyModel
        ? await callCopy({ system: repairSystem, user: repairUser, temperature: 0.4, maxTokens: 16000 })
        : await callOps({ system: repairSystem, user: repairUser, temperature: 0.25, maxTokens: 16000 });

      const repairedMd = sanitizeTypography(stripMarkdownFences(repairRes.text));
      fs.writeFileSync(notePath, `${repairedMd}\n`, 'utf8');
      buildResult = runBuildCheck();
    }
  } catch (err) {
    console.error(`[build-gate] Exception during build/repair (${err.message}). Rolling back cleanly...`);
    if (fs.existsSync(notePath)) fs.unlinkSync(notePath);
    if (backlinkBackup) {
      fs.writeFileSync(backlinkBackup.filePath, backlinkBackup.originalContent, 'utf8');
      console.error(`[build-gate] Restored ${backlinkBackup.fileName}.`);
    }
    throw err;
  }

  if (!buildResult.ok) {
    console.error(`[build-gate] FAILED after ${cfg.maxRepairAttempts} repair attempts. Reverting files cleanly...`);
    if (fs.existsSync(notePath)) fs.unlinkSync(notePath);
    if (backlinkBackup) {
      fs.writeFileSync(backlinkBackup.filePath, backlinkBackup.originalContent, 'utf8');
      console.error(`[build-gate] Restored ${backlinkBackup.fileName}.`);
    }
    topic.status = 'failed';
    topic.lastError = buildResult.output.slice(-500);
    fs.writeFileSync(QUEUE_PATH, `${JSON.stringify(queue, null, 2)}\n`, 'utf8');
    throw new Error(`Build verification failed for ${slug}:\n${buildResult.output.slice(-1000)}`);
  }

  // Step 6: Lock slug & mark topic published
  const slugLock = JSON.parse(fs.readFileSync(SLUG_LOCK_PATH, 'utf8'));
  if (!slugLock.lockedSlugs.includes(slug)) {
    slugLock.lockedSlugs.push(slug);
    fs.writeFileSync(SLUG_LOCK_PATH, `${JSON.stringify(slugLock, null, 2)}\n`, 'utf8');
  }

  topic.status = 'published';
  topic.publishedAt = new Date().toISOString();
  fs.writeFileSync(QUEUE_PATH, `${JSON.stringify(queue, null, 2)}\n`, 'utf8');

  console.log(`[generate] SUCCESS! Published locally and passed verify-build.mjs: src/content/notes/${slug}.md`);
  if (backlinkBackup) {
    console.log(`[generate] Added inbound backlink inside: src/content/notes/${backlinkBackup.fileName}`);
  }

  const shouldPublish = publish === undefined ? cfg.autoGitPush : Boolean(publish);
  if (shouldPublish) {
    console.log('[deploy] Committing and pushing to origin main (Cloudflare auto-deploy)...');
    execSync('git add src/content/notes src/data/slug-lock.json src/data/content-hashes.json src/data/topics-queue.json', {
      stdio: 'inherit',
    });
    const hasStagedChanges = (() => {
      try {
        execSync('git diff --cached --quiet');
        return false;
      } catch {
        return true;
      }
    })();
    if (hasStagedChanges) {
      execSync(`git commit -m "Publish note: ${slug}"`, { stdio: 'inherit' });
    }
    execSync('git push origin main', { stdio: 'inherit' });
    console.log('[deploy] Pushed to origin main.');
  }

  return { slug, notePath, backlinkedFile: backlinkBackup?.fileName || null };
}

// CLI entry point
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const clusterArg = process.argv.find((a) => a.startsWith('--cluster='));
  const topicArg = process.argv.find((a) => a.startsWith('--topic-id='));
  const publish = process.argv.includes('--publish')
    ? true
    : process.argv.includes('--no-publish')
      ? false
      : undefined;

  generateNextNote({
    cluster: clusterArg ? clusterArg.split('=')[1] : null,
    topicId: topicArg ? topicArg.split('=')[1] : null,
    publish,
  }).catch((err) => {
    console.error('[generate] ERROR:', err.message);
    process.exit(1);
  });
}
