import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../scripts/lib/site.mjs';

// [data-ko-only] 블록은 한국어 원본에만 남고, 빌드된 en / zh / ja 페이지에서는 빠져야 합니다.
execFileSync(process.execPath, [join(ROOT, 'scripts', 'build-pages.mjs')], { cwd: ROOT, stdio: 'ignore' });

for (const page of ['index.html', 'compliance.html']) {
  test(`${page}: Korean source keeps its Korean-only block`, () => {
    assert.match(readFileSync(join(ROOT, page), 'utf8'), /data-ko-only/);
  });

  for (const lang of ['en', 'zh', 'ja']) {
    test(`${lang}/${page}: Korean-only block is removed`, () => {
      const html = readFileSync(join(ROOT, lang, page), 'utf8');
      assert.doesNotMatch(html, /data-ko-only/);
      assert.doesNotMatch(html, /harborproof\.html/);
    });
  }
}
