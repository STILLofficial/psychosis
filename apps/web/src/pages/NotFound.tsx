import { Link } from 'react-router-dom';
import '../styles/pages/not-found.css';

export function NotFound() {
  return (
    <section className="nf">
      <div className="nf-glow" aria-hidden />

      <div className="shell nf-in">
        <span className="kicker">404</span>
        <h1 className="nf-title">
          여기엔
          <br />
          <em>아무것도 없습니다</em>
        </h1>
        <p className="nf-lead">
          주소가 바뀌었거나, 처음부터 없던 페이지입니다.
          <br />
          길을 잘못 든 게 당신 탓은 아닙니다. 돌아갈 곳은 아래에 있습니다.
        </p>

        <div className="nf-actions">
          <Link to="/" className="btn">
            처음으로
          </Link>
          <Link to="/your-diary" className="btn btn-ghost">
            당신의 정신병 일지
          </Link>
        </div>

        <p className="nf-note">아직 끝나지 않은 이야기라, 이 사이트도 계속 고쳐 쓰는 중입니다.</p>
      </div>
    </section>
  );
}
