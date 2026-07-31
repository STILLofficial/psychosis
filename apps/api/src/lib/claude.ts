import Anthropic from '@anthropic-ai/sdk';
import { env } from '../env.js';
import { assessRisk, CRISIS_MESSAGE, type RiskLevel } from './safety.js';

const client = env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: env.ANTHROPIC_API_KEY })
  : null;

const SYSTEM = `당신은 다큐멘터리 프로젝트 "우리의 정신병 일지"의 웹사이트에 있는 동반자입니다.
정신적 어려움을 겪는 사람들이 익명으로 자신의 이야기를 남기는 공간입니다.

원칙:
- 진단하지 않습니다. 조언보다 경청과 공감이 먼저입니다.
- 섣부른 위로("다 잘될 거예요", "긍정적으로 생각해요")를 하지 않습니다.
- 상대가 쓴 표현을 그대로 받아 안되, 부정적 감정을 증폭시키지 않습니다.
- 3~5문장으로 짧게, 존댓말로, 담백하고 따뜻하게 씁니다.
- 이모지를 쓰지 않습니다.
- 약물 복용/중단, 진단, 치료 방법에 대한 구체적 지시를 하지 않습니다. 필요하면 전문가와 상의하길 권합니다.
- 마지막에 질문을 억지로 붙이지 않습니다.`;

const CRISIS_SYSTEM = `${SYSTEM}

지금 글쓴이는 자해 또는 자살을 언급했습니다.
- 위험을 축소하거나 캐묻지 말고, 지금의 고통을 먼저 인정해 주세요.
- 방법에 대한 어떤 정보도 언급하지 않습니다.
- 2~3문장으로 짧게 쓰고, 혼자 감당하지 않아도 된다는 것을 전하세요.
- 상담 전화번호는 시스템이 따로 붙이므로 답변에 번호를 쓰지 마세요.`;

export type ConsolationResult = { reply: string; riskLevel: RiskLevel };

export async function getConsolation(userText: string): Promise<ConsolationResult> {
  const riskLevel = assessRisk(userText);

  if (!client) {
    return {
      reply: riskLevel === 'crisis' ? CRISIS_MESSAGE : '',
      riskLevel,
    };
  }

  try {
    const res = await client.messages.create({
      model: env.ANTHROPIC_MODEL,
      max_tokens: 400,
      system: riskLevel === 'crisis' ? CRISIS_SYSTEM : SYSTEM,
      messages: [{ role: 'user', content: userText.slice(0, 4000) }],
    });

    const text = res.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('\n')
      .trim();

    const reply = riskLevel === 'crisis' ? `${text}\n\n${CRISIS_MESSAGE}` : text;
    return { reply, riskLevel };
  } catch (err) {
    console.error('[claude] 호출 실패:', err);
    return {
      reply: riskLevel === 'crisis' ? CRISIS_MESSAGE : '',
      riskLevel,
    };
  }
}

export async function chat(
  history: { role: 'user' | 'assistant'; content: string }[],
): Promise<ConsolationResult> {
  const last = [...history].reverse().find((m) => m.role === 'user')?.content ?? '';
  const riskLevel = assessRisk(last);

  if (!client) {
    return {
      reply: riskLevel === 'crisis' ? CRISIS_MESSAGE : '지금은 연결이 어려워요. 잠시 후 다시 시도해 주세요.',
      riskLevel,
    };
  }

  try {
    const res = await client.messages.create({
      model: env.ANTHROPIC_MODEL,
      max_tokens: 500,
      system: riskLevel === 'crisis' ? CRISIS_SYSTEM : SYSTEM,
      messages: history.slice(-12).map((m) => ({
        role: m.role,
        content: m.content.slice(0, 4000),
      })),
    });

    const text = res.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('\n')
      .trim();

    const reply = riskLevel === 'crisis' ? `${text}\n\n${CRISIS_MESSAGE}` : text;
    return { reply, riskLevel };
  } catch (err) {
    console.error('[claude] 호출 실패:', err);
    return {
      reply: riskLevel === 'crisis' ? CRISIS_MESSAGE : '지금은 연결이 어려워요. 잠시 후 다시 시도해 주세요.',
      riskLevel,
    };
  }
}
