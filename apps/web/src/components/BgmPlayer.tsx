import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { TRACKS, trackSrc, useAudio } from '../store/audio';

const FADE_MS = 900;

export function BgmPlayer() {
  const { pathname } = useLocation();
  const { enabled, trackId, volume, toggle, setTrack, setVolume, syncRoute } = useAudio();
  const audioRef = useRef<HTMLAudioElement>(null);
  const fadeRef = useRef<number>(0);
  const [open, setOpen] = useState(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => syncRoute(pathname), [pathname, syncRoute]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    cancelAnimationFrame(fadeRef.current);

    if (!enabled) {
      const from = el.volume;
      const start = performance.now();
      const step = () => {
        const t = Math.min(1, (performance.now() - start) / FADE_MS);
        el.volume = from * (1 - t);
        if (t < 1) fadeRef.current = requestAnimationFrame(step);
        else el.pause();
      };
      fadeRef.current = requestAnimationFrame(step);
      return;
    }

    el.volume = 0;
    el.play()
      .then(() => {
        setBlocked(false);
        const start = performance.now();
        const step = () => {
          const t = Math.min(1, (performance.now() - start) / FADE_MS);
          el.volume = volume * t;
          if (t < 1) fadeRef.current = requestAnimationFrame(step);
        };
        fadeRef.current = requestAnimationFrame(step);
      })
      .catch(() => setBlocked(true));

    return () => cancelAnimationFrame(fadeRef.current);
  }, [enabled, trackId, volume]);

  useEffect(() => {
    const el = audioRef.current;
    if (el && enabled) el.volume = volume;
  }, [volume, enabled]);

  const current = TRACKS.find((t) => t.id === trackId) ?? TRACKS[0]!;

  return (
    <div className={`bgm ${open ? 'bgm--open' : ''}`}>
      <audio ref={audioRef} loop preload="none" key={trackId}>
        <source src={trackSrc(trackId, 'opus')} type="audio/ogg; codecs=opus" />
        <source src={trackSrc(trackId, 'm4a')} type="audio/mp4" />
      </audio>

      <div className="bgm-panel" hidden={!open}>
        <div className="bgm-panel-head">
          <span className="kicker">Original Score</span>
          <button className="bgm-x" onClick={() => setOpen(false)} aria-label="닫기">
            ✕
          </button>
        </div>
        <ul className="bgm-list">
          {TRACKS.map((t) => (
            <li key={t.id}>
              <button
                className={t.id === trackId ? 'on' : ''}
                onClick={() => {
                  setTrack(t.id, true);
                  if (!enabled) toggle();
                }}
              >
                <span className="bgm-title">{t.title}</span>
                <span className="bgm-mood">{t.mood}</span>
              </button>
            </li>
          ))}
        </ul>
        <label className="bgm-vol">
          <span className="sr-only">음량</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
          />
        </label>
        {blocked && <p className="bgm-hint">브라우저가 자동 재생을 막았어요. 아무 곳이나 한 번 눌러 주세요.</p>}
      </div>

      <div className="bgm-bar">
        <button
          className={`bgm-toggle ${enabled ? 'playing' : ''}`}
          onClick={toggle}
          aria-label={enabled ? '음악 끄기' : '음악 켜기'}
          title={enabled ? '음악 끄기' : '음악 켜기'}
        >
          <span className="bgm-eq" aria-hidden>
            <i />
            <i />
            <i />
            <i />
          </span>
        </button>
        <button className="bgm-name" onClick={() => setOpen((v) => !v)}>
          {current.title}
        </button>
      </div>
    </div>
  );
}
