import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../../lib/api';
import { errorText, formatDate } from '../../lib/format';
import { ConfirmDialog } from './ConfirmDialog';

export type RiskFilter = '' | 'none' | 'elevated' | 'crisis';

type AdminDiary = {
  id: string;
  content: string;
  nickname: string;
  category: string | null;
  riskLevel: string;
  isHidden: boolean;
  likeCount: number;
  imageUrl: string | null;
  createdAt: string;
  _count: { comments: number };
};

type Page = { items: AdminDiary[]; nextCursor: string | null };

const RISKS: { value: RiskFilter; label: string }[] = [
  { value: '', label: '전체' },
  { value: 'none', label: '없음' },
  { value: 'elevated', label: '주의' },
  { value: 'crisis', label: '위기' },
];

const HIDDEN: { value: string; label: string }[] = [
  { value: '', label: '전체' },
  { value: 'false', label: '보이는 글' },
  { value: 'true', label: '가려 둔 글' },
];

const RISK_LABEL: Record<string, string> = { none: '없음', elevated: '주의', crisis: '위기' };

export function DiaryPanel({
  risk,
  onRisk,
}: {
  risk: RiskFilter;
  onRisk: (v: RiskFilter) => void;
}) {
  const qc = useQueryClient();
  const [hidden, setHidden] = useState('');
  const [target, setTarget] = useState<AdminDiary | null>(null);

  const list = useInfiniteQuery({
    queryKey: ['admin', 'diaries', risk, hidden],
    initialPageParam: '',
    queryFn: ({ pageParam }) => {
      const qs = new URLSearchParams({ take: '50' });
      if (risk) qs.set('risk', risk);
      if (hidden) qs.set('hidden', hidden);
      if (pageParam) qs.set('cursor', pageParam);
      return api.get<Page>(`/api/admin/diaries?${qs.toString()}`);
    },
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['admin', 'diaries'] });
    qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
    qc.invalidateQueries({ queryKey: ['diaries'] });
  };

  const toggle = useMutation({
    mutationFn: (v: { id: string; isHidden: boolean }) =>
      api.patch<AdminDiary>(`/api/admin/diaries/${v.id}`, { isHidden: v.isHidden }),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.del<{ ok: boolean }>(`/api/admin/diaries/${id}`),
    onSuccess: () => {
      invalidate();
      setTarget(null);
    },
  });

  const items = list.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div className="ad-diaries">
      <div className="ad-bar">
        <div>
          <h2 className="ad-h2">일지 관리</h2>
          <p className="ad-lead">
            위기 신호가 붙은 글부터 사람이 직접 읽습니다. 가리는 것은 되돌릴 수 있고, 지우는 것은
            되돌릴 수 없습니다.
          </p>
        </div>
      </div>

      <div className="ad-filters">
        <div className="ad-filter-group" role="group" aria-label="위험도로 거르기">
          <span className="ad-filter-name">위험도</span>
          {RISKS.map((r) => (
            <button
              key={r.value || 'all'}
              type="button"
              className="ad-chip"
              aria-pressed={risk === r.value}
              onClick={() => onRisk(r.value)}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="ad-filter-group" role="group" aria-label="공개 상태로 거르기">
          <span className="ad-filter-name">상태</span>
          {HIDDEN.map((h) => (
            <button
              key={h.value || 'all'}
              type="button"
              className="ad-chip"
              aria-pressed={hidden === h.value}
              onClick={() => setHidden(h.value)}
            >
              {h.label}
            </button>
          ))}
        </div>
      </div>

      <div aria-live="polite" className="ad-status">
        {toggle.isError && (
          <p className="ad-error">
            {errorText(toggle.error, '상태를 바꾸지 못했습니다. 다시 눌러 주세요.')}
          </p>
        )}
        {!list.isPending && !list.isError && (
          <p className="ad-count">
            {items.length}개 불러옴{list.hasNextPage ? ' · 더 있음' : ''}
          </p>
        )}
      </div>

      {list.isPending && (
        <div className="ad-loading">
          <span className="spinner" aria-hidden />
          <span>불러오는 중</span>
        </div>
      )}

      {list.isError && (
        <div className="empty">
          <p>{errorText(list.error, '일지를 불러오지 못했습니다.')}</p>
          <button type="button" className="btn btn-ghost ad-btn-sm" onClick={() => list.refetch()}>
            다시 불러오기
          </button>
        </div>
      )}

      {!list.isPending && !list.isError && items.length === 0 && (
        <div className="empty">
          <p>조건에 맞는 일지가 없습니다.</p>
        </div>
      )}

      {items.length > 0 && (
        <div className="ad-table-wrap">
          <table className="ad-table">
            <caption className="sr-only">일지 목록</caption>
            <thead>
              <tr>
                <th scope="col">내용</th>
                <th scope="col">위험도</th>
                <th scope="col">분류</th>
                <th scope="col">반응</th>
                <th scope="col">작성</th>
                <th scope="col">상태</th>
                <th scope="col">
                  <span className="sr-only">관리</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((d) => {
                const busy = toggle.isPending && toggle.variables?.id === d.id;
                return (
                  <tr key={d.id} className={d.isHidden ? 'ad-tr--off' : ''}>
                    <td data-label="내용">
                      <a
                        className="ad-excerpt"
                        href={`/your-diary/${d.id}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {d.content.slice(0, 90)}
                        {d.content.length > 90 ? '…' : ''}
                      </a>
                      <span className="ad-who">
                        {d.nickname}
                        {d.imageUrl ? ' · 사진 있음' : ''}
                      </span>
                    </td>

                    <td data-label="위험도">
                      <span className={`ad-badge ad-badge--${d.riskLevel}`}>
                        {RISK_LABEL[d.riskLevel] ?? d.riskLevel}
                      </span>
                    </td>

                    <td data-label="분류">
                      <span className="ad-dim">{d.category ?? '없음'}</span>
                    </td>

                    <td data-label="반응">
                      <span className="ad-dim">
                        공감 {d.likeCount} · 댓글 {d._count.comments}
                      </span>
                    </td>

                    <td data-label="작성">
                      <span className="ad-dim">{formatDate(d.createdAt)}</span>
                    </td>

                    <td data-label="상태">
                      <span className={`ad-badge ${d.isHidden ? 'ad-badge--off' : 'ad-badge--on'}`}>
                        {d.isHidden ? '가림' : '공개'}
                      </span>
                    </td>

                    <td data-label="관리">
                      <div className="ad-item-actions">
                        <button
                          type="button"
                          className="ad-mini"
                          disabled={busy}
                          onClick={() => toggle.mutate({ id: d.id, isHidden: !d.isHidden })}
                        >
                          {busy ? '바꾸는 중' : d.isHidden ? '다시 보이기' : '가리기'}
                        </button>
                        <button
                          type="button"
                          className="ad-mini ad-mini--danger"
                          onClick={() => {
                            remove.reset();
                            setTarget(d);
                          }}
                        >
                          지우기
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {list.hasNextPage && (
        <div className="ad-more">
          <button
            type="button"
            className="btn btn-ghost ad-btn-sm"
            onClick={() => list.fetchNextPage()}
            disabled={list.isFetchingNextPage}
          >
            {list.isFetchingNextPage ? (
              <>
                <span className="spinner" aria-hidden />
                불러오는 중
              </>
            ) : (
              '더 불러오기'
            )}
          </button>
        </div>
      )}

      {target && (
        <ConfirmDialog
          title="이 일지를 지웁니다"
          body="달린 댓글과 북마크도 함께 사라집니다. 되돌릴 수 없습니다. 판단이 서지 않으면 지우는 대신 가려 두세요."
          confirmLabel="지우기"
          pending={remove.isPending}
          error={
            remove.isError ? errorText(remove.error, '지우지 못했습니다. 다시 시도해 주세요.') : null
          }
          onConfirm={() => remove.mutate(target.id)}
          onClose={() => {
            if (!remove.isPending) setTarget(null);
          }}
        />
      )}
    </div>
  );
}
