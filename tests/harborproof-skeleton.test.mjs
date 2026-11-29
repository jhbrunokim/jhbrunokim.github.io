import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/site.mjs';

const PLACEHOLDERS = ['hero-placeholder.svg', 'list-placeholder.svg'];

test('product page skeletons carry no "image coming" text', () => {
  for (const f of PLACEHOLDERS) {
    const svg = readFileSync(join(ROOT, 'resource/images/harborproof', f), 'utf8');
    assert.ok(!svg.includes('준비 중'), `${f} still says 준비 중`);
    assert.doesNotMatch(svg, /<text\b/);
  }
});

test('product page skeletons pulse, and stop for reduced motion', () => {
  const html = readFileSync(join(ROOT, 'harborproof.html'), 'utf8');
  for (const f of PLACEHOLDERS) {
    const img = html.match(new RegExp(`<img src="resource/images/harborproof/${f}"[^>]*>`))?.[0];
    assert.ok(img, `${f} not on page`);
    assert.match(img, /\banimate-pulse\b/);
    assert.match(img, /\bmotion-reduce:animate-none\b/);
  }
});
