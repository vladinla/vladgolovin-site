import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const notesDir = path.resolve('src/content/notes');
const hashFile = path.resolve('src/data/content-hashes.json');

let existing = {};
if (fs.existsSync(hashFile)) {
  try {
    existing = JSON.parse(fs.readFileSync(hashFile, 'utf8'));
  } catch {
    existing = {};
  }
}

const updated = { ...existing };
const today = new Date().toISOString().slice(0, 10);

if (fs.existsSync(notesDir)) {
  const files = fs.readdirSync(notesDir).filter((f) => f.endsWith('.md'));
  for (const file of files) {
    const raw = fs.readFileSync(path.join(notesDir, file), 'utf8');
    const parts = raw.split(/^---\r?\n/m);
    if (parts.length < 3) continue;

    const frontmatter = parts[1];
    const body = parts.slice(2).join('\n').replace(/\s+/g, ' ').trim();
    const slugMatch = frontmatter.match(/^noteSlug:\s*["']?([a-z0-9-]+)["']?/m);
    const pubMatch = frontmatter.match(/^datePublished:\s*["']?(\d{4}-\d{2}-\d{2})["']?/m);
    if (!slugMatch) continue;

    const urlPath = `/notes/${slugMatch[1]}/`;
    const bodyHash = crypto.createHash('sha256').update(body).digest('hex');
    const prev = updated[urlPath];

    if (!prev) {
      updated[urlPath] = {
        hash: bodyHash,
        lastmod: pubMatch ? pubMatch[1] : today,
      };
    } else if (prev.hash !== bodyHash) {
      updated[urlPath] = {
        hash: bodyHash,
        lastmod: today,
      };
    }
  }
}

fs.writeFileSync(hashFile, JSON.stringify(updated, null, 2) + '\n', 'utf8');
console.log(`Synced content hashes for ${Object.keys(updated).length} routes.`);
