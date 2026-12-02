import React, { useState, useEffect } from 'react';
import {
  Home,
  FileText,
  Clock,
  FileCheck2,
  ShieldCheck,
  Bell,
  User as UserIcon,
  HelpCircle,
  LogOut,
  Menu,
  X,
  Globe,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { notificationApi } from '../../services/api';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';

interface ClientLayoutProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  onExitPortal: () => void;
  children: React.ReactNode;
}

export const ClientLayout: React.FC<ClientLayoutProps> = ({
  currentPage,
  onNavigate,
  onExitPortal,
  children,
}) => {
  const { user, logout, isImpersonating, impersonatorName, exitImpersonation } = useAuth();
  const { lang, bi, dir } = useLanguage();
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  useEffect(() => {
    notificationApi
      .getNotifications()
      .then((res) => setUnreadCount(res.unreadCount))
      .catch(() => {});
  }, [currentPage]);

  const navItems = [
    { key: 'dashboard', label: bi('الرئيسية', 'Dashboard'), icon: Home },
    { key: 'assessment', label: bi('الفحص الخاص بي', 'My Assessment'), icon: FileText },
    { key: 'tracking', label: bi('متابعة الفحص', 'Assessment Tracking'), icon: Clock },
    { key: 'reports', label: bi('تقاريري', 'My Reports'), icon: FileCheck2 },
    { key: 'private-ai', label: bi('مستشارك الذكي', 'Private AI Advisor'), icon: Sparkles },
    { key: 'subscription', label: bi('اشتراكي', 'My Subscription'), icon: ShieldCheck },
    { key: 'notifications', label: bi('الإشعارات', 'Notifications'), icon: Bell, badge: unreadCount },
    { key: 'profile', label: bi('حسابي', 'My Profile'), icon: UserIcon },
    { key: 'support', label: bi('الدعم الفني', 'Support'), icon: HelpCircle },
  ];

  return (
    <div dir={dir} className="min-h-screen bg-[#101010] text-ivory-100 flex flex-col antialiased">
      {/* Impersonation Banner */}
      {isImpersonating && (
        <div className="bg-gradient-to-r from-amber-600 via-[#C6A15B] to-amber-700 text-black font-semibold text-xs md:text-sm py-2.5 px-4 flex flex-wrap items-center justify-between gap-2 sticky top-0 z-50 shadow-md">
          <div className="flex items-center gap-2">
            <span className="bg-black/30 text-white rounded px-2 py-0.5 text-xs font-bold">
              {bi('محاكاة إدارية نشطة', 'Active Admin Impersonation')}
            </span>
            <span>
              {bi('أنت تتصفح بصفتك العميل:', 'Viewing as client:')}{' '}
              <strong>{user?.fullName}</strong> ({user?.email}){' '}
              {bi('بواسطة:', 'by:')} <strong>{impersonatorName}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              exitImpersonation();
              onExitPortal();
            }}
            className="bg-black text-[#dfba73] hover:bg-neutral-900 px-3 py-1 rounded text-xs font-bold transition-all shadow"
          >
            {bi('إنهاء المحاكاة والعودة للإدارة', 'Exit Impersonation & Return to Admin')}
          </button>
        </div>
      )}

      <div className="flex flex-col lg:flex-row flex-1">
        {/* Mobile Top Header */}
        <div className="lg:hidden bg-[#141418] border-b border-[var(--border-subtle)] px-4 py-3 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <img src="/logo.jpeg" alt="F.B.C" className="w-8 h-8 rounded-lg object-contain border border-[#dfba73]/40" />
            <span className="font-extrabold text-sm text-ivory-100 font-heading">F.B.C CONSULTING</span>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-xl text-ivory-300 hover:text-white hover:bg-[#191919]"
              aria-label={bi('القائمة', 'Menu')}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Sidebar (Desktop & Mobile Drawer) */}
        <aside
          className={`fixed inset-y-0 start-0 z-40 w-72 bg-[#141418] border-e border-[var(--border-subtle)] flex flex-col justify-between transition-transform duration-300 lg:static lg:translate-x-0 ${
            isMobileMenuOpen
              ? 'translate-x-0'
              : '-translate-x-full lg:translate-x-0 rtl:translate-x-full rtl:lg:translate-x-0'
          }`}
        >
          <div className="p-6 space-y-6">
            {/* Logo & Brand */}
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--border-subtle)]">
              <img
                src="/logo.jpeg"
                alt="F.B.C"
                className="w-10 h-10 rounded-xl object-contain border border-[#dfba73]/40 shrink-0"
              />
              <div className="text-start">
                <h2 className="text-base font-extrabold text-ivory-100 font-heading tracking-wide">
                  F.B.C CONSULTING
                </h2>
                <span className="text-[10px] font-mono text-[#dfba73] tracking-widest uppercase block">
                  {bi('بوابة العملاء التنفيذية', 'Executive Client Portal')}
                </span>
              </div>
            </div>

            {/* Client Company Badge */}
            {user && user.company && (
              <div className="p-3 rounded-xl bg-[#191919] border border-[var(--border-subtle)]">
                <span className="text-[10px] text-ivory-400 font-mono block">
                  {bi('الشركة المسجلة:', 'Registered Company:')}
                </span>
                <div className="text-xs font-bold text-ivory-100 truncate mt-0.5">
                  {user.company.companyName}
                </div>
                <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-[#dfba73]/15 text-[#dfba73] border border-[#dfba73]/30">
                  {lang === 'ar'
                    ? user.company.sector?.nameAr || 'قطاع معتمد'
                    : user.company.sector?.nameEn || user.company.sector?.nameAr || 'Verified Sector'}
                </span>
              </div>
            )}

            {/* Navigation Menu */}
            <nav className="space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onNavigate(item.key);
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-gold-metallic text-[#070709] font-bold shadow-gold-sm'
                        : 'text-ivory-300 hover:text-white hover:bg-[#191919]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-[#070709]' : 'text-accent-gold'}`} />
                      <span>{item.label}</span>
                    </div>

                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-accent-gold text-[#070709]">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Footer Actions */}
          <div className="p-6 border-t border-[var(--border-subtle)] space-y-2">
            <button
              type="button"
              onClick={onExitPortal}
              className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold text-ivory-400 hover:text-ivory-100 hover:bg-[#191919] transition-colors flex items-center gap-2"
            >
              <Globe className="w-4 h-4 text-[#dfba73]" />
              <span>{bi('العودة للموقع الرئيسي', 'Back to Public Website')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                logout();
                onExitPortal();
              }}
              className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-950/30 transition-colors flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>{bi('تسجيل الخروج', 'Sign Out')}</span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          {/* Desktop Top Bar */}
          <header className="hidden lg:flex items-center justify-between px-8 py-4 bg-[#141418] border-b border-[var(--border-subtle)] sticky top-0 z-20">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-[#dfba73]">
                CGI-OS™ Commercial Growth Intelligence
              </span>
              <span className="text-ivory-500">•</span>
              <span className="text-xs text-ivory-300">
                {user?.company?.companyName}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <LanguageSwitcher />

              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="relative p-2 rounded-xl text-ivory-300 hover:text-white hover:bg-[#191919]"
                aria-label={bi('الإشعارات', 'Notifications')}
              >
                <Bell className="w-4 h-4 text-accent-gold" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 end-1 w-2 h-2 rounded-full bg-accent-gold" />
                )}
              </button>

              <div className="flex items-center gap-2.5 ps-3 border-s border-[var(--border-subtle)]">
                <div className="w-8 h-8 rounded-full bg-gold-metallic text-[#070709] font-bold text-xs flex items-center justify-center">
                  {user?.fullName ? user.fullName[0] : 'U'}
                </div>
                <div className="text-start">
                  <span className="text-xs font-bold text-ivory-100 block">{user?.fullName}</span>
                  <span className="text-[10px] text-ivory-400 block">{user?.company?.jobTitle}</span>
                </div>
              </div>
            </div>
          </header>

          {/* Dynamic Page Container */}
          <main className="p-4 sm:p-8 max-w-7xl w-full mx-auto flex-1">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
};
