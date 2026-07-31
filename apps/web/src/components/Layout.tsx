import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useMenu } from '../store/menu';
import { BgmPlayer } from './BgmPlayer';
import { Chat } from './Chat';
import { PillNav } from './PillNav';
import { RoomStage } from '../three/RoomStage';

export function Layout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { open, toggle, close } = useMenu();
  const [scrolled, setScrolled] = useState(false);

  const isAdmin = pathname.startsWith('/admin');
  const isHome = pathname === '/';

  useEffect(() => close(), [pathname, close]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isHome) window.scrollTo(0, 0);
  }, [pathname, isHome]);

  const pick = (to: string) => {
    close();
    navigate(to);
  };

  return (
    <>
      <a className="skip-link" href="#main">
        본문 바로가기
      </a>
      <div className="grain" aria-hidden />

      {!isAdmin && <RoomStage menuOpen={open} onOpenMenu={() => !open && toggle()} onPick={pick} />}
      {!isAdmin && <div className={`scrim ${open ? 'scrim--on' : ''}`} aria-hidden />}

      <header className={`brandbar ${scrolled && !isHome ? 'brandbar--solid' : ''} ${open ? 'brandbar--hidden' : ''}`}>
        <Link to="/" className="brand">
          <span className="brand-en">WE ARE PSYCHOPATHS</span>
          <span className="brand-ko">우리의 정신병 일지</span>
        </Link>
      </header>

      <main id="main" className={isHome ? 'main--home' : ''}>
        <Outlet />
      </main>

      {!isHome && (
        <footer className="footer">
          <div className="shell footer-in">
            <div>
              <p className="footer-line">2025 부산영상위원회 장편 다큐멘터리 기획개발 지원작</p>
              <p className="footer-mail">
                <a href="mailto:we.are.psychopath2025@gmail.com">we.are.psychopath2025@gmail.com</a>
              </p>
            </div>
            <div className="footer-social">
              <a href="https://instagram.com/wearepsychopaths" target="_blank" rel="noreferrer">
                Instagram
              </a>
              <a
                href="https://www.youtube.com/@%EC%9E%84%EC%AD%88%EC%AD%88%EA%B3%B5%EC%AD%88"
                target="_blank"
                rel="noreferrer"
              >
                YouTube
              </a>
              <a href="https://blog.naver.com/jueun_3299" target="_blank" rel="noreferrer">
                Blog
              </a>
            </div>
            <p className="footer-note">
              아직 끝나지 않은 이야기라, 이 페이지도 계속 고쳐 씁니다.
              <Link to="/admin" className="footer-admin" aria-label="관리자" />
            </p>
          </div>
        </footer>
      )}

      {!isAdmin && <PillNav open={open} onToggle={toggle} onPick={pick} />}
      {!isAdmin && !open && <BgmPlayer />}
      {!isAdmin && !open && <Chat />}
    </>
  );
}
