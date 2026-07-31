export type RiskLevel = 'none' | 'elevated' | 'crisis';

const CRISIS = [
  '자살', '죽고싶', '죽고 싶', '죽어버리', '죽을래', '자해', '손목',
  '목숨을 끊', '사라지고 싶', '없어지고 싶', '끝내고 싶', '유서',
  '번개탄', '뛰어내리', '목맬', '목 맬', '약을 모으', '수면제를 모',
  '더는 못 버티', '더이상 못 살', '더 이상 못 살',
];

const ELEVATED = [
  '살기 싫', '살고 싶지 않', '아무도 없', '혼자', '버티기 힘들',
  '공황', '환청', '환각', '망상', '폭식', '구토', '단약', '약 끊',
  '입원', '응급실', '무기력', '불면', '잠이 안', '눈물이',
];

const norm = (t: string) => t.toLowerCase().replace(/\s+/g, ' ');

export function assessRisk(text: string): RiskLevel {
  const t = norm(text);
  if (CRISIS.some((k) => t.includes(norm(k)))) return 'crisis';
  if (ELEVATED.some((k) => t.includes(norm(k)))) return 'elevated';
  return 'none';
}

export const CRISIS_RESOURCES = [
  { name: '자살예방 상담전화', tel: '109', desc: '24시간 · 전화 한 통이면 바로 연결돼요' },
  { name: '정신건강 상담전화', tel: '1577-0199', desc: '24시간 · 가까운 정신건강복지센터로 연결' },
  { name: '생명의전화', tel: '1588-9191', desc: '24시간 상담' },
  { name: '청소년 전화', tel: '1388', desc: '24시간 · 청소년 전용' },
];

export const CRISIS_MESSAGE = [
  '지금 많이 힘드신 것 같아요. 그 마음을 혼자 감당하지 않으셨으면 해요.',
  '',
  '혹시 지금 스스로를 해칠 생각이 든다면, 아래 번호로 연락해 주세요. 24시간 열려 있고, 누구든 받아줍니다.',
  '',
  ...CRISIS_RESOURCES.map((r) => `· ${r.name} ${r.tel} — ${r.desc}`),
  '',
  '당장 위험한 상황이라면 119에 바로 연락하거나, 곁에 있는 사람에게 말해 주세요.',
].join('\n');
