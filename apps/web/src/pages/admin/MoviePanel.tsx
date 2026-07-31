import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState, type FormEvent } from 'react';
import { api } from '../../lib/api';
import { errorText, youtubeId } from '../../lib/format';
import { CrudPanel, type CrudRow } from './CrudPanel';
import { ImageInput } from './ImageInput';

type MovieInfo = {
  logline: string | null;
  directorNote: string | null;
  synopsis: string | null;
  posterKey: string | null;
  posterUrl: string | null;
  trailerId: string | null;
} | null;

type MovieForm = {
  logline: string;
  directorNote: string;
  synopsis: string;
  posterKey: string;
  posterUrl: string;
  trailerId: string;
};

function fromInfo(info: MovieInfo): MovieForm {
  return {
    logline: info?.logline ?? '',
    directorNote: info?.directorNote ?? '',
    synopsis: info?.synopsis ?? '',
    posterKey: info?.posterKey ?? '',
    posterUrl: info?.posterUrl ?? '',
    trailerId: info?.trailerId ?? '',
  };
}

export function MoviePanel() {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Partial<MovieForm>>({});
  const [problem, setProblem] = useState<string | null>(null);

  const movie = useQuery({
    queryKey: ['content', 'movie'],
    queryFn: () => api.get<{ info: MovieInfo; characters: unknown[] }>('/api/content/movie'),
  });

  const base = useMemo(() => fromInfo(movie.data?.info ?? null), [movie.data]);
  const form: MovieForm = { ...base, ...draft };

  const save = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.put<unknown>('/api/admin/movie', payload),
    onSuccess: () => {
      setDraft({});
      setProblem(null);
      qc.invalidateQueries({ queryKey: ['content', 'movie'] });
    },
  });

  function set<K extends keyof MovieForm>(key: K, value: MovieForm[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
  }

  function submit(e: FormEvent) {
    e.preventDefault();

    const trailer = form.trailerId.trim();
    if (trailer && youtubeId(trailer) === null) {
      setProblem('예고편은 유튜브 주소나 영상 ID로 넣어 주세요.');
      return;
    }

    setProblem(null);
    save.mutate({
      logline: form.logline.trim() || null,
      directorNote: form.directorNote.trim() || null,
      synopsis: form.synopsis.trim() || null,
      posterKey: form.posterKey.trim() || null,
      trailerId: trailer ? youtubeId(trailer) : null,
    });
  }

  const dirty = Object.keys(draft).length > 0;

  return (
    <div className="ad-movie">
      <div className="ad-bar">
        <div>
          <h2 className="ad-h2">영화 소개</h2>
          <p className="ad-lead">영화 페이지 상단에 그대로 노출됩니다. 한 벌만 저장됩니다.</p>
        </div>
      </div>

      {movie.isPending && (
        <div className="ad-loading">
          <span className="spinner" aria-hidden />
          <span>불러오는 중</span>
        </div>
      )}

      {movie.isError && (
        <div className="empty">
          <p>{errorText(movie.error, '영화 정보를 불러오지 못했습니다.')}</p>
          <button type="button" className="btn btn-ghost ad-btn-sm" onClick={() => movie.refetch()}>
            다시 불러오기
          </button>
        </div>
      )}

      {!movie.isPending && !movie.isError && (
        <form className="ad-form" onSubmit={submit} noValidate>
          <div className="ad-form-grid">
            <div className="field ad-cell ad-cell--wide">
              <label htmlFor="mv-logline">로그라인</label>
              <input
                id="mv-logline"
                className="input"
                value={form.logline}
                onChange={(e) => set('logline', e.target.value)}
                placeholder="한 문장으로"
              />
            </div>

            <div className="field ad-cell ad-cell--wide">
              <label htmlFor="mv-synopsis">시놉시스</label>
              <textarea
                id="mv-synopsis"
                className="textarea"
                value={form.synopsis}
                onChange={(e) => set('synopsis', e.target.value)}
              />
            </div>

            <div className="field ad-cell ad-cell--wide">
              <label htmlFor="mv-note">연출 의도</label>
              <textarea
                id="mv-note"
                className="textarea"
                value={form.directorNote}
                onChange={(e) => set('directorNote', e.target.value)}
              />
            </div>

            <div className="ad-cell">
              <ImageInput
                id="mv-poster"
                label="포스터"
                folder="movie"
                value={form.posterKey || null}
                url={form.posterUrl || null}
                onChange={(key, url) => setDraft((d) => ({ ...d, posterKey: key ?? '', posterUrl: url ?? '' }))}
              />
            </div>

            <div className="field ad-cell">
              <label htmlFor="mv-trailer">
                예고편<span className="ad-opt">선택</span>
              </label>
              <input
                id="mv-trailer"
                className="input"
                value={form.trailerId}
                onChange={(e) => set('trailerId', e.target.value)}
                aria-describedby="mv-trailer-hint"
                placeholder="유튜브 주소 또는 영상 ID"
              />
              <p className="ad-hint" id="mv-trailer-hint">
                주소를 붙여넣으면 영상 ID만 저장합니다.
              </p>
            </div>
          </div>

          <div aria-live="assertive">
            {problem && <p className="ad-error">{problem}</p>}
            {save.isError && (
              <p className="ad-error">
                {errorText(save.error, '저장하지 못했습니다. 잠시 뒤 다시 눌러 주세요.')}
              </p>
            )}
          </div>

          <div className="ad-form-actions">
            <button type="submit" className="btn ad-btn-sm" disabled={save.isPending}>
              {save.isPending ? (
                <>
                  <span className="spinner" aria-hidden />
                  저장 중
                </>
              ) : (
                '저장'
              )}
            </button>

            {dirty && (
              <button
                type="button"
                className="btn btn-ghost ad-btn-sm"
                onClick={() => {
                  setDraft({});
                  setProblem(null);
                  save.reset();
                }}
                disabled={save.isPending}
              >
                되돌리기
              </button>
            )}

            <span className="ad-form-state" role="status" aria-live="polite">
              {save.isSuccess && !dirty ? '저장됨' : dirty ? '고친 내용이 아직 저장되지 않았습니다' : ''}
            </span>
          </div>
        </form>
      )}

      <div className="ad-divider" />

      <CrudPanel
        panelId="ch"
        heading="등장인물"
        lead="영화 페이지의 인물 카드입니다. 순서 숫자가 작을수록 앞에 놓입니다."
        path="/api/admin/characters"
        cacheKey="characters"
        addLabel="인물 추가"
        emptyText="아직 등록한 인물이 없습니다."
        removeBody="이 인물 카드를 지웁니다. 되돌릴 수 없습니다."
        titleOf={(r: CrudRow) => String(r.name ?? '이름 없음')}
        metaOf={(r: CrudRow) => `순서 ${String(r.displayOrder ?? 0)}`}
        imageOf={(r: CrudRow) => (typeof r.imageUrl === 'string' ? r.imageUrl : null)}
        fields={[
          { name: 'name', label: '이름', kind: 'text', required: true },
          { name: 'displayOrder', label: '순서', kind: 'number' },
          { name: 'description', label: '소개', kind: 'textarea', wide: true },
          {
            name: 'imageKey',
            label: '인물 사진',
            kind: 'image',
            folder: 'movie',
            urlName: 'imageUrl',
            wide: true,
          },
        ]}
      />
    </div>
  );
}
