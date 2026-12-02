import React, { useState } from 'react';
import {
  LayoutDashboard,
  ClipboardCheck,
  Users,
  FileCheck2,
  CreditCard,
  Globe,
  TicketPercent,
  Layers,
  ListFilter,
  LayoutTemplate,
  ShieldAlert,
  CheckSquare,
  LifeBuoy,
  MessageSquare,
  History,
  Cpu,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { normalizeRole } from '../../types';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';

interface AdminLayoutProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  onExitAdmin: () => void;
  children: React.ReactNode;
}

interface NavGroup {
  groupTitle: string;
  items: Array<{
    key: string;
    label: string;
    icon: any;
    roles: string[];
  }>;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  currentPage,
  onNavigate,
  onExitAdmin,
  children,
}) => {
  const { user, logout } = useAuth();
  const { bi, dir, formatDate } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const normalizedUserRole = normalizeRole(user?.role);

  const getRoleBadge = (role?: string) => {
    const norm = normalizeRole(role);
    switch (norm) {
      case 'SUPER_ADMIN':
        return {
          label: bi('المدير التنفيذي (Super Admin)', 'Super Admin'),
          bg: 'bg-red-500/10 text-red-400 border-red-500/30',
        };
      case 'MANAGER':
        return {
          label: bi('مدير الاستشارات (Manager)', 'Consulting Manager'),
          bg: 'bg-gold-500/10 text-[#C6A15B] border-[#C6A15B]/30',
        };
      case 'ANALYST':
        return {
          label: bi('محلل نماذج ربحية (Analyst)', 'Business Analyst'),
          bg: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
        };
      case 'SUPPORT':
        return {
          label: bi('نجاح العملاء (Support)', 'Customer Support'),
          bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
        };
      default:
        return {
          label: bi('فريق العمل (Staff)', 'Staff'),
          bg: 'bg-neutral-800 text-neutral-300 border-neutral-700',
        };
    }
  };

  const roleInfo = getRoleBadge(user?.role);

  const navGroups: NavGroup[] = [
    {
      groupTitle: bi('الرئيسية', 'Main'),
      items: [
        {
          key: 'dashboard',
          label: bi('لوحة التحكم العامة', 'Executive Dashboard'),
          icon: LayoutDashboard,
          roles: ['SUPER_ADMIN', 'MANAGER', 'ANALYST', 'SUPPORT'],
        },
      ],
    },
    {
      groupTitle: bi('إدارة الأعمال', 'Business Management'),
      items: [
        {
          key: 'assessments',
          label: bi('طلبات الفحص والاعتماد', 'Assessments & Approvals'),
          icon: ClipboardCheck,
          roles: ['SUPER_ADMIN', 'MANAGER', 'ANALYST'],
        },
        {
          key: 'customers',
          label: bi('إدارة العملاء', 'Customers'),
          icon: Users,
          roles: ['SUPER_ADMIN', 'MANAGER', 'ANALYST', 'SUPPORT'],
        },
        {
          key: 'reports',
          label: bi('إدارة التقارير', 'Reports'),
          icon: FileCheck2,
          roles: ['SUPER_ADMIN', 'MANAGER', 'ANALYST'],
        },
        {
          key: 'subscriptions',
          label: bi('الاشتراكات والمدفوعات', 'Subscriptions & Payments'),
          icon: CreditCard,
          roles: ['SUPER_ADMIN', 'MANAGER', 'SUPPORT'],
        },
        {
          key: 'plans-pricing',
          label: bi('الباقات والأسعار والدول', 'Plans, Pricing & Countries'),
          icon: Globe,
          roles: ['SUPER_ADMIN', 'MANAGER'],
        },
        {
          key: 'coupons',
          label: bi('الكوبونات والخصومات', 'Coupons & Discounts'),
          icon: TicketPercent,
          roles: ['SUPER_ADMIN', 'MANAGER'],
        },
      ],
    },
    {
      groupTitle: bi('إدارة الفحص والمحتوى', 'Assessment & Content'),
      items: [
        {
          key: 'sectors',
          label: bi('المجالات والقطاعات', 'Industries & Sectors'),
          icon: Layers,
          roles: ['SUPER_ADMIN', 'MANAGER'],
        },
        {
          key: 'questions',
          label: bi('الأقسام والأسئلة', 'Sections & Questions'),
          icon: ListFilter,
          roles: ['SUPER_ADMIN', 'MANAGER', 'ANALYST'],
        },
        {
          key: 'cms',
          label: bi('إدارة محتوى الموقع', 'Website CMS'),
          icon: LayoutTemplate,
          roles: ['SUPER_ADMIN', 'MANAGER'],
        },
      ],
    },
    {
      groupTitle: bi('إدارة الفريق', 'Team Management'),
      items: [
        {
          key: 'team',
          label: bi('فريق العمل والصلاحيات', 'Team & Permissions'),
          icon: ShieldAlert,
          roles: ['SUPER_ADMIN', 'MANAGER'],
        },
        {
          key: 'tasks',
          label: bi('مهام الفريق والتشغيل', 'Tasks & Operations'),
          icon: CheckSquare,
          roles: ['SUPER_ADMIN', 'MANAGER', 'ANALYST', 'SUPPORT'],
        },
        {
          key: 'tickets',
          label: bi('تذاكر الدعم الفني', 'Support Tickets'),
          icon: LifeBuoy,
          roles: ['SUPER_ADMIN', 'MANAGER', 'SUPPORT', 'ANALYST'],
        },
      ],
    },
    {
      groupTitle: bi('إدارة النظام', 'System Management'),
      items: [
        {
          key: 'templates',
          label: bi('قوالب الرسائل والإشعارات', 'Message Templates'),
          icon: MessageSquare,
          roles: ['SUPER_ADMIN', 'MANAGER'],
        },
        {
          key: 'audit',
          label: bi('سجل الرقابة والعمليات', 'Audit Logs'),
          icon: History,
          roles: ['SUPER_ADMIN', 'MANAGER'],
        },
        {
          key: 'integrations',
          label: bi('الربط والأنظمة الخارجية', 'Integrations'),
          icon: Cpu,
          roles: ['SUPER_ADMIN', 'MANAGER'],
        },
        {
          key: 'settings-backup',
          label: bi('إعدادات النظام والنسخ الاحتياطي', 'Settings & Backups'),
          icon: Settings,
          roles: ['SUPER_ADMIN'],
        },
      ],
    },
  ];

  return (
    <div dir={dir} className="min-h-screen bg-[#101010] text-[#EDE8D0] flex flex-col antialiased">
      {/* Mobile Header */}
      <div className="lg:hidden bg-[#161616] border-b border-[#2A2A2A] px-4 py-3 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 text-neutral-400 hover:text-white"
            aria-label={bi('القائمة', 'Menu')}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-sm tracking-wider text-white">F.B.C</span>
            <span className="text-[10px] bg-[#C6A15B]/20 text-[#C6A15B] px-1.5 py-0.5 rounded font-mono">ADMIN</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher compact />
          <button
            type="button"
            onClick={onExitAdmin}
            className="text-xs text-[#C6A15B] flex items-center gap-1 bg-[#191919] px-2.5 py-1.5 rounded border border-[#C6A15B]/20"
          >
            <span>{bi('الموقع', 'Website')}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row flex-1">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 start-0 z-50 w-72 bg-[#141414] border-e border-[#242424] flex flex-col transition-transform duration-300 lg:static lg:translate-x-0 ${
            mobileMenuOpen
              ? 'translate-x-0'
              : '-translate-x-full lg:translate-x-0 rtl:translate-x-full rtl:lg:translate-x-0'
          }`}
        >
          {/* Brand Logo & Tagline */}
          <div className="p-6 border-b border-[#242424]">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xl font-black tracking-widest text-white block">
                  F.B.C <span className="text-[#C6A15B]">CONSULTING</span>
                </span>
                <span className="text-[10px] text-[#C6A15B]/80 font-mono tracking-wider block mt-0.5">
                  {bi('لوحة العمليات التنفيذية', 'ENTERPRISE OPERATIONS CONSOLE')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="lg:hidden text-neutral-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-3 text-[11px] text-neutral-400 border-t border-[#222] pt-2">
              BUILD BETTER TOMORROW
            </div>
          </div>

          {/* Navigation Groups */}
          <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
            {navGroups.map((group, gIdx) => {
              const allowedItems = group.items.filter((item) => {
                if (normalizedUserRole === 'SUPER_ADMIN') return true;
                return item.roles.includes(normalizedUserRole);
              });

              if (allowedItems.length === 0) return null;

              return (
                <div key={gIdx} className="space-y-1">
                  <div className="px-3 text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1">
                    {group.groupTitle}
                  </div>
                  {allowedItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = currentPage === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          onNavigate(item.key);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                          isActive
                            ? 'bg-gradient-to-r from-[#C6A15B]/20 to-[#C6A15B]/5 text-[#E6C687] border-s-2 border-[#C6A15B] font-semibold'
                            : 'text-neutral-400 hover:text-white hover:bg-[#1A1A1A]'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#C6A15B]' : 'text-neutral-400'}`} />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </nav>

          {/* Current Staff Card & Logout */}
          <div className="p-4 border-t border-[#242424] bg-[#111111]">
            <div className="mb-3">
              <span className={`inline-block text-[11px] px-2.5 py-0.5 rounded-full border ${roleInfo.bg} mb-1 font-medium`}>
                {roleInfo.label}
              </span>
              <div className="text-xs font-bold text-white truncate">
                {user?.fullName || bi('مسؤول النظام', 'System Admin')}
              </div>
              <div className="text-[11px] text-neutral-400 truncate">{user?.email}</div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-[#222]">
              <button
                type="button"
                onClick={onExitAdmin}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#1D1D1D] hover:bg-[#252525] text-xs text-neutral-300 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#C6A15B]" />
                <span>{bi('الموقع', 'Website')}</span>
              </button>
              <button
                type="button"
                onClick={() => logout()}
                className="flex items-center justify-center p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs transition-colors"
                title={bi('تسجيل الخروج', 'Sign Out')}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Desktop Top Header */}
          <header className="hidden lg:flex bg-[#141414] border-b border-[#242424] px-8 py-4 items-center justify-between sticky top-0 z-30">
            <div className="flex items-center gap-4">
              <span className="text-xs font-mono text-neutral-500">
                {bi('حالة النظام:', 'SYSTEM STATUS:')}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>{bi('كافة الأنظمة تعمل', 'ALL OPERATIONS ONLINE')}</span>
              </span>
              <span className="text-xs text-neutral-600">|</span>
              <span className="text-xs text-neutral-400">
                {formatDate(new Date(), { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <LanguageSwitcher />

              <span className={`text-xs px-2.5 py-1 rounded-full border ${roleInfo.bg}`}>
                {roleInfo.label}
              </span>
              <div className="flex items-center gap-2.5 ps-4 border-s border-[#2A2A2A]">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#9B7D3B] to-[#E6C687] text-black font-extrabold text-xs flex items-center justify-center shadow">
                  {user?.fullName ? user.fullName[0] : 'A'}
                </div>
                <div className="text-start">
                  <span className="text-xs font-bold text-white block">{user?.fullName}</span>
                  <span className="text-[10px] text-neutral-400 block">{user?.email}</span>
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
