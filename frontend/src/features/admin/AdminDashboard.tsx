import React, { useState, useEffect } from 'react';
import {
  Users,
  ShieldCheck,
  TrendingUp,
  FileCheck2,
  Clock,
  AlertTriangle,
  LifeBuoy,
  Activity,
  ArrowUpRight,
  RefreshCw
} from 'lucide-react';
import { adminApi } from '../../services/api';

interface AdminDashboardProps {
  onNavigate: (page: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigate }) => {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.getDashboardStats();
      setData(res);
    } catch (err) {
      console.error('Failed to load admin stats', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-2 border-[#C6A15B] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const { kpis, recentAssessments, recentTickets, recentAudit } = data;

  const kpiCards = [
    {
      title: 'إجمالي العملاء المسجلين',
      value: kpis.totalClients,
      sub: 'عملاء ونماذج أعمال معتمدة',
      icon: Users,
      action: () => onNavigate('customers'),
      color: 'text-blue-400'
    },
    {
      title: 'الاشتراكات النشطة',
      value: kpis.activeSubscriptions,
      sub: 'خطط فحص واستشارات سارية',
      icon: ShieldCheck,
      action: () => onNavigate('subscriptions'),
      color: 'text-emerald-400'
    },
    {
      title: 'طلبات الفحص قيد المراجعة',
      value: kpis.pendingReviews,
      sub: `${kpis.overdueCount} متجاوزة موعد SLA`,
      icon: Clock,
      action: () => onNavigate('assessments'),
      color: kpis.overdueCount > 0 ? 'text-amber-400' : 'text-[#C6A15B]'
    },
    {
      title: 'التقارير المعتمدة والمسلمة',
      value: kpis.reportsDeliveredMonth,
      sub: 'تقارير فحص تسرب الإيرادات',
      icon: FileCheck2,
      action: () => onNavigate('assessments'),
      color: 'text-purple-400'
    },
    {
      title: 'إجمالي الإيرادات المحصلة',
      value: `${(kpis.totalRevenue || 0).toLocaleString()} SAR`,
      sub: 'عبر الدفع الإلكتروني المؤكد',
      icon: TrendingUp,
      action: () => onNavigate('subscriptions'),
      color: 'text-[#E6C687]'
    },
    {
      title: 'نسبة الالتزام بـ SLA',
      value: `${kpis.slaComplianceRate}%`,
      sub: 'تسليم التقارير خلال الموعد',
      icon: Activity,
      action: () => onNavigate('assessments'),
      color: 'text-emerald-400'
    }
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-[#191919] via-[#161616] to-[#191919] p-6 rounded-2xl border border-[#2A2A2A]">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <span>لوحة المؤشرات والعمليات المركزية</span>
            <span className="text-xs bg-[#C6A15B]/20 text-[#C6A15B] px-2 py-0.5 rounded font-mono">LIVE OPS</span>
          </h1>
          <p className="text-sm text-neutral-400 mt-1">
            متابعة فورية لتدفق طلبات فحص الشركات، مؤشرات الالتزام الزمني، واعتماد التقارير التشخيصية.
          </p>
        </div>
        <button
          onClick={fetchStats}
          className="flex items-center gap-2 px-4 py-2 bg-[#222] hover:bg-[#2A2A2A] text-neutral-300 rounded-xl text-xs font-semibold border border-[#333] transition-all self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#C6A15B]" />
          <span>تحديث البيانات</span>
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              onClick={card.action}
              className="bg-[#181818] p-5 rounded-2xl border border-[#262626] hover:border-[#C6A15B]/40 transition-all cursor-pointer group shadow-sm flex flex-col justify-between"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs text-neutral-400 font-medium block">{card.title}</span>
                  <div className={`text-2xl font-black ${card.color} mt-2`}>{card.value}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-[#202020] border border-[#2D2D2D] text-neutral-400 group-hover:text-[#C6A15B] transition-colors">
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-[#222] text-xs">
                <span className="text-neutral-500">{card.sub}</span>
                <span className="text-[#C6A15B] flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span>عرض</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Two Column Layout: Recent Requests & Recent Tickets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Assessment Requests */}
        <div className="bg-[#181818] rounded-2xl border border-[#262626] p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#C6A15B]" />
              <span>أحدث طلبات الفحص المقدمة</span>
            </h2>
            <button
              onClick={() => onNavigate('assessments')}
              className="text-xs text-[#C6A15B] hover:underline"
            >
              عرض الكل ({kpis.pendingReviews})
            </button>
          </div>

          <div className="space-y-3 flex-1">
            {recentAssessments.length === 0 ? (
              <div className="text-center py-8 text-neutral-500 text-xs">لا توجد طلبات فحص جديدة</div>
            ) : (
              recentAssessments.map((a: any) => (
                <div
                  key={a.id}
                  onClick={() => onNavigate('assessments')}
                  className="p-3.5 rounded-xl bg-[#1D1D1D] border border-[#292929] hover:border-[#C6A15B]/30 transition-all cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-white">
                      {a.companyName || a.sectorName || 'طلب فحص جديد'}
                    </div>
                    <div className="text-[11px] text-neutral-400 mt-0.5">
                      القطاع: {a.sectorName || 'قطاع الأعمال'} • {a.totalAnswersCount} إجابة مدققة
                    </div>
                  </div>
                  <div className="text-end">
                    <span className="inline-block text-[10px] px-2 py-0.5 rounded bg-[#C6A15B]/10 text-[#C6A15B] border border-[#C6A15B]/20 font-medium">
                      {a.reviewStage || a.status}
                    </span>
                    <div className="text-[10px] text-neutral-500 mt-1">
                      {a.createdAt ? new Date(a.createdAt).toLocaleDateString('ar-EG') : ''}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Support Tickets & SLA Alerts */}
        <div className="bg-[#181818] rounded-2xl border border-[#262626] p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <LifeBuoy className="w-4 h-4 text-[#C6A15B]" />
              <span>تذاكر الدعم واستفسارات العملاء</span>
            </h2>
            <button
              onClick={() => onNavigate('tickets')}
              className="text-xs text-[#C6A15B] hover:underline"
            >
              عرض الكل ({kpis.openTickets})
            </button>
          </div>

          <div className="space-y-3 flex-1">
            {recentTickets.length === 0 ? (
              <div className="text-center py-8 text-neutral-500 text-xs">لا توجد تذاكر دعم مفتوحة</div>
            ) : (
              recentTickets.map((t: any) => (
                <div
                  key={t.id}
                  onClick={() => onNavigate('tickets')}
                  className="p-3.5 rounded-xl bg-[#1D1D1D] border border-[#292929] hover:border-[#C6A15B]/30 transition-all cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-white truncate max-w-xs">{t.subject}</div>
                    <div className="text-[11px] text-neutral-400 mt-0.5">
                      العميل: {t.customerName || 'عميل'} • رقم التذكرة: {t.ticketNumber}
                    </div>
                  </div>
                  <div className="text-end">
                    <span className={`inline-block text-[10px] px-2 py-0.5 rounded font-medium ${
                      t.priority === 'urgent' || t.priority === 'high' 
                        ? 'bg-red-500/10 text-red-400 border border-red-500/20' 
                        : 'bg-neutral-800 text-neutral-300'
                    }`}>
                      {t.status === 'open' ? 'قيد الانتظار' : t.status}
                    </span>
                    <div className="text-[10px] text-neutral-500 mt-1">
                      {t.createdAt ? new Date(t.createdAt).toLocaleDateString('ar-EG') : ''}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Audit Log Stream */}
      <div className="bg-[#181818] rounded-2xl border border-[#262626] p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#C6A15B]" />
            <span>سجل العمليات والرقابة الإدارية الفوري (Live Audit Log)</span>
          </h2>
          <button
            onClick={() => onNavigate('audit')}
            className="text-xs text-[#C6A15B] hover:underline"
          >
            عرض الأرشيف الكامل
          </button>
        </div>

        <div className="divide-y divide-[#222]">
          {recentAudit.map((log: any) => (
            <div key={log.id} className="py-2.5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-[#C6A15B]" />
                <span className="font-mono text-neutral-300 font-semibold">{log.action}</span>
                <span className="text-neutral-500">بواسطة: {log.userName || 'SYSTEM'}</span>
              </div>
              <span className="text-neutral-500 text-[11px]">
                {log.createdAt ? new Date(log.createdAt).toLocaleTimeString('ar-EG') : ''}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
