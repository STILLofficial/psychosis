import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useReveal } from '../hooks/useReveal';
import '../styles/pages/recovery.css';

const LINES = [
  { tel: '109', name: '자살예방 상담전화', note: '죽고 싶다는 생각이 들 때' },
  { tel: '1577-0199', name: '정신건강 상담전화', note: '사는 지역의 정신건강복지센터로 연결됩니다' },
  { tel: '1588-9191', name: '생명의전화', note: '누구라도 붙잡고 말하고 싶을 때' },
  { tel: '1388', name: '청소년전화', note: '청소년이라면 여기부터' },
  { tel: '1366', name: '여성긴급전화', note: '폭력과 위기 상황' },
  { tel: '129', name: '보건복지상담센터', note: '제도와 비용을 물어볼 곳' },
];

const RESOURCES = [
  { href: 'https://www.mentalhealth.go.kr/', label: '국가정신건강정보포털' },
  { href: 'http://gnccil.ipdisk.co.kr:8000/', label: '경남정신장애인자립생활센터' },
  { href: 'http://www.kmdpcil.com/', label: '한국정신장애인자립생활지원센터' },
  { href: 'https://baragi25.modoo.at/', label: '부산정신장애인자립생활센터' },
];

const CHECKS = [
  '누군가 나를 감시하거나 해치려 한다고 느낀다.',
  '다른 사람에게는 들리지 않는 소리가 들린다.',
  '내 생각이 내 것이 아닌 것 같거나, 누군가 조종하는 것 같다.',
  '감정 표현이 줄어들고 의욕이 눈에 띄게 떨어졌다.',
  '대화의 맥락을 잡기 어렵고 말이 흩어진다.',
  '사람들과 어울리는 것이 힘들어 혼자 있고 싶다.',
  '집중이 안 되고 일상적인 일을 해내기 어렵다.',
  'TV나 라디오가 나에게 보내는 메시지가 있다고 느낀다.',
];

function verdict(n: number) {
  if (n >= 4) {
    return '겹치는 항목이 여럿입니다. 전문의와 한 번 이야기해 보시길 권합니다. 조현병은 일찍 발견하고 치료를 시작하는 것이 회복에 크게 중요합니다.';
  }
  if (n >= 2) {
    return '지켜볼 만한 상태입니다. 증상이 계속되면 전문가와 상담하세요.';
  }
  if (n >= 1) {
    return '가벼운 항목이 하나 있습니다. 스트레스 관리에 신경 쓰고, 같은 상태가 이어지면 상담을 받아보세요.';
  }
  return '지금 체크된 항목은 없습니다. 지금의 생활 습관을 유지하세요.';
}

function SelfCheck() {
  const [marks, setMarks] = useState<boolean[]>(() => CHECKS.map(() => false));
  const [result, setResult] = useState<string | null>(null);

  const flip = (i: number) => {
    setResult(null);
    setMarks((prev) => prev.map((v, idx) => (idx === i ? !v : v)));
  };

  return (
    <div className="rc-block">
      <p className="rc-p">
        최근 2주 동안의 상태를 체크해 보세요. 진단이 아니라 참고용입니다. 결과가 어떻게 나오든
        판단은 진료실에서 합니다.
      </p>

      <ul className="rc-check">
        {CHECKS.map((text, i) => (
          <li key={text}>
            <label>
              <input type="checkbox" checked={marks[i]} onChange={() => flip(i)} />
              <span>{text}</span>
            </label>
          </li>
        ))}
      </ul>

      <button
        type="button"
        className="btn rc-check-btn"
        onClick={() => setResult(verdict(marks.filter(Boolean).length))}
      >
        결과 보기
      </button>

      <p className="rc-result" role="status">
        {result}
      </p>
    </div>
  );
}

function HospitalFinder() {
  const [region, setRegion] = useState('');

  const search = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = region.trim();
    if (!q) return;
    window.open(
      `https://www.google.com/maps/search/${encodeURIComponent(`${q} 정신건강의학과`)}`,
      '_blank',
      'noopener,noreferrer',
    );
  };

  return (
    <div className="rc-stack">
      <div className="rc-block">
        <h3 className="rc-h3">사는 곳 근처부터</h3>
        <p className="rc-p">
          지역 이름을 넣고 검색을 누르면, 구글 지도가 그 근처의 정신건강의학과를 찾아 줍니다.
        </p>
        <form className="rc-find" onSubmit={search}>
          <div className="field rc-find-field">
            <label htmlFor="rc-region">지역</label>
            <input
              id="rc-region"
              className="input"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              placeholder="예: 강남구"
              autoComplete="off"
            />
          </div>
          <button type="submit" className="btn rc-find-btn">
            검색
          </button>
        </form>
        <p className="rc-fine">검색을 누르면 새 창에서 구글 지도가 열립니다.</p>
      </div>

      <div className="rc-block">
        <h3 className="rc-h3">전화로 먼저 물어보고 싶다면</h3>
        <p className="rc-p">
          1577-0199로 걸면 사는 지역의 정신건강복지센터로 연결됩니다. 제도나 비용에 대한 안내는
          보건복지상담센터 129에서 받을 수 있습니다.
        </p>
        <p className="rc-p">
          위기 상황이라면 병원을 고르는 일보다 전화가 먼저입니다. 위에 있는 번호부터 누르세요.
        </p>
      </div>

      <div className="rc-block">
        <h3 className="rc-h3">더 찾아볼 곳</h3>
        <ul className="rc-links">
          {RESOURCES.map((r) => (
            <li key={r.href}>
              <a href={r.href} target="_blank" rel="noreferrer">
                {r.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

type Section = { id: string; nav: string; title: string; lead: string; body: ReactNode };

const SECTIONS: Section[] = [
  {
    id: 'basics',
    nav: '바로 알기',
    title: '조현병 바로 알기',
    lead: '이름부터가 오해를 부르는 병입니다.',
    body: (
      <>
        <div className="rc-block">
          <h3 className="rc-h3">조현병이란</h3>
          <p className="rc-p">
            조현병(Schizophrenia)은 뇌의 신경전달물질 불균형으로 사고와 감정, 행동에 영향을 주는
            만성 정신질환입니다. 조현은 현악기의 줄을 고른다는 뜻으로, 뇌의 신경회로가 조율되지
            않은 상태를 가리킵니다.
          </p>
        </div>

        <div className="rc-block">
          <h3 className="rc-h3">얼마나 흔한가</h3>
          <p className="rc-p">
            전 세계 인구의 약 1퍼센트가 조현병을 경험하며, 한국에는 약 50만 명이 있는 것으로
            추정합니다. 주로 10대 후반에서 30대 초반에 발병하고, 남녀 비율은 비슷합니다.
          </p>
        </div>

        <div className="rc-block">
          <h3 className="rc-h3">원인으로 보는 것들</h3>
          <ul className="rc-list">
            <li>
              <b>유전적 요인</b> 가족력이 있으면 위험도가 올라갑니다.
            </li>
            <li>
              <b>뇌 화학적 요인</b> 도파민과 글루타메이트의 불균형.
            </li>
            <li>
              <b>환경적 요인</b> 극심한 스트레스, 외상 경험.
            </li>
            <li>
              <b>뇌 구조적 요인</b> 뇌 일부 영역의 이상.
            </li>
          </ul>
        </div>
      </>
    ),
  },
  {
    id: 'symptoms',
    nav: '증상',
    title: '주요 증상',
    lead: '없어야 할 것이 나타나거나, 있어야 할 것이 줄어듭니다.',
    body: (
      <div className="rc-sym">
        <div className="rc-card rc-card--pos">
          <h3 className="rc-h3">양성 증상</h3>
          <p className="rc-sub">정상적으로는 없어야 할 것이 나타나는 증상</p>
          <ul className="rc-list">
            <li>
              <b>환청</b> 다른 사람에게 들리지 않는 소리가 들립니다.
            </li>
            <li>
              <b>환시</b> 실제로 없는 것이 보입니다.
            </li>
            <li>
              <b>망상</b> 피해망상, 과대망상, 관계망상 등.
            </li>
            <li>
              <b>와해된 언어</b> 논리가 이어지지 않는 말, 횡설수설.
            </li>
            <li>
              <b>이상 행동</b> 기이한 자세나 행동.
            </li>
          </ul>
        </div>

        <div className="rc-card rc-card--neg">
          <h3 className="rc-h3">음성 증상</h3>
          <p className="rc-sub">정상적으로 있어야 할 것이 줄어드는 증상</p>
          <ul className="rc-list">
            <li>
              <b>감정 둔마</b> 감정 표현이 줄어듭니다.
            </li>
            <li>
              <b>무의욕증</b> 일상 활동에 대한 의욕을 잃습니다.
            </li>
            <li>
              <b>무쾌감증</b> 즐거움을 느끼지 못합니다.
            </li>
            <li>
              <b>사회적 위축</b> 대인관계를 피합니다.
            </li>
            <li>
              <b>빈곤한 사고</b> 말수가 줄고 내용이 빈약해집니다.
            </li>
          </ul>
        </div>
      </div>
    ),
  },
  {
    id: 'myths',
    nav: '오해와 진실',
    title: '오해와 진실',
    lead: '가장 자주 들리는 네 문장과, 그에 대한 답.',
    body: (
      <dl className="rc-myths">
        <div className="rc-myth">
          <dt>조현병 환자는 폭력적이고 위험하다</dt>
          <dd>
            대부분의 조현병 환자는 폭력적이지 않습니다. 오히려 범죄의 피해자가 되는 경우가 더
            많습니다.
          </dd>
        </div>
        <div className="rc-myth">
          <dt>조현병은 다중인격장애와 같다</dt>
          <dd>조현병과 다중인격장애(해리성 정체감 장애)는 완전히 다른 질환입니다.</dd>
        </div>
        <div className="rc-myth">
          <dt>조현병은 치료할 수 없다</dt>
          <dd>
            적절한 치료를 받으면 많은 환자가 증상을 관리하며 일상생활을 합니다. 조기 치료가
            중요합니다.
          </dd>
        </div>
        <div className="rc-myth">
          <dt>부모의 잘못된 양육이 원인이다</dt>
          <dd>조현병은 뇌의 생물학적 질환이며, 양육 방식이 직접적인 원인은 아닙니다.</dd>
        </div>
      </dl>
    ),
  },
  {
    id: 'treatment',
    nav: '치료',
    title: '치료 방법',
    lead: '약과 사람, 두 갈래로 이루어집니다.',
    body: (
      <div className="rc-two">
        <div className="rc-card">
          <h3 className="rc-h3">약물 치료</h3>
          <p className="rc-p">
            항정신병 약물은 뇌의 도파민 수용체를 조절해 양성 증상을 완화합니다.
          </p>
          <ul className="rc-list">
            <li>
              <b>1세대 약물</b> 할로페리돌 등, 양성 증상에 효과적입니다.
            </li>
            <li>
              <b>2세대 약물</b> 리스페리돈, 올란자핀 등, 부작용이 상대적으로 적습니다.
            </li>
            <li>
              <b>장기지속형 주사</b> 복약 순응도를 높여 줍니다.
            </li>
          </ul>
          <p className="rc-warn">약물은 반드시 전문의 처방에 따라 복용하세요.</p>
        </div>

        <div className="rc-card">
          <h3 className="rc-h3">정신사회적 치료</h3>
          <ul className="rc-list">
            <li>
              <b>인지행동치료</b> 망상과 환청에 대처하는 방법을 배웁니다.
            </li>
            <li>
              <b>사회기술훈련</b> 대인관계 기술을 다집니다.
            </li>
            <li>
              <b>가족치료</b> 가족의 이해와 지지를 키웁니다.
            </li>
            <li>
              <b>직업재활</b> 사회 복귀를 위한 훈련입니다.
            </li>
            <li>
              <b>예술치료</b> 미술과 음악으로 표현합니다.
            </li>
          </ul>
        </div>
      </div>
    ),
  },
  {
    id: 'phases',
    nav: '회복 단계',
    title: '회복의 여정',
    lead: '한 번에 오지 않고 네 단계로 옵니다.',
    body: (
      <ol className="rc-steps">
        <li className="rc-step">
          <span className="rc-step-no" aria-hidden>
            01
          </span>
          <div>
            <h3 className="rc-h3">급성기</h3>
            <p className="rc-p">
              증상이 가장 심한 시기입니다. 입원 치료가 필요할 수 있고, 약물 치료를 시작합니다. 보통
              4주에서 8주가 걸립니다.
            </p>
          </div>
        </li>
        <li className="rc-step">
          <span className="rc-step-no" aria-hidden>
            02
          </span>
          <div>
            <h3 className="rc-h3">안정화기</h3>
            <p className="rc-p">
              증상이 나아지기 시작하는 시기입니다. 약물 용량 조절과 부작용 관리가 중요합니다. 약
              6개월 정도 걸립니다.
            </p>
          </div>
        </li>
        <li className="rc-step">
          <span className="rc-step-no" aria-hidden>
            03
          </span>
          <div>
            <h3 className="rc-h3">유지기</h3>
            <p className="rc-p">
              재발을 막기 위한 장기 관리 시기입니다. 꾸준한 복약과 정기적인 진료가 필요합니다.
            </p>
          </div>
        </li>
        <li className="rc-step">
          <span className="rc-step-no" aria-hidden>
            04
          </span>
          <div>
            <h3 className="rc-h3">회복기</h3>
            <p className="rc-p">
              사회 복귀와 자기 관리 능력을 키우는 시기입니다. 직업 활동과 대인관계 회복처럼 삶의
              질에 집중합니다.
            </p>
          </div>
        </li>
      </ol>
    ),
  },
  {
    id: 'daily',
    nav: '일상',
    title: '일상생활',
    lead: '하루를 버티는 데 실제로 쓰이는 것들.',
    body: (
      <div className="rc-tips">
        <div className="rc-card">
          <h3 className="rc-h3">규칙적인 수면</h3>
          <p className="rc-p">
            매일 같은 시간에 자고 일어나세요. 수면 부족은 증상을 악화시킬 수 있습니다.
          </p>
        </div>
        <div className="rc-card">
          <h3 className="rc-h3">약물 관리</h3>
          <p className="rc-p">약을 거르지 마세요. 알람이나 약 케이스를 쓰면 도움이 됩니다.</p>
        </div>
        <div className="rc-card">
          <h3 className="rc-h3">규칙적인 운동</h3>
          <p className="rc-p">
            가벼운 산책이나 스트레칭도 좋습니다. 운동은 기분 개선에 도움이 됩니다.
          </p>
        </div>
        <div className="rc-card">
          <h3 className="rc-h3">스트레스 관리</h3>
          <p className="rc-p">명상, 심호흡, 취미 활동으로 스트레스를 관리하세요.</p>
        </div>
        <div className="rc-card">
          <h3 className="rc-h3">건강한 식사</h3>
          <p className="rc-p">균형 잡힌 식사를 하고, 카페인과 알코올은 피하세요.</p>
        </div>
        <div className="rc-card">
          <h3 className="rc-h3">사회적 연결</h3>
          <p className="rc-p">
            가족, 친구, 자조모임과 연결을 유지하세요. 고립은 회복에 방해가 됩니다.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: 'family',
    nav: '가족과 보호자',
    title: '가족과 보호자를 위한 조언',
    lead: '곁에 있는 사람이 할 수 있는 일.',
    body: (
      <div className="rc-two">
        <div className="rc-card">
          <h3 className="rc-h3">이해하기</h3>
          <ul className="rc-list">
            <li>조현병은 뇌의 질환입니다. 의지의 문제가 아닙니다.</li>
            <li>환자가 겪는 환청과 망상은 그에게 실제입니다.</li>
            <li>회복에는 시간이 걸립니다. 인내심을 가지세요.</li>
          </ul>
        </div>
        <div className="rc-card">
          <h3 className="rc-h3">대화하기</h3>
          <ul className="rc-list">
            <li>차분하고 명확하게 말하세요.</li>
            <li>망상을 부정하거나 논쟁하지 마세요.</li>
            <li>비난보다는 나는 걱정된다는 표현을 쓰세요.</li>
          </ul>
        </div>
        <div className="rc-card">
          <h3 className="rc-h3">돌보기</h3>
          <ul className="rc-list">
            <li>약물 복용을 도와주세요.</li>
            <li>재발 징후를 알아두세요.</li>
            <li>위기 상황에 연락할 곳을 미리 파악해 두세요.</li>
            <li>보호자 자신의 정신건강도 돌보세요.</li>
          </ul>
        </div>
      </div>
    ),
  },
  {
    id: 'hospital',
    nav: '병원 찾기',
    title: '병원 찾아가기',
    lead: '검색창에 무엇을 넣어야 하는지부터.',
    body: <HospitalFinder />,
  },
  {
    id: 'check',
    nav: '체크리스트',
    title: '혼자 확인해 보는 목록',
    lead: '진단이 아니라, 상태를 적어 보는 일에 가깝습니다.',
    body: <SelfCheck />,
  },
];

export function Recovery() {
  const [open, setOpen] = useState<string[]>([SECTIONS[0].id]);
  const [active, setActive] = useState<string>(SECTIONS[0].id);

  const toggle = useCallback((id: string) => {
    setOpen((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const expand = useCallback((id: string) => {
    setOpen((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  useEffect(() => {
    const nodes = SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (n): n is HTMLElement => Boolean(n),
    );
    if (!nodes.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: '-25% 0px -65% 0px' },
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  useReveal();

  return (
    <article className="rc">
      <header className="shell page-head">
        <span className="kicker">Chapter 04</span>
        <h1>회복 일지</h1>
        <p>병을 이해하는 데 필요한 것들과, 병원 문 앞까지 가는 방법을 모아 두었습니다.</p>
      </header>

      <section className="shell rc-crisis" aria-labelledby="rc-crisis-title">
        <h2 id="rc-crisis-title" className="rc-crisis-title">
          지금 급하다면
        </h2>
        <p className="rc-crisis-lead">
          누르면 바로 걸립니다. 무슨 말부터 해야 할지 몰라도 괜찮습니다.
        </p>

        <ul className="rc-lines">
          {LINES.map((l) => (
            <li key={l.tel}>
              <a className="rc-line" href={`tel:${l.tel}`}>
                <span className="rc-line-no">{l.tel}</span>
                <span className="rc-line-name">{l.name}</span>
                <span className="rc-line-note">{l.note}</span>
              </a>
            </li>
          ))}
        </ul>

        <p className="rc-note">
          여기 적힌 것은 정보입니다. 진단도 치료도 아닙니다. 약을 바꾸는 일, 병원을 정하는 일, 지금
          내 상태가 어떤지 판단하는 일은 진료실에서 의사와 하는 편이 맞습니다. 이 페이지는 그 방까지
          가는 길을 조금 짧게 해 두려고 만들었습니다.
        </p>
      </section>

      <div className="shell rc-layout">
        <nav className="rc-toc" aria-label="회복 일지 목차">
          <p className="rc-toc-label">이 페이지</p>
          <ol className="rc-toc-list">
            {SECTIONS.map((s, i) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className={active === s.id ? 'on' : undefined}
                  onClick={() => expand(s.id)}
                >
                  <span className="rc-toc-no">{String(i + 1).padStart(2, '0')}</span>
                  {s.nav}
                </a>
              </li>
            ))}
          </ol>
          <a className="rc-toc-call" href="tel:109">
            지금 힘들다면 109
          </a>
        </nav>

        <div className="rc-main">
          {SECTIONS.map((s) => {
            const isOpen = open.includes(s.id);
            return (
              <section key={s.id} id={s.id} className="rc-sec reveal">
                <h2 className="rc-sec-h">
                  <button
                    type="button"
                    id={`${s.id}-btn`}
                    className="rc-sec-btn"
                    aria-expanded={isOpen}
                    aria-controls={`${s.id}-panel`}
                    onClick={() => toggle(s.id)}
                  >
                    <span className="rc-sec-title">{s.title}</span>
                    <span className="rc-sec-mark" aria-hidden />
                  </button>
                </h2>
                <p className="rc-sec-lead">{s.lead}</p>
                <div
                  id={`${s.id}-panel`}
                  className="rc-panel"
                  role="region"
                  aria-labelledby={`${s.id}-btn`}
                  hidden={!isOpen}
                >
                  <div className="rc-panel-in">{s.body}</div>
                </div>
              </section>
            );
          })}

          <p className="rc-tail reveal">
            내용은 조현병을 중심으로 정리했습니다. 다른 진단을 갖고 계신다면 겹치지 않는 부분이
            있습니다. 그 차이는 담당 의사가 가장 잘 압니다.
          </p>
        </div>
      </div>
    </article>
  );
}
