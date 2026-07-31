import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { api } from '../../lib/api';
import { errorText, formatDate, timeAgo } from '../../lib/format';
import type { RiskFilter } from './DiaryPanel';

type ChatLog = {
  id: string;
  sessionId: string;
  role: string;
  content: string;
  riskLevel: string;
  createdAt: string;
};

type Session = {
  id: string;
  logs: ChatLog[];
  latest: string;
  risk: string;
};

const RISKS: { value: RiskFilter; label: string }[] = [
  { value: '', label: '전체' },
  { value: 'none', label: '없음' },
  { value: 'elevated', label: '주의' },
  { value: 'crisis', label: '위기' },
];

const RISK_LABEL: Record<string, string> = { none: '없음', elevated: '주의', crisis: '위기' };
const RANK: Record<string, number> = { none: 0, elevated: 1, crisis: 2 };

function group(items: ChatLog[]): Session[] {
  const map = new Map<string, ChatLog[]>();
  for (const it of items) {
    const bucket = map.get(it.sessionId);
    if (bucket) bucket.push(it);
    else map.set(it.sessionId, [it]);
  }

  return Array.from(map, ([id, logs]) => ({
    id,
    logs: [...logs].reverse(),
    latest: logs[0].createdAt,
    risk: logs.reduce((top, l) => ((RANK[l.riskLevel] ?? 0) > (RANK[top] ?? 0) ? l.riskLevel : top), 'none'),
  }));
}

export function ChatLogPanel() {
  const [risk, setRisk] = useState<RiskFilter>('');
  const [opened, setOpened] = useState<Record<string, boolean>>({});

  const logs = useQuery({
    queryKey: ['admin', 'chat-logs', risk],
    queryFn: () => api.get<{ items: ChatLog[] }>(`/api/admin/chat-logs${risk ? `?risk=${risk}` : ''}`),
  });

  const sessions = useMemo(() => group(logs.data?.items ?? []), [logs.data]);

  return (
    <div className="ad-logs">
      <div className="ad-bar">
        <div>
          <h2 className="ad-h2">상담 로그</h2>
          <p className="ad-lead">
            챗봇과 나눈 대화입니다. 최근 200건까지 보이고, 대화 묶음별로 최신순입니다.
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
              onClick={() => setRisk(r.value)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div aria-live="polite" className="ad-status">
        {!logs.isPending && !logs.isError && (
          <p className="ad-count">대화 {sessions.length}건</p>
        )}
      </div>

      {logs.isPending && (
        <div className="ad-loading">
          <span className="spinner" aria-hidden />
          <span>불러오는 중</span>
        </div>
      )}

      {logs.isError && (
        <div className="empty">
          <p>{errorText(logs.error, '상담 로그를 불러오지 못했습니다.')}</p>
          <button type="button" className="btn btn-ghost ad-btn-sm" onClick={() => logs.refetch()}>
            다시 불러오기
          </button>
        </div>
      )}

      {!logs.isPending && !logs.isError && sessions.length === 0 && (
        <div className="empty">
          <p>조건에 맞는 대화가 없습니다.</p>
        </div>
      )}

      {sessions.length > 0 && (
        <ul className="ad-sessions">
          {sessions.map((s, i) => {
            const open = opened[s.id] ?? i === 0;
            return (
              <li className="ad-session" key={s.id}>
                <button
                  type="button"
                  className="ad-session-head"
                  aria-expanded={open}
                  aria-controls={`log-${s.id}`}
                  onClick={() => setOpened((o) => ({ ...o, [s.id]: !open }))}
                >
                  <span className={`ad-badge ad-badge--${s.risk}`}>
                    {RISK_LABEL[s.risk] ?? s.risk}
                  </span>
                  <span className="ad-session-id">{s.id.slice(0, 12)}</span>
                  <span className="ad-session-meta">
                    {s.logs.length}개 · {timeAgo(s.latest)}
                  </span>
                  <span className="ad-session-caret" aria-hidden>
                    {open ? '−' : '+'}
                  </span>
                </button>

                {open && (
                  <ol className="ad-log-list" id={`log-${s.id}`}>
                    {s.logs.map((l) => (
                      <li key={l.id} className={`ad-log ad-log--${l.role === 'user' ? 'user' : 'bot'}`}>
                        <p className="ad-log-who">
                          {l.role === 'user' ? '방문자' : 'AI'}
                          <span className="ad-log-time">{formatDate(l.createdAt)}</span>
                          {l.riskLevel !== 'none' && (
                            <span className={`ad-badge ad-badge--${l.riskLevel}`}>
                              {RISK_LABEL[l.riskLevel] ?? l.riskLevel}
                            </span>
                          )}
                        </p>
                        <p className="ad-log-body">{l.content}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
