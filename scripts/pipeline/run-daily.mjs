import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { runTopicRadar } from './topic-radar.mjs';
import { generateNextNote } from './generate-note.mjs';
import { getPipelineConfig } from './env.mjs';
import { submitIndexNow, waitForUrlsLive } from '../indexnow.mjs';

const QUEUE_PATH = path.resolve('src/data/topics-queue.json');
const SITE_URL = 'https://vladgolovin.com';
const CLUSTERS = ['revenue', 'markets', 'systems'];

function humanizeError(rawErr) {
  const msg = String(rawErr || '');
  if (/All configured LLM providers failed/i.test(msg)) {
    return 'All three AI writing providers (PlusVibe, Refuseless, CloseRouter) failed or timed out. Check API balances or provider status.';
  }
  if (/HTTP 401|HTTP 403|Missing API key/i.test(msg)) {
    return 'An AI provider rejected the API key (or a key is missing). Check the API keys on the server.';
  }
  if (/HTTP 402|insufficient|balance|credit|quota/i.test(msg)) {
    return 'An AI provider ran out of credits or hit its spending limit. Top up the balance.';
  }
  if (/HTTP 429|rate limit/i.test(msg)) {
    return 'Hit a temporary AI provider rate limit. The next scheduled run will retry automatically.';
  }
  if (/Build verification failed/i.test(msg)) {
    return 'The draft failed automated quality checks after 3 automatic repair attempts, so it was safely skipped (live site untouched).';
  }
  if (/verify any live HTTP 200/i.test(msg)) {
    return 'Could not verify live external reference sources (temporary network issue).';
  }
  if (/No pending topic found/i.test(msg)) {
    return 'The topic queue ran empty and could not auto-refill.';
  }
  if (/Permission denied \(publickey\)|could not read Username|rejected|non-fast-forward|failed to push/i.test(msg)) {
    return 'GitHub rejected the push from Hetzner. Check the repository deploy key or branch sync.';
  }
  return 'An unexpected issue stopped this step. Your live website was not affected.';
}

async function sendTelegramAlert(message) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      console.warn(`[telegram] HTTP ${res.status}: ${txt.slice(0, 200)}`);
    }
  } catch (err) {
    console.warn(`[telegram] Could not send status alert: ${err.message}`);
  }
}

function hasStagedChanges() {
  try {
    execSync('git diff --cached --quiet');
    return false;
  } catch {
    return true;
  }
}

function pushWithRebaseRetry() {
  try {
    execSync('git push origin main', { stdio: 'inherit' });
  } catch (pushErr) {
    console.warn(`[daily] Initial git push failed (${pushErr.message}). Pulling with rebase and retrying once...`);
    execSync('git pull --rebase --autostash origin main', { stdio: 'inherit' });
    execSync('git push origin main', { stdio: 'inherit' });
  }
}

function pickStartClusterIndex() {
  if (!fs.existsSync(QUEUE_PATH)) return 0;
  try {
    const q = JSON.parse(fs.readFileSync(QUEUE_PATH, 'utf8'));
    const published = (q.topics || [])
      .filter((t) => t.status === 'published' && CLUSTERS.includes(t.cluster))
      .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')));
    if (published.length === 0) return 0;
    const lastIdx = CLUSTERS.indexOf(published[0].cluster);
    return lastIdx === -1 ? 0 : (lastIdx + 1) % CLUSTERS.length;
  } catch {
    return 0;
  }
}

function getPendingClusters() {
  if (!fs.existsSync(QUEUE_PATH)) return new Set();
  try {
    const q = JSON.parse(fs.readFileSync(QUEUE_PATH, 'utf8'));
    return new Set(
      (q.topics || []).filter((t) => t.status === 'pending').map((t) => t.cluster)
    );
  } catch {
    return new Set();
  }
}

async function runDaily() {
  const cfg = getPipelineConfig();
  const publish = process.argv.includes('--publish') || cfg.autoGitPush;
  const countArg = process.argv.find((a) => a.startsWith('--count='));
  const targetCount = countArg ? Math.max(1, Number(countArg.split('=')[1]) || 1) : 1;

  if (publish) {
    try {
      execSync('git pull --rebase --autostash origin main', { stdio: 'inherit' });
    } catch (err) {
      console.warn(`[daily] git pull --rebase --autostash warning: ${err.message}`);
    }
  }

  // Ensure queue exists and has enough pending topics
  let pending = 0;
  if (fs.existsSync(QUEUE_PATH)) {
    const q = JSON.parse(fs.readFileSync(QUEUE_PATH, 'utf8'));
    pending = (q.topics || []).filter((t) => t.status === 'pending').length;
  }

  if (pending < 9) {
    console.log(`[daily] Pending queue low (${pending}). Running topic radar to refill...`);
    await runTopicRadar({ countPerCluster: 5 });
  }

  const publishedSlugs = [];
  const humanFailures = [];
  const startClusterIdx = pickStartClusterIndex();

  for (let i = 0; i < targetCount; i++) {
    const pendingClusters = getPendingClusters();
    let cluster = CLUSTERS[(startClusterIdx + i) % CLUSTERS.length];
    if (!pendingClusters.has(cluster)) {
      for (let offset = 1; offset < CLUSTERS.length; offset++) {
        const candidate = CLUSTERS[(startClusterIdx + i + offset) % CLUSTERS.length];
        if (pendingClusters.has(candidate)) {
          cluster = candidate;
          break;
        }
      }
    }
    try {
      const res = await generateNextNote({ cluster, publish: false });
      publishedSlugs.push(res.slug);
    } catch (err) {
      console.error(`[daily] Slot ${i + 1} (${cluster}) failed: ${err.message}`);
      humanFailures.push(`- ${cluster} article: ${humanizeError(err.message)}`);
    }
  }

  console.log(`\n[daily] Completed batch: ${publishedSlugs.length}/${targetCount} articles passed build gate.`);

  let pushed = false;
  let pushError = null;
  if (publishedSlugs.length > 0 && publish) {
    try {
      console.log('[daily] Committing batch and pushing to origin main...');
      execSync('git add src/content/notes src/data/slug-lock.json src/data/content-hashes.json src/data/topics-queue.json', {
        stdio: 'inherit',
      });
      if (hasStagedChanges()) {
        execSync(`git commit -m "Auto-publish ${publishedSlugs.length} notes: ${publishedSlugs.join(', ')}"`, {
          stdio: 'inherit',
        });
      } else {
        console.log('[daily] No unstaged batch changes left to commit; ensuring remote is up to date...');
      }
      pushWithRebaseRetry();
      pushed = true;
      console.log('[daily] Live deploy triggered via Cloudflare Workers GitHub integration.');

      try {
        const indexNowUrls = [
          ...publishedSlugs.map((slug) => `${SITE_URL}/notes/${slug}/`),
          `${SITE_URL}/notes/`,
        ];
        console.log('[daily] Waiting for Cloudflare deploy to serve new URLs before IndexNow ping...');
        const live = await waitForUrlsLive(indexNowUrls, { timeoutMs: 180000, intervalMs: 10000 });
        if (!live) {
          console.warn('[daily] Timed out waiting for live HTTP 200; submitting IndexNow ping anyway.');
        }
        await submitIndexNow(indexNowUrls);
      } catch (indexErr) {
        console.warn(`[daily] IndexNow ping failed (non-fatal): ${indexErr.message}`);
      }
    } catch (err) {
      pushError = humanizeError(err.message);
      console.error(`[daily] Push failed: ${err.message}`);
    }
  }

  const lines = [];
  if (publishedSlugs.length > 0 && !pushError) {
    lines.push(
      `vladgolovin.com: ${publishedSlugs.length} new ${publishedSlugs.length === 1 ? 'article' : 'articles'} published${pushed ? ' live' : ' locally'}:`
    );
    for (const slug of publishedSlugs) {
      lines.push(`${SITE_URL}/notes/${slug}/`);
    }
  } else if (pushError) {
    lines.push(`vladgolovin.com needs attention: ${publishedSlugs.length} articles were written, but publishing to the live site failed.`);
    lines.push(pushError);
  } else {
    lines.push('vladgolovin.com needs attention: 0 articles were published today.');
  }

  if (humanFailures.length > 0) {
    lines.push('');
    lines.push('Issues detected:');
    lines.push(...humanFailures);
  }

  await sendTelegramAlert(lines.join('\n'));

  if ((publishedSlugs.length === 0 && targetCount > 0) || pushError) {
    process.exit(1);
  }
}

runDaily().catch(async (err) => {
  console.error('[daily] FATAL:', err.message);
  await sendTelegramAlert(
    `vladgolovin.com publishing stopped today and needs your attention.\n\nReason: ${humanizeError(err.message)}`
  );
  process.exit(1);
});
