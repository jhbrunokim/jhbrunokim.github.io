import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/site.mjs';

const html = readFileSync(join(ROOT, 'harborproof.html'), 'utf8');
const diagram = html.match(/<div data-diagram="hexagonal"[\s\S]*?<!-- \/diagram -->/)?.[0] ?? '';
const part = (name) => diagram.match(new RegExp(`<[a-z]+ data-view="${name}"[\\s\\S]*?<!-- /${name} -->`))?.[0] ?? '';

const PARTIES = ['기자재 제조사', '조선소', '조사 · 검증 업체'];
const LAYERS = ['참여 · 연결', '협업 · 관리', '핵심 문서'];

test('desktop and mobile views both draw three nested layers with a legend', () => {
  for (const view of ['desktop', 'mobile']) {
    const v = part(view);
    assert.ok(v, `${view} view missing`);
    for (const layer of ['outer', 'middle', 'core']) assert.match(v, new RegExp(`data-layer="${layer}"`), `${view}: ${layer}`);
    for (const tag of LAYERS) assert.ok(v.includes(tag), `${view}: legend ${tag}`);
  }
});

test('desktop is shown from lg up, mobile below lg', () => {
  assert.match(part('desktop'), /^<svg data-view="desktop"[^>]*class="[^"]*\bhidden lg:block\b/);
  assert.match(part('mobile'), /^<div data-view="mobile"[^>]*class="[^"]*\blg:hidden\b/);
});

test('every party appears in both views and the flow ends in class submission', () => {
  for (const view of ['desktop', 'mobile']) {
    const v = part(view);
    for (const p of PARTIES) assert.ok(v.includes(p), `${view}: ${p}`);
    assert.ok(v.indexOf('선급 제출') > v.indexOf('data-layer="core"'), `${view}: class submission after the core`);
    assert.match(v, /signal-/, `${view}: class submission is the one orange highlight`);
  }
});

test('screen readers get one text version; the drawings are hidden from them', () => {
  assert.match(part('desktop'), /^<svg[^>]*aria-hidden="true"/);
  assert.match(part('mobile'), /^<div[^>]*aria-hidden="true"/);
  const sr = diagram.match(/<ul class="sr-only"[\s\S]*?<\/ul>/)?.[0] ?? '';
  for (const p of [...PARTIES, 'HarborProof', '선급 제출']) assert.ok(sr.includes(p), `sr list: ${p}`);
});

test('party roles describe their own work, not handing documents over', () => {
  assert.ok(diagram.length > 0);
  assert.doesNotMatch(diagram, /제공</);
});
