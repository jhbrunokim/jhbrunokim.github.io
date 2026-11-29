import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DIAGRAM_DIR, diagramBlocks, diagramHtml, diagramKey, diagramVariants } from '../scripts/lib/mermaid.mjs';

const ROOT = new URL('..', import.meta.url).pathname;

test('left-to-right flowcharts also get a top-to-bottom variant for phones', () => {
  assert.deepEqual(diagramVariants('flowchart LR\n  a --> b'), ['wide', 'narrow']);
  assert.deepEqual(diagramVariants('flowchart TB\n  a --> b'), ['wide']);
});

test('the key changes when the diagram source changes', () => {
  assert.notEqual(diagramKey('flowchart TB\n a-->b'), diagramKey('flowchart TB\n a-->c'));
  assert.equal(diagramKey('flowchart TB\n a-->b\n'), diagramKey('  flowchart TB\n a-->b'));
});

test('a diagram that was never rendered fails the build with a clear instruction', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mmd-'));
  assert.throws(() => diagramHtml('flowchart TB\n x-->y', dir), /npm run render:diagrams/);
});

test('rendered diagrams are inlined, with the phone variant shown only on narrow screens', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mmd-'));
  const code = 'flowchart LR\n a-->b';
  const key = diagramKey(code);
  writeFileSync(join(dir, `${key}-wide.svg`), `<svg id="mmd-${key}-wide"><text>W</text></svg>`);
  writeFileSync(join(dir, `${key}-narrow.svg`), `<svg id="mmd-${key}-narrow"><text>N</text></svg>`);
  const html = diagramHtml(code, dir);
  assert.match(html, /^<figure class="article-diagram article-diagram--responsive">/);
  assert.match(html, /<div class="article-diagram__wide"><svg id="mmd-[0-9a-f]+-wide">/);
  assert.match(html, /<div class="article-diagram__narrow"><svg id="mmd-[0-9a-f]+-narrow">/);
});

test('every mermaid block in the articles has committed SVGs, and no SVG is left over', () => {
  const expected = new Set();
  for (const f of readdirSync(join(ROOT, 'articles')).filter((n) => n.endsWith('.md'))) {
    for (const code of diagramBlocks(readFileSync(join(ROOT, 'articles', f), 'utf8'))) {
      for (const v of diagramVariants(code)) expected.add(`${diagramKey(code)}-${v}.svg`);
    }
  }
  assert.ok(expected.size > 0, 'the series should use hand-drawn diagrams');
  const onDisk = existsSync(DIAGRAM_DIR) ? readdirSync(DIAGRAM_DIR).filter((n) => n.endsWith('.svg')) : [];
  for (const f of expected) assert.ok(onDisk.includes(f), `${f} not rendered`);
  for (const f of onDisk) assert.ok(expected.has(f), `${f} is orphaned`);
  const css = readFileSync(join(DIAGRAM_DIR, 'diagrams.css'), 'utf8');
  assert.doesNotMatch(css, /my-svg|file:\/\/|@font-face/, 'diagrams.css: unique ids, no local font paths');
  for (const f of onDisk) {
    const svg = readFileSync(join(DIAGRAM_DIR, f), 'utf8');
    assert.doesNotMatch(svg, /my-svg|file:\/\//, `${f}: ids must be unique and no local font paths`);
    // the site CSP blocks <style> elements (style-src-elem 'self'), so the styles live in diagrams.css
    assert.doesNotMatch(svg, /<style/, `${f}: no inline <style>`);
    const id = svg.match(/<svg[^>]*\bid="([^"]+)"/)[1];
    assert.ok(css.includes(`#${id}`), `${f}: its styles are in diagrams.css`);
  }
  assert.match(css, /Gaegu/, 'hand-drawn font');
});

test('the old hand-built stage diagram is gone and article pages load the diagram font', () => {
  for (const f of readdirSync(join(ROOT, 'articles')).filter((n) => n.endsWith('.md'))) {
    assert.doesNotMatch(readFileSync(join(ROOT, 'articles', f), 'utf8'), /\[\[stage-diagram/, f);
  }
  const tpl = readFileSync(join(ROOT, 'templates/article.html'), 'utf8');
  assert.match(tpl, /href="assets\/fonts\/diagram\.css"/);
  assert.match(tpl, /href="resource\/diagrams\/diagrams\.css"/);
});
