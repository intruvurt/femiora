import React, {
  useMemo,
  useEffect,
  useState,
  useRef,
  useCallback,
  Suspense,
} from 'react';
import WelcomeFlow from './components/onboarding/WelcomeFlow';
// For code-splitting, use React.lazy for heavy components:
const FreeTierDashboard = React.lazy(() => import('./components/free/FreeTierDashboard'));
const PremiumDashboard = React.lazy(() => import('./components/paid/PremiumDashboard'));
const FirstRunHome = React.lazy(() => import('./components/home/FirstRunHome'));
const SitWithItView = React.lazy(() => import('./components/home/SitWithItView'));
const WeeklySummaryView = React.lazy(() => import('./components/summary/WeeklySummaryView'));
const TrendsView = React.lazy(() => import('./components/trends/TrendsView'));
const ClinicianSummaryView = React.lazy(() => import('./components/summary/ClinicianSummaryView'));
const PartnerView = React.lazy(() => import('./components/partner/PartnerView'));
const LiveCoachView = React.lazy(() => import('./components/coach/LiveCoachView'));
const PatternsView = React.lazy(() => import('./components/patterns/PatternsView'));
const JournalView = React.lazy(() => import('./components/journal/JournalView'));
const ProfileView = React.lazy(() => import('./components/profile/ProfileView'));
const ChatView = React.lazy(() => import('./components/chat/ChatView'));
import UpgradeModal from './components/upgrade/UpgradeModal';
import MilestoneCelebration from './components/delighters/MilestoneCelebration';
import PremiumUnlock from './components/delighters/PremiumUnlock';
import PremiumNavbar from './components/mobile/PremiumNavbar';
import UpgradeToChat from './components/chat/UpgradeToChat';
import LogEntryModal from './components/logging/LogEntryModal';
import PartnerAccessModal from './components/partner/PartnerAccessModal';
import WelcomeBack from './components/engagement/WelcomeBack';
import OraDelayedNudge from './components/engagement/OraDelayedNudge';
import AuthFlow from './components/auth/AuthFlow';
import LoadingScreen from './components/ui/LoadingScreen';
import type { DailyLog, Tier } from './services/api';
import { UserProvider, useUser } from './contexts/UserContext';
import { AppProvider, useApp } from './contexts/AppContext';
import { ProactiveUpgradeProvider } from './contexts/ProactiveUpgradeContext';
import { EntitlementProvider, useEntitlements } from './contexts/EntitlementContext';
import { getCurrentUser, type User as AuthUser } from './services/auth';

export type { DailyLog };

const AppUI: React.FC = () => {
  const { user, logs, milestones, upgrade, markMilestoneAsCelebrated } = useUser();
  const entitlements = useEntitlements();
  const {
    currentView,
    isUpgradeModalOpen,
    closeUpgradeModal,
    isLogModalOpen,
    isPartnerModalOpen,
    welcomeBackMessage,
    setWelcomeBackMessage,
    clearWelcomeBackMessage,
    navigate,
  } = useApp();

  const [showPremiumUnlock, setShowPremiumUnlock] = useState(false);
  const uncelebratedMilestone = useMemo(
    () => milestones.find((m) => !m.celebrated),
    [milestones]
  );
  const debounceTimeout = useRef<NodeJS.Timeout | null>(null);

  // Debounced welcome-back effect
  useEffect(() => {
    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    debounceTimeout.current = setTimeout(() => {
      if (user.appState === 'dashboard' && user.lastLogDate) {
        const today = new Date();
        const lastLog = new Date(user.lastLogDate);
        const diffTime = today.getTime() - lastLog.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays > 2) {
          let message = `Welcome back, ${user.settings.name}. It's been a few days.`;
          if (user.currentStreak > 1) {
            message += ` Your ${user.currentStreak}-day streak ended, but a new journey begins today.`;
          }
          setWelcomeBackMessage(message);
        }
      }
    }, 300);
    return () => {
      if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    };
  }, [
    user.appState,
    user.lastLogDate,
    user.currentStreak,
    user.settings.name,
    setWelcomeBackMessage,
  ]);

  // Memoized renderContent
  const renderContent = useCallback(() => {
    if (user.appState === 'onboarding') return <WelcomeFlow />;
    if (user.appState === 'dashboard') {
      if (currentView === 'weeklySummary' && entitlements.canAccessWeeklySummary)
        return (
          <Suspense fallback={<LoadingScreen />}>
            <WeeklySummaryView />
          </Suspense>
        );
      if (currentView === 'liveCoach' && entitlements.canUseLiveCoach)
        return (
          <Suspense fallback={<LoadingScreen />}>
            <LiveCoachView />
          </Suspense>
        );
      if (currentView === 'trendsView' && entitlements.canUseAdvancedTrends)
        return (
          <Suspense fallback={<LoadingScreen />}>
            <TrendsView />
          </Suspense>
        );
      if (currentView === 'partnerView' && user.partnerAccess.enabled)
        return (
          <Suspense fallback={<LoadingScreen />}>
            <PartnerView />
          </Suspense>
        );
      if (currentView === 'clinicianSummary' && entitlements.canUseClinicianSummary)
        return (
          <Suspense fallback={<LoadingScreen />}>
            <ClinicianSummaryView />
          </Suspense>
        );
      if (currentView === 'chat')
        return entitlements.canAccessChat ? (
          <Suspense fallback={<LoadingScreen />}>
            <ChatView />
          </Suspense>
        ) : (
          <UpgradeToChat />
        );
      if (currentView === 'patterns')
        return (
          <Suspense fallback={<LoadingScreen />}>
            <PatternsView />
          </Suspense>
        );
      if (currentView === 'journal')
        return (
          <Suspense fallback={<LoadingScreen />}>
            <JournalView />
          </Suspense>
        );
      if (currentView === 'profile')
        return (
          <Suspense fallback={<LoadingScreen />}>
            <ProfileView />
          </Suspense>
        );
      if (currentView === 'sitWithIt')
        return (
          <Suspense fallback={<LoadingScreen />}>
            <SitWithItView />
          </Suspense>
        );
      if (logs.length === 0)
        return (
          <Suspense fallback={<LoadingScreen />}>
            <FirstRunHome />
          </Suspense>
        );
      return (
        <Suspense fallback={<LoadingScreen />}>
          {entitlements.isFree ? <FreeTierDashboard /> : <PremiumDashboard />}
        </Suspense>
      );
    }
    return null;
  }, [
    user.appState,
    currentView,
    entitlements,
    logs,
    user.partnerAccess.enabled,
    user.settings.name,
    user.currentStreak,
    user.lastLogDate,
  ]);

  const handleUpgrade = async (tier: Tier) => {
    await upgrade(tier);
    closeUpgradeModal();
    setShowPremiumUnlock(true);
    // Optionally: navigate('home'); setTimeout(() => navigate('chat'), 50);
  };

  return (
    <div className="relative min-h-screen">
      {renderContent()}
      {user.appState === 'dashboard' && currentView !== 'partnerView' && (
        <div className="md:hidden">
          <PremiumNavbar />
        </div>
      )}
      {isUpgradeModalOpen && (
        <UpgradeModal onClose={closeUpgradeModal} onUpgrade={handleUpgrade} />
      )}
      {uncelebratedMilestone && (
        <MilestoneCelebration
          milestone={uncelebratedMilestone}
          onClose={() => markMilestoneAsCelebrated(uncelebratedMilestone.id)}
        />
      )}
      {showPremiumUnlock && (
        <PremiumUnlock onClose={() => setShowPremiumUnlock(false)} />
      )}
      {isLogModalOpen && <LogEntryModal />}
      {isPartnerModalOpen && <PartnerAccessModal />}
      {welcomeBackMessage && (
        <WelcomeBack message={welcomeBackMessage} onDismiss={clearWelcomeBackMessage} />
      )}
      {user.appState === 'dashboard' && <OraDelayedNudge />}
    </div>
  );
};

const App: React.FC = () => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const checkUser = useCallback(() => {
    getCurrentUser()
      .then((user) => {
        setUser(user);
      })
      .catch((error) => {
        console.error('Error fetching session:', error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    checkUser();
  }, [checkUser]);

  const handleAuthSuccess = useCallback(() => {
    // Re-check user after successful login/signup
    setLoading(true);
    checkUser();
  }, [checkUser]);

  if (loading) return <LoadingScreen />;
  if (!user) return <AuthFlow onAuthSuccess={handleAuthSuccess} />;

  return (
    <AppProvider>
      <UserProvider>
        <EntitlementProvider>
          <ProactiveUpgradeProvider>
            <AppUI />
          </ProactiveUpgradeProvider>
        </EntitlementProvider>
      </UserProvider>
    </AppProvider>
  );
};

export default App;