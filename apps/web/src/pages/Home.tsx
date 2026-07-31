import { useState } from 'react';
import { Link } from 'react-router-dom';
import { DonationModal } from '../components/DonationModal';
import { useMenu } from '../store/menu';
import '../styles/pages/home.css';

const WHISPERS = [
  '아무도 묻지 않았다',
  '오늘은 약을 반만 먹었다',
  '새벽 네시에 또 깼다',
  '괜찮냐고 물어봐 주면 좋겠는데',
  '설명하려다 그만뒀다',
  '엄마는 아무 말도 하지 않았다',
  '병원 가는 길이 제일 길다',
  '말할 사람이 없어서 적는다',
];

export function Home() {
  const [donation, setDonation] = useState(false);
  const menuOpen = useMenu((s) => s.open);

  return (
    <div className={`home ${menuOpen ? 'home--menu' : ''}`}>
      <div className="home-whispers" aria-hidden>
        {WHISPERS.map((w, i) => (
          <span
            key={w}
            className={i % 2 ? 'whisper--alt' : ''}
            style={
              { '--x': `${4 + ((i * 31) % 84)}%`, '--d': `${((i * 3.7) % 34).toFixed(1)}s` } as React.CSSProperties
            }
          >
            {w}
          </span>
        ))}
      </div>

      <p className="home-tap" aria-hidden>
        <i />
        쭈은을 누르면 문이 열려요
      </p>

      <div className="home-scroll">
        <section className="slab slab--open">
          <p className="kicker">Documentary · 촬영 중</p>
          <h1 className="slab-title">
            <span>불을 켜 두면</span>
            <span className="slab-accent">덜 무서웠다</span>
          </h1>
          <p className="slab-sub">
            어둠 속에 오래 묻어둔 이야기를 꺼내는 일.
            <br />
            기록하고, 마주하고, 그래도 걸어 나가는 중입니다.
          </p>
          <div className="slab-actions">
            <Link to="/your-diary/write" className="btn">
              기록 남기기
            </Link>
            <button className="btn btn-ghost" onClick={() => setDonation(true)}>
              프로젝트 후원
            </button>
          </div>
        </section>

        <section className="slab slab--far">
          <p>여기는 아무도 묻지 않는 방입니다.</p>
        </section>

        <section className="slab slab--near">
          <p>
            병명은 진단서 한 줄이지만,
            <br />그 한 줄이 되기까지의 시간은
            <br />
            어디에도 적혀 있지 않다.
          </p>
          <cite>감독 임주은</cite>
        </section>

        <section className="slab slab--invite">
          <span className="kicker">Interview</span>
          <h2>당신의 이야기도 영화가 될 수 있습니다</h2>
          <p>
            정신질환을 겪고 있거나, 겪었거나, 곁에서 지켜본 분을 찾고 있습니다.
            <br />
            얼굴을 드러내지 않아도 괜찮고, 중간에 그만두셔도 괜찮습니다.
          </p>
          <a className="btn" href="mailto:we.are.psychopath2025@gmail.com">
            인터뷰 문의하기
          </a>
        </section>

        <section className="slab slab--foot">
          <p className="home-foot-line">2025 부산영상위원회 장편 다큐멘터리 기획개발 지원작</p>
          <div className="home-foot-links">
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
            <a href="mailto:we.are.psychopath2025@gmail.com">Mail</a>
          </div>
          <p className="home-foot-note">아직 끝나지 않은 이야기라, 이 페이지도 계속 고쳐 씁니다.</p>
        </section>
      </div>

      {donation && <DonationModal onClose={() => setDonation(false)} />}
    </div>
  );
}
