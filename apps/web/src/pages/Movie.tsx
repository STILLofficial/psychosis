import { useQuery } from '@tanstack/react-query';
import { useReveal } from '../hooks/useReveal';
import { api, type MoviePayload } from '../lib/api';
import '../styles/pages/movie.css';

const FACTS = [
  { term: '형식', value: '장편 다큐멘터리' },
  { term: '상태', value: '촬영 중' },
  { term: '제작 지원', value: '2025 부산영상위원회 기획개발' },
  { term: '언어', value: '한국어' },
];

export function Movie() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['content', 'movie'],
    queryFn: () => api.get<MoviePayload>('/api/content/movie'),
  });

  useReveal([data]);

  if (isLoading) {
    return (
      <div className="page-fallback">
        <span className="spinner" />
      </div>
    );
  }

  const info = data?.info ?? null;
  const characters = data?.characters ?? [];
  const hasText = Boolean(info?.logline || info?.directorNote || info?.synopsis);
  const isBlank = !hasText && !info?.posterUrl && !info?.trailerId && characters.length === 0;

  return (
    <article className="mv">
      <header className="shell page-head">
        <span className="kicker">Chapter 01</span>
        <h1>영화 소개</h1>
        <p>무엇을 찍고 있는지, 왜 찍기로 했는지.</p>
      </header>

      {isError && (
        <section className="shell empty">
          <p>영화 정보를 불러오지 못했습니다. 서버가 잠깐 자리를 비운 것 같아요.</p>
          <button className="btn btn-ghost" onClick={() => refetch()}>
            다시 불러오기
          </button>
        </section>
      )}

      {!isError && isBlank && (
        <section className="shell empty">
          <p>아직 정리해 둔 소개 글이 없습니다.</p>
          <p>지금은 쓰는 쪽보다 찍는 쪽이 급해서요.</p>
        </section>
      )}

      {!isError && !isBlank && (
        <>
          <section className="shell mv-lead">
            <figure className="mv-poster reveal">
              <div className="mv-poster-frame">
                {info?.posterUrl ? (
                  <img src={info.posterUrl} alt="영화 우리의 정신병 일지 포스터" loading="lazy" />
                ) : (
                  <span className="mv-poster-blank">포스터 작업 중</span>
                )}
              </div>
            </figure>

            <div className="mv-lead-body">
              {info?.logline && (
                <blockquote className="mv-logline reveal">
                  <p>{info.logline}</p>
                </blockquote>
              )}

              <dl className="mv-facts reveal">
                {FACTS.map((f) => (
                  <div key={f.term}>
                    <dt>{f.term}</dt>
                    <dd>{f.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          {info?.trailerId && (
            <section className="shell mv-trailer reveal">
              <header className="section-head">
                <span className="kicker">Teaser</span>
                <h2>예고편</h2>
              </header>
              <div className="mv-ratio">
                <iframe
                  src={`https://www.youtube.com/embed/${info.trailerId}`}
                  title="우리의 정신병 일지 예고편"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  referrerPolicy="strict-origin-when-cross-origin"
                  loading="lazy"
                  allowFullScreen
                />
              </div>
            </section>
          )}

          {info?.synopsis && (
            <section className="shell mv-block reveal">
              <h2 className="mv-block-label">시놉시스</h2>
              <div className="mv-block-body">{info.synopsis}</div>
            </section>
          )}

          {info?.directorNote && (
            <section className="shell mv-block reveal">
              <h2 className="mv-block-label">감독의 말</h2>
              <div className="mv-block-body mv-block-body--note">{info.directorNote}</div>
            </section>
          )}

          {characters.length > 0 && (
            <section className="shell mv-cast">
              <header className="section-head reveal">
                <span className="kicker">Cast</span>
                <h2>등장인물</h2>
              </header>

              <ul className="mv-cast-grid">
                {characters.map((c, i) => (
                  <li
                    key={c.id}
                    className="mv-cast-item reveal"
                    style={{ transitionDelay: `${(i % 4) * 80}ms` }}
                  >
                    <figure className="mv-cast-fig">
                      <div className="mv-cast-shot">
                        {c.imageUrl ? (
                          <img src={c.imageUrl} alt={`${c.name} 스틸 컷`} loading="lazy" />
                        ) : (
                          <span className="mv-cast-blank">사진 없음</span>
                        )}
                      </div>
                      <figcaption className="mv-cast-cap">
                        <strong>{c.name}</strong>
                        {c.description && <p>{c.description}</p>}
                      </figcaption>
                    </figure>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </article>
  );
}
