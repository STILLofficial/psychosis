import { useEffect, useState } from 'react';

const ACCOUNT = '3333-3300-3088-35';
const KAKAOPAY = 'https://qr.kakaopay.com/FDQhLwieX';

export function DonationModal({ onClose }: { onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  async function copy() {
    await navigator.clipboard.writeText(ACCOUNT.replace(/-/g, ''));
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  }

  return (
    <div className="modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-card" role="dialog" aria-modal="true" aria-label="후원하기">
        <button className="modal-x" onClick={onClose} aria-label="닫기">
          ✕
        </button>

        <span className="kicker">Support</span>
        <h2>이 기록을 계속 이어 가는 데 보태기</h2>
        <p className="modal-lead">
          촬영, 편집, 그리고 이 사이트를 굴리는 데 쓰입니다.
          <br />
          금액과 상관없이, 보내주신 마음은 엔딩 크레딧에 남습니다.
        </p>

        <div className="donate-list">
          <a className="donate" href={KAKAOPAY} target="_blank" rel="noreferrer">
            <span className="donate-icon" aria-hidden>
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 3c-5.5 0-10 3.58-10 8 0 2.82 1.86 5.29 4.65 6.71-.2.72-.77 2.6-.88 3-.14.49.18.48.38.35.16-.1 2.53-1.73 3.55-2.4.75.1 1.52.16 2.3.16 5.5 0 10-3.58 10-8s-4.5-8-10-8z" />
              </svg>
            </span>
            <span className="donate-body">
              <strong>카카오페이</strong>
              <small>QR로 바로 송금</small>
            </span>
            <span aria-hidden>→</span>
          </a>

          <button className="donate" onClick={copy}>
            <span className="donate-icon" aria-hidden>
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M4 10v7h3v-7H4zm6 0v7h3v-7h-3zM2 22h19v-3H2v3zm14-12v7h3v-7h-3zm-4.5-9L2 6v2h19V6l-9.5-5z" />
              </svg>
            </span>
            <span className="donate-body">
              <strong>카카오뱅크 {ACCOUNT}</strong>
              <small>예금주 임주은 · 눌러서 복사</small>
            </span>
            <span className={`donate-copied ${copied ? 'on' : ''}`}>{copied ? '복사됨' : '복사'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
