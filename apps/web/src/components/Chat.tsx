import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';

type Msg = { role: 'user' | 'assistant'; content: string; risk?: string };

const GREETING: Msg = {
  role: 'assistant',
  content: '여기서는 아무 말이나 해도 괜찮아요. 지금 어떤 상태인지, 편한 만큼만 적어 주세요.',
};

export function Chat() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([GREETING]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: 'smooth' });
  }, [msgs, open]);

  async function send() {
    const value = text.trim();
    if (!value || busy) return;

    const history = msgs.filter((m) => m !== GREETING).map(({ role, content }) => ({ role, content }));
    setMsgs((m) => [...m, { role: 'user', content: value }]);
    setText('');
    setBusy(true);

    try {
      const res = await api.post<{ reply: string; riskLevel: string }>('/api/chat', {
        message: value,
        history,
      });
      setMsgs((m) => [...m, { role: 'assistant', content: res.reply, risk: res.riskLevel }]);
    } catch {
      setMsgs((m) => [
        ...m,
        { role: 'assistant', content: '지금은 연결이 어려워요. 잠시 후 다시 시도해 주세요.' },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="chat">
      {open && (
        <div className="chat-window" role="dialog" aria-label="마음 나누기">
          <div className="chat-head">
            <div>
              <strong>마음 나누기</strong>
              <span>진단하지 않아요. 그냥 들어요.</span>
            </div>
            <button onClick={() => setOpen(false)} aria-label="닫기">
              ✕
            </button>
          </div>

          <div className="chat-body" ref={bodyRef}>
            {msgs.map((m, i) => (
              <div key={i} className={`bubble bubble--${m.role} ${m.risk === 'crisis' ? 'bubble--crisis' : ''}`}>
                {m.content.split('\n').map((line, j) => (
                  <p key={j}>{line || ' '}</p>
                ))}
              </div>
            ))}
            {busy && (
              <div className="bubble bubble--assistant bubble--typing">
                <i /><i /><i />
              </div>
            )}
          </div>

          <form
            className="chat-input"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="지금 마음이 어떤가요"
              maxLength={2000}
              aria-label="메시지"
            />
            <button type="submit" disabled={busy || !text.trim()}>
              보내기
            </button>
          </form>
        </div>
      )}

      <button className={`chat-fab ${open ? 'on' : ''}`} onClick={() => setOpen((v) => !v)} aria-label="마음 나누기 열기">
        {open ? '✕' : '말 걸기'}
      </button>
    </div>
  );
}
