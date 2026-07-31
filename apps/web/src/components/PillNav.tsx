import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { hasAdminHint } from '../lib/adminHint';
import { useMenu } from '../store/menu';
import { useTheme } from '../store/theme';

type Props = {
  open: boolean;
  onToggle: () => void;
  onPick: (to: string) => void;
};

export const MENU = [
  { to: '/movie', label: '영화' },
  { to: '/my-diary', label: '나의 일지' },
  { to: '/your-diary', label: '당신의 일지' },
  { to: '/recovery', label: '회복' },
  { to: '/archive', label: '아카이빙' },
  { to: '/crew', label: '제작진' },
];

export function PillNav({ open, onToggle, onPick }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  const { theme, toggle: toggleTheme } = useTheme();
  const door = useMenu((s) => s.door);
  const atHome = pathname === '/';
  const [admin, setAdmin] = useState(hasAdminHint);

  useEffect(() => {
    const sync = () => setAdmin(hasAdminHint());
    window.addEventListener('psychosis:admin', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('psychosis:admin', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onToggle();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onToggle]);

  return (
    <nav className={`pnav ${open ? 'pnav--open' : ''}`} ref={ref} aria-label="주요 메뉴">
      <div className="pnav-shell">
        <button
          className="pnav-cap"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls="pnav-items"
          aria-label={open ? '메뉴 닫기' : '메뉴 열기'}
        >
          <span className="pnav-cap-glint" aria-hidden />
          <span className="pnav-cap-lines" aria-hidden>
            <i />
            <i />
          </span>
        </button>

        <div className="pnav-items" id="pnav-items">
          {MENU.map((m, i) => (
            <button
              key={m.to}
              tabIndex={open ? 0 : -1}
              className={(atHome ? door === i : pathname.startsWith(m.to)) ? 'on' : ''}
              style={{ transitionDelay: `${open ? 100 + i * 44 : 0}ms` }}
              onClick={() => onPick(m.to)}
            >
              {m.label}
            </button>
          ))}
          {admin && (
            <button
              className="pnav-admin"
              tabIndex={open ? 0 : -1}
              style={{ transitionDelay: `${open ? 100 + MENU.length * 44 : 0}ms` }}
              onClick={() => onPick('/admin/dashboard')}
            >
              관리
            </button>
          )}
          <button
            className="pnav-theme"
            tabIndex={open ? 0 : -1}
            style={{ transitionDelay: `${open ? 100 + (MENU.length + 1) * 44 : 0}ms` }}
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? '밝은 화면으로' : '어두운 화면으로'}
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>
        </div>

        <span className="pnav-label" aria-hidden>
          {atHome && door >= 0 ? MENU[door]!.label : '메뉴'}
        </span>
      </div>
    </nav>
  );
}
