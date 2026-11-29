import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KO_ONLY_PAGES, PUBLISHED_KO_ONLY, ROOT, SITE } from '../scripts/lib/site.mjs';

// sitemap.xml is generated (git-ignored); build it fresh so the test never reads a stale file
execFileSync(process.execPath, [join(ROOT, 'scripts', 'build-sitemap.mjs')], { stdio: 'ignore' });
const xml = readFileSync(join(ROOT, 'sitemap.xml'), 'utf8');

test('published Korean-only pages are in the sitemap, the 404 page is not', () => {
  assert.deepEqual(PUBLISHED_KO_ONLY, KO_ONLY_PAGES.filter((f) => f !== '404.html'));
  for (const f of PUBLISHED_KO_ONLY) assert.ok(xml.includes(`<loc>${SITE}/${f}</loc>`), `${f} missing`);
  assert.ok(!xml.includes('404.html'));
});

test('Korean-only pages get no language-prefixed sitemap entries', () => {
  for (const f of PUBLISHED_KO_ONLY) assert.doesNotMatch(xml, new RegExp(`/(en|zh|ja)/${f.replace('.', '\\.')}<`));
});
