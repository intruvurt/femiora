import React, { useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import { useUser } from '../../contexts/UserContext';

const SitWithItView: React.FC = () => {
  const { navigate, openLogModal } = useApp();
  const { saveLog } = useUser();
  const [text, setText] = useState('');
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    if (!text.trim()) return;
    await saveLog({ note: text.trim() }).catch(() => {});
    setSaved(true);
    setTimeout(() => navigate('home'), 1200);
  };

  return (
    <div className="min-h-screen bg-serenity flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-md">
        <p className="text-xl font-serif mb-2 text-center" style={{ color: '#4a3f6b' }}>
          There's nothing you need to do right now.
        </p>
        <p className="text-sm text-center mb-10" style={{ color: '#9f8bc1' }}>
          Stay here as long as you'd like.
        </p>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder="If something comes up, you can leave it here."
          className="w-full glass-card rounded-2xl px-5 py-4 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-purple-200 mb-6"
          style={{ color: '#4a3f6b', background: 'rgba(255,255,255,0.3)' }}
        />

        <div className="flex flex-col gap-3">
          {text.trim() && !saved && (
            <button onClick={handleSave} className="btn-serenity w-full py-4 text-base">
              Leave it here
            </button>
          )}
          {saved && (
            <p className="text-center text-sm" style={{ color: '#9f8bc1' }}>
              Left here.
            </p>
          )}
          <button
            onClick={() => navigate('home')}
            className="w-full py-3 text-sm transition-colors"
            style={{ color: '#9f8bc1' }}
          >
            Go back
          </button>
        </div>
      </div>
    </div>
  );
};

export default SitWithItView;
