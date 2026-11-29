import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/site.mjs';

const html = readFileSync(join(ROOT, 'harborproof-pricing.html'), 'utf8');

test('add-on grid links to all 7 add-on pages, each of which exists', () => {
  const grid = html.slice(html.indexOf('id="addons"'), html.indexOf('id="compare"'));
  const links = [...new Set([...grid.matchAll(/href="(harborproof-addon-[a-z-]+\.html)"/g)].map((m) => m[1]))];
  assert.equal(links.length, 7);
  for (const file of links) assert.ok(existsSync(join(ROOT, file)), `${file} missing`);
});

test('comparison table shows the included storage per plan as varying with scale, not a fixed number', () => {
  const row = html.slice(html.indexOf('기본 제공 저장 용량'), html.indexOf('</tr>', html.indexOf('기본 제공 저장 용량')));
  assert.equal((row.match(/규모에 따라 변동/g) || []).length, 3);
  assert.doesNotMatch(html, /○○|\d+\s*GB/);
});

test('add-on rows in the comparison table are labelled as add-ons', () => {
  const table = html.slice(html.indexOf('id="compare"'));
  assert.match(table, />추가 기능</);
});

test('table add-on links go straight to the matching add-on page', () => {
  const table = html.slice(html.indexOf('id="compare"'));
  const targets = [...table.matchAll(/<a href="([^"]+)"[^>]*>추가 기능<\/a>/g)].map((m) => m[1]);
  assert.ok(targets.length > 0);
  for (const t of targets) {
    assert.match(t, /^harborproof-addon-[a-z-]+\.html(#[a-z-]+)?$/);
    assert.ok(existsSync(join(ROOT, t.split('#')[0])), `${t} missing`);
  }
});

test('plan selection: cards, table headers and every table cell carry the plan', () => {
  for (const plan of ['supplier', 'project', 'enterprise']) {
    assert.match(html, new RegExp(`data-plan-card="${plan}"`));
    assert.match(html, new RegExp(`<button[^>]*data-plan-select="${plan}"[^>]*aria-pressed="${plan === 'project'}"`));
  }
  const table = html.slice(html.indexOf('id="compare"'), html.indexOf('</table>', html.indexOf('id="compare"')));
  const rows = [...table.matchAll(/<tr class="border-b[\s\S]*?<\/tr>/g)].map((m) => m[0]);
  assert.ok(rows.length > 40);
  for (const row of rows) assert.equal((row.match(/data-plan-col="/g) || []).length, 3);
  assert.match(html, /<script src="assets\/js\/pricing-plans\.js"/);
});

test('plan highlight is a subtle ~10% lightness step (solid ocean-200 at 75% on white, ocean-800 at 65% on slate-900)', () => {
  // solid colours, not /opacity: the sticky header must stay opaque over scrolled rows
  assert.match(html, /data-\[selected\]:bg-\[#c6e0f8\]/);
  assert.match(html, /dark:data-\[selected\]:bg-\[#0b3253\]/);
  assert.doesNotMatch(html, /data-\[selected\]:bg-ocean-(50|200|800)\b/);
});

test('whole plan card and table column are clickable areas', () => {
  for (const plan of ['supplier', 'project', 'enterprise']) {
    assert.match(html, new RegExp(`data-plan-card="${plan}"[^>]*class="[^"]*cursor-pointer`));
  }
  assert.match(html, /<td data-plan-col="supplier"[^>]*class="[^"]*cursor-pointer/);
});

test('desktop comparison table gives the feature column and each plan column equal width', () => {
  const table = html.slice(html.indexOf('id="compare"'));
  assert.match(table, /<table class="[^"]*\blg:table-fixed\b/);
  assert.match(table, /<th scope="col" class="[^"]*\blg:w-1\/4\b[^"]*">기능<\/th>/);
});
