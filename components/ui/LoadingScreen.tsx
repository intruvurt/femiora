
import React from 'react';
import { FeatherIcon } from '../icons/Icons';

const LoadingScreen: React.FC = () => {
  return (
    <div className="min-h-screen bg-serenity flex flex-col items-center justify-center relative overflow-hidden">
      {/* Decorative stars */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="floating-star" style={{ top: '15%', left: '20%', animationDelay: '0s' }} />
        <div className="floating-star" style={{ top: '25%', right: '25%', animationDelay: '1s' }} />
        <div className="floating-star" style={{ top: '60%', left: '15%', animationDelay: '2s' }} />
        <div className="floating-star" style={{ top: '75%', right: '20%', animationDelay: '0.5s' }} />
      </div>
      
      <div className="text-center animate-float relative z-10">
        <div className="relative w-24 h-24 mx-auto mb-6">
            <div className="absolute inset-0 rounded-full animate-pulse-soft" style={{ background: 'rgba(168, 85, 247, 0.15)' }}></div>
            <div className="glass-card-strong w-24 h-24 rounded-full flex items-center justify-center shadow-glow">
              <span className="text-5xl">🌸</span>
            </div>
        </div>
        <p className="text-lg font-serif" style={{ color: '#6b5b8a' }}>
          Preparing your calm space...
        </p>
      </div>
    </div>
  );
};

export default LoadingScreen;
