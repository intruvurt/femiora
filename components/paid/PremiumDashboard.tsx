
import React from 'react';
import { StarIcon, HeartIcon, UsersIcon, TrendingUpIcon, MicIcon, SparkleIcon, ArrowRightIcon, MoonIcon, SunIcon, PlayIcon } from '../icons/Icons';
import AIPoweredInsights from './AIPoweredInsights';
import PremiumNav from './PremiumNav';
import UserMenu from './UserMenu';
import CycleTracker from '../cycle/CycleTracker';
import StreakTracker from '../engagement/StreakTracker';
import DeepInsightCard from './DeepInsightCard';
import { useUser } from '../../contexts/UserContext';
import { useEntitlements } from '../../contexts/EntitlementContext';
import { useApp } from '../../contexts/AppContext';
import { getGreeting, getDynamicMessage } from '../../utils/greetings';

// Sleep Tracker Component - Matches the image design
const SleepTrackerCard: React.FC = () => {
  return (
    <div className="glass-card p-6 relative overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute top-4 right-4 text-2xl opacity-50">🌙</div>
      <div className="floating-star" style={{ top: '15%', right: '15%', animationDelay: '0s' }} />
      <div className="floating-star" style={{ top: '30%', right: '25%', animationDelay: '1s' }} />
      <div className="floating-star" style={{ top: '20%', right: '35%', animationDelay: '2s' }} />
      
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-serif text-xl" style={{ color: '#4a3f6b' }}>Sleep Tracker</h3>
        <span className="text-sm" style={{ color: '#9f8bc1' }}>Last Night</span>
      </div>
      
      <div className="sleep-display">
        <div className="sleep-time">
          <span className="hours">7</span>
          <span className="unit">h </span>
          <span className="minutes">45</span>
          <span className="unit">m</span>
        </div>
        <div className="sleep-quality">Good Sleep</div>
      </div>
      
      <div className="sleep-breakdown">
        <div className="sleep-breakdown-item">
          <span className="sleep-breakdown-label">Deep Sleep</span>
          <span className="sleep-breakdown-value">3h 20m</span>
        </div>
        <div className="sleep-breakdown-item">
          <span className="sleep-breakdown-label">Light Sleep</span>
          <span className="sleep-breakdown-value">4h 05m</span>
        </div>
        <div className="sleep-breakdown-item">
          <span className="sleep-breakdown-label">Awake Time</span>
          <span className="sleep-breakdown-value">20m</span>
        </div>
      </div>
      
      <div className="mt-6 space-y-3">
        <div className="music-player">
          <button className="music-play-btn">
            <PlayIcon className="w-5 h-5" />
          </button>
          <div className="music-info">
            <div className="music-title">Guided Sleep Music</div>
            <div className="music-duration">23:12</div>
          </div>
          <div className="flex gap-1">
            <span style={{ color: '#c4b5fd' }}>◀</span>
            <span style={{ color: '#c4b5fd' }}>▶</span>
          </div>
        </div>
        
        <button className="btn-glass w-full py-3 text-sm">
          Set Bedtime Reminder
        </button>
      </div>
    </div>
  );
};

// Daily Wellness Grid - Matches the image design
const DailyWellnessCard: React.FC = () => {
  const { navigate } = useApp();
  
  return (
    <div className="glass-card p-6">
      <h3 className="font-serif text-xl mb-6 text-center" style={{ color: '#4a3f6b' }}>Daily Wellness</h3>
      
      <div className="wellness-grid mb-6">
        <div className="wellness-item" onClick={() => navigate('patterns')}>
          <div className="wellness-icon">🧘‍♀️</div>
          <span className="wellness-label">Yoga Session</span>
        </div>
        <div className="wellness-item" onClick={() => navigate('patterns')}>
          <div className="wellness-icon">🌙</div>
          <span className="wellness-label">Sleep Stories</span>
        </div>
        <div className="wellness-item" onClick={() => navigate('patterns')}>
          <div className="wellness-icon">🍵</div>
          <span className="wellness-label">Healthy Recipes</span>
        </div>
      </div>
      
      {/* Check-in Section */}
      <div className="checkin-card">
        <div className="checkin-title">Check-In</div>
        <p className="text-sm mb-4" style={{ color: '#6b5b8a' }}>How are you feeling today?</p>
        <div className="emoji-selector">
          <button className="emoji-btn">😊</button>
          <button className="emoji-btn">🙂</button>
          <button className="emoji-btn selected">😐</button>
          <button className="emoji-btn">😔</button>
          <button className="emoji-btn">😢</button>
        </div>
      </div>
    </div>
  );
};

// Stats Card matching image design
const StatCard: React.FC<{ icon: string; title: string; value: string; subtitle: string }> = ({ icon, title, value, subtitle }) => (
  <div className="glass-card p-5 text-center">
    <div className="text-3xl mb-2">{icon}</div>
    <div className="text-sm font-medium mb-1" style={{ color: '#6b5b8a' }}>{title}</div>
    <div className="stat-value text-2xl">{value}</div>
    <div className="text-xs" style={{ color: '#9f8bc1' }}>{subtitle}</div>
  </div>
);

const WeeklySummaryCard: React.FC = () => {
    const { navigate } = useApp();
    return (
        <div 
            onClick={() => navigate('weeklySummary')}
            className="cursor-pointer group glass-card p-6 flex flex-col hover:shadow-glow transition-all duration-300"
        >
            <div className="flex justify-between items-start mb-4">
                <h3 className="font-serif text-xl" style={{ color: '#4a3f6b' }}>Weekly Reflection</h3>
                <div className="p-2 rounded-full" style={{ background: 'rgba(168, 85, 247, 0.15)' }}>
                    <SparkleIcon className="w-5 h-5" style={{ color: '#a855f7' }} />
                </div>
            </div>
            <p className="text-sm mb-6 flex-grow" style={{ color: '#6b5b8a' }}>Your AI-powered summary of the last 7 days is ready. Take a moment to reflect on your journey.</p>
            <div className="flex justify-between items-center mt-auto">
                 <span className="text-sm font-medium flex items-center gap-1" style={{ color: '#7c3aed' }}>
                     View Summary
                     <ArrowRightIcon className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                 </span>
                <div className="text-xs px-2 py-1 rounded-full" style={{ background: 'rgba(168, 85, 247, 0.2)', color: '#7c3aed' }}>
                   New
                </div>
            </div>
        </div>
    );
}

interface ToolCardProps {
    icon: React.ReactNode;
    title: string;
    description: string;
    status: 'ready' | 'not_setup';
    actionText: string;
    onAction: () => void;
    secondaryActionText?: string;
    onSecondaryAction?: () => void;
}

const ToolCard: React.FC<ToolCardProps> = ({ icon, title, description, status, actionText, onAction, secondaryActionText, onSecondaryAction }) => (
    <div className="glass-card p-6 flex flex-col hover:shadow-glow transition-all duration-300">
        <div className="text-3xl mb-3">{icon}</div>
        <h4 className="font-medium mb-2" style={{ color: '#4a3f6b' }}>{title}</h4>
        <p className="text-sm flex-grow mb-4" style={{ color: '#6b5b8a' }}>{description}</p>
        <div className="flex flex-col gap-2 mt-auto">
            <button 
                onClick={onAction}
                className={`w-full text-sm px-4 py-2 rounded-full transition-all ${
                status === 'ready' ? 'btn-serenity' : 'btn-glass'
            }`}>
                {actionText}
            </button>
            {secondaryActionText && onSecondaryAction && (
                 <button 
                    onClick={onSecondaryAction}
                    className="btn-glass w-full text-sm px-4 py-2"
                >
                    {secondaryActionText}
                </button>
            )}
        </div>
    </div>
);


const PremiumDashboard: React.FC = () => {
  const { user: userProfile } = useUser();
  const { tier, isPremium, canTrackCycles } = useEntitlements();
  const { navigate, openPartnerModal } = useApp();
  const greeting = getGreeting();
  const dynamicMessage = getDynamicMessage();

  const memberSince = new Date(userProfile.createdAt).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
    
  return (
    <div className="min-h-screen bg-serenity pb-24 md:pb-0">
      <header className="sticky top-0 z-10 glass-card-strong rounded-none border-x-0 border-t-0 hidden md:block">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #c084fc 0%, #a855f7 100%)' }}>
                <span className="text-white text-lg">🌸</span>
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-xl font-serif" style={{ color: '#4a3f6b' }}>Femiora</h1>
                  <span className={`text-xs px-2 py-0.5 rounded-full capitalize`} style={{ background: 'rgba(168, 85, 247, 0.2)', color: '#7c3aed' }}>
                    {tier}
                  </span>
                </div>
                <p className="text-xs" style={{ color: '#9f8bc1' }}>Pattern awareness companion</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
                <PremiumNav />
                <UserMenu />
            </div>
          </div>
        </div>
      </header>
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        {/* Welcome Header - Matching the image "Hello, Emma" style */}
        <div className="glass-card p-6 md:p-8 mb-8">
          <div className="flex flex-col md:flex-row items-start justify-between gap-4">
            <div>
              <p className="text-sm mb-1" style={{ color: '#9f8bc1' }}>{today}</p>
              <h2 className="text-2xl md:text-3xl font-serif mb-1" style={{ color: '#4a3f6b' }}>
                {greeting}, {userProfile.settings.name} 👋
              </h2>
              <p className="italic" style={{ color: '#6b5b8a' }}>{dynamicMessage}</p>
            </div>
            <div className="flex items-center gap-6">
              <StreakTracker />
              <div className="text-right">
                <div className="text-sm" style={{ color: '#9f8bc1' }}>Member since</div>
                <div className="text-lg font-medium" style={{ color: '#4a3f6b' }}>{memberSince}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Row - Matching image design */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard icon="🧘‍♀️" title="Meditation" value="15" subtitle="minutes today" />
          <StatCard icon="👟" title="Step Count" value="7,860" subtitle="Steps" />
          <StatCard icon="💧" title="Hydration" value="6" subtitle="glasses" />
          <StatCard icon="❤️" title="Mood" value="Good" subtitle="feeling balanced" />
        </div>
        
        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-8 mb-8">
            <div className="lg:col-span-2 space-y-6">
                {/* Daily Wellness Card */}
                <DailyWellnessCard />
                
                {canTrackCycles && <CycleTracker />}
                <AIPoweredInsights />
            </div>
            
            {/* Right Column - Sleep Tracker */}
            <div className="space-y-6">
                <SleepTrackerCard />
                <WeeklySummaryCard />
                <DeepInsightCard />
            </div>
        </div>
        
        {isPremium && (
          <div className="glass-card p-6 md:p-8 mb-8">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-2">
              <div>
                <h3 className="text-xl font-serif flex items-center" style={{ color: '#4a3f6b' }}>
                  <StarIcon className="w-6 h-6 mr-2" style={{ color: '#a855f7' }} />
                  Premium Tools
                </h3>
                <p style={{ color: '#6b5b8a' }}>Exclusive features for deeper understanding</p>
              </div>
              <div className="text-sm" style={{ color: '#9f8bc1' }}>Only available on Premium</div>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <ToolCard icon={<MicIcon className="w-8 h-8" style={{ color: '#a855f7' }} />} title="Live AI Coach" description="Talk with your guide in real-time for instant support." status="ready" actionText="Start Session" onAction={() => navigate('liveCoach')} />
              <ToolCard icon="📝" title="Support Summary" description="Generate a shareable report of your observations." status="ready" actionText="Create report" onAction={() => navigate('clinicianSummary')} />
              <ToolCard 
                icon={<UsersIcon className="w-8 h-8" style={{ color: '#a855f7' }} />} 
                title="Partner Access" 
                description={userProfile.partnerAccess.enabled ? `Sharing with ${userProfile.partnerAccess.partnerEmail}` : "Share read-only access with a trusted person."}
                status={userProfile.partnerAccess.enabled ? "ready" : "not_setup"} 
                actionText={userProfile.partnerAccess.enabled ? "View as Partner" : "Invite partner"}
                onAction={userProfile.partnerAccess.enabled ? () => navigate('partnerView') : openPartnerModal}
                secondaryActionText={userProfile.partnerAccess.enabled ? "Manage" : undefined}
                onSecondaryAction={userProfile.partnerAccess.enabled ? openPartnerModal : undefined}
              />
              <ToolCard icon={<TrendingUpIcon className="w-8 h-8" style={{ color: '#a855f7' }} />} title="Advanced Trends" description="Ask questions and get AI-powered analysis of your long-term data." status="ready" actionText="Explore trends" onAction={() => navigate('trendsView')} />
            </div>
          </div>
        )}
        
        <div className="text-center py-8">
          <div className="inline-block p-4 rounded-full" style={{ background: 'rgba(168, 85, 247, 0.15)' }}>
            <HeartIcon className="w-8 h-8" style={{ color: '#a855f7' }} />
          </div>
          <p className="mt-4 max-w-md mx-auto" style={{ color: '#6b5b8a' }}>
            Thank you for supporting Femiora. Your subscription ensures we can continue providing a private, ad-free space for women's wellness.
          </p>
          <div className="mt-4 text-sm" style={{ color: '#9f8bc1' }}>
            Next billing: May 15, 2024 • 
            <button className="ml-2 hover:underline" style={{ color: '#7c3aed' }}>Manage subscription</button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default PremiumDashboard;
