import React from 'react';
import { useApp } from '../../contexts/AppContext';

const FirstRunHome: React.FC = () => {
  const { openLogModal, navigate } = useApp();

  return (
    <div className="min-h-screen bg-serenity flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm space-y-4">
        <button
          onClick={openLogModal}
          className="w-full text-left px-6 py-5 glass-card border-2 border-transparent hover:border-purple-300 rounded-2xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-purple-400"
        >
          <span className="text-base font-serif" style={{ color: '#4a3f6b' }}>Write</span>
        </button>

        <button
          onClick={() => navigate('sitWithIt')}
          className="w-full text-left px-6 py-5 glass-card border-2 border-transparent hover:border-purple-300 rounded-2xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-purple-400"
        >
          <span className="text-base font-serif" style={{ color: '#4a3f6b' }}>Sit with what's here</span>
        </button>

        <div className="w-full px-6 py-5 glass-card rounded-2xl border-2 border-transparent opacity-60">
          <span className="text-base font-serif block mb-1" style={{ color: '#4a3f6b' }}>Patterns</span>
          <span className="text-sm" style={{ color: '#9f8bc1' }}>Patterns appear after time. There's no rush.</span>
        </div>
      </div>
    </div>
  );
};

export default FirstRunHome;
