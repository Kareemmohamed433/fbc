import React, { useEffect, useState } from 'react';
import {
  Building2,
  FileText,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  Activity,
  Zap
} from 'lucide-react';
import { clientApi } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { DashboardSummary } from '../../types';
import { AssessmentDocumentsSection } from '../../components/common/AssessmentDocumentsSection';

interface DashboardPageProps {
  onNavigate: (page: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { lang, isRtl, bi, formatDate, formatNumber } = useLanguage();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setIsLoading(true);
        const res = await clientApi.getDashboard();
        setData(res);
      } catch (err: any) {
        setError(err.message || bi('فشل تحميل بيانات لوحة التحكم', 'Failed to load dashboard data'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-ivory-300">
        <div className="w-10 h-10 border-2 border-[#dfba73] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-mono text-[#dfba73]">
          {bi('جاري تحميل بيانات لوحة التحكم...', 'Loading dashboard data...')}
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-2xl bg-red-950/30 border border-red-500/30 text-red-200">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-400" />
          <p className="font-bold">{error || bi('حدث خطأ في تحميل البيانات', 'An error occurred while loading data')}</p>
        </div>
      </div>
    );
  }

  const sub = data.subscription;
  const assessment = data.assessment;
  const latestReport = data.latestReport;
  const ForwardArrow = isRtl ? ArrowLeft : ArrowRight;

  // Status badge styling helper
  const getSubBadge = () => {
    if (!sub || sub.status === 'pending') {
      return (
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
          {bi('في انتظار السداد والتفعيل', 'Pending Payment & Activation')}
        </span>
      );
    }
    if (sub.isExpired) {
      return (
        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-red-500/15 text-red-300 border border-red-500/30">
          {bi('منتهي الصلاحية', 'Expired')}
        </span>
      );
    }
    return (
      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
        {bi('نشط ومفعّل', 'Active')}
      </span>
    );
  };

  const getAssessmentStatusLabel = (status?: string) => {
    switch (status) {
      case 'draft':
        return bi('مسودة (قيد التعبئة)', 'Draft (In Progress)');
      case 'submitted':
        return bi('تم التسليم (قيد التدقيق)', 'Submitted (Under Audit)');
      case 'under_review':
        return bi('قيد المراجعة الفنية', 'Under Technical Review');
      case 'analyzing':
        return bi('جاري تحليل الإيرادات', 'Analyzing Revenue Leakage');
      case 'report_prep':
        return bi('إعداد التقرير النهائي', 'Preparing Final Report');
      case 'completed':
        return bi('مكتمل ومعتمد', 'Completed & Approved');
      default:
        return bi('لم يبدأ بعد', 'Not Started Yet');
    }
  };

  const getPrimaryActionLabel = () => {
    if (lang === 'ar') return data.primaryAction.titleAr;
    const link = data.primaryAction.link || '';
    if (link.includes('assessment')) return 'Start / Continue Assessment';
    if (link.includes('tracking')) return 'Track Audit & SLA Progress';
    if (link.includes('reports')) return 'View Diagnostic Report';
    if (link.includes('subscription')) return 'Manage Subscription';
    return data.primaryAction.titleAr;
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* 1. Executive Welcome & Priority Action Card */}
      <div className="relative rounded-2xl p-6 sm:p-8 bg-gradient-to-r from-[#191919] to-[#141417] border border-[#dfba73]/30 shadow-dark-card overflow-hidden">
        <div className="absolute top-0 inset-inline-end-0 w-72 h-72 bg-[#dfba73]/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-xs font-mono tracking-widest text-[#dfba73] uppercase">
                {bi('بوابة العملاء التنفيذية | F.B.C CONSULTING', 'EXECUTIVE CLIENT PORTAL | F.B.C CONSULTING')}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-ivory-100 font-heading">
              {bi(`مرحباً بك، أستاذ ${data.clientName}`, `Welcome back, ${data.clientName}`)}
            </h1>

            <p className="text-sm text-ivory-300 leading-relaxed max-w-2xl">
              {bi(
                <>
                  تتابع منصة F.B.C مسار تدقيق وفحص إيرادات شركتك (<strong className="text-ivory-100">{data.companyName}</strong>) في قطاع <strong className="text-[#dfba73]">{data.sectorName}</strong>.
                </> as any,
                ''
              )}
              {lang === 'ar' ? (
                <>
                  تتابع منصة F.B.C مسار تدقيق وفحص إيرادات شركتك (<strong className="text-ivory-100">{data.companyName}</strong>) في قطاع <strong className="text-[#dfba73]">{data.sectorName}</strong>.
                </>
              ) : (
                <>
                  F.B.C platform is tracking the revenue audit for <strong className="text-ivory-100">{data.companyName}</strong> in the <strong className="text-[#dfba73]">{data.sectorName}</strong> sector.
                </>
              )}
            </p>
          </div>

          {/* Primary Action Button */}
          <button
            onClick={() => {
              if (data.primaryAction.link.includes('assessment')) onNavigate('assessment');
              else if (data.primaryAction.link.includes('tracking')) onNavigate('tracking');
              else if (data.primaryAction.link.includes('reports')) onNavigate('reports');
              else if (data.primaryAction.link.includes('subscription')) onNavigate('subscription');
            }}
            className="btn-primary-gold flex items-center justify-center gap-3 px-6 py-4 rounded-xl font-bold text-sm shadow-gold-sm hover:scale-[1.02] active:scale-95 transition-all shrink-0"
          >
            <Sparkles className="w-4 h-4 text-[#070709]" />
            <span>{getPrimaryActionLabel()}</span>
            <ForwardArrow className="w-4 h-4 text-[#070709]" />
          </button>
        </div>
      </div>

      {/* 2. Key Metrics & Status Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Card A: Company & Sector */}
        <div className="rounded-2xl p-5 bg-[#191919] border border-[var(--border-subtle)] hover:border-[#dfba73]/40 transition-colors">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-ivory-400 font-mono">{bi('الشركة والقطاع', 'Company & Sector')}</span>
            <div className="w-9 h-9 rounded-xl bg-[#dfba73]/10 flex items-center justify-center text-accent-gold">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-base font-bold text-ivory-100 truncate">{data.companyName}</h3>
          <p className="text-xs text-[#dfba73] mt-1 font-semibold">{data.sectorName}</p>
          <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] text-[11px] text-ivory-400">
            {bi('الدولة:', 'Country:')} {data.countryName} ({data.currencyCode})
          </div>
        </div>

        {/* Card B: Subscription Status & Expiration */}
        <div className="rounded-2xl p-5 bg-[#191919] border border-[var(--border-subtle)] hover:border-[#dfba73]/40 transition-colors">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-ivory-400 font-mono">{bi('حالة الاشتراك', 'Subscription Status')}</span>
            <div className="w-9 h-9 rounded-xl bg-[#dfba73]/10 flex items-center justify-center text-accent-gold">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mb-2">{getSubBadge()}</div>
          <h3 className="text-sm font-bold text-ivory-100 mt-1 truncate">
            {lang === 'en' ? (sub?.plan?.nameEn || sub?.plan?.nameAr || 'No Active Plan') : (sub?.plan?.nameAr || 'لا توجد باقة نشطة')}
          </h3>
          <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-ivory-400">
            <span>{bi('الأيام المتبقية:', 'Remaining Days:')}</span>
            <span className="font-bold text-[#dfba73]">
              {formatNumber(sub?.remainingDays || 0)} {bi('يوم', 'days')}
            </span>
          </div>
        </div>

        {/* Card C: Assessment State & SLA */}
        <div className="rounded-2xl p-5 bg-[#191919] border border-[var(--border-subtle)] hover:border-[#dfba73]/40 transition-colors">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-ivory-400 font-mono">{bi('الفحص والـ SLA', 'Audit & SLA')}</span>
            <div className="w-9 h-9 rounded-xl bg-[#dfba73]/10 flex items-center justify-center text-accent-gold">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-base font-bold text-ivory-100">
            {getAssessmentStatusLabel(assessment?.status)}
          </h3>
          <p className="text-xs text-ivory-300 mt-1">
            {assessment?.submissionDate
              ? `${bi('تاريخ التسليم:', 'Submitted:')} ${formatDate(assessment.submissionDate)}`
              : bi('لم يتم التسليم بعد', 'Not submitted yet')}
          </p>
          <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-ivory-400">
            <span>{bi('متبقي من الـ SLA:', 'Remaining SLA:')}</span>
            <span className="font-bold text-[#dfba73]">
              {assessment?.remainingSlaHours
                ? `${formatNumber(assessment.remainingSlaHours)} ${bi('ساعة', 'hrs')}`
                : '—'}
            </span>
          </div>
        </div>

        {/* Card D: Latest Diagnostic Report */}
        <div className="rounded-2xl p-5 bg-[#191919] border border-[var(--border-subtle)] hover:border-[#dfba73]/40 transition-colors">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-ivory-400 font-mono">{bi('التقرير التشخيصي', 'Diagnostic Report')}</span>
            <div className="w-9 h-9 rounded-xl bg-[#dfba73]/10 flex items-center justify-center text-accent-gold">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <h3 className="text-sm font-bold text-ivory-100 truncate">
            {latestReport ? latestReport.title : bi('قيد الإعداد', 'In Preparation')}
          </h3>
          <p className="text-xs text-[#dfba73] mt-1 font-semibold">
            {latestReport
              ? `${bi('النتيجة:', 'Score:')} ${formatNumber(latestReport.scoreOverall)}/100`
              : bi('يصدر خلال 24 ساعة من التسليم', 'Issued within 24h of submission')}
          </p>
          <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-ivory-400">
            <span>{bi('حالة الاعتماد:', 'Approval Status:')}</span>
            <span className="text-emerald-400 font-semibold">
              {latestReport ? bi('معتمد ومتاح', 'Approved & Ready') : bi('في الانتظار', 'Pending')}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Detailed Guidance & Workflow Checklist */}
      <div className="rounded-2xl p-6 sm:p-8 bg-[#191919] border border-[var(--border-subtle)]">
        <h2 className="text-lg font-bold text-ivory-100 font-heading mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-accent-gold" />
          <span>{bi('خطوات رحلتك مع منظومة CGI-OS™ التشخيصية', 'Your Journey with the CGI-OS™ Diagnostic System')}</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-4 rounded-xl bg-[#101010] border border-[var(--border-subtle)]">
            <div className="w-8 h-8 rounded-lg bg-[#dfba73]/10 text-accent-gold flex items-center justify-center font-bold text-sm mb-3">
              1
            </div>
            <h4 className="text-sm font-bold text-ivory-100 mb-1">
              {bi('تعبئة أسئلة الفحص الميداني', 'Complete the Diagnostic Assessment')}
            </h4>
            <p className="text-xs text-ivory-300 leading-relaxed">
              {bi(
                '30 سؤالاً مقسمة على 6 مراحل تشغيلية تغطي دورة الإيراد كاملة من الطلب وحتى التحصيل والاسترداد.',
                '30 questions across 6 operational stages covering the full revenue lifecycle from demand to collection and recovery.'
              )}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#101010] border border-[var(--border-subtle)]">
            <div className="w-8 h-8 rounded-lg bg-[#dfba73]/10 text-accent-gold flex items-center justify-center font-bold text-sm mb-3">
              2
            </div>
            <h4 className="text-sm font-bold text-ivory-100 mb-1">
              {bi('التدقيق والحساب خلال 24 ساعة', 'Audit & Calculation Within 24 Hours')}
            </h4>
            <p className="text-xs text-ivory-300 leading-relaxed">
              {bi(
                'يقوم خبراء F.B.C بتدقيق الإجابات وحساب نسبة التسرب وقيمة الفرص المحتملة وفق معادلات CGI-OS™ المعتمدة.',
                'F.B.C experts audit your answers and calculate leakage rates and recovery opportunities using certified CGI-OS™ formulas.'
              )}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#101010] border border-[var(--border-subtle)]">
            <div className="w-8 h-8 rounded-lg bg-[#dfba73]/10 text-accent-gold flex items-center justify-center font-bold text-sm mb-3">
              3
            </div>
            <h4 className="text-sm font-bold text-ivory-100 mb-1">
              {bi('التقرير التنفيذي وجلسة الحسم', 'Executive Report & Strategy Session')}
            </h4>
            <p className="text-xs text-ivory-300 leading-relaxed">
              {bi(
                'استلام التقرير التشخيصي المفصل مع 3 إجراءات فورية لوقف تسرب الإيراد خلال أول 7 أيام.',
                'Receive your detailed diagnostic report with 3 immediate actions to stop revenue leakage within the first 7 days.'
              )}
            </p>
          </div>
        </div>
      </div>

      {/* 4. Assessment Documents & Attachments Section */}
      <div className="rounded-2xl p-6 sm:p-8 bg-[#191919] border border-[var(--border-subtle)]">
        <AssessmentDocumentsSection />
      </div>
    </div>
  );
};
