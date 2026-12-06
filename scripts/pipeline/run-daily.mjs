import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { runTopicRadar } from './topic-radar.mjs';
import { generateNextNote } from './generate-note.mjs';
import { getPipelineConfig } from './env.mjs';

const QUEUE_PATH = path.resolve('src/data/topics-queue.json');
const CLUSTERS = ['revenue', 'markets', 'systems'];

async function sendTelegramAlert(message) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(10000),
    });
  } catch (err) {
    console.warn(`[telegram] Could not send status alert: ${err.message}`);
  }
}

async function runDaily() {
  const cfg = getPipelineConfig();
  const publish = process.argv.includes('--publish') || cfg.autoGitPush;
  const countArg = process.argv.find((a) => a.startsWith('--count='));
  const targetCount = countArg ? Math.max(1, Number(countArg.split('=')[1]) || 3) : 3;

  if (publish) {
    try {
      execSync('git pull --rebase origin main', { stdio: 'inherit' });
    } catch (err) {
      console.warn(`[daily] git pull --rebase warning: ${err.message}`);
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
  const failures = [];

  for (let i = 0; i < targetCount; i++) {
    const cluster = CLUSTERS[i % CLUSTERS.length];
    try {
      const res = await generateNextNote({ cluster, publish: false });
      publishedSlugs.push(res.slug);
    } catch (err) {
      console.error(`[daily] Slot ${i + 1} (${cluster}) failed: ${err.message}`);
      failures.push(`${cluster}: ${err.message.split('\n')[0].slice(0, 140)}`);
    }
  }

  console.log(`\n[daily] Completed batch: ${publishedSlugs.length}/${targetCount} articles passed build gate.`);

  let pushed = false;
  if (publishedSlugs.length > 0 && publish) {
    console.log('[daily] Committing batch and pushing to origin main...');
    execSync('git add src/content/notes src/data/slug-lock.json src/data/content-hashes.json src/data/topics-queue.json', {
      stdio: 'inherit',
    });
    execSync(`git commit -m "Auto-publish ${publishedSlugs.length} notes: ${publishedSlugs.join(', ')}"`, {
      stdio: 'inherit',
    });
    execSync('git push origin main', { stdio: 'inherit' });
    pushed = true;
    console.log('[daily] Live deploy triggered via Cloudflare Workers GitHub integration.');
  }

  const qAfter = fs.existsSync(QUEUE_PATH) ? JSON.parse(fs.readFileSync(QUEUE_PATH, 'utf8')) : { topics: [] };
  const remaining = (qAfter.topics || []).filter((t) => t.status === 'pending').length;

  const statusLines = [
    `vladgolovin.com daily pipeline: ${publishedSlugs.length}/${targetCount} passed${pushed ? ' (PUSHED LIVE)' : ' (local only)'}`,
    ...(publishedSlugs.length ? [`Published: ${publishedSlugs.map((s) => `/notes/${s}/`).join(', ')}`] : []),
    ...(failures.length ? [`ACTION NEEDED (${failures.length} failed): ${failures.join(' | ')}`] : []),
    `Queue remaining: ${remaining} pending`,
  ];
  await sendTelegramAlert(statusLines.join('\n'));

  if (publishedSlugs.length === 0 && targetCount > 0) {
    process.exit(1);
  }
}

runDaily().catch(async (err) => {
  console.error('[daily] FATAL:', err.message);
  await sendTelegramAlert(`vladgolovin.com pipeline FATAL ERROR (intervention needed): ${err.message.slice(0, 300)}`);
  process.exit(1);
});
