import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, api, type DiaryComment, type DiaryDetail } from '../lib/api';
import { errorText, formatDate, timeAgo } from '../lib/format';
import '../styles/pages/diary.css';

type CommentInput = { content: string; nickname?: string; parentId?: string };

function CommentForm({
  pending,
  error,
  autoFocus,
  onSubmit,
  onCancel,
}: {
  pending: boolean;
  error: string | null;
  autoFocus?: boolean;
  onSubmit: (input: { content: string; nickname: string }) => Promise<unknown>;
  onCancel?: () => void;
}) {
  const uid = useId();
  const [content, setContent] = useState('');
  const [nickname, setNickname] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!content.trim() || pending) return;
    try {
      await onSubmit({ content: content.trim(), nickname: nickname.trim() });
      setContent('');
    } catch {
      return;
    }
  }

  return (
    <form className="d-cform" onSubmit={submit}>
      <div className="d-cform-row">
        <label className="sr-only" htmlFor={`${uid}-nick`}>
          닉네임
        </label>
        <input
          id={`${uid}-nick`}
          className="input d-cform-nick"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          maxLength={20}
          placeholder="익명"
        />

        <label className="sr-only" htmlFor={`${uid}-body`}>
          댓글 내용
        </label>
        <input
          id={`${uid}-body`}
          className="input d-cform-text"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={500}
          autoFocus={autoFocus}
          placeholder="고쳐 주려 하지 않아도 됩니다. 읽었다는 말이면 충분합니다."
        />

        <button type="submit" className="d-cform-send" disabled={pending || !content.trim()}>
          {pending ? '남기는 중' : '남기기'}
        </button>

        {onCancel && (
          <button type="button" className="d-cform-cancel" onClick={onCancel}>
            취소
          </button>
        )}
      </div>

      {error && (
        <p className="d-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

function DeleteModal({
  pending,
  error,
  onClose,
  onSubmit,
}: {
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (password: string) => void;
}) {
  const [password, setPassword] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !cardRef.current) return;

      const nodes = cardRef.current.querySelectorAll<HTMLElement>('button, input, a[href]');
      if (!nodes.length) return;

      const first = nodes[0];
      const last = nodes[nodes.length - 1];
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
  }, [onClose]);

  return (
    <div className="modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="d-del-title" ref={cardRef}>
        <button className="modal-x" onClick={onClose} aria-label="닫기">
          ✕
        </button>

        <span className="kicker">Delete</span>
        <h2 id="d-del-title">이 글을 지웁니다</h2>
        <p className="d-modal-lead">
          글을 쓸 때 정한 비밀번호를 넣어 주세요. 지운 글은 되살릴 수 없고, 달린 댓글도 함께
          사라집니다. 비밀번호를 정하지 않았다면 이 글은 지울 수 없습니다.
        </p>

        <form
          className="d-modal-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!password || pending) return;
            onSubmit(password);
          }}
        >
          <div className="field">
            <label htmlFor="d-del-password">삭제 비밀번호</label>
            <input
              id="d-del-password"
              ref={inputRef}
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>

          {error && (
            <p className="d-error" role="alert">
              {error}
            </p>
          )}

          <div className="d-modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              그만두기
            </button>
            <button type="submit" className="d-btn-danger" disabled={pending || !password}>
              {pending ? '지우는 중' : '지우기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DiaryView() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const key = ['diary', id];

  const post = useQuery({
    queryKey: key,
    queryFn: () => api.get<DiaryDetail>(`/api/diaries/${id}`),
    enabled: Boolean(id),
    retry: (count, e) => !(e instanceof ApiError && e.status === 404) && count < 1,
  });

  const like = useMutation({
    mutationFn: () => api.post<{ liked: boolean; likeCount: number }>(`/api/diaries/${id}/like`),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<DiaryDetail>(key);
      if (prev) {
        qc.setQueryData<DiaryDetail>(key, {
          ...prev,
          liked: !prev.liked,
          likeCount: prev.likeCount + (prev.liked ? -1 : 1),
        });
      }
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
    },
    onSuccess: (res) =>
      qc.setQueryData<DiaryDetail>(key, (old) =>
        old ? { ...old, liked: res.liked, likeCount: res.likeCount } : old,
      ),
  });

  const bookmark = useMutation({
    mutationFn: () => api.post<{ bookmarked: boolean }>(`/api/diaries/${id}/bookmark`),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<DiaryDetail>(key);
      if (prev) qc.setQueryData<DiaryDetail>(key, { ...prev, bookmarked: !prev.bookmarked });
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(key, ctx.prev);
    },
    onSuccess: (res) => {
      qc.setQueryData<DiaryDetail>(key, (old) => (old ? { ...old, bookmarked: res.bookmarked } : old));
      qc.invalidateQueries({ queryKey: ['diary-bookmarks'] });
    },
  });

  const comment = useMutation({
    mutationFn: (input: CommentInput) => api.post<DiaryComment>(`/api/diaries/${id}/comments`, input),
    onSuccess: (created) => {
      qc.setQueryData<DiaryDetail>(key, (old) =>
        old ? { ...old, comments: [...old.comments, created] } : old,
      );
      qc.invalidateQueries({ queryKey: key });
      setReplyTo(null);
    },
  });

  const remove = useMutation({
    mutationFn: (password: string) => api.post<void>(`/api/diaries/${id}/delete`, { password }),
    onSuccess: () => {
      qc.removeQueries({ queryKey: key });
      qc.invalidateQueries({ queryKey: ['diaries'] });
      qc.invalidateQueries({ queryKey: ['diary-bookmarks'] });
      navigate('/your-diary', { replace: true });
    },
  });

  function toggleReply(commentId: string) {
    comment.reset();
    setReplyTo((cur) => (cur === commentId ? null : commentId));
  }

  if (post.isPending) {
    return (
      <section className="d-view-page">
        <div className="d-narrow">
          <p className="sr-only" role="status" aria-live="polite">
            글을 불러오는 중입니다
          </p>
          <div className="d-skel" style={{ height: 44, marginBottom: 16 }} aria-hidden />
          <div className="d-skel" style={{ height: 320 }} aria-hidden />
        </div>
      </section>
    );
  }

  if (post.error || !post.data) {
    const gone = post.error instanceof ApiError && post.error.status === 404;
    return (
      <section className="d-view-page">
        <div className="d-narrow empty d-empty">
          <h1>{gone ? '없는 글입니다' : '글을 불러오지 못했습니다'}</h1>
          <p>
            {gone
              ? '지워졌거나, 처음부터 없던 주소입니다. 남아 있는 기록은 목록에 그대로 있습니다.'
              : errorText(post.error, '잠시 연결이 끊긴 것 같습니다. 다시 한번 눌러 보세요.')}
          </p>
          <div className="d-actions">
            {!gone && (
              <button type="button" className="btn btn-ghost" onClick={() => post.refetch()}>
                다시 시도
              </button>
            )}
            <Link to="/your-diary" className="btn">
              목록으로
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const d = post.data;
  const roots = d.comments.filter((c) => !c.parentId);
  const childrenOf = (parent: string) => d.comments.filter((c) => c.parentId === parent);
  const commentError = comment.error ? errorText(comment.error, '댓글을 남기지 못했습니다.') : null;

  const send = (parentId: string | null) => (input: { content: string; nickname: string }) =>
    comment.mutateAsync({
      content: input.content,
      ...(input.nickname ? { nickname: input.nickname } : {}),
      ...(parentId ? { parentId } : {}),
    });

  return (
    <section className="d-view-page">
      <div className="d-narrow">
        <article className="d-post">
          <header>
            <h1 className="d-post-h1">
              <span>{d.nickname}</span>
              <small>님이 남긴 기록</small>
            </h1>
            <p className="d-post-meta">
              {d.category && <span className="d-tag">{d.category}</span>}
              <span>{timeAgo(d.createdAt)}</span>
              <span aria-hidden>·</span>
              <time dateTime={d.createdAt}>{formatDate(d.createdAt)}</time>
            </p>
          </header>

          {d.imageUrl && (
            <figure className="d-post-figure">
              <img src={d.imageUrl} alt="글쓴이가 올린 사진" />
            </figure>
          )}

          <p className="d-post-body">{d.content}</p>

          {d.youtubeId && (
            <div className="d-embed">
              <iframe
                src={`https://www.youtube.com/embed/${d.youtubeId}`}
                title="글쓴이가 고른 노래"
                allow="accelerometer; encrypted-media; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />
            </div>
          )}

          {d.aiComment && (
            <aside className="d-ai" aria-label="AI가 쓴 답장">
              <header className="d-ai-head">
                <span className="d-ai-badge">AI</span>
                <span className="d-ai-who">사람이 아니라 AI가 쓴 답장입니다</span>
              </header>
              <p className="d-ai-body">{d.aiComment}</p>
              <p className="d-ai-note">
                자동으로 쓰인 문장이라 틀릴 수 있고, 사람의 상담을 대신하지도 못합니다. 아래 댓글은
                모두 사람이 쓴 것입니다.
              </p>
            </aside>
          )}

          <div className="d-bar">
            <button
              type="button"
              className="d-act"
              aria-pressed={d.liked}
              disabled={like.isPending}
              onClick={() => like.mutate()}
            >
              공감 <span className="d-act-n">{d.likeCount}</span>
            </button>

            <button
              type="button"
              className="d-act"
              aria-pressed={d.bookmarked}
              disabled={bookmark.isPending}
              onClick={() => bookmark.mutate()}
            >
              {d.bookmarked ? '저장됨' : '저장'}
            </button>

            <button
              type="button"
              className="d-act d-act--danger"
              onClick={() => {
                remove.reset();
                setDeleting(true);
              }}
            >
              삭제
            </button>
          </div>

          <p className="sr-only" role="status" aria-live="polite">
            {like.isError || bookmark.isError ? '방금 누른 것이 저장되지 않았습니다' : ''}
          </p>

          {(like.isError || bookmark.isError) && (
            <p className="d-error" role="alert">
              {errorText(like.error ?? bookmark.error, '방금 누른 것이 저장되지 않았습니다.')}
            </p>
          )}
        </article>

        <section className="d-comments" aria-label="댓글">
          <h2>
            댓글 <span>{d.comments.length}</span>
          </h2>

          <CommentForm
            pending={comment.isPending && replyTo === null}
            error={replyTo === null ? commentError : null}
            onSubmit={send(null)}
          />

          {roots.length === 0 ? (
            <p className="d-hint">
              아직 아무도 답하지 않았습니다. 짧아도 괜찮으니 먼저 한마디 남겨도 됩니다.
            </p>
          ) : (
            <ul className="d-cmt-list">
              {roots.map((c) => (
                <li key={c.id} className="d-cmt">
                  <div className="d-cmt-top">
                    <span className="d-cmt-who">{c.nickname}</span>
                    <span className="d-cmt-when">{timeAgo(c.createdAt)}</span>
                  </div>
                  <p className="d-cmt-body">{c.content}</p>

                  <button
                    type="button"
                    className="d-cmt-reply"
                    onClick={() => toggleReply(c.id)}
                    aria-expanded={replyTo === c.id}
                  >
                    {replyTo === c.id ? '답글 접기' : '답글 달기'}
                  </button>

                  {childrenOf(c.id).length > 0 && (
                    <ul className="d-cmt-kids">
                      {childrenOf(c.id).map((k) => (
                        <li key={k.id} className="d-cmt">
                          <div className="d-cmt-top">
                            <span className="d-cmt-who">{k.nickname}</span>
                            <span className="d-cmt-when">{timeAgo(k.createdAt)}</span>
                          </div>
                          <p className="d-cmt-body">{k.content}</p>
                        </li>
                      ))}
                    </ul>
                  )}

                  {replyTo === c.id && (
                    <div className="d-cmt-form-wrap">
                      <CommentForm
                        autoFocus
                        pending={comment.isPending}
                        error={commentError}
                        onSubmit={send(c.id)}
                        onCancel={() => setReplyTo(null)}
                      />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {deleting && (
        <DeleteModal
          pending={remove.isPending}
          error={
            remove.error
              ? errorText(remove.error, '지우지 못했습니다. 비밀번호를 다시 확인해 주세요.')
              : null
          }
          onClose={() => setDeleting(false)}
          onSubmit={(password) => remove.mutate(password)}
        />
      )}
    </section>
  );
}
