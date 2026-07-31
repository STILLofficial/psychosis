import { useEffect, useId, useRef } from 'react';

type Props = {
  title: string;
  body: string;
  confirmLabel: string;
  pending?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDialog({
  title,
  body,
  confirmLabel,
  pending = false,
  error = null,
  onConfirm,
  onClose,
}: Props) {
  const uid = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const restore = document.activeElement as HTMLElement | null;
    confirmRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !cardRef.current) return;

      const nodes = Array.from(
        cardRef.current.querySelectorAll<HTMLElement>('button:not([disabled])'),
      );
      if (nodes.length === 0) return;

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

    const overflow = document.body.style.overflow;
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      restore?.focus();
    };
  }, []);

  return (
    <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="modal-card ad-confirm"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-t`}
        aria-describedby={`${uid}-b`}
        ref={cardRef}
      >
        <button type="button" className="modal-x" onClick={onClose} aria-label="닫기">
          ✕
        </button>

        <span className="kicker">확인</span>
        <h2 id={`${uid}-t`}>{title}</h2>
        <p className="modal-lead" id={`${uid}-b`}>
          {body}
        </p>

        <div aria-live="assertive">{error && <p className="ad-error">{error}</p>}</div>

        <div className="ad-confirm-actions">
          <button
            type="button"
            className="btn ad-btn-danger"
            onClick={onConfirm}
            disabled={pending}
            ref={confirmRef}
          >
            {pending ? (
              <>
                <span className="spinner" aria-hidden />
                처리 중
              </>
            ) : (
              confirmLabel
            )}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={pending}>
            취소
          </button>
        </div>
      </div>
    </div>
  );
}
