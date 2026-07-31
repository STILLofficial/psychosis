import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type KeyboardEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { clearAdmin } from '../../lib/adminHint';
import { ApiError, api } from '../../lib/api';
import { errorText } from '../../lib/format';
import { ChatLogPanel } from './ChatLogPanel';
import { CrudPanel, type CrudRow } from './CrudPanel';
import { DiaryPanel, type RiskFilter } from './DiaryPanel';
import { MoviePanel } from './MoviePanel';
import '../../styles/pages/admin.css';

type Me = { username: string };

type Stats = {
  diaries: number;
  comments: number;
  crisis: number;
  recent7d: number;
  byCategory: { category: string | null; _count: { category: number } }[];
};

const TABS = [
  { id: 'overview', label: '개요' },
  { id: 'diaries', label: '일지 관리' },
  { id: 'archive', label: '아카이브' },
  { id: 'crew', label: '제작진' },
  { id: 'movie', label: '영화' },
  { id: 'chat', label: '상담 로그' },
] as const;

type TabId = (typeof TABS)[number]['id'];

const ARCHIVE_TYPE: Record<string, string> = {
  TIMELINE: '타임라인',
  GALLERY: '갤러리',
  VIDEO: '영상',
};

const PERSON: Record<string, string> = { JUEUN: '주은', MOM: '엄마' };

function Overview({ onCrisis }: { onCrisis: () => void }) {
  const stats = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: () => api.get<Stats>('/api/admin/stats'),
  });

  if (stats.isPending) {
    return (
      <div className="ad-loading">
        <span className="spinner" aria-hidden />
        <span>불러오는 중</span>
      </div>
    );
  }

  if (stats.isError) {
    return (
      <div className="empty">
        <p>{errorText(stats.error, '통계를 불러오지 못했습니다.')}</p>
        <button type="button" className="btn btn-ghost ad-btn-sm" onClick={() => stats.refetch()}>
          다시 불러오기
        </button>
      </div>
    );
  }

  const s = stats.data;
  const cats = [...s.byCategory].sort((a, b) => b._count.category - a._count.category);

  return (
    <div className="ad-overview">
      <div className="ad-tiles">
        <button type="button" className="ad-tile ad-tile--alert" onClick={onCrisis}>
          <span className="ad-tile-label">위기 신호가 붙은 일지</span>
          <span className="ad-tile-n">{s.crisis}</span>
          <span className="ad-tile-note">
            {s.crisis > 0 ? '눌러서 해당 글만 봅니다. 사람이 직접 읽어야 합니다.' : '지금은 없습니다.'}
          </span>
        </button>

        <div className="ad-tile">
          <span className="ad-tile-label">전체 일지</span>
          <span className="ad-tile-n">{s.diaries}</span>
        </div>

        <div className="ad-tile">
          <span className="ad-tile-label">최근 7일</span>
          <span className="ad-tile-n">{s.recent7d}</span>
        </div>

        <div className="ad-tile">
          <span className="ad-tile-label">댓글</span>
          <span className="ad-tile-n">{s.comments}</span>
        </div>
      </div>

      <section className="ad-cats" aria-labelledby="ad-cats-title">
        <h2 className="ad-h2" id="ad-cats-title">
          감정 분류
        </h2>
        {cats.length === 0 ? (
          <p className="ad-lead">아직 분류가 붙은 일지가 없습니다.</p>
        ) : (
          <ul className="ad-cat-list">
            {cats.map((c) => (
              <li className="ad-cat" key={c.category ?? 'none'}>
                <span className="ad-cat-name">{c.category ?? '분류 없음'}</span>
                <span className="ad-cat-n">{c._count.category}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function AdminDashboard() {
  const qc = useQueryClient();
  const nav = useNavigate();
  const [tab, setTab] = useState<TabId>('overview');
  const [risk, setRisk] = useState<RiskFilter>('');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const me = useQuery({
    queryKey: ['admin', 'me'],
    queryFn: () => api.get<Me>('/api/auth/me'),
    retry: false,
    staleTime: 0,
  });

  const logout = useMutation({
    mutationFn: () => api.post<{ ok: boolean }>('/api/auth/logout'),
    onSuccess: () => {
      qc.clear();
      clearAdmin();
      nav('/admin', { replace: true });
    },
  });

  const unauthorized = me.isError && me.error instanceof ApiError && me.error.status === 401;
  if (unauthorized) return <Navigate to="/admin" replace />;

  if (me.isPending) {
    return (
      <div className="page-fallback">
        <span className="spinner" aria-hidden />
      </div>
    );
  }

  if (me.isError) {
    return (
      <section className="ad">
        <div className="shell-wide empty">
          <p>{errorText(me.error, '관리자 정보를 확인하지 못했습니다.')}</p>
          <button type="button" className="btn btn-ghost ad-btn-sm" onClick={() => me.refetch()}>
            다시 시도
          </button>
        </div>
      </section>
    );
  }

  function onTabKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const moves: Record<string, number> = {
      ArrowRight: i + 1,
      ArrowLeft: i - 1,
      Home: 0,
      End: TABS.length - 1,
    };
    const next = moves[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const idx = (next + TABS.length) % TABS.length;
    setTab(TABS[idx].id);
    tabRefs.current[idx]?.focus();
  }

  return (
    <section className="ad">
      <div className="shell-wide">
        <header className="ad-head">
          <div>
            <span className="kicker">Admin</span>
            <h1 className="ad-title">관리실</h1>
            <p className="ad-lead">{me.data.username} 계정으로 들어와 있습니다.</p>
          </div>

          <div className="ad-head-actions">
            <Link to="/" className="btn btn-ghost ad-btn-sm">
              사이트 보기
            </Link>
            <button
              type="button"
              className="btn btn-ghost ad-btn-sm"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
            >
              {logout.isPending ? '나가는 중' : '로그아웃'}
            </button>
          </div>
        </header>

        <div aria-live="polite">
          {logout.isError && (
            <p className="ad-error">
              {errorText(logout.error, '로그아웃하지 못했습니다. 다시 눌러 주세요.')}
            </p>
          )}
        </div>

        <div className="ad-tabs" role="tablist" aria-label="관리 영역">
          {TABS.map((t, i) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-controls={`panel-${t.id}`}
              aria-selected={tab === t.id}
              tabIndex={tab === t.id ? 0 : -1}
              className="ad-tab"
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              onClick={() => setTab(t.id)}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div
          className="ad-panel"
          role="tabpanel"
          id={`panel-${tab}`}
          aria-labelledby={`tab-${tab}`}
          tabIndex={0}
        >
          {tab === 'overview' && (
            <Overview
              onCrisis={() => {
                setRisk('crisis');
                setTab('diaries');
              }}
            />
          )}

          {tab === 'diaries' && <DiaryPanel risk={risk} onRisk={setRisk} />}

          {tab === 'archive' && (
            <CrudPanel
              panelId="ar"
              heading="아카이브"
              lead="타임라인, 갤러리, 영상 자료를 한곳에서 관리합니다."
              path="/api/admin/archive"
              cacheKey="archive"
              addLabel="자료 추가"
              emptyText="아직 올려 둔 자료가 없습니다."
              removeBody="이 자료를 지웁니다. 올린 이미지는 R2에 남지만 화면에서는 사라집니다. 되돌릴 수 없습니다."
              titleOf={(r: CrudRow) => String(r.title ?? '제목 없음')}
              metaOf={(r: CrudRow) => {
                const type = ARCHIVE_TYPE[String(r.archiveType)] ?? String(r.archiveType);
                const date = typeof r.date === 'string' ? r.date.slice(0, 10) : '날짜 없음';
                const who = r.person ? PERSON[String(r.person)] ?? String(r.person) : '공통';
                return `${type} · ${date} · ${who} · 순서 ${String(r.displayOrder ?? 0)}`;
              }}
              imageOf={(r: CrudRow) => (typeof r.imageUrl === 'string' ? r.imageUrl : null)}
              fields={[
                {
                  name: 'archiveType',
                  label: '종류',
                  kind: 'select',
                  required: true,
                  options: [
                    { value: 'TIMELINE', label: '타임라인' },
                    { value: 'GALLERY', label: '갤러리' },
                    { value: 'VIDEO', label: '영상' },
                  ],
                },
                { name: 'title', label: '제목', kind: 'text', required: true },
                { name: 'date', label: '날짜', kind: 'date' },
                {
                  name: 'person',
                  label: '인물',
                  kind: 'select',
                  options: [
                    { value: 'JUEUN', label: '주은' },
                    { value: 'MOM', label: '엄마' },
                  ],
                  hint: '고르지 않으면 공통 자료로 들어갑니다.',
                },
                { name: 'displayOrder', label: '순서', kind: 'number' },
                {
                  name: 'youtubeId',
                  label: '유튜브',
                  kind: 'youtube',
                  placeholder: '유튜브 주소 또는 영상 ID',
                  hint: '영상 종류일 때만 씁니다.',
                },
                { name: 'content', label: '설명', kind: 'textarea', wide: true },
                {
                  name: 'imageKey',
                  label: '이미지',
                  kind: 'image',
                  folder: 'archive',
                  urlName: 'imageUrl',
                  wide: true,
                },
              ]}
            />
          )}

          {tab === 'crew' && (
            <CrudPanel
              panelId="cw"
              heading="제작진"
              lead="제작진 페이지에 순서대로 놓입니다. 숫자가 작을수록 앞입니다."
              path="/api/admin/crew"
              cacheKey="crew"
              addLabel="제작진 추가"
              emptyText="아직 등록한 제작진이 없습니다."
              removeBody="이 사람을 명단에서 지웁니다. 되돌릴 수 없습니다."
              titleOf={(r: CrudRow) => String(r.name ?? '이름 없음')}
              metaOf={(r: CrudRow) => `${String(r.role ?? '역할 없음')} · 순서 ${String(r.displayOrder ?? 0)}`}
              imageOf={(r: CrudRow) => (typeof r.imageUrl === 'string' ? r.imageUrl : null)}
              fields={[
                { name: 'name', label: '이름', kind: 'text', required: true },
                { name: 'role', label: '역할', kind: 'text', required: true },
                { name: 'displayOrder', label: '순서', kind: 'number' },
                { name: 'bio', label: '소개', kind: 'textarea', wide: true },
                {
                  name: 'imageKey',
                  label: '프로필 사진',
                  kind: 'image',
                  folder: 'crew',
                  urlName: 'imageUrl',
                  wide: true,
                },
              ]}
            />
          )}

          {tab === 'movie' && <MoviePanel />}

          {tab === 'chat' && <ChatLogPanel />}
        </div>
      </div>
    </section>
  );
}
