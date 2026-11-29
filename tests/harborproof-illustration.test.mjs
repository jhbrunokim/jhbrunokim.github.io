import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/site.mjs';

const html = readFileSync(join(ROOT, 'harborproof.html'), 'utf8');
const css = readFileSync(join(ROOT, 'assets/css/styles.css'), 'utf8');
const figs = Object.fromEntries(
  [...html.matchAll(/<figure data-illustration="(hero|list)"[\s\S]*?<\/figure>/g)].map((m) => [m[1], m[0]]),
);

test('product UI is shown as illustrations, not loading skeletons', () => {
  assert.deepEqual(Object.keys(figs).sort(), ['hero', 'list']);
  assert.doesNotMatch(html, /data-skeleton|animate-pulse/);
});

test('each illustration reads as an app window and says it is a simplified drawing', () => {
  for (const [k, f] of Object.entries(figs)) {
    assert.match(f, /data-window-bar/, `${k}: window bar`);
    assert.match(f, /<figcaption[^>]*>화면을 단순화한 그림입니다\.<\/figcaption>/, `${k}: caption`);
    assert.match(f, /aria-hidden="true"/, `${k}: drawing hidden from screen readers`);
  }
});

test('the hero progress fills to 72% on a repeating cycle, and holds still for reduced motion', () => {
  assert.match(figs.hero, /class="[^"]*\bhp-progress\b/);
  assert.match(css, /@property --hp-progress\s*{[^}]*syntax:\s*'<integer>'[^}]*initial-value:\s*72/);
  assert.match(css, /\.hp-progress\s*{[^}]*animation:\s*hp-progress\s+\d+(\.\d+)?s[^;]*infinite/);
  assert.match(css, /@keyframes hp-progress\s*{[\s\S]*?--hp-progress:\s*0[\s\S]*?--hp-progress:\s*72/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*{\s*\.hp-progress\s*{\s*animation:\s*none/);
});
