import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import fs from 'node:fs';
import path from 'node:path';

let contentHashes = {};
const hashFile = path.resolve('src/data/content-hashes.json');
if (fs.existsSync(hashFile)) {
  try {
    contentHashes = JSON.parse(fs.readFileSync(hashFile, 'utf8'));
  } catch {
    contentHashes = {};
  }
}

export default defineConfig({
  site: 'https://vladgolovin.com',
  trailingSlash: 'always',
  integrations: [
    sitemap({
      filter: (page) => !page.endsWith('/404/') && !page.endsWith('/404.html'),
      serialize(item) {
        const urlPath = new URL(item.url).pathname;
        const record = contentHashes[urlPath];
        if (record && record.lastmod) {
          item.lastmod = record.lastmod;
        }
        return item;
      },
    }),
  ],
});
