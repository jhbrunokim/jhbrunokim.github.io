import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/site.mjs';

const read = (f) => readFileSync(join(ROOT, f), 'utf8');

test('test files are not uploaded with the site', () => {
  const lines = read('.assetsignore').split('\n').map((l) => l.trim());
  assert.ok(lines.includes('tests'), '.assetsignore must list tests');
});

test('product page says dedicated and air-gapped environments are add-ons, like the pricing page', () => {
  const t = read('harborproof.html').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.ok(!t.includes('클라우드, 고객 전용 환경, 폐쇄망 중에서 고를 수 있습니다.'));
  assert.match(t, /고객 전용 환경과 폐쇄망 설치는 추가 기능/);
});

test('"not included" cells carry screen-reader text and a visible dash', () => {
  const html = read('harborproof-pricing.html');
  assert.doesNotMatch(html, /aria-label="해당 없음"/);
  const cells = [...html.matchAll(/<td [^>]*>(<span aria-hidden="true">—<\/span><span class="sr-only">해당 없음<\/span>)<\/td>/g)];
  assert.ok(cells.length > 0);
  assert.doesNotMatch(html, /<td [^>]*class="[^"]*text-slate-400[^"]*"[^>]*>[^<]*—/);
});

test('the comparison table says 구성, not 플랜', () => {
  const table = read('harborproof-pricing.html').split('id="compare"')[1].split('</table>')[0];
  assert.doesNotMatch(table, /플랜/);
});

test('comparison table opens with a pilot-stage notice that features roll out over time', () => {
  const html = read('harborproof-pricing.html');
  const compare = html.slice(html.indexOf('id="compare"'), html.indexOf('<table', html.indexOf('id="compare"')));
  const note = compare.match(/<p data-pilot-notice[\s\S]*?<\/p>/)?.[0] ?? '';
  const t = note.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(t, /파일럿 단계/);
  assert.match(t, /순차적으로 제공/);
});
