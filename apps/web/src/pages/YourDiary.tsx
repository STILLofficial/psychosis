import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReveal } from '../hooks/useReveal';
import { api, type DiaryCard } from '../lib/api';
import { errorText, timeAgo } from '../lib/format';
import '../styles/pages/diary.css';

type ListPage = { items: DiaryCard[]; nextCursor: string | null };
type CategoryCount = { name: string; count: number };

const SKELETONS = [230, 300, 260, 280, 240, 320];

export function YourDiary() {
  const [category, setCategory] = useState('');
  const [saved, setSaved] = useState(false);

  const categories = useQuery({
    queryKey: ['diary-categories'],
    queryFn: () => api.get<CategoryCount[]>('/api/diaries/categories'),
    staleTime: 5 * 60_000,
  });

  const list = useInfiniteQuery({
    queryKey: ['diaries', category],
    initialPageParam: '',
    queryFn: ({ pageParam }) =>
      api.get<ListPage>(
        `/api/diaries?limit=12&cursor=${encodeURIComponent(pageParam)}&category=${encodeURIComponent(category)}`,
      ),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: !saved,
  });

  const bookmarks = useQuery({
    queryKey: ['diary-bookmarks'],
    queryFn: () => api.get<{ items: DiaryCard[] }>('/api/diaries/me/bookmarks'),
    enabled: saved,
  });

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = list;

  const items = useMemo(
    () => (saved ? bookmarks.data?.items ?? [] : list.data?.pages.flatMap((p) => p.items) ?? []),
    [saved, bookmarks.data, list.data],
  );

  const pending = saved ? bookmarks.isPending : list.isPending;
  const failed = saved ? bookmarks.error : list.error;

  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (saved || !hasNextPage) return;
    const el = sentinel.current;
    if (!el) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingNextPage) fetchNextPage();
      },
      { rootMargin: '400px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [saved, hasNextPage, isFetchingNextPage, fetchNextPage]);

  useReveal([items.length, saved, category]);

  return (
    <>
      <section className="shell page-head">
        <span className="kicker">Your Diary</span>
        <h1>당신의 정신병 일지</h1>
        <p>
          이름을 적지 않아도 됩니다. 여기 쌓인 문장은 전부 누군가 실제로 통과한 밤입니다. 읽기만 해도
          괜찮고, 한 줄 보태도 괜찮습니다.
        </p>

        <div className="d-head-actions">
          <Link to="/your-diary/write" className="btn">
            기록 남기기
          </Link>

          <div className="d-views" role="group" aria-label="목록 보기 방식">
            <button
              type="button"
              className="d-view"
              aria-pressed={!saved}
              onClick={() => setSaved(false)}
            >
              전체 글
            </button>
            <button
              type="button"
              className="d-view"
              aria-pressed={saved}
              onClick={() => setSaved(true)}
            >
              저장한 글
            </button>
          </div>
        </div>
      </section>

      <section className="shell" aria-label="일지 목록">
        {!saved && (
          <div className="d-filters" role="group" aria-label="감정으로 걸러 보기">
            <button
              type="button"
              className="d-chip"
              aria-pressed={category === ''}
              onClick={() => setCategory('')}
            >
              전체
            </button>
            {(categories.data ?? []).map((c) => (
              <button
                key={c.name}
                type="button"
                className="d-chip"
                aria-pressed={category === c.name}
                onClick={() => setCategory(c.name)}
              >
                {c.name}
                <b>{c.count}</b>
              </button>
            ))}
          </div>
        )}

        <p className="sr-only" role="status" aria-live="polite">
          {pending ? '글을 불러오는 중입니다' : `${items.length}개의 글을 보고 있습니다`}
        </p>

        {pending && (
          <div className="d-skel-grid" aria-hidden>
            {SKELETONS.map((h, i) => (
              <div key={i} className="d-skel" style={{ height: h }} />
            ))}
          </div>
        )}

        {!pending && failed && (
          <div className="empty d-empty">
            <h2>글을 불러오지 못했습니다</h2>
            <p>{errorText(failed, '잠시 연결이 끊긴 것 같습니다. 여기 쌓인 기록은 그대로 있습니다.')}</p>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => (saved ? bookmarks.refetch() : list.refetch())}
            >
              다시 시도
            </button>
          </div>
        )}

        {!pending && !failed && items.length === 0 && (
          <div className="empty d-empty">
            {saved ? (
              <>
                <h2>저장해 둔 글이 없습니다</h2>
                <p>
                  다시 읽고 싶은 글을 만나면 글 안에서 저장해 두세요. 이 자리에 모아 둡니다.
                </p>
                <button type="button" className="btn btn-ghost" onClick={() => setSaved(false)}>
                  전체 글 보기
                </button>
              </>
            ) : category ? (
              <>
                <h2>{category} 쪽은 아직 비어 있습니다</h2>
                <p>이 감정에 처음으로 이름을 붙이는 사람이 되어도 괜찮습니다.</p>
                <button type="button" className="btn btn-ghost" onClick={() => setCategory('')}>
                  전체 보기
                </button>
              </>
            ) : (
              <>
                <h2>아직 아무도 쓰지 않았습니다</h2>
                <p>
                  첫 줄이 제일 어렵다는 걸 압니다. 다듬지 않은 문장이어도 여기서는 아무 문제가
                  없습니다.
                </p>
                <Link to="/your-diary/write" className="btn">
                  처음으로 남기기
                </Link>
              </>
            )}
          </div>
        )}

        {items.length > 0 && (
          <div className="d-grid">
            {items.map((d, i) => (
              <Link
                key={d.id}
                to={`/your-diary/${d.id}`}
                className="card d-card reveal"
                style={{ transitionDelay: `${(i % 12) * 45}ms` }}
              >
                {d.imageUrl && (
                  <span className="d-card-media">
                    <img src={d.imageUrl} alt="" loading="lazy" />
                  </span>
                )}

                <span className="d-card-top">
                  {d.category && <span className="d-tag">{d.category}</span>}
                  {d.youtubeId && !d.imageUrl && <span className="d-tag">음악</span>}
                  <span className="d-card-when">{timeAgo(d.createdAt)}</span>
                </span>

                <span className="d-card-text">{d.excerpt}</span>

                <span className="d-card-foot">
                  <span className="d-card-who">{d.nickname}</span>
                  <span className="d-card-stats">
                    <span>공감 {d.likeCount}</span>
                    <span>댓글 {d.commentCount}</span>
                  </span>
                </span>
              </Link>
            ))}
          </div>
        )}

        {!saved && (
          <>
            <div ref={sentinel} className="d-sentinel" aria-hidden />

            {hasNextPage && (
              <div className="d-more">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => fetchNextPage()}
                  disabled={isFetchingNextPage}
                >
                  {isFetchingNextPage ? (
                    <>
                      <span className="spinner" aria-hidden />
                      불러오는 중
                    </>
                  ) : (
                    '더 보기'
                  )}
                </button>
              </div>
            )}

            {!hasNextPage && !pending && items.length > 0 && (
              <p className="d-end">여기까지가 지금까지 쌓인 전부입니다</p>
            )}
          </>
        )}
      </section>
    </>
  );
}
