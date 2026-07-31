import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useReveal } from '../hooks/useReveal';
import { api, type ArchiveItem } from '../lib/api';
import '../styles/pages/my-diary.css';

type Feed = { jueun: ArchiveItem[]; mom: ArchiveItem[]; shared: ArchiveItem[] };
type Side = 'jueun' | 'mom' | 'shared';
type Row = { key: string; side: Side; item: ArchiveItem };
type Group = { year: string; rows: Row[] };
type Filter = 'all' | 'jueun' | 'mom';

const SIDE_LABEL: Record<Side, string> = { jueun: '주은', mom: '엄마', shared: '함께' };

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: '두 사람 다' },
  { id: 'jueun', label: '주은만' },
  { id: 'mom', label: '엄마만' },
];

function yearOf(date: string | null) {
  return date && /^\d{4}/.test(date) ? date.slice(0, 4) : '언젠가';
}

function fmtDate(date: string | null) {
  if (!date) return '날짜를 못 적었습니다';
  return date.slice(0, 10).replace(/-/g, '.');
}

function DetailDialog({ row, onClose }: { row: Row; onClose: () => void }) {
  const { item, side } = row;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="modal tl-modal" onClick={onClose} role="presentation">
      <div
        className="modal-card tl-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tl-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="modal-x" onClick={onClose} aria-label="닫기" autoFocus>
          ✕
        </button>

        <span className={`tl-badge tl-badge--${side}`}>{SIDE_LABEL[side]}</span>
        <p className="tl-modal-date">{fmtDate(item.date)}</p>
        <h2 id="tl-modal-title">{item.title}</h2>

        {item.imageUrl && (
          <img
            className="tl-modal-img"
            src={item.imageUrl}
            alt={`${item.title} 관련 사진`}
            loading="lazy"
          />
        )}

        {item.youtubeId && (
          <div className="tl-ratio">
            <iframe
              src={`https://www.youtube.com/embed/${item.youtubeId}`}
              title={`${item.title} 영상`}
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
              loading="lazy"
              allowFullScreen
            />
          </div>
        )}

        {item.content ? (
          <p className="tl-modal-body">{item.content}</p>
        ) : (
          <p className="tl-modal-body tl-modal-body--thin">한 줄 제목만 남아 있습니다.</p>
        )}
      </div>
    </div>
  );
}

export function MyDiary() {
  const [filter, setFilter] = useState<Filter>('all');
  const [active, setActive] = useState<Row | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['content', 'my-diary'],
    queryFn: () => api.get<Feed>('/api/content/my-diary'),
  });

  const groups = useMemo<Group[]>(() => {
    if (!data) return [];
    const rows: Row[] = [
      ...data.jueun.map((item) => ({ key: `j-${item.id}`, side: 'jueun' as Side, item })),
      ...data.mom.map((item) => ({ key: `m-${item.id}`, side: 'mom' as Side, item })),
      ...data.shared.map((item) => ({ key: `s-${item.id}`, side: 'shared' as Side, item })),
    ];
    rows.sort((a, b) => (a.item.date ?? '9999').localeCompare(b.item.date ?? '9999'));

    const buckets = new Map<string, Row[]>();
    rows.forEach((row) => {
      const year = yearOf(row.item.date);
      const bucket = buckets.get(year);
      if (bucket) bucket.push(row);
      else buckets.set(year, [row]);
    });
    return [...buckets].map(([year, list]) => ({ year, rows: list }));
  }, [data]);

  const visible = useMemo<Group[]>(
    () =>
      groups
        .map((g) => ({
          year: g.year,
          rows: g.rows.filter((r) => filter === 'all' || r.side === filter || r.side === 'shared'),
        }))
        .filter((g) => g.rows.length > 0),
    [groups, filter],
  );

  const close = useCallback(() => setActive(null), []);

  useReveal([visible]);

  if (isLoading) {
    return (
      <div className="page-fallback">
        <span className="spinner" />
      </div>
    );
  }

  const counts = {
    jueun: data?.jueun.length ?? 0,
    mom: data?.mom.length ?? 0,
    shared: data?.shared.length ?? 0,
  };
  const total = counts.jueun + counts.mom + counts.shared;

  return (
    <article className="md">
      <header className="shell page-head">
        <span className="kicker">Chapter 02</span>
        <h1>나의 정신병 일지</h1>
        <p>
          감독이자 딸인 주은과, 엄마.
          <br />
          각자 지나온 시간을 같은 자에 대고 나란히 놓았습니다.
        </p>
      </header>

      {isError && (
        <section className="shell empty">
          <p>연표를 불러오지 못했습니다. 서버가 잠깐 자리를 비운 것 같아요.</p>
          <button className="btn btn-ghost" onClick={() => refetch()}>
            다시 불러오기
          </button>
        </section>
      )}

      {!isError && total === 0 && (
        <section className="shell empty">
          <p>연표가 아직 비어 있습니다.</p>
          <p>겪은 순서대로 적는 일이, 생각보다 오래 걸립니다.</p>
        </section>
      )}

      {!isError && total > 0 && (
        <section className="shell md-body" aria-label="주은과 엄마의 연표">
          <div className="md-controls reveal">
            <div className="md-filters" role="group" aria-label="보기 선택">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className="md-filter"
                  aria-pressed={filter === f.id}
                  onClick={() => setFilter(f.id)}
                >
                  {f.id !== 'all' && <span className={`md-dot md-dot--${f.id}`} aria-hidden />}
                  {f.label}
                </button>
              ))}
            </div>
            <p className="md-count">
              기록 {total}개<span aria-hidden> · </span>
              <span className="sr-only">, </span>함께 겪은 일 {counts.shared}개
            </p>
          </div>

          <div className={`tl${filter === 'all' ? '' : ' tl--solo'}`}>
            <div className="tl-heads">
              <p className="tl-head tl-head--jueun">
                <span className="tl-head-dot" aria-hidden />
                주은
                <em>{counts.jueun}</em>
              </p>
              <span className="tl-heads-gap" aria-hidden />
              <p className="tl-head tl-head--mom">
                <span className="tl-head-dot" aria-hidden />
                엄마
                <em>{counts.mom}</em>
              </p>
            </div>

            {visible.map((group) => (
              <section className="tl-group" key={group.year}>
                <h2 className="tl-year">
                  <span>{group.year}</span>
                </h2>

                <ol className="tl-rows">
                  {group.rows.map((row) => (
                    <li key={row.key} className={`tl-row tl-row--${row.side} reveal`}>
                      <span className={`tl-node tl-node--${row.side}`} aria-hidden />
                      <button type="button" className="tl-card" onClick={() => setActive(row)}>
                        <span className="tl-card-top">
                          <span className={`tl-badge tl-badge--${row.side}`}>
                            {SIDE_LABEL[row.side]}
                          </span>
                          <time
                            className="tl-date"
                            dateTime={row.item.date ? row.item.date.slice(0, 10) : undefined}
                          >
                            {fmtDate(row.item.date)}
                          </time>
                        </span>

                        <span className="tl-title">{row.item.title}</span>
                        {row.item.content && <span className="tl-preview">{row.item.content}</span>}

                        <span className="tl-foot">
                          {row.item.imageUrl && <span className="tl-tag">사진</span>}
                          {row.item.youtubeId && <span className="tl-tag">영상</span>}
                          <span className="tl-open">펼쳐 보기</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>

          <p className="md-tail reveal">
            여기까지가 지금 적을 수 있는 만큼입니다. 남은 칸은 천천히 채워 두겠습니다.
          </p>
        </section>
      )}

      {active && <DetailDialog row={active} onClose={close} />}
    </article>
  );
}
