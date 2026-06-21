
import React, { useState, useEffect } from 'react';
import DailyReflection from './DailyReflection';
import FreeTierBenefits from './FreeTierBenefits';
import ValueComparison from '../pricing/ValueComparison';
import ProactiveUpgradePrompt from '../upgrade/ProactiveUpgradePrompt';
import StreakTracker from '../engagement/StreakTracker';
import EducationalSnippetCard from './EducationalSnippetCard';
import { CheckCircleIcon, ChartIcon, SparkleIcon, LockIcon } from '../icons/Icons';
import { useApp } from '../../contexts/AppContext';
import { useProactiveUpgrade } from '../../contexts/ProactiveUpgradeContext';

const FreeTierDashboard: React.FC = () => {
  const [showSaveConfirmation, setShowSaveConfirmation] = useState(false);
  const { openUpgradeModal, navigate } = useApp();
  const { trigger, dismissTrigger } = useProactiveUpgrade();

  useEffect(() => {
    if (showSaveConfirmation) {
      const timer = setTimeout(() => setShowSaveConfirmation(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [showSaveConfirmation]);

  const handlePromptUpgrade = () => {
    openUpgradeModal();
    if (trigger) {
      dismissTrigger(trigger.id);
    }
  };

  const handlePromptDismiss = () => {
    if (trigger) {
      dismissTrigger(trigger.id);
    }
  };

  return (
    <>
      <div className="min-h-screen bg-serenity pb-24 md:pb-0">
        {/* Decorative stars */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
          <div className="floating-star" style={{ top: '5%', left: '10%', animationDelay: '0s' }} />
          <div className="floating-star" style={{ top: '15%', right: '15%', animationDelay: '1s' }} />
          <div className="floating-star" style={{ top: '45%', left: '5%', animationDelay: '2s' }} />
          <div className="floating-star" style={{ top: '70%', right: '10%', animationDelay: '0.5s' }} />
        </div>

        <main className="max-w-4xl mx-auto px-4 py-8 md:py-12 relative z-10">
          <header className="text-center mb-12">
            <div className="mb-6 animate-float">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full glass-card-strong glow-purple">
                <span className="text-4xl">🌸</span>
              </div>
            </div>
            <h1 className="text-3xl md:text-4xl font-serif mb-2" style={{ color: '#4a3f6b' }}>Welcome to Femiora</h1>
            <p className="mt-2" style={{ color: '#6b5b8a' }}>A space to notice your experience.</p>
          </header>

          {trigger && (
            <div className="mb-8">
              <ProactiveUpgradePrompt
                trigger={trigger}
                onUpgrade={handlePromptUpgrade}
                onDismiss={handlePromptDismiss}
              />
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-8 mb-12">
            <DailyReflection />
            
            <div className="space-y-8">
              <StreakTracker />
              <EducationalSnippetCard />
              
              {/* Weekly Summary Upsell Card */}
              <div className="glass-card relative overflow-hidden p-6">
                  <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.05) 0%, rgba(236, 72, 153, 0.05) 100%)' }}></div>
                  <div className="relative z-10 text-center">
                      <div className="inline-block p-3 rounded-full glass-card-strong mb-4 shadow-glow">
                          <SparkleIcon className="w-8 h-8" style={{ color: '#a855f7' }} />
                      </div>
                      <h3 className="font-serif text-xl mb-2" style={{ color: '#4a3f6b' }}>Unlock Weekly AI Summaries</h3>
                      <p className="text-sm mt-2 mb-4" style={{ color: '#6b5b8a' }}>Get a personalized reflection on your week, helping you see patterns more clearly.</p>
                      <div className="p-3 rounded-lg text-left text-xs blur-sm select-none" style={{ background: 'rgba(255,255,255,0.5)', color: '#9f8bc1' }}>
                          <p className="font-medium" style={{ color: '#6b5b8a' }}>This past week, it looks like...</p>
                          <p>Your energy levels were highest on days when you slept more than 7 hours. Headaches appeared most often on Tuesday and Thursday. A gentle question for you...</p>
                      </div>
                      <button onClick={openUpgradeModal} className="btn-serenity mt-6 flex items-center justify-center gap-2 mx-auto">
                          <LockIcon className="w-4 h-4" />
                          Upgrade to Read
                      </button>
                  </div>
              </div>
            </div>
          </div>

           <div className="text-center mb-12">
              <button 
                onClick={() => navigate('patterns')}
                className="btn-glass inline-flex items-center gap-2 px-6 py-3"
              >
                <ChartIcon className="w-5 h-5" style={{ color: '#7c3aed' }} />
                <span style={{ color: '#7c3aed' }}>View My Patterns</span>
              </button>
            </div>
          
          <div className="mb-12">
            <FreeTierBenefits />
          </div>

          <div>
            <ValueComparison />
          </div>
        </main>
      </div>

      <div className={`fixed bottom-28 md:bottom-10 right-1/2 translate-x-1/2 md:right-10 md:translate-x-0 z-50 transition-all duration-300 ${showSaveConfirmation ? 'opacity-100' : 'opacity-0 -translate-y-4 pointer-events-none'}`}>
        <div className="flex items-center gap-3 rounded-full px-4 py-2 shadow-glow" style={{ background: 'linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)', color: 'white' }}>
          <CheckCircleIcon className="w-5 h-5" />
          <span className="text-sm font-medium">Observation Saved</span>
        </div>
      </div>
    </>
  );
};

export default FreeTierDashboard;
