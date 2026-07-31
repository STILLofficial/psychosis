import { useQuery } from '@tanstack/react-query';
import { useReveal } from '../hooks/useReveal';
import { api, type CrewMember } from '../lib/api';
import '../styles/pages/crew.css';

export function Crew() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['content', 'crew'],
    queryFn: () => api.get<{ items: CrewMember[] }>('/api/content/crew'),
  });

  const items = data?.items ?? [];
  useReveal([data]);

  if (isLoading) {
    return (
      <div className="page-fallback">
        <span className="spinner" />
      </div>
    );
  }

  return (
    <article className="cw">
      <header className="shell page-head">
        <span className="kicker">Crew</span>
        <h1>만드는 사람들</h1>
        <p>카메라 뒤에 서 있는 이름들. 대부분은 화면에 나오지 않습니다.</p>
      </header>

      {isError && (
        <section className="shell empty">
          <p>제작진 명단을 불러오지 못했습니다. 서버가 잠깐 자리를 비운 것 같아요.</p>
          <button className="btn btn-ghost" onClick={() => refetch()}>
            다시 불러오기
          </button>
        </section>
      )}

      {!isError && items.length === 0 && (
        <section className="shell empty">
          <p>아직 올려 둔 사람이 없습니다.</p>
          <p>이름을 적어도 괜찮은지 한 명씩 물어보는 중입니다.</p>
        </section>
      )}

      {!isError && items.length > 0 && (
        <section className="shell" aria-label="제작진 명단">
          <ul className="cw-grid">
            {items.map((m, i) => (
              <li
                key={m.id}
                className="cw-item reveal"
                style={{ transitionDelay: `${(i % 3) * 90}ms` }}
              >
                <div className="cw-card">
                  <div className="cw-shot">
                    {m.imageUrl ? (
                      <img src={m.imageUrl} alt={`${m.name} 프로필 사진`} loading="lazy" />
                    ) : (
                      <span className="cw-shot-blank" aria-hidden>
                        {m.name.slice(0, 1)}
                      </span>
                    )}
                    <span className="cw-no" aria-hidden>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <div className="cw-body">
                    <p className="cw-role">{m.role}</p>
                    <h2 className="cw-name">{m.name}</h2>
                    {m.bio ? (
                      <p className="cw-bio">{m.bio}</p>
                    ) : (
                      <p className="cw-bio cw-bio--thin">소개 글은 아직 받지 못했습니다.</p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!isError && (
        <section className="shell cw-join reveal">
          <div className="cw-join-card">
            <span className="kicker">Join</span>
            <h2>손이 모자랍니다</h2>
            <p>
              촬영, 편집, 사운드, 번역, 자막. 어느 쪽이든 한 번은 더 필요합니다.
              <br />
              경력보다 끝까지 갈 마음이 있는지를 먼저 봅니다.
            </p>
            <a className="btn" href="mailto:we.are.psychopath2025@gmail.com">
              메일 보내기
            </a>
          </div>
        </section>
      )}
    </article>
  );
}
