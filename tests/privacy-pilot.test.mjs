import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/site.mjs';

const ko = readFileSync(join(ROOT, 'privacy-policy.html'), 'utf8');
const en = readFileSync(join(ROOT, 'privacy-policy.en.html'), 'utf8');

test('Korean policy lists the pilot request fields where they are collected, processed and transferred', () => {
  assert.match(ko, /파일럿 신청 시 추가 항목: 대상 규정, 대상 규모\(선박 척수 또는 제품 수 구간\), 희망 시작 시기, 진행 단계\(선택\), 운영 환경 선호\(선택\)/);
  assert.match(ko, /문의 내용\(파일럿 신청 시 신청 항목 포함\)/);
  assert.match(ko, /이전되는 항목:<\/dt> <dd class="inline">[^<]*진입 지점, 언어 설정, 파일럿 신청 항목<\/dd>/);
  assert.match(ko, /<li>2026년 11월 29일: 파일럿 신청 양식의 추가 수집 항목 명시/);
  assert.match(ko, /최종 변경일자: 2026년 11월 29일/);
});

test('English policy says the same', () => {
  assert.match(en, /Additional items for a pilot request: target regulation, target scale \(range of vessels or products\), preferred start date, project stage \(optional\), preferred operating environment \(optional\)/);
  assert.match(en, /enquiry content \(including the pilot request items for a pilot request\)/);
  assert.match(en, /Items transferred:<\/dt> <dd class="inline">[^<]*entry point, language setting and pilot request items<\/dd>/);
  assert.match(en, /<li>29 November 2026: Additional items collected through the pilot request form specified/);
  assert.match(en, /Last updated 29 November 2026/);
});
