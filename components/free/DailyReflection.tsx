
import React, { useMemo } from 'react';
import { FeatherIcon, CheckCircleIcon } from '../icons/Icons';
import { useUser } from '../../contexts/UserContext';
import { useApp } from '../../contexts/AppContext';

interface FeatureCardProps {
    icon: string;
    title: string;
    description: string;
    action: string;
    isComplete: boolean;
    onClick: () => void;
}

const FeatureCard: React.FC<FeatureCardProps> = ({ icon, title, description, action, isComplete, onClick }) => (
    <div 
        onClick={onClick}
        className="flex items-center space-x-4 p-3 rounded-xl transition-all duration-300 cursor-pointer"
        style={{ 
          background: 'rgba(255, 255, 255, 0.5)', 
          border: '1px solid transparent'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.8)';
          e.currentTarget.style.borderColor = 'rgba(168, 85, 247, 0.2)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.5)';
          e.currentTarget.style.borderColor = 'transparent';
        }}
    >
        <div className="text-2xl">{icon}</div>
        <div className="flex-grow">
            <h4 className="font-medium" style={{ color: '#4a3f6b' }}>{title}</h4>
            <p className="text-sm" style={{ color: '#9f8bc1' }}>{description}</p>
        </div>
        {isComplete ? (
            <div className="flex items-center gap-1" style={{ color: '#22c55e' }}>
                <CheckCircleIcon className="w-5 h-5" />
                <span className="text-sm font-medium">Logged</span>
            </div>
        ) : (
            <button className="text-sm font-medium hover:underline" style={{ color: '#7c3aed' }}>
                {action}
            </button>
        )}
    </div>
);

const DailyReflection: React.FC = () => {
  const { logs } = useUser();
  const { openUpgradeModal, openLogModal } = useApp();
  
  const log = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return logs.find(l => l.date === today) || {};
  }, [logs]);

  return (
    <div className="glass-card relative overflow-hidden hover:shadow-glow transition-all duration-500">
      <div className="absolute inset-0 opacity-30" style={{ background: 'linear-gradient(135deg, rgba(236, 72, 153, 0.1) 0%, rgba(168, 85, 247, 0.1) 100%)' }} />
      
      <div className="relative p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-2">
          <div>
            <h3 className="text-xl font-serif" style={{ color: '#4a3f6b' }}>Today's Reflection</h3>
            <p className="text-sm" style={{ color: '#9f8bc1' }}>Just for you, just for today</p>
          </div>
          <div className="text-xs px-3 py-1 rounded-full font-medium whitespace-nowrap" style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#7c3aed' }}>
            Free • Always will be
          </div>
        </div>
        
        <div className="space-y-3">
          <FeatureCard 
            icon="🌿"
            title="One-tap mood check"
            description="How are you arriving today?"
            action="Log mood"
            isComplete={!!log.mood}
            onClick={openLogModal}
          />
           <FeatureCard 
            icon="🏷️"
            title="Sensation Check"
            description="Any physical sensations?"
            action="Log sensations"
            isComplete={!!log.sensations && log.sensations.length > 0}
            onClick={openLogModal}
          />
          <FeatureCard 
            icon="📝"
            title="Quick note"
            description="Capture one observation"
            action="Add note"
            isComplete={!!log.note}
            onClick={openLogModal}
          />
          
          <FeatureCard 
            icon="🌙"
            title="Sleep quality"
            description="How rested do you feel?"
            action="Rate sleep"
            isComplete={log.sleep !== undefined}
            onClick={openLogModal}
          />
        </div>
        
        <div className="mt-8 pt-6" style={{ borderTop: '1px solid rgba(168, 85, 247, 0.15)' }}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium" style={{ color: '#4a3f6b' }}>
                Viewing your recent patterns
              </p>
              <p className="text-xs" style={{ color: '#9f8bc1' }}>
                Upgrade to keep your full history.
              </p>
            </div>
            <button 
              onClick={openUpgradeModal}
              className="btn-glass text-sm px-4 py-2 whitespace-nowrap"
            >
              Keep all my history
            </button>
          </div>
        </div>
      </div>
      
      <div className="absolute bottom-2 right-2 opacity-10" style={{ color: '#a855f7' }}>
        <FeatherIcon className="w-24 h-24" />
      </div>
    </div>
  );
};

export default DailyReflection;