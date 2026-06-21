import React, { useEffect, useState } from 'react';
import { useUser } from '../../contexts/UserContext';

const STORAGE_KEY = 'femiora_ora_cycle_nudge_dismissed';

const OraDelayedNudge: React.FC = () => {
  const { user, cycles } = useUser();
  const [visible, setVisible] = useState(false);
  const [animIn, setAnimIn] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'dismissed') return;
    if (stored) {
      const retryAfter = parseInt(stored, 10);
      if (Date.now() < retryAfter) return;
    }
    if (cycles.length > 0) return;

    const createdAt = new Date(user.createdAt);
    const daysSince = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24);

    if (daysSince >= 7 && daysSince <= 14) {
      setVisible(true);
      requestAnimationFrame(() => requestAnimationFrame(() => setAnimIn(true)));
    }
  }, [user.createdAt, cycles]);

  const close = (retryAfterMs?: number) => {
    setAnimIn(false);
    if (retryAfterMs !== undefined) {
      localStorage.setItem(STORAGE_KEY, String(Date.now() + retryAfterMs));
    } else {
      localStorage.setItem(STORAGE_KEY, 'dismissed');
    }
    setTimeout(() => setVisible(false), 300);
  };

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-opacity duration-300 ${animIn ? 'opacity-100' : 'opacity-0'}`}
    >
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => close()} />
      <div
        className={`relative bg-white rounded-3xl max-w-sm w-full shadow-2xl px-8 py-10 text-center transition-all duration-300 ${animIn ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}`}
      >
        <p className="text-xl font-serif mb-3 leading-relaxed" style={{ color: '#4a3f6b' }}>
          I'm starting to notice a rhythm.
        </p>
        <p className="text-sm leading-relaxed mb-8" style={{ color: '#6b5b8a' }}>
          If you ever want, you can add dates or cycles later.
          <br />
          You don't have to.
        </p>
        <div className="space-y-3">
          <button
            onClick={() => close(3 * 24 * 60 * 60 * 1000)}
            className="w-full py-2 text-sm transition-colors"
            style={{ color: '#9f8bc1' }}
          >
            Maybe later
          </button>
          <button
            onClick={() => close()}
            className="w-full py-2 text-sm transition-colors"
            style={{ color: '#c4b5d4' }}
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
};

export default OraDelayedNudge;
