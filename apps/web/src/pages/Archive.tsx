import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { useReveal } from '../hooks/useReveal';
import { api, type ArchiveItem } from '../lib/api';
import '../styles/pages/archive.css';

type Payload = { timeline: ArchiveItem[]; gallery: ArchiveItem[]; video: ArchiveItem[] };
type View = 'timeline' | 'gallery' | 'video';
type Shot = ArchiveItem & { imageUrl: string };
type Clip = ArchiveItem & { youtubeId: string };
type Group = { year: string; items: ArchiveItem[] };

const VIEWS: { id: View; label: string }[] = [
  { id: 'timeline', label: '연대기' },
  { id: 'gallery', label: '갤러리' },
  { id: 'video', label: '영상' },
];

const PERSON: Record<'JUEUN' | 'MOM', string> = { JUEUN: '주은', MOM: '엄마' };

function yearOf(date: string | null) {
  return date && /^\d{4}/.test(date) ? date.slice(0, 4) : '언젠가';
}

function fmtDate(date: string | null) {
  return date ? date.slice(0, 10).replace(/-/g, '.') : '날짜 미상';
}

function Lightbox({
  shots,
  index,
  onClose,
  onMove,
}: {
  shots: Shot[];
  index: number;
  onClose: () => void;
  onMove: (step: number) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'ArrowRight') {
        onMove(1);
        return;
      }
      if (e.key === 'ArrowLeft') {
        onMove(-1);
        return;
      }
      if (e.key !== 'Tab' || !boxRef.current) return;

      const focusable = Array.from(
        boxRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]'),
      );
      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      opener?.focus();
    };
  }, [onClose, onMove]);

  const shot = shots[index];
  if (!shot) return null;

  const onBackdrop = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div
      className="lb"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lb-title"
      ref={boxRef}
      onClick={onBackdrop}
    >
      <div className="lb-bar">
        <p className="lb-idx">
          {index + 1} <span aria-hidden>/</span> {shots.length}
        </p>
        <button ref={closeRef} type="button" className="lb-x" onClick={onClose} aria-label="닫기">
          ✕
        </button>
      </div>

      <div className="lb-stage" onClick={onBackdrop}>
        {shots.length > 1 && (
          <button
            type="button"
            className="lb-nav lb-prev"
            onClick={() => onMove(-1)}
            aria-label="이전 사진"
          >
            ←
          </button>
        )}

        <img src={shot.imageUrl} alt={`${shot.title} 사진`} />

        {shots.length > 1 && (
          <button
            type="button"
            className="lb-nav lb-next"
            onClick={() => onMove(1)}
            aria-label="다음 사진"
          >
            →
          </button>
        )}
      </div>

      <div className="lb-cap">
        <h2 id="lb-title">{shot.title}</h2>
        {shot.content && <p className="lb-text">{shot.content}</p>}
        <p className="lb-date">{fmtDate(shot.date)}</p>
      </div>
    </div>
  );
}

function VideoCard({ clip }: { clip: Clip }) {
  const [playing, setPlaying] = useState(false);

  return (
    <li className="ar-vid reveal">
      <div className="ar-ratio">
        {playing ? (
          <iframe
            src={`https://www.youtube.com/embed/${clip.youtubeId}?autoplay=1`}
            title={clip.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            loading="lazy"
            allowFullScreen
          />
        ) : (
          <button type="button" className="ar-play" onClick={() => setPlaying(true)}>
            <img
              src={`https://img.youtube.com/vi/${clip.youtubeId}/hqdefault.jpg`}
              alt=""
              loading="lazy"
            />
            <span className="ar-play-mark" aria-hidden>
              ▶
            </span>
            <span className="sr-only">{clip.title} 재생</span>
          </button>
        )}
      </div>

      <div className="ar-vid-cap">
        <h3>{clip.title}</h3>
        {clip.content && <p className="ar-vid-text">{clip.content}</p>}
        <p className="ar-vid-date">{fmtDate(clip.date)}</p>
      </div>
    </li>
  );
}

export function Archive() {
  const [view, setView] = useState<View>('timeline');
  const [lightbox, setLightbox] = useState<number | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['content', 'archive'],
    queryFn: () => api.get<Payload>('/api/content/archive'),
  });

  const groups = useMemo<Group[]>(() => {
    const rows = data?.timeline ?? [];
    const buckets = new Map<string, ArchiveItem[]>();
    rows.forEach((item) => {
      const year = yearOf(item.date);
      const bucket = buckets.get(year);
      if (bucket) bucket.push(item);
      else buckets.set(year, [item]);
    });
    return [...buckets].map(([year, items]) => ({ year, items }));
  }, [data]);

  const shots = useMemo<Shot[]>(
    () => (data?.gallery ?? []).filter((i): i is Shot => Boolean(i.imageUrl)),
    [data],
  );

  const clips = useMemo<Clip[]>(
    () => (data?.video ?? []).filter((i): i is Clip => Boolean(i.youtubeId)),
    [data],
  );

  const shotCount = shots.length;
  const closeLightbox = useCallback(() => setLightbox(null), []);
  const moveLightbox = useCallback(
    (step: number) => {
      setLightbox((prev) =>
        prev === null || shotCount === 0 ? null : (prev + step + shotCount) % shotCount,
      );
    },
    [shotCount],
  );

  const pick = (id: View) => {
    setLightbox(null);
    setView(id);
  };

  useReveal([view, data]);

  if (isLoading) {
    return (
      <div className="page-fallback">
        <span className="spinner" />
      </div>
    );
  }

  const counts: Record<View, number> = {
    timeline: data?.timeline.length ?? 0,
    gallery: shots.length,
    video: clips.length,
  };
  const total = counts.timeline + counts.gallery + counts.video;

  return (
    <article className="ar">
      <header className="shell page-head">
        <span className="kicker">Chapter 05</span>
        <h1>아카이빙</h1>
        <p>
          영화에 다 담기지 못한 것들을 모아 둔 방입니다.
          <br />
          날짜와 사진과 화면, 그 사이에 남은 것까지.
        </p>
      </header>

      {isError && (
        <section className="shell empty">
          <p>아카이브를 불러오지 못했습니다. 서버가 잠깐 자리를 비운 것 같아요.</p>
          <button className="btn btn-ghost" onClick={() => refetch()}>
            다시 불러오기
          </button>
        </section>
      )}

      {!isError && (
        <div className="shell ar-body">
          <div className="ar-controls reveal">
            <div className="ar-views" role="group" aria-label="보기 선택">
              {VIEWS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className="ar-view"
                  aria-pressed={view === v.id}
                  onClick={() => pick(v.id)}
                >
                  {v.label}
                  <em>{counts[v.id]}</em>
                </button>
              ))}
            </div>
            <p className="ar-count">모두 {total}개</p>
          </div>

          {view === 'timeline' && (
            <section className="ar-sec" aria-label="연대기">
              <header className="section-head reveal">
                <span className="kicker">Timeline</span>
                <h2>연대기</h2>
                <p>겪은 순서대로 놓았습니다. 빈 해는 아직 정리하지 못한 해입니다.</p>
              </header>

              {groups.length === 0 ? (
                <div className="empty">
                  <p>연대기에 아직 아무것도 없습니다.</p>
                  <p>어디서부터 첫 줄을 세야 할지 아직 정하는 중입니다.</p>
                </div>
              ) : (
                <ol className="ar-tl">
                  {groups.map((group) => (
                    <li className="ar-tl-group" key={group.year}>
                      <h3 className="ar-year">
                        <span>{group.year}</span>
                      </h3>

                      <ol className="ar-items">
                        {group.items.map((item) => (
                          <li className="ar-item reveal" key={item.id}>
                            <p className="ar-item-date">
                              <time dateTime={item.date ? item.date.slice(0, 10) : undefined}>
                                {fmtDate(item.date)}
                              </time>
                            </p>

                            <div className="ar-item-body">
                              <div className="ar-item-top">
                                {item.person && (
                                  <span className={`ar-who ar-who--${item.person.toLowerCase()}`}>
                                    {PERSON[item.person]}
                                  </span>
                                )}
                                <h4 className="ar-item-title">{item.title}</h4>
                              </div>

                              {item.content && <p className="ar-item-text">{item.content}</p>}

                              {item.imageUrl && (
                                <img
                                  className="ar-item-img"
                                  src={item.imageUrl}
                                  alt={`${item.title} 기록 사진`}
                                  loading="lazy"
                                />
                              )}

                              {item.youtubeId && (
                                <div className="ar-ratio ar-ratio--inline">
                                  <iframe
                                    src={`https://www.youtube.com/embed/${item.youtubeId}`}
                                    title={item.title}
                                    allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    referrerPolicy="strict-origin-when-cross-origin"
                                    loading="lazy"
                                    allowFullScreen
                                  />
                                </div>
                              )}
                            </div>
                          </li>
                        ))}
                      </ol>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          )}

          {view === 'gallery' && (
            <section className="ar-sec" aria-label="갤러리">
              <header className="section-head reveal">
                <span className="kicker">Gallery</span>
                <h2>갤러리</h2>
                <p>고르고 남은 사진들. 눌러서 크게 볼 수 있습니다.</p>
              </header>

              {shots.length === 0 ? (
                <div className="empty">
                  <p>사진이 아직 올라오지 않았습니다.</p>
                  <p>찍어 둔 건 있는데, 고르는 일이 늘 제일 오래 걸립니다.</p>
                </div>
              ) : (
                <ul className="ar-gal">
                  {shots.map((shot, i) => (
                    <li
                      key={shot.id}
                      className="reveal"
                      style={{ transitionDelay: `${(i % 4) * 70}ms` }}
                    >
                      <button
                        type="button"
                        className="ar-shot"
                        onClick={() => setLightbox(i)}
                        aria-haspopup="dialog"
                      >
                        <span className="ar-shot-frame">
                          <img src={shot.imageUrl} alt={`${shot.title} 사진`} loading="lazy" />
                        </span>
                        <span className="ar-shot-cap">
                          <span className="ar-shot-title">{shot.title}</span>
                          <span className="ar-shot-date">{fmtDate(shot.date)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {view === 'video' && (
            <section className="ar-sec" aria-label="영상">
              <header className="section-head reveal">
                <span className="kicker">Video</span>
                <h2>영상</h2>
                <p>편집을 거치지 않은 채로 둔 것도 있습니다.</p>
              </header>

              {clips.length === 0 ? (
                <div className="empty">
                  <p>올려 둔 영상이 없습니다.</p>
                  <p>아직 편집실 밖으로 나오지 못했습니다.</p>
                </div>
              ) : (
                <ul className="ar-vids">
                  {clips.map((clip) => (
                    <VideoCard key={clip.id} clip={clip} />
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      )}

      {lightbox !== null && (
        <Lightbox
          shots={shots}
          index={lightbox}
          onClose={closeLightbox}
          onMove={moveLightbox}
        />
      )}
    </article>
  );
}
