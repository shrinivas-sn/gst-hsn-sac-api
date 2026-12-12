import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.resolve(frontendDir, '..', 'backend', 'data');
const outPath = path.join(frontendDir, 'src', 'generated', 'hsn-code-finder.json');

const [chaptersRaw, metaRaw] = await Promise.all([
  fs.readFile(path.join(dataDir, 'chapters.json'), 'utf8'),
  fs.readFile(path.join(dataDir, 'meta.json'), 'utf8'),
]);

const chapters = JSON.parse(chaptersRaw).map((c) => ({
  chapter: c.chapter,
  name: c.name,
  type: c.type,
  count: c.count,
}));
const meta = JSON.parse(metaRaw);

const payload = {
  meta: {
    source_repo: meta.source_repo,
    source_date: meta.source_date,
    row_counts: meta.row_counts,
  },
  chapters,
};

await fs.mkdir(path.dirname(outPath), { recursive: true });
await fs.writeFile(outPath, `${JSON.stringify(payload, null, 2)}\n`);
console.log(`[build-tool-data] Wrote ${chapters.length} chapters for /hsn-code-finder.`);
