#!/usr/bin/env node
// 아티클의 ```mermaid 블록을 손그림 SVG 로 그려 resource/diagrams/ 에 저장합니다.
//
//   npm run render:diagrams            새로 생기거나 바뀐 블록만 그림
//   npm run render:diagrams -- --force 모두 다시 그림
//
// 개발자 컴퓨터에서만 실행합니다 (npx 로 @mermaid-js/mermaid-cli 와 Chromium 을 받습니다). 결과 SVG 를 커밋하면
// 배포 빌드는 그 파일을 본문에 끼워 넣기만 합니다. 글꼴 폭 측정을 사이트와 같게 하려고, 사이트가 쓰는
// assets/fonts/diagram.css (Gaegu) 를 그대로 불러서 그립니다. 그린 뒤 SVG 안의 로컬 글꼴 경로는 지우고,
// Mermaid 가 모든 그림에 붙이는 id "my-svg" 를 그림마다 고유한 id 로 바꿉니다 (한 페이지에 여러 장이 들어가므로).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIAGRAM_DIR, diagramBlocks, diagramKey, diagramVariants, narrowSource } from './lib/mermaid.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FORCE = process.argv.includes('--force');
const MMDC = '@mermaid-js/mermaid-cli@11.17.1';

// 손그림 테마: 흰 상자 · 진한 잉크 테두리 · 주황 화살표 (tailwind.config.js 의 ink · signal · ocean 램프)
const CONFIG = {
  look: 'handDrawn',
  handDrawnSeed: 7,
  theme: 'base',
  fontFamily: 'Gaegu',
  themeVariables: {
    fontFamily: 'Gaegu',
    fontSize: '22px',
    background: '#ffffff',
    primaryColor: '#ffffff',
    primaryBorderColor: '#232d36',
    primaryTextColor: '#232d36',
    secondaryColor: '#eef6fe',
    tertiaryColor: '#ffffff',
    lineColor: '#d27903',
    edgeLabelBackground: '#ffffff',
    clusterBkg: '#fffaf5',
    clusterBorder: '#e8a06a',
  },
  themeCSS: '.edgeLabel rect { opacity: 1; } .edgeLabel text, .edgeLabel tspan { fill: #ad6200; } .cluster-label text, .cluster-label tspan { fill: #884d01; }',
  flowchart: { curve: 'linear', htmlLabels: false, nodeSpacing: 32, rankSpacing: 36, padding: 10 },
};

const tmp = mkdtempSync(join(tmpdir(), 'render-diagrams-'));
const fontCss = readFileSync(join(ROOT, 'assets', 'fonts', 'diagram.css'), 'utf8').replace(
  /url\((gaegu\/[^)]+)\)/g,
  (_, rel) => `url('file://${join(ROOT, 'assets', 'fonts', rel)}')`,
);
writeFileSync(join(tmp, 'font.css'), fontCss);
writeFileSync(join(tmp, 'config.json'), JSON.stringify(CONFIG));
writeFileSync(join(tmp, 'puppeteer.json'), JSON.stringify({ args: ['--no-sandbox', '--allow-file-access-from-files'] }));

function render(code, id) {
  const input = join(tmp, `${id}.mmd`);
  const output = join(tmp, `${id}.svg`);
  writeFileSync(input, code);
  execFileSync(
    'npx',
    ['-y', MMDC, '-q', '-i', input, '-o', output, '-c', join(tmp, 'config.json'), '-C', join(tmp, 'font.css'),
      '-p', join(tmp, 'puppeteer.json'), '-b', 'transparent'],
    { stdio: ['ignore', 'inherit', 'inherit'] },
  );
  const raw = readFileSync(output, 'utf8').replace(/@font-face\s*\{[^}]*\}/g, '').replaceAll('my-svg', id);
  // 사이트 CSP 는 <style> 요소를 막으므로(style-src-elem 'self') 스타일을 꺼내 diagrams.css 로 모읍니다.
  // 선택자는 그림마다 고유한 #id 로 시작하므로 한 파일에 모아도 서로 섞이지 않습니다.
  const css = [...raw.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1].trim()).join('\n');
  const svg = raw.replace(/<style[^>]*>[\s\S]*?<\/style>/g, '').replace(/<svg /, '<svg role="img" ');
  return { svg, css };
}

mkdirSync(DIAGRAM_DIR, { recursive: true });
const expected = new Set();
let drawn = 0;
for (const file of readdirSync(join(ROOT, 'articles')).filter((n) => n.endsWith('.md')).sort()) {
  for (const code of diagramBlocks(readFileSync(join(ROOT, 'articles', file), 'utf8'))) {
    const key = diagramKey(code);
    for (const variant of diagramVariants(code)) {
      const name = `${key}-${variant}.svg`;
      expected.add(name);
      if (!FORCE && existsSync(join(DIAGRAM_DIR, name))) continue;
      const src = variant === 'narrow' ? narrowSource(code) : code;
      const { svg, css } = render(src, `mmd-${key}-${variant}`);
      writeFileSync(join(DIAGRAM_DIR, name), svg);
      writeFileSync(join(DIAGRAM_DIR, name.replace(/\.svg$/, '.css')), css);
      drawn += 1;
      console.log(`drew ${name}  (${file})`);
    }
  }
}
let removed = 0;
for (const name of readdirSync(DIAGRAM_DIR).filter((n) => n.endsWith('.svg'))) {
  if (!expected.has(name)) {
    rmSync(join(DIAGRAM_DIR, name));
    rmSync(join(DIAGRAM_DIR, name.replace(/\.svg$/, '.css')), { force: true });
    removed += 1;
    console.log(`removed ${name} (no longer used)`);
  }
}
// 그림별 스타일을 한 파일로 (아티클 템플릿이 불러옵니다)
const sheet = [...expected].sort().map((name) => {
  const css = join(DIAGRAM_DIR, name.replace(/\.svg$/, '.css'));
  if (!existsSync(css)) throw new Error(`${css} is missing; run with --force`);
  return `/* ${name} */\n${readFileSync(css, 'utf8')}`;
});
writeFileSync(
  join(DIAGRAM_DIR, 'diagrams.css'),
  `/* diagrams.css — scripts/render-diagrams.mjs 가 생성. 손으로 고치지 마십시오. */\n${sheet.join('\n')}\n`,
);
rmSync(tmp, { recursive: true, force: true });
console.log(`${expected.size} diagram file(s): ${drawn} drawn, ${removed} removed.`);
