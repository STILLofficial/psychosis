import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '../../lib/api';
import { errorText, youtubeId } from '../../lib/format';
import { ConfirmDialog } from './ConfirmDialog';
import { ImageInput } from './ImageInput';

export type CrudRow = { id: string } & Record<string, unknown>;

export type CrudField = {
  name: string;
  label: string;
  kind: 'text' | 'textarea' | 'number' | 'date' | 'select' | 'image' | 'youtube';
  required?: boolean;
  options?: { value: string; label: string }[];
  folder?: 'archive' | 'crew' | 'movie';
  urlName?: string;
  placeholder?: string;
  hint?: string;
  wide?: boolean;
};

type Props = {
  panelId: string;
  heading: string;
  lead: string;
  path: string;
  cacheKey: string;
  fields: CrudField[];
  titleOf: (row: CrudRow) => string;
  metaOf: (row: CrudRow) => string;
  imageOf?: (row: CrudRow) => string | null;
  addLabel: string;
  emptyText: string;
  removeBody: string;
};

function blankForm(fields: CrudField[]) {
  const out: Record<string, string> = {};
  for (const f of fields) out[f.name] = f.kind === 'number' ? '0' : '';
  return out;
}

function rowToForm(fields: CrudField[], row: CrudRow) {
  const out: Record<string, string> = {};
  for (const f of fields) {
    const v = row[f.name];
    if (v === null || v === undefined) out[f.name] = '';
    else if (f.kind === 'date') out[f.name] = String(v).slice(0, 10);
    else out[f.name] = String(v);
  }
  return out;
}

function rowToUrls(fields: CrudField[], row: CrudRow) {
  const out: Record<string, string | null> = {};
  for (const f of fields) {
    if (f.kind !== 'image' || !f.urlName) continue;
    const v = row[f.urlName];
    out[f.name] = typeof v === 'string' ? v : null;
  }
  return out;
}

function toPayload(fields: CrudField[], form: Record<string, string>) {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const raw = (form[f.name] ?? '').trim();
    if (f.kind === 'number') out[f.name] = Math.trunc(Number(raw) || 0);
    else if (f.kind === 'youtube') out[f.name] = raw ? youtubeId(raw) : null;
    else if (f.required) out[f.name] = raw;
    else out[f.name] = raw === '' ? null : raw;
  }
  return out;
}

export function CrudPanel({
  panelId,
  heading,
  lead,
  path,
  cacheKey,
  fields,
  titleOf,
  metaOf,
  imageOf,
  addLabel,
  emptyText,
  removeBody,
}: Props) {
  const qc = useQueryClient();
  const [form, setForm] = useState<Record<string, string> | null>(null);
  const [urls, setUrls] = useState<Record<string, string | null>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [target, setTarget] = useState<CrudRow | null>(null);
  const headRef = useRef<HTMLHeadingElement>(null);

  const list = useQuery({
    queryKey: ['admin', cacheKey],
    queryFn: () => api.get<{ items: CrudRow[] }>(path),
  });

  const open = form !== null;

  useEffect(() => {
    if (open) headRef.current?.focus();
  }, [open, editing]);

  function done() {
    qc.invalidateQueries({ queryKey: ['admin', cacheKey] });
    qc.invalidateQueries({ queryKey: ['content'] });
    setForm(null);
    setEditing(null);
    setProblem(null);
  }

  const create = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post<CrudRow>(path, payload),
    onSuccess: done,
  });

  const update = useMutation({
    mutationFn: (v: { id: string; payload: Record<string, unknown> }) =>
      api.put<CrudRow>(`${path}/${v.id}`, v.payload),
    onSuccess: done,
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.del<{ ok: boolean }>(`${path}/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', cacheKey] });
      qc.invalidateQueries({ queryKey: ['content'] });
      setTarget(null);
    },
  });

  function startCreate() {
    create.reset();
    update.reset();
    setProblem(null);
    setEditing(null);
    setUrls({});
    setForm(blankForm(fields));
  }

  function startEdit(row: CrudRow) {
    create.reset();
    update.reset();
    setProblem(null);
    setEditing(row.id);
    setUrls(rowToUrls(fields, row));
    setForm(rowToForm(fields, row));
  }

  function set(name: string, value: string) {
    setForm((f) => (f ? { ...f, [name]: value } : f));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;

    const missing = fields.find((f) => f.required && !(form[f.name] ?? '').trim());
    if (missing) {
      setProblem(`${missing.label} 항목을 채워 주세요.`);
      return;
    }

    const badVideo = fields.find(
      (f) => f.kind === 'youtube' && form[f.name].trim() && youtubeId(form[f.name].trim()) === null,
    );
    if (badVideo) {
      setProblem('유튜브 주소나 영상 ID를 다시 확인해 주세요.');
      return;
    }

    setProblem(null);
    const payload = toPayload(fields, form);
    if (editing) update.mutate({ id: editing, payload });
    else create.mutate(payload);
  }

  const saving = create.isPending || update.isPending;
  const saveError = create.isError ? create.error : update.isError ? update.error : null;
  const items = list.data?.items ?? [];

  return (
    <div className="ad-crud">
      <div className="ad-bar">
        <div>
          <h2 className="ad-h2">{heading}</h2>
          <p className="ad-lead">{lead}</p>
        </div>
        <button type="button" className="btn ad-btn-sm" onClick={startCreate} disabled={open}>
          {addLabel}
        </button>
      </div>

      {open && form && (
        <form className="ad-form" onSubmit={submit} noValidate>
          <h3 className="ad-form-title" ref={headRef} tabIndex={-1}>
            {editing ? '내용 고치기' : '새로 만들기'}
          </h3>

          <div className="ad-form-grid">
            {fields.map((f) => {
              const id = `${panelId}-${f.name}`;
              const value = form[f.name] ?? '';

              if (f.kind === 'image') {
                return (
                  <div className={`ad-cell ${f.wide ? 'ad-cell--wide' : ''}`} key={f.name}>
                    <ImageInput
                      id={id}
                      label={f.label}
                      folder={f.folder ?? 'archive'}
                      value={value || null}
                      url={urls[f.name] ?? null}
                      onChange={(key, url) => {
                        set(f.name, key ?? '');
                        setUrls((u) => ({ ...u, [f.name]: url }));
                      }}
                    />
                  </div>
                );
              }

              return (
                <div className={`field ad-cell ${f.wide ? 'ad-cell--wide' : ''}`} key={f.name}>
                  <label htmlFor={id}>
                    {f.label}
                    {!f.required && <span className="ad-opt">선택</span>}
                  </label>

                  {f.kind === 'textarea' && (
                    <textarea
                      id={id}
                      className="textarea"
                      value={value}
                      placeholder={f.placeholder}
                      aria-describedby={f.hint ? `${id}-hint` : undefined}
                      onChange={(e) => set(f.name, e.target.value)}
                    />
                  )}

                  {f.kind === 'select' && (
                    <select
                      id={id}
                      className="select"
                      value={value}
                      aria-describedby={f.hint ? `${id}-hint` : undefined}
                      onChange={(e) => set(f.name, e.target.value)}
                    >
                      {!f.required && <option value="">고르지 않기</option>}
                      {(f.options ?? []).map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {(f.kind === 'text' || f.kind === 'youtube') && (
                    <input
                      id={id}
                      className="input"
                      value={value}
                      placeholder={f.placeholder}
                      aria-describedby={f.hint ? `${id}-hint` : undefined}
                      onChange={(e) => set(f.name, e.target.value)}
                    />
                  )}

                  {f.kind === 'number' && (
                    <input
                      id={id}
                      type="number"
                      className="input"
                      value={value}
                      inputMode="numeric"
                      aria-describedby={f.hint ? `${id}-hint` : undefined}
                      onChange={(e) => set(f.name, e.target.value)}
                    />
                  )}

                  {f.kind === 'date' && (
                    <input
                      id={id}
                      type="date"
                      className="input"
                      value={value}
                      aria-describedby={f.hint ? `${id}-hint` : undefined}
                      onChange={(e) => set(f.name, e.target.value)}
                    />
                  )}

                  {f.hint && (
                    <p className="ad-hint" id={`${id}-hint`}>
                      {f.hint}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div aria-live="assertive">
            {problem && <p className="ad-error">{problem}</p>}
            {saveError && (
              <p className="ad-error">
                {errorText(saveError, '저장하지 못했습니다. 잠시 뒤 다시 눌러 주세요.')}
              </p>
            )}
          </div>

          <div className="ad-form-actions">
            <button type="submit" className="btn ad-btn-sm" disabled={saving}>
              {saving ? (
                <>
                  <span className="spinner" aria-hidden />
                  저장 중
                </>
              ) : (
                '저장'
              )}
            </button>
            <button
              type="button"
              className="btn btn-ghost ad-btn-sm"
              onClick={() => {
                setForm(null);
                setEditing(null);
                setProblem(null);
              }}
              disabled={saving}
            >
              취소
            </button>
          </div>
        </form>
      )}

      {list.isPending && (
        <div className="ad-loading">
          <span className="spinner" aria-hidden />
          <span>불러오는 중</span>
        </div>
      )}

      {list.isError && (
        <div className="empty">
          <p>{errorText(list.error, '목록을 불러오지 못했습니다.')}</p>
          <button type="button" className="btn btn-ghost ad-btn-sm" onClick={() => list.refetch()}>
            다시 불러오기
          </button>
        </div>
      )}

      {!list.isPending && !list.isError && items.length === 0 && (
        <div className="empty">
          <p>{emptyText}</p>
        </div>
      )}

      {items.length > 0 && (
        <ul className="ad-list">
          {items.map((row) => {
            const thumb = imageOf?.(row) ?? null;
            return (
              <li className="ad-item" key={row.id}>
                {imageOf && (
                  <div className="ad-item-thumb">
                    {thumb ? <img src={thumb} alt="" loading="lazy" /> : <span aria-hidden>없음</span>}
                  </div>
                )}

                <div className="ad-item-body">
                  <p className="ad-item-title">{titleOf(row)}</p>
                  <p className="ad-item-meta">{metaOf(row)}</p>
                </div>

                <div className="ad-item-actions">
                  <button
                    type="button"
                    className="ad-mini"
                    onClick={() => startEdit(row)}
                    disabled={saving}
                  >
                    고치기
                  </button>
                  <button
                    type="button"
                    className="ad-mini ad-mini--danger"
                    onClick={() => {
                      remove.reset();
                      setTarget(row);
                    }}
                  >
                    지우기
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {target && (
        <ConfirmDialog
          title={`${titleOf(target)} 지우기`}
          body={removeBody}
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
