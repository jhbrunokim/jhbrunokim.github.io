// 아티클 손그림 도식 (Mermaid, look: handDrawn).
//
// 마크다운에 ```mermaid 블록을 쓰면 build-articles.mjs 가 미리 그려 둔 SVG 를 본문에 끼워 넣습니다.
// SVG 는 `npm run render:diagrams` (scripts/render-diagrams.mjs) 로 개발자 컴퓨터에서 만들어 커밋합니다.
// 배포(CI)에서는 Mermaid 도 브라우저도 필요 없고, 사이트에 Mermaid 스크립트가 올라가지 않습니다.
//
// 파일 이름은 블록 내용의 해시라서, 블록을 고치면 새 SVG 가 필요하고 빌드가 그 사실을 알려 줍니다.
// `flowchart LR` 블록은 휴대폰용 세로(TB) 그림을 한 벌 더 만들고 CSS 가 화면 폭에 따라 하나만 보여 줍니다.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DIAGRAM_DIR = join(ROOT, 'resource', 'diagrams');

// 그리는 방식(테마 · 글꼴 · Mermaid 버전)을 바꾸면 올려서 모든 SVG 를 다시 그리게 합니다.
export const RENDER_VERSION = 'handdrawn-3';

export const diagramKey = (code) =>
  createHash('sha256').update(`${RENDER_VERSION}\n${code.trim()}`).digest('hex').slice(0, 12);

export const diagramVariants = (code) => (/^\s*flowchart\s+LR\b/.test(code) ? ['wide', 'narrow'] : ['wide']);

// 휴대폰용: 같은 그림을 위에서 아래로
export const narrowSource = (code) => code.replace(/^(\s*flowchart\s+)LR\b/, '$1TB');

export function diagramBlocks(markdown) {
  return [...markdown.matchAll(/^```mermaid\n([\s\S]*?)\n```/gm)].map((m) => m[1]);
}

export function diagramHtml(code, dir = DIAGRAM_DIR) {
  const key = diagramKey(code);
  const parts = diagramVariants(code).map((variant) => {
    const file = join(dir, `${key}-${variant}.svg`);
    if (!existsSync(file)) {
      throw new Error(`diagram ${key}-${variant}.svg is missing. Run: npm run render:diagrams\n${code.trim().split('\n')[0]} …`);
    }
    return `<div class="article-diagram__${variant}">${readFileSync(file, 'utf8').trim()}</div>`;
  });
  const cls = parts.length > 1 ? 'article-diagram article-diagram--responsive' : 'article-diagram';
  return `<figure class="${cls}">${parts.join('')}</figure>`;
}
