import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/site.mjs';

const html = readFileSync(join(ROOT, 'harborproof.html'), 'utf8');
const diagram = html.match(/<div data-diagram="participants"[\s\S]*?<!-- \/diagram -->/)?.[0] ?? '';

test('all three parties sit side by side as equal users of the platform', () => {
  const cards = [...diagram.matchAll(/<li data-party="([a-z]+)" class="([^"]+)"/g)];
  assert.deepEqual(cards.map((m) => m[1]), ['supplier', 'shipyard', 'surveyor']);
  assert.equal(new Set(cards.map((m) => m[2])).size, 1, 'same styling for every party');
  const band = diagram.indexOf('data-platform');
  assert.ok(band > diagram.lastIndexOf('data-party='), 'platform band sits under all three parties');
  assert.match(diagram, /프로젝트 협업 플랫폼/);
});

test('the flow ends with submission to the classification society', () => {
  const cls = diagram.indexOf('data-destination="class"');
  assert.ok(cls > diagram.indexOf('data-platform'), 'class submission comes after the platform');
  assert.match(diagram.slice(cls), /선급 제출/);
});

test('party roles describe their own work, not handing documents over', () => {
  assert.ok(diagram.length > 0);
  assert.doesNotMatch(diagram, /제공</);
});
