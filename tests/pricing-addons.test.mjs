import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/site.mjs';

const html = readFileSync(join(ROOT, 'harborproof-pricing.html'), 'utf8');

test('add-on grid links to all 11 add-on pages, each of which exists', () => {
  const grid = html.slice(html.indexOf('id="addons"'), html.indexOf('id="compare"'));
  const links = [...new Set([...grid.matchAll(/href="(harborproof-addon-[a-z-]+\.html)"/g)].map((m) => m[1]))];
  assert.equal(links.length, 11);
  for (const file of links) assert.ok(existsSync(join(ROOT, file)), `${file} missing`);
});

test('comparison table shows the included storage per plan', () => {
  assert.match(html, /기본 제공 저장 용량/);
});

test('add-on rows in the comparison table are labelled as add-ons', () => {
  const table = html.slice(html.indexOf('id="compare"'));
  assert.match(table, />추가 기능</);
});
