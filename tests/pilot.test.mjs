import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePilot, formatPilotBlock } from '../src/pilot.mjs';

test('no pilot field means a regular inquiry', () => {
  assert.deepEqual(parsePilot(undefined), { ok: true, pilot: null });
  assert.deepEqual(parsePilot(null), { ok: true, pilot: null });
});

test('required fields only; optional ones become empty strings', () => {
  const r = parsePilot({ regulation: 'E26', scale: '2-5', start: 'within-3m' });
  assert.equal(r.ok, true);
  assert.deepEqual(r.pilot, { regulation: 'E26', scale: '2-5', start: 'within-3m', stage: '', environment: '' });
});

test('value outside the list is rejected with the field name', () => {
  assert.deepEqual(parsePilot({ regulation: 'E28', scale: '1', start: 'undecided' }), { ok: false, error: 'pilot:regulation' });
});

test('missing required field is rejected', () => {
  assert.deepEqual(parsePilot({ regulation: 'E26', start: 'undecided' }), { ok: false, error: 'pilot:scale' });
});

test('oversized optional value is rejected', () => {
  assert.deepEqual(
    parsePilot({ regulation: 'E26', scale: '1', start: 'undecided', stage: 'x'.repeat(500) }),
    { ok: false, error: 'pilot:stage' },
  );
});

test('non-object pilot is rejected', () => {
  assert.deepEqual(parsePilot('E26'), { ok: false, error: 'pilot:type' });
  assert.deepEqual(parsePilot([]), { ok: false, error: 'pilot:type' });
});

test('email block lists every field, dash for empty ones', () => {
  assert.equal(
    formatPilotBlock({ regulation: 'both', scale: '20+', start: 'within-1m', stage: '', environment: 'air-gapped' }),
    '[파일럿 신청] 규정 both · 규모 20+ · 희망 시작 within-1m\n[진행 단계] - · [운영 환경] air-gapped',
  );
});
