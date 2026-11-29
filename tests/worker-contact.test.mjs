import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

// Turnstile 과 EmailJS 로 나가기 전에 끝나는 경로만 검사합니다 (네트워크 호출 없음).
const base = {
  name: '테스트',
  email: 'test@example.com',
  subject: 'HarborProof 파일럿 신청',
  message: '내용',
  turnstileToken: 'token',
};

async function post(body) {
  const res = await worker.fetch(
    new Request('https://gmmaritime.com/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    {},
  );
  return { status: res.status, body: await res.json() };
}

test('pilot value outside the list is rejected before any upstream call', async () => {
  const r = await post({ ...base, pilot: { regulation: 'E99', scale: '1', start: 'undecided' } });
  assert.equal(r.status, 400);
  assert.deepEqual(r.body, { ok: false, error: 'validation', detail: 'pilot:regulation' });
});

test('non-object pilot is rejected', async () => {
  const r = await post({ ...base, pilot: 'E26' });
  assert.equal(r.status, 400);
  assert.equal(r.body.detail, 'pilot:type');
});
