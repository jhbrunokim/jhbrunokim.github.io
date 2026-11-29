import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/site.mjs';

const read = (f) => readFileSync(join(ROOT, f), 'utf8');

test('HarborProof is introduced as a collaboration platform, not software', () => {
  for (const f of ['harborproof.html', 'index.html', 'compliance.html']) {
    const s = read(f);
    assert.match(s, /관리하는 협업 플랫폼입니다/, `${f}: intro sentence`);
    assert.doesNotMatch(s, /관리하는 소프트웨어입니다/, `${f}: old intro sentence`);
  }
});

test('expert services are described relative to the platform', () => {
  const s = read('harborproof-addon-expert-services.html');
  assert.doesNotMatch(s, /소프트웨어와 함께|소프트웨어와 별도로|소프트웨어를 쓰는/);
  assert.match(s, /플랫폼과 함께/);
  assert.match(s, /플랫폼 이용과 별도로 계약/);
});

test('ship-system "software" stays where it means the equipment, not our product', () => {
  assert.match(read('harborproof-pricing.html'), /하드웨어 · 소프트웨어/);
  assert.match(read('compliance.html'), /소프트웨어 · 네트워크 아키텍처 변경/);
});
