import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { flatten, parseCurriculum } from './curriculum-schema.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(new URL(path, import.meta.url));
const json = bytes => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const bounded = max => z.string().trim().min(1).max(max);
const authoringEntry = z.object({
  id: bounded(64).regex(slug),
  version: z.number().int().min(1).max(1_000_000),
  description: bounded(500),
  author: bounded(100),
  category: bounded(60),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  language: bounded(35).refine(tag => {
    try { return Intl.getCanonicalLocales(tag)[0] === tag; } catch { return false; }
  }, 'Use a canonical BCP 47 language tag, such as en-NG.'),
  featured: z.boolean().optional(),
  prerequisites: z.array(bounded(120)).max(16).optional(),
}).strict();
const metadata = z.object({ schemaVersion: z.literal(1), entries: z.array(authoringEntry).min(1).max(250) }).strict();

const maxPackageBytes = 2 * 1024 * 1024;
const maxCatalogBytes = 256 * 1024;
const byPath = new Map();
const latestVersion = new Map();
const curriculumDir = new URL('../curricula/', import.meta.url);
for (const folder of readdirSync(curriculumDir, { withFileTypes: true })) {
  if (!folder.isDirectory() || !slug.test(folder.name)) throw Error('Unexpected entry under curricula/: ' + folder.name);
  const files = readdirSync(new URL(folder.name + '/', curriculumDir), { withFileTypes: true });
  if (!files.length) throw Error('Empty course directory: ' + folder.name);
  for (const file of files) {
    const match = /^v([1-9][0-9]*)\.json$/.exec(file.name);
    if (!file.isFile() || !match) throw Error('Use a version-specific curriculum filename: ' + file.name);
    const path = 'curricula/' + folder.name + '/' + file.name;
    const bytes = read('../' + path);
    if (!bytes.length || bytes.length > maxPackageBytes) throw Error('Curriculum exceeds download limit: ' + path);
    let pack;
    try { pack = parseCurriculum(json(bytes)); } catch (error) { throw Error(path + ': ' + error.message); }
    if (pack.id !== folder.name || pack.version !== Number(match[1])) throw Error('Package id/version mismatch: ' + path);
    latestVersion.set(pack.id, Math.max(latestVersion.get(pack.id) ?? 0, pack.version));
    byPath.set(path, { pack, bytes });
  }
}

const source = metadata.parse(json(read('../catalog-source.json')));
const seen = new Set();
const entries = source.entries.map(entry => {
  if (seen.has(entry.id)) throw Error('Duplicate catalogue id: ' + entry.id);
  seen.add(entry.id);
  const path = 'curricula/' + entry.id + '/v' + entry.version + '.json';
  const record = byPath.get(path);
  if (!record) throw Error('Missing catalogue package: ' + path);
  const { pack, bytes } = record;
  if (latestVersion.get(entry.id) !== entry.version) throw Error('Catalogue does not point to latest version: ' + path);
  const chapters = pack.schools.flatMap(school => school.programmes.flatMap(programme => programme.chapters.map(chapter => chapter.title)));
  return {
    ...entry, title: pack.title, path, chapters,
    chapterCount: chapters.length, lessonCount: flatten(pack).length,
    size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'),
  };
});
for (const id of latestVersion.keys()) {
  if (!seen.has(id)) throw Error('Course package without a catalogue entry: ' + id);
}
const catalog = JSON.stringify({ schemaVersion: 1, entries }, null, 2) + '\n';
if (Buffer.byteLength(catalog) > maxCatalogBytes) throw Error('Catalogue exceeds download limit.');

const args = process.argv.slice(2);
if (args.includes('--write')) writeFileSync(new URL('../catalog.json', import.meta.url), catalog);
else if (read('../catalog.json').toString('utf8') !== catalog) throw Error('catalog.json is stale or invalid. Run npm run catalog:build and commit it.');
if (args.includes('--base')) {
  const base = args[args.indexOf('--base') + 1];
  if (!/^[0-9a-f]{40}$/.test(base ?? '')) throw Error('Expected a full Git commit SHA after --base.');
  // Versioned files are content-addressed through the catalogue. Update via a new file.
  const changed = execFileSync('git', ['diff', '--no-renames', '--name-only', '--diff-filter=DMT', base + '...HEAD', '--', 'curricula/'], { cwd: root, encoding: 'utf8' }).trim();
  if (changed) throw Error('Do not change or remove a published package version:\n' + changed);
}
console.log('Validated ' + byPath.size + ' package files and ' + entries.length + ' catalogue entries (' +
  entries.reduce((total, entry) => total + entry.lessonCount, 0) + ' current lessons).');
