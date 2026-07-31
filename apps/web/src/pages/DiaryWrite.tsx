import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useReveal } from '../hooks/useReveal';
import { api, compressImage, uploadImage } from '../lib/api';
import { errorText, youtubeId } from '../lib/format';
import { useCharacter } from '../store/character';
import '../styles/pages/diary.css';

type CreateResult = { id: string; aiComment: string | null; riskLevel: string };
type Draft = { content: string; nickname: string; category: string; link: string };

const DRAFT_KEY = 'psychosis:diary-draft';
const MAX = 3000;

const BASE_CATEGORIES = ['분노', '슬픔', '불안', '우울', '공황', '무기력', '기쁨', '평온', '감사', '희망'];

const HOTLINES = [
  { name: '자살예방 상담전화', no: '109' },
  { name: '정신건강 상담전화', no: '1577-0199' },
  { name: '생명의전화', no: '1588-9191' },
  { name: '청소년전화', no: '1388' },
];

function readDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<Draft>;
    if (!d.content?.trim()) return null;
    return {
      content: d.content,
      nickname: d.nickname ?? '',
      category: d.category ?? '',
      link: d.link ?? '',
    };
  } catch {
    return null;
  }
}

function Hotlines() {
  return (
    <section className="d-crisis" aria-labelledby="d-crisis-title">
      <h3 id="d-crisis-title">혼자 두고 싶지 않아서 적어 둡니다</h3>
      <p>
        글은 잘 올라갔습니다. 지우거나 가리지 않았습니다. 다만 오늘 밤이 유난히 길어 보여서, 언제든
        연결되는 번호를 아래에 둡니다. 24시간 열려 있고, 이름을 밝히지 않아도 됩니다.
      </p>

      <ul className="d-lines">
        {HOTLINES.map((h) => (
          <li key={h.no}>
            <a className="d-line" href={`tel:${h.no.replace(/-/g, '')}`}>
              <span className="d-line-name">{h.name}</span>
              <span className="d-line-no">{h.no}</span>
            </a>
          </li>
        ))}
      </ul>

      <p className="d-crisis-note">
        지금 걸지 않아도 괜찮습니다. 필요할 때 여기 있다는 것만 기억해 두면 됩니다.
      </p>
    </section>
  );
}

export function DiaryWrite() {
  const qc = useQueryClient();
  useReveal();

  const [draft] = useState<Draft | null>(() => readDraft());
  const [offerDraft, setOfferDraft] = useState(() => draft !== null);

  const [content, setContent] = useState('');
  const [nickname, setNickname] = useState('');
  const [category, setCategory] = useState('');
  const [password, setPassword] = useState('');
  const [link, setLink] = useState('');
  const [autosaved, setAutosaved] = useState(false);

  const [preview, setPreview] = useState<string | null>(null);
  const [imageKey, setImageKey] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const firstAutosave = useRef(true);
  const doneRef = useRef<HTMLDivElement>(null);

  const categories = useQuery({
    queryKey: ['diary-categories'],
    queryFn: () => api.get<{ name: string; count: number }[]>('/api/diaries/categories'),
    staleTime: 5 * 60_000,
  });

  const options = Array.from(
    new Set([...BASE_CATEGORIES, ...(categories.data ?? []).map((c) => c.name)]),
  );

  useEffect(() => {
    if (firstAutosave.current) {
      firstAutosave.current = false;
      return;
    }
    const t = setTimeout(() => {
      if (!content.trim()) {
        localStorage.removeItem(DRAFT_KEY);
        setAutosaved(false);
        return;
      }
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ content, nickname, category, link }));
      setAutosaved(true);
    }, 700);
    return () => clearTimeout(t);
  }, [content, nickname, category, link]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const compressed = await compressImage(file);
      const { key } = await uploadImage(compressed, 'diary');
      return key;
    },
    onSuccess: (key) => setImageKey(key),
  });

  const create = useMutation({
    mutationFn: (body: Record<string, string>) => api.post<CreateResult>('/api/diaries', body),
    onSuccess: () => {
      useCharacter.getState().cheer();
      localStorage.removeItem(DRAFT_KEY);
      qc.invalidateQueries({ queryKey: ['diaries'] });
      qc.invalidateQueries({ queryKey: ['diary-categories'] });
    },
    onError: () => useCharacter.getState().flinch(),
  });

  useEffect(() => {
    if (create.isSuccess) doneRef.current?.focus();
  }, [create.isSuccess]);

  function pickImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
    setImageKey(null);
    upload.reset();
    upload.mutate(file);
  }

  function clearImage() {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setImageKey(null);
    upload.reset();
    if (fileRef.current) fileRef.current.value = '';
  }

  function restore() {
    if (!draft) return;
    setContent(draft.content);
    setNickname(draft.nickname);
    setCategory(draft.category);
    setLink(draft.link);
    setOfferDraft(false);
  }

  function dropDraft() {
    localStorage.removeItem(DRAFT_KEY);
    setOfferDraft(false);
  }

  const trimmed = content.trim();
  const over = content.length > MAX;
  const badLink = link.trim().length > 0 && youtubeId(link) === null;
  const badPassword = password.length > 0 && password.length < 4;
  const busy = create.isPending || upload.isPending;
  const blocked = !trimmed || over || badLink || badPassword || busy;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (blocked) return;

    const body: Record<string, string> = { content: trimmed };
    if (nickname.trim()) body.nickname = nickname.trim();
    if (category) body.category = category;
    if (password) body.password = password;
    if (imageKey) body.imageKey = imageKey;

    const vid = youtubeId(link);
    if (vid) body.youtubeId = vid;

    create.mutate(body);
  }

  const result = create.data;

  return (
    <section className="d-write">
      <div className="d-narrow">
        <header className="d-write-head">
          <span className="kicker">Write</span>
          <h1>오늘, 당신의 이야기</h1>
          <p>
            이름 없이 올라갑니다. 잘 쓰지 않아도 되고, 다 쓰지 않아도 됩니다.
          </p>
        </header>

        <div aria-live="polite">
          {result && (
            <div className="d-done" ref={doneRef} tabIndex={-1}>
              <h2 className="d-done-title">남겨졌습니다</h2>
              <p className="d-done-lead">
                오늘 몫은 여기까지로 충분합니다. 답장이 늦게 달릴 수도 있으니 편할 때 다시 와서 보면
                됩니다.
              </p>

              {result.aiComment && (
                <article className="d-ai">
                  <header className="d-ai-head">
                    <span className="d-ai-badge">AI</span>
                    <span className="d-ai-who">사람이 아니라 AI가 쓴 답장입니다</span>
                  </header>
                  <p className="d-ai-body">{result.aiComment}</p>
                  <p className="d-ai-note">
                    자동으로 쓰인 문장이라 틀릴 수 있고, 사람의 상담을 대신하지도 못합니다. 그래도
                    이 시간에 아무 대답이 없는 것보다는 낫다고 생각해서 답니다.
                  </p>
                </article>
              )}

              {result.riskLevel === 'crisis' && <Hotlines />}

              <div className="d-actions">
                <Link to={`/your-diary/${result.id}`} className="btn">
                  남긴 글 보기
                </Link>
                <Link to="/your-diary" className="btn btn-ghost">
                  다른 사람 글 읽기
                </Link>
              </div>
            </div>
          )}
        </div>

        {!result && (
          <>
            {offerDraft && draft && (
              <div className="d-restore">
                <span>쓰다 만 글이 남아 있습니다</span>
                <span className="d-restore-actions">
                  <button type="button" className="d-mini" onClick={restore}>
                    이어서 쓰기
                  </button>
                  <button type="button" className="d-mini" onClick={dropDraft}>
                    지우기
                  </button>
                </span>
              </div>
            )}

            <form className="d-form" onSubmit={submit} noValidate>
              <div className="d-hero-field">
                <label className="sr-only" htmlFor="d-content">
                  오늘의 이야기
                </label>
                <textarea
                  id="d-content"
                  className="textarea d-hero-text"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  aria-describedby="d-count"
                  placeholder="정리하지 않아도 됩니다. 앞뒤가 안 맞아도 되고, 오늘 하루가 그냥 이상했다는 말만 적어도 됩니다."
                />
                <p className="d-count" id="d-count">
                  {autosaved && <span className="d-saved">임시 저장됨</span>}
                  <span className={over ? 'over' : ''}>{content.length}</span> / {MAX}
                </p>
              </div>

              <div className="field">
                <label htmlFor="d-category">
                  오늘의 감정 <span className="d-opt">선택</span>
                </label>
                <select
                  id="d-category"
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">고르지 않기</option>
                  {options.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </div>

              <div className="d-field">
                <span className="d-label">
                  사진 <span className="d-opt">선택</span>
                </span>

                <input
                  ref={fileRef}
                  id="d-image"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={pickImage}
                />

                {!preview ? (
                  <label className="d-drop" htmlFor="d-image">
                    <span className="d-drop-plus" aria-hidden>
                      +
                    </span>
                    <span>오늘의 사진 한 장</span>
                  </label>
                ) : (
                  <div className="d-preview">
                    <img src={preview} alt="첨부한 사진 미리보기" />
                    <button
                      type="button"
                      className="d-preview-x"
                      onClick={clearImage}
                      aria-label="사진 빼기"
                    >
                      ✕
                    </button>
                    <p className="d-preview-state" role="status" aria-live="polite">
                      {upload.isPending && (
                        <>
                          <span className="spinner" aria-hidden />
                          올리는 중
                        </>
                      )}
                      {upload.isError && '올리지 못했습니다'}
                      {imageKey && '올라갔습니다'}
                    </p>
                  </div>
                )}

                {upload.isError && (
                  <p className="d-error">
                    {errorText(upload.error, '사진을 올리지 못했습니다. 다른 사진으로 해 보세요.')}
                  </p>
                )}
              </div>

              <div className="field">
                <label htmlFor="d-link">
                  오늘의 노래 <span className="d-opt">선택</span>
                </label>
                <input
                  id="d-link"
                  type="url"
                  className="input"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="유튜브 주소를 붙여넣으세요"
                  aria-invalid={badLink}
                  aria-describedby="d-link-hint"
                />
                <p className="d-hint" id="d-link-hint">
                  {badLink
                    ? '유튜브 주소가 아닌 것 같습니다. 영상 페이지 주소를 그대로 붙여넣어 주세요.'
                    : '오늘의 기분을 대신 말해 주는 노래가 있다면'}
                </p>
              </div>

              <div className="d-field">
                <div className="d-row">
                  <div className="field">
                    <label htmlFor="d-nickname">
                      닉네임 <span className="d-opt">선택</span>
                    </label>
                    <input
                      id="d-nickname"
                      className="input"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      maxLength={20}
                      placeholder="비워 두면 익명"
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="d-password">
                      삭제 비밀번호 <span className="d-opt">선택</span>
                    </label>
                    <input
                      id="d-password"
                      type="password"
                      className="input"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      inputMode="numeric"
                      maxLength={20}
                      autoComplete="new-password"
                      placeholder="숫자 4자리 이상"
                      aria-invalid={badPassword}
                      aria-describedby="d-password-hint"
                    />
                  </div>
                </div>

                <p className="d-hint" id="d-password-hint">
                  {badPassword ? (
                    '네 자리 이상으로 정해 주세요.'
                  ) : (
                    <>
                      <strong>이 비밀번호가 나중에 글을 지울 수 있는 유일한 방법입니다.</strong>{' '}
                      익명 글이라 저희도 주인을 확인할 방법이 없어서, 잊으면 되돌릴 수 없습니다.
                      비워 두면 이 글은 스스로 지울 수 없습니다.
                    </>
                  )}
                </p>
              </div>

              {create.isError && (
                <p className="d-error" role="alert">
                  {errorText(
                    create.error,
                    '남기지 못했습니다. 쓰신 글은 그대로 있으니 잠시 뒤 다시 눌러 주세요.',
                  )}
                </p>
              )}

              <div className="d-actions">
                <button type="submit" className="btn" disabled={blocked}>
                  {create.isPending ? (
                    <>
                      <span className="spinner" aria-hidden />
                      남기는 중
                    </>
                  ) : upload.isPending ? (
                    '사진을 올리는 중'
                  ) : (
                    '이야기 남기기'
                  )}
                </button>
                <Link to="/your-diary" className="btn btn-ghost">
                  돌아가기
                </Link>
              </div>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
