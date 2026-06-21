
import React, { useState } from 'react';
import { SparkleIcon, CheckCircleIcon, StarIcon, CheckIcon, CloseIcon } from '../icons/Icons';

type Tier = 'core' | 'premium';

interface UpgradeModalProps {
  onClose: () => void;
  onUpgrade: (tier: Tier) => void;
}

const UpgradeModal: React.FC<UpgradeModalProps> = ({ onClose, onUpgrade }) => {
  const [selectedTier, setSelectedTier] = useState<Tier>('core');

  const coreFeatures = [
    "See your full history & long-term patterns",
    "Receive weekly AI summaries for reflection",
    "Discover potential energy & sensation correlations",
    "Secure cloud sync across all devices",
    "Data export in multiple formats",
    "Priority feature requests",
    "Ad-free forever"
  ];
  
  const premiumFeatures = [
    "Everything in Core, plus:",
    "Generate shareable summaries for reflections",
    "Share your journey with a trusted partner",
    "Ask questions with Advanced AI Trend Analysis",
    "Personalize your journaling with custom prompts",
    "Priority support & guidance",
    "Early access to new features"
  ];

  return (
    <div className="fixed inset-0 flex items-center justify-center p-4 z-50 animate-feather-fall" style={{ background: 'rgba(74, 63, 107, 0.4)', backdropFilter: 'blur(8px)' }}>
      <div className="glass-card-strong max-w-2xl w-full overflow-hidden relative max-h-[90vh] flex flex-col">
        <button onClick={onClose} className="absolute top-4 right-4 z-10 transition-colors" style={{ color: '#9f8bc1' }} onMouseEnter={e => e.currentTarget.style.color = '#7c3aed'} onMouseLeave={e => e.currentTarget.style.color = '#9f8bc1'}>
          <CloseIcon className="w-6 h-6" />
        </button>
        {/* Hero header */}
        <div className="p-6 text-center shrink-0" style={{ background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.1) 0%, rgba(236, 72, 153, 0.1) 100%)' }}>
          <div className="inline-block p-3 rounded-full glass-card-strong shadow-glow mb-4">
            <SparkleIcon className="w-8 h-8" style={{ color: '#a855f7' }} />
          </div>
          <h2 className="text-3xl font-serif" style={{ color: '#4a3f6b' }}>See the whole picture</h2>
          <p className="mt-2" style={{ color: '#6b5b8a' }}>Unlock deeper insights into your experience</p>
        </div>
        
        <div className="p-6 md:p-8 overflow-y-auto">
          {/* Tier toggle */}
          <div className="flex rounded-full p-1 mb-8 max-w-sm mx-auto" style={{ background: 'rgba(168, 85, 247, 0.1)' }}>
            <button
              onClick={() => setSelectedTier('core')}
              className={`flex-1 py-3 rounded-full text-center transition-all ${selectedTier === 'core' ? 'shadow-md' : ''}`}
              style={{ 
                background: selectedTier === 'core' ? 'white' : 'transparent',
                color: selectedTier === 'core' ? '#4a3f6b' : '#6b5b8a'
              }}
            >
              <div className="font-medium">Core</div>
              <div className="text-sm">$11/month</div>
            </button>
            <button
              onClick={() => setSelectedTier('premium')}
              className={`flex-1 py-3 rounded-full text-center transition-all ${selectedTier === 'premium' ? 'shadow-md' : ''}`}
              style={{ 
                background: selectedTier === 'premium' ? 'white' : 'transparent',
                color: selectedTier === 'premium' ? '#4a3f6b' : '#6b5b8a'
              }}
            >
              <div className="font-medium">Premium</div>
              <div className="text-sm">$22/month</div>
            </button>
          </div>
          
          {/* Features comparison */}
          <div className="grid md:grid-cols-2 gap-8 mb-8">
            <div>
              <h3 className="text-lg font-medium mb-4 flex items-center" style={{ color: '#4a3f6b' }}>
                <CheckCircleIcon className="w-6 h-6 mr-2" style={{ color: '#a855f7' }} />
                Core Features
              </h3>
              <ul className="space-y-3">
                {coreFeatures.map((feature, index) => (
                  <li key={index} className="flex items-start">
                    <CheckIcon className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" style={{ color: '#a855f7' }} />
                    <span className="text-sm" style={{ color: '#6b5b8a' }}>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
            
            <div className="transition-opacity duration-300" style={{opacity: selectedTier === 'premium' ? 1 : 0.5}}>
              <h3 className="text-lg font-medium mb-4 flex items-center" style={{ color: '#4a3f6b' }}>
                <StarIcon className="w-6 h-6 mr-2" style={{ color: '#ec4899' }} />
                Premium Features
              </h3>
              <ul className="space-y-3">
                {premiumFeatures.map((feature, index) => (
                  <li key={index} className="flex items-start">
                    <CheckIcon className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" style={{ color: '#ec4899' }} />
                    <span className="text-sm" style={{ color: index === 0 ? '#4a3f6b' : '#6b5b8a', fontWeight: index === 0 ? 500 : 400 }}>
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          
          {/* Pricing psychology */}
          <div className="glass-card rounded-xl p-4 md:p-6 mb-8">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-3xl font-serif" style={{ color: '#4a3f6b' }}>
                  {selectedTier === 'core' ? '$11' : '$22'}
                  <span className="text-lg" style={{ color: '#6b5b8a' }}>/month</span>
                </div>
                <div className="text-xs md:text-sm mt-1" style={{ color: '#9f8bc1' }}>
                  {selectedTier === 'core' ? 'Less than a weekly wellness class' : 'Less than two specialty coffees'}
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-medium" style={{ color: '#4a3f6b' }}>
                  {selectedTier === 'core' ? '$110' : '$220'}
                  <span className="text-sm" style={{ color: '#6b5b8a' }}>/year</span>
                </div>
                <div className="text-xs md:text-sm" style={{ color: '#22c55e' }}>
                   Save 2 months with annual
                </div>
              </div>
            </div>
          </div>
          
          <div className="space-y-4">
            <button
              onClick={() => onUpgrade(selectedTier)}
              className="btn-serenity w-full py-4 px-6 text-lg"
            >
              {selectedTier === 'core' ? 'Start seeing patterns →' : 'Explore deeper insights →'}
            </button>
            
            <button onClick={onClose} className="w-full py-3 transition-colors" style={{ color: '#9f8bc1' }}>
              I'll stay with free for now
            </button>
            
            <div className="pt-4 text-center" style={{ borderTop: '1px solid rgba(168, 85, 247, 0.15)' }}>
              <div className="text-xs flex flex-wrap justify-center items-center gap-x-3 gap-y-1" style={{ color: '#9f8bc1' }}>
                <span>🔒 256-bit encryption</span>
                <span>✓ Cancel anytime</span>
                <span>💝 14-day guarantee</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UpgradeModal;
