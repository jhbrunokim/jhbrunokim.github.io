import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/site.mjs';

const html = readFileSync(join(ROOT, 'harborproof.html'), 'utf8');
const skeletons = [...html.matchAll(/<div data-skeleton="(hero|list)"[\s\S]*?<!-- \/skeleton -->/g)];

test('product page skeletons are built from blocks, not placeholder images', () => {
  assert.deepEqual(skeletons.map((m) => m[1]), ['hero', 'list']);
  assert.doesNotMatch(html, /placeholder\.svg/);
  for (const f of ['hero-placeholder.svg', 'list-placeholder.svg']) {
    assert.ok(!existsSync(join(ROOT, 'resource/images/harborproof', f)), `${f} should be removed`);
  }
});

test('every skeleton block pulses on its own and stops for reduced motion', () => {
  const [hero, list] = skeletons.map((m) => m[0]);
  for (const [s, min] of [[hero, 4], [list, 6]]) {
    assert.match(s, /^<div data-skeleton="\w+" aria-hidden="true"/);
    const blocks = s.match(/class="[^"]*\banimate-pulse\b[^"]*"/g) || [];
    assert.ok(blocks.length >= min, `expected ${min}+ pulsing blocks, got ${blocks.length}`);
    for (const b of blocks) assert.match(b, /\bmotion-reduce:animate-none\b/);
  }
});

test('product page carries no "image coming" text', () => {
  assert.ok(!html.includes('준비 중'));
});
