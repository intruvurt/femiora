import React, { useState, useEffect, useRef } from 'react';
import { useUser } from '../../contexts/UserContext';

// Silent analytics helper — fires and forgets, never blocks UI
const track = (event: string, payload?: Record<string, unknown>) => {
  try {
    // Replace with your real analytics client (e.g. analytics.track(event, payload))
    console.debug('[analytics]', event, payload ?? '');
  } catch {
    // never throw
  }
};

const SCREENS = [
  'arrival',
  'reframe',
  'agency',
  'ora',
  'firstEntry',
  'exit',
] as const;

type Screen = (typeof SCREENS)[number];

const WelcomeFlow: React.FC = () => {
  const { completeOnboarding, updateUser, saveLog } = useUser();

  const [screen, setScreen] = useState<Screen>('arrival');
  const [mode, setMode] = useState<'write' | 'observe' | null>(null);
  const [entryText, setEntryText] = useState('');
  const [animState, setAnimState] = useState<'in' | 'visible' | 'out'>('in');
  const [exitCTAVisible, setExitCTAVisible] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Fade-in on screen mount
  useEffect(() => {
    setAnimState('in');
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => setAnimState('visible'));
    });
    return () => cancelAnimationFrame(raf);
  }, [screen]);

  // Delayed CTA on exit screen
  useEffect(() => {
    if (screen === 'exit') {
      setExitCTAVisible(false);
      const t = setTimeout(() => setExitCTAVisible(true), 500);
      return () => clearTimeout(t);
    }
  }, [screen]);

  // Fire view events silently
  useEffect(() => {
    const events: Record<Screen, string> = {
      arrival: 'onboarding_view_arrival',
      reframe: 'onboarding_view_reframe',
      agency: 'onboarding_view_agency',
      ora: 'onboarding_introduce_ora',
      firstEntry: 'onboarding_view_first_entry',
      exit: 'onboarding_view_exit',
    };
    track(events[screen]);
  }, [screen]);

  const advance = (next: Screen) => {
    setAnimState('out');
    setTimeout(() => setScreen(next), 350);
  };

  const handleAgencyChoice = (choice: 'write' | 'observe') => {
    setMode(choice);
    track('onboarding_preference_selected', { mode: choice });
    advance('ora');
  };

  const handleFirstEntry = async () => {
    const trimmed = entryText.trim();
    if (trimmed) {
      track('first_entry_created', {
        length_bucket:
          trimmed.length < 80 ? 'short' : trimmed.length < 300 ? 'medium' : 'long',
      });
      try {
        await saveLog({ note: trimmed });
      } catch {
        // non-blocking — entry loss here is acceptable; don't surface errors to user
      }
    } else {
      track('first_entry_skipped');
    }
    advance('exit');
  };

  const handleComplete = async () => {
    track('onboarding_complete');
    if (mode) {
      await updateUser({ settings: { onboardingIntent: mode } }).catch(() => {});
    }
    completeOnboarding();
  };

  const animClass =
    animState === 'in'
      ? 'opacity-0 translate-y-6'
      : animState === 'out'
      ? 'opacity-0 -translate-y-6'
      : 'opacity-100 translate-y-0';

  return (
    <div className="min-h-screen bg-serenity flex flex-col items-center justify-center px-6">
      <div
        className={`w-full max-w-md text-center transition-all duration-350 ease-in-out ${animClass}`}
        key={screen}
      >
        {screen === 'arrival' && (
          <>
            <p className="text-2xl md:text-3xl font-serif leading-relaxed mb-12" style={{ color: '#4a3f6b' }}>
              You don't have to track anything perfectly here.
            </p>
            <button onClick={() => advance('reframe')} className="btn-serenity w-full py-4 px-6 text-base">
              Continue
            </button>
          </>
        )}

        {screen === 'reframe' && (
          <>
            <p className="text-2xl md:text-3xl font-serif leading-loose mb-12" style={{ color: '#4a3f6b' }}>
              Femiora notices patterns over time.
              <br />
              <span className="text-xl" style={{ color: '#6b5b8a' }}>Even when you forget.</span>
              <br />
              <span className="text-xl" style={{ color: '#6b5b8a' }}>Even when you're not sure.</span>
            </p>
            <button onClick={() => advance('agency')} className="btn-serenity w-full py-4 px-6 text-base">
              Continue
            </button>
          </>
        )}

        {screen === 'agency' && (
          <>
            <p className="text-2xl md:text-3xl font-serif mb-10" style={{ color: '#4a3f6b' }}>
              How do you want to be here today?
            </p>
            <div className="flex flex-col gap-4">
              <button
                onClick={() => handleAgencyChoice('write')}
                className="glass-card border-2 border-transparent hover:border-purple-300 text-left px-6 py-5 rounded-2xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-purple-400"
              >
                <span className="text-base" style={{ color: '#4a3f6b' }}>
                  I want to write when something comes up.
                </span>
              </button>
              <button
                onClick={() => handleAgencyChoice('observe')}
                className="glass-card border-2 border-transparent hover:border-purple-300 text-left px-6 py-5 rounded-2xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-purple-400"
              >
                <span className="text-base" style={{ color: '#4a3f6b' }}>
                  I just want to observe quietly for now.
                </span>
              </button>
            </div>
          </>
        )}

        {screen === 'ora' && (
          <>
            <p className="text-3xl md:text-4xl font-serif mb-3" style={{ color: '#4a3f6b' }}>
              This is Ora.
            </p>
            <p className="text-base leading-relaxed mb-12" style={{ color: '#6b5b8a' }}>
              She doesn't correct you.
              <br />
              She notices what returns.
            </p>
            <button onClick={() => advance('firstEntry')} className="btn-serenity w-full py-4 px-6 text-base">
              Continue
            </button>
          </>
        )}

        {screen === 'firstEntry' && (
          <>
            <p className="text-xl md:text-2xl font-serif mb-6" style={{ color: '#4a3f6b' }}>
              Anything you want to leave here today.
            </p>
            <textarea
              ref={textareaRef}
              value={entryText}
              onChange={(e) => setEntryText(e.target.value)}
              rows={5}
              className="w-full glass-card rounded-2xl px-5 py-4 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-purple-300 mb-6"
              style={{ color: '#4a3f6b', background: 'rgba(255,255,255,0.35)' }}
            />
            <button
              onClick={handleFirstEntry}
              className="btn-serenity w-full py-4 px-6 text-base"
            >
              {entryText.trim() ? 'Leave it here' : 'Continue'}
            </button>
          </>
        )}

        {screen === 'exit' && (
          <>
            <p className="text-2xl md:text-3xl font-serif mb-12" style={{ color: '#4a3f6b' }}>
              There's nothing to keep up with.
            </p>
            <div
              className={`transition-all duration-400 ease-in-out ${
                exitCTAVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
              }`}
            >
              <button onClick={handleComplete} className="btn-serenity w-full py-4 px-6 text-base">
                Enter Femiora
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default WelcomeFlow;
