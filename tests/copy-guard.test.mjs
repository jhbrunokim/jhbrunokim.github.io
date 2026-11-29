import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KO_ONLY_PAGES, PAGES, ROOT } from '../scripts/lib/site.mjs';

// 제품 소개 · 요금 안내 페이지의 문구 규칙. 페이지 파일이 아직 없으면 그 검사는 건너뜁니다.
const ADDONS = [
  'intelligence', 'storage', 'premium-support', 'integration', 'dedicated',
  'custom-templates', 'expert-services',
].map((slug) => `harborproof-addon-${slug}.html`);
const MAIN = ['harborproof.html', 'harborproof-pricing.html'];
// 루트의 harborproof*.html 전부 (아직 없는 추가 기능 페이지도 목록에 넣어 둡니다)
const GUARDED = [...new Set([...MAIN, ...ADDONS, ...readdirSync(ROOT).filter((f) => /^harborproof.*\.html$/.test(f))])];

const PRICE_PATTERNS = [
  /[₩$€]\s?\d/,
  /\d[\d,]*\s?(원|만\s?원|USD|KRW)/,
];
const BANNED = ['승인 보장', '인증 보장', '승인을 보장', '업계 최고', '최고 수준', '가장 안전', '% 단축', '% 감소'];

function load(file) {
  const path = join(ROOT, file);
  if (!existsSync(path)) return null;
  const html = readFileSync(path, 'utf8');
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');
  return { html, text };
}

for (const file of GUARDED) {
  const page = load(file);
  const skip = page ? false : `${file} not written yet`;

  test(`${file}: no prices`, { skip }, () => {
    for (const re of PRICE_PATTERNS) assert.doesNotMatch(page.text, re);
  });

  test(`${file}: no banned claims`, { skip }, () => {
    for (const phrase of BANNED) assert.ok(!page.text.includes(phrase), `contains "${phrase}"`);
  });

  test(`${file}: ko-only pages have no foreign alternates`, { skip }, () => {
    assert.doesNotMatch(page.html, /<link[^>]+rel="alternate"[^>]+hreflang="(en|zh|ja)"/);
  });
}

test('harborproof-pricing.html: pilot is labelled paid', { skip: load('harborproof-pricing.html') ? false : 'not written yet' }, () => {
  assert.ok(load('harborproof-pricing.html').text.includes('유료 파일럿'));
});

test('site lists pages as Korean-only', () => {
  for (const file of [...MAIN, ...ADDONS]) {
    assert.ok(KO_ONLY_PAGES.includes(file), `${file} missing from KO_ONLY_PAGES`);
    assert.ok(!PAGES.includes(file.replace(/\.html$/, '')), `${file} must not be in PAGES`);
  }
});

test('every add-on page exists', () => {
  const missing = ADDONS.filter((f) => !existsSync(join(ROOT, f)));
  assert.deepEqual(missing, []);
});

test('no stale add-on pages from the 11-card layout', () => {
  const stale = readdirSync(ROOT).filter((f) => /^harborproof-addon-.*\.html$/.test(f) && !ADDONS.includes(f));
  assert.deepEqual(stale, []);
});
