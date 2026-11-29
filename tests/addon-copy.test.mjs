import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/site.mjs';

const text = (file) => readFileSync(join(ROOT, file), 'utf8').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('storage: full storage never blocks submissions or the files they need', () => {
  const t = text('harborproof-addon-storage.html');
  assert.ok(!t.includes('만들어진 제출 문서 파일'), 'generated submission files must not count as blockable uploads');
  assert.match(t, /제출본 생성/);
});

test('sso: multi-factor sign-in stays required with SSO', () => {
  const t = text('harborproof-addon-integration.html');
  assert.ok(!t.includes('인증 정책을 함께 확인해 정합니다'));
  assert.match(t, /다단계 인증[^.]*유지/);
});

test('pricing: copy matches the add-on model', () => {
  const t = text('harborproof-pricing.html');
  // raw HTML: stripping tags would join a card title (…추가) with the next line (구성별…)
  assert.ok(!readFileSync(join(ROOT, 'harborproof-pricing.html'), 'utf8').includes('추가 구성'), 'use 추가 기능 consistently');
  assert.ok(!t.includes('전용 환경이 필요한 곳을 위한 구성'), 'dedicated environments are an add-on for every plan');
  assert.ok(!/전용 환경, 데이터 저장 지역, 폐쇄망 설치는 도입할 때 협의/.test(t));
});

test('storage: base storage is set by company and project scale, not by plan name', () => {
  const t = text('harborproof-addon-storage.html');
  assert.match(t, /규모에 맞춰/);
  assert.ok(!t.includes('구성별 용량은 구성 비교표에서'), 'no fixed per-plan numbers to look up');
  assert.ok(!text('harborproof-pricing.html').includes('구성별 기본 제공 용량'));
});

test('add-on pages avoid guarantee wording', () => {
  for (const f of ['harborproof-addon-premium-support.html', 'harborproof-addon-storage.html']) {
    const t = text(f);
    for (const phrase of ['그대로 지킵니다', '걱정 없이']) assert.ok(!t.includes(phrase), `${f}: "${phrase}"`);
  }
});
