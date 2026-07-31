import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { markAdmin } from '../../lib/adminHint';
import { api } from '../../lib/api';
import { errorText } from '../../lib/format';
import '../../styles/pages/admin.css';

type Me = { username: string };

export function AdminLogin() {
  const qc = useQueryClient();
  const nav = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const me = useQuery({
    queryKey: ['admin', 'me'],
    queryFn: () => api.get<Me>('/api/auth/me'),
    retry: false,
    staleTime: 0,
  });

  const login = useMutation({
    mutationFn: (body: { username: string; password: string }) =>
      api.post<{ token: string; username: string }>('/api/auth/login', body),
    onSuccess: (data) => {
      qc.setQueryData(['admin', 'me'], { username: data.username });
      markAdmin();
      nav('/admin/dashboard', { replace: true });
    },
  });

  if (me.isPending) {
    return (
      <div className="page-fallback">
        <span className="spinner" aria-hidden />
      </div>
    );
  }

  if (me.data) return <Navigate to="/admin/dashboard" replace />;

  const blocked = !username.trim() || !password || login.isPending;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (blocked) return;
    login.mutate({ username: username.trim(), password });
  }

  return (
    <section className="ad-login">
      <div className="ad-login-card">
        <span className="kicker">Admin</span>
        <h1 className="ad-login-title">관리자 로그인</h1>
        <p className="ad-login-lead">
          이 페이지는 사이트를 고치는 사람만 씁니다. 방문자가 남긴 글은 여기서만 열립니다.
        </p>

        <form className="ad-login-form" onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="ad-user">아이디</label>
            <input
              id="ad-user"
              className="input"
              value={username}
              autoComplete="username"
              autoFocus
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="ad-pass">비밀번호</label>
            <input
              id="ad-pass"
              type="password"
              className="input"
              value={password}
              autoComplete="current-password"
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div aria-live="assertive">
            {login.isError && (
              <p className="ad-error">
                {errorText(login.error, '로그인하지 못했습니다. 잠시 뒤 다시 시도해 주세요.')}
              </p>
            )}
          </div>

          <button type="submit" className="btn ad-login-btn" disabled={blocked}>
            {login.isPending ? (
              <>
                <span className="spinner" aria-hidden />
                확인 중
              </>
            ) : (
              '로그인'
            )}
          </button>
        </form>

        <p className="ad-login-foot">
          <Link to="/">사이트로 돌아가기</Link>
        </p>
      </div>
    </section>
  );
}
