// 문의 폼의 파일럿 신청 항목. 브라우저(assets/js/contact.js)가 body.pilot 으로 보내고,
// Worker 는 아래 목록에 있는 값만 받아 메일 본문 끝에 붙입니다.

export const PILOT_OPTIONS = {
  regulation: ['E26', 'E27', 'both', 'unsure'],
  scale: ['1', '2-5', '6-20', '20+'],
  start: ['within-1m', 'within-3m', 'within-6m', 'undecided'],
  stage: ['pre-contract', 'design', 'construction', 'operation'],
  environment: ['cloud', 'dedicated', 'air-gapped', 'undecided'],
};

const REQUIRED = ['regulation', 'scale', 'start'];

export function parsePilot(input) {
  if (input === undefined || input === null) return { ok: true, pilot: null };
  if (typeof input !== 'object' || Array.isArray(input)) return { ok: false, error: 'pilot:type' };

  const pilot = {};
  for (const [key, allowed] of Object.entries(PILOT_OPTIONS)) {
    const value = String(input[key] ?? '').trim();
    if (!value && !REQUIRED.includes(key)) {
      pilot[key] = '';
      continue;
    }
    if (!allowed.includes(value)) return { ok: false, error: `pilot:${key}` };
    pilot[key] = value;
  }
  return { ok: true, pilot };
}

export function formatPilotBlock(pilot) {
  return (
    `[파일럿 신청] 규정 ${pilot.regulation} · 규모 ${pilot.scale} · 희망 시작 ${pilot.start}\n` +
    `[진행 단계] ${pilot.stage || '-'} · [운영 환경] ${pilot.environment || '-'}`
  );
}
