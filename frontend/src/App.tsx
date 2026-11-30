import React, { useState, useEffect } from 'react';
import { Language, normalizeRole } from './types';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { CinematicIntro } from './components/CinematicIntro';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { About } from './components/About';
import { Expertise } from './components/Expertise';
import { Approach } from './components/Approach';
import { CgiOsSection } from './components/CgiOsSection';
import { PortfolioHighlights } from './components/PortfolioHighlights';
import { Footer } from './components/Footer';
import { MustasharakAI } from './features/ai-assistant/MustasharakAI';
import { AuthModal } from './features/auth/AuthModal';
import { GoogleCallback } from './features/auth/GoogleCallback';
import { ClientLayout } from './layouts/ClientLayout/ClientLayout';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { AssessmentPage } from './features/assessments/AssessmentPage';
import { TrackingPage } from './features/tracking/TrackingPage';
import { ReportsPage } from './features/reports/ReportsPage';
import { PrivateAiPage } from './features/client-ai/PrivateAiPage';
import { SubscriptionPage } from './features/subscriptions/SubscriptionPage';
import { NotificationsPage } from './features/notifications/NotificationsPage';
import { ProfilePage } from './features/profile/ProfilePage';
import { SupportPage } from './features/support/SupportPage';

// Admin imports
import { AdminLayout } from './layouts/AdminLayout/AdminLayout';
import {
  AdminDashboard,
  AdminAssessments,
  AdminCustomers,
  AdminReports,
  AdminSubscriptions,
  AdminPlansPricing,
  AdminCoupons,
  AdminSectors,
  AdminQuestions,
  AdminCms,
  AdminTeam,
  AdminTasks,
  AdminTickets,
  AdminTemplates,
  AdminAudit,
  AdminIntegrations,
  AdminSettingsBackup
} from './features/admin';

import { useScrollReveal } from './components/ui/useScrollReveal';

const MainAppContent: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();

  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('fbc_lang');
    return (saved === 'en' || saved === 'ar') ? saved : 'ar';
  });

  const [showIntro, setShowIntro] = useState<boolean>(() => {
    return sessionStorage.getItem('fbc_intro_seen') !== 'true';
  });

  // View mode: 'public' | 'portal' | 'admin'
  const [viewMode, setViewMode] = useState<'public' | 'portal' | 'admin'>('public');

  // Client Portal Active Page (One of the 8 agreed pages)
  const [portalPage, setPortalPage] = useState<string>('dashboard');

  // Admin Active Page
  const [adminPage, setAdminPage] = useState<string>('dashboard');

  // Auth modal state
  const [authModal, setAuthModal] = useState<{
    isOpen: boolean;
    mode: 'login' | 'register';
  }>({
    isOpen: false,
    mode: 'register'
  });

  useScrollReveal();

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('fbc_lang', lang);
  }, [lang]);

  // URL Hash router check
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash;
      const isStaff = isAuthenticated && ['SUPER_ADMIN', 'MANAGER', 'ANALYST', 'SUPPORT'].includes(normalizeRole(user?.role));
      if (hash === '#admin' && isStaff) {
        setViewMode('admin');
      } else if (hash === '#portal' && isAuthenticated) {
        setViewMode('portal');
      } else if (!hash) {
        setViewMode('public');
      }
    };

    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [isAuthenticated, user?.role]);

  const toggleLanguage = () => {
    setLang(prev => (prev === 'ar' ? 'en' : 'ar'));
  };

  const handleOpenAuth = (mode: 'login' | 'register') => {
    setAuthModal({ isOpen: true, mode });
  };

  const handleCloseAuth = () => {
    setAuthModal(prev => ({ ...prev, isOpen: false }));
  };

  // Render Portal Page (strictly the 8 pages)
  const renderPortalPage = () => {
    switch (portalPage) {
      case 'dashboard':
        return <DashboardPage onNavigate={setPortalPage} />;
      case 'assessment':
        return <AssessmentPage onNavigateToTracking={() => setPortalPage('tracking')} />;
      case 'tracking':
        return (
          <TrackingPage
            onNavigateToReports={() => setPortalPage('reports')}
            onNavigateToAssessment={() => setPortalPage('assessment')}
          />
        );
      case 'reports':
        return <ReportsPage onNavigate={setPortalPage} />;
      case 'private-ai':
        return <PrivateAiPage onNavigate={setPortalPage} />;
      case 'subscription':
        return <SubscriptionPage />;
      case 'notifications':
        return <NotificationsPage />;
      case 'profile':
        return <ProfilePage />;
      case 'support':
        return <SupportPage />;
      default:
        return <DashboardPage onNavigate={setPortalPage} />;
    }
  };

  // Render Admin Page
  const renderAdminPage = () => {
    switch (adminPage) {
      case 'dashboard':
        return <AdminDashboard onNavigate={setAdminPage} />;
      case 'assessments':
        return <AdminAssessments />;
      case 'customers':
        return (
          <AdminCustomers
            onImpersonateSuccess={() => {
              setViewMode('portal');
              setPortalPage('dashboard');
              window.location.hash = '#portal';
            }}
          />
        );
      case 'reports':
        return <AdminReports />;
      case 'subscriptions':
        return <AdminSubscriptions />;
      case 'plans-pricing':
        return <AdminPlansPricing />;
      case 'coupons':
        return <AdminCoupons />;
      case 'sectors':
        return <AdminSectors />;
      case 'questions':
        return <AdminQuestions />;
      case 'cms':
        return <AdminCms />;
      case 'team':
        return <AdminTeam />;
      case 'tasks':
        return <AdminTasks />;
      case 'tickets':
        return <AdminTickets />;
      case 'templates':
        return <AdminTemplates />;
      case 'audit':
        return <AdminAudit />;
      case 'integrations':
        return <AdminIntegrations />;
      case 'settings-backup':
        return <AdminSettingsBackup />;
      default:
        return <AdminDashboard onNavigate={setAdminPage} />;
    }
  };

  if (window.location.pathname === '/auth/google/callback') {
    return <GoogleCallback />;
  }

  return (
    <div className="relative min-h-screen bg-[#101010] text-ivory-100 selection:bg-[#c5a880] selection:text-[#070709]">
      {/* Cinematic Intro Animation (plays once per browser session) */}
      {showIntro && (
        <CinematicIntro
          lang={lang}
          onFinish={() => setShowIntro(false)}
        />
      )}

      {/* VIEW MODE: ADMIN CONSOLE */}
      {viewMode === 'admin' && isAuthenticated && ['SUPER_ADMIN', 'MANAGER', 'ANALYST', 'SUPPORT'].includes(normalizeRole(user?.role)) ? (
        <AdminLayout
          currentPage={adminPage}
          onNavigate={setAdminPage}
          onExitAdmin={() => {
            setViewMode('public');
            window.location.hash = '';
          }}
        >
          {renderAdminPage()}
        </AdminLayout>
      ) : viewMode === 'portal' && isAuthenticated ? (
        /* VIEW MODE: CLIENT PORTAL */
        <ClientLayout
          currentPage={portalPage}
          onNavigate={setPortalPage}
          onExitPortal={() => {
            if (user && ['SUPER_ADMIN', 'MANAGER', 'ANALYST', 'SUPPORT'].includes(normalizeRole(user.role))) {
              setViewMode('admin');
              window.location.hash = '#admin';
            } else {
              setViewMode('public');
              window.location.hash = '';
            }
          }}
        >
          {renderPortalPage()}
        </ClientLayout>
      ) : (
        /* VIEW MODE: PUBLIC CORPORATE WEBSITE */
        <>
          <Header
            lang={lang}
            onToggleLang={toggleLanguage}
            onOpenAuth={handleOpenAuth}
            isAuthenticated={isAuthenticated}
            userRole={user?.role}
            onOpenPortal={() => {
              setViewMode('portal');
              window.location.hash = '#portal';
            }}
            onOpenAdmin={() => {
              setViewMode('admin');
              window.location.hash = '#admin';
            }}
          />

          <main>
            {/* Cinematic Boardroom Hero */}
            <Hero
              lang={lang}
              onOpenAuth={handleOpenAuth}
            />

            {/* About Section */}
            <div className="reveal-on-scroll">
              <About lang={lang} />
            </div>

            {/* Expertise Section */}
            <div className="reveal-on-scroll">
              <Expertise lang={lang} />
            </div>

            {/* Approach Section */}
            <div className="reveal-on-scroll">
              <Approach lang={lang} />
            </div>

            {/* CGI-OS Intelligence Section */}
            <div className="reveal-on-scroll">
              <CgiOsSection lang={lang} />
            </div>

            {/* Portfolio Highlights */}
            <div className="reveal-on-scroll">
              <PortfolioHighlights lang={lang} />
            </div>
          </main>

          <Footer lang={lang} onOpenAuth={handleOpenAuth} />
        </>
      )}

      {/* Floating AI Consultant Assistant (Available across public, client portal, and admin) */}
      <MustasharakAI lang={lang} />

      {/* Registration & Login Modal */}
      <AuthModal
        isOpen={authModal.isOpen}
        initialMode={authModal.mode}
        onClose={handleCloseAuth}
        onSuccess={() => {
          if (user && ['SUPER_ADMIN', 'MANAGER', 'ANALYST', 'SUPPORT'].includes(normalizeRole(user.role))) {
            setViewMode('admin');
            setAdminPage('dashboard');
            window.location.hash = '#admin';
          } else {
            setViewMode('portal');
            setPortalPage('dashboard');
            window.location.hash = '#portal';
          }
        }}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <MainAppContent />
    </AuthProvider>
  );
};

export default App;
