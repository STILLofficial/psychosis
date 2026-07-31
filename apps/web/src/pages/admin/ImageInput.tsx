import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { compressImage, uploadImage } from '../../lib/api';
import { errorText } from '../../lib/format';

type Props = {
  id: string;
  label: string;
  folder: 'archive' | 'crew' | 'movie';
  value: string | null;
  url: string | null;
  onChange: (key: string | null, url: string | null) => void;
};

export function ImageInput({ id, label, folder, value, url, onChange }: Props) {
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const changeRef = useRef(onChange);
  changeRef.current = onChange;

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const upload = useMutation({
    mutationFn: async (file: File) => uploadImage(await compressImage(file), folder),
    onSuccess: (r) => changeRef.current(r.key, r.url),
  });

  function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
    upload.reset();
    upload.mutate(file);
  }

  function clear() {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    upload.reset();
    if (fileRef.current) fileRef.current.value = '';
    onChange(null, null);
  }

  const src = preview ?? url;
  const has = Boolean(src || value);

  return (
    <div className="ad-image">
      <label className="ad-label" htmlFor={id}>
        {label}
      </label>

      <input
        ref={fileRef}
        id={id}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={pick}
      />

      <div className="ad-image-row">
        <div className="ad-image-box">
          {src ? (
            <img src={src} alt={`${label} 미리보기`} />
          ) : (
            <span className="ad-image-blank" aria-hidden>
              없음
            </span>
          )}
        </div>

        <div className="ad-image-side">
          <label className="btn btn-ghost ad-btn-sm" htmlFor={id}>
            {has ? '다른 이미지 고르기' : '이미지 고르기'}
          </label>

          {has && (
            <button type="button" className="ad-link" onClick={clear}>
              이미지 빼기
            </button>
          )}

          <p className="ad-image-state" role="status" aria-live="polite">
            {upload.isPending && (
              <>
                <span className="spinner" aria-hidden />
                올리는 중
              </>
            )}
            {!upload.isPending && value && 'R2에 올라갔습니다'}
          </p>

          {upload.isError && (
            <p className="ad-error">
              {errorText(upload.error, '이미지를 올리지 못했습니다. 다른 파일로 해 보세요.')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
