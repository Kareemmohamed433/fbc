import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Hourglass,
  ShieldCheck,
  FileSearch,
  BarChart3,
  FileText,
  AlertCircle,
  ArrowLeft,
  ArrowRight
} from 'lucide-react';
import { assessmentApi } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { TrackingStatus } from '../../types';

interface TrackingPageProps {
  onNavigateToReports?: () => void;
  onNavigateToAssessment?: () => void;
}

const STEP_TITLE_EN: Record<string, string> = {
  draft: 'Diagnostic Assessment Completion',
  submitted: 'Submission & 24h SLA Activation',
  under_review: 'Technical Audit & Verification',
  analyzing: 'Revenue Leakage Analysis',
  report_prep: 'Executive Report Preparation',
  completed: 'Report Approved & Ready',
};

const STEP_DESC_EN: Record<string, string> = {
  draft: 'Complete operational indicators and submit your diagnostic answers through the portal.',
  submitted: 'Answers received and approved, initiating the 24-hour executive SLA countdown.',
  under_review: 'Cross-checking figures, verifying key indicators, and measuring case frequency.',
  analyzing: 'Generating the Revenue Leakage Map and return-on-source efficiency.',
  report_prep: 'Drafting actionable recommendations and the execution priority matrix.',
  completed: 'Issuing the certified PDF report and scheduling the strategic review session.',
};

export const TrackingPage: React.FC<TrackingPageProps> = ({
  onNavigateToReports,
  onNavigateToAssessment
}) => {
  const { lang, isRtl, bi, formatDateTime, formatNumber } = useLanguage();
  const [tracking, setTracking] = useState<TrackingStatus | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTracking();
  }, []);

  const fetchTracking = async () => {
    try {
      setIsLoading(true);
      const res = await assessmentApi.getTracking();
      setTracking(res);
    } catch (err: any) {
      setError(err.message || bi('فشل تحميل بيانات متابعة الفحص', 'Failed to load audit tracking data'));
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-2 border-[#dfba73] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-mono text-[#dfba73]">
          {bi('جاري جلب حالة الفحص والـ SLA...', 'Loading audit & SLA status...')}
        </p>
      </div>
    );
  }

  if (error || !tracking) {
    return (
      <div className="p-6 rounded-2xl bg-[#191919] border border-red-500/30 text-red-200">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-400" />
          <p>{error || bi('لا تتوفر بيانات متابعة حالياً', 'No tracking data available currently')}</p>
        </div>
      </div>
    );
  }

  const ForwardArrow = isRtl ? ArrowLeft : ArrowRight;

  const getStepIcon = (key: string, isCompleted: boolean, isCurrent: boolean) => {
    const colorClass = isCompleted
      ? 'text-emerald-400'
      : isCurrent
        ? 'text-accent-gold animate-pulse'
        : 'text-ivory-500';

    switch (key) {
      case 'draft': return <FileText className={`w-5 h-5 ${colorClass}`} />;
      case 'submitted': return <CheckCircle2 className={`w-5 h-5 ${colorClass}`} />;
      case 'under_review': return <FileSearch className={`w-5 h-5 ${colorClass}`} />;
      case 'analyzing': return <BarChart3 className={`w-5 h-5 ${colorClass}`} />;
      case 'report_prep': return <Hourglass className={`w-5 h-5 ${colorClass}`} />;
      case 'completed': return <ShieldCheck className={`w-5 h-5 ${colorClass}`} />;
      default: return <Clock className={`w-5 h-5 ${colorClass}`} />;
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* 1. SLA Countdown & Header */}
      <div className="rounded-2xl p-6 sm:p-8 bg-gradient-to-r from-[#191919] via-[#161619] to-[#121214] border border-[#dfba73]/30 shadow-dark-card relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="text-xs font-mono text-[#dfba73] tracking-widest uppercase">
              {bi('نظام ضمان مستوى الخدمة | 24-HOUR SLA TRACKER', 'SERVICE LEVEL GUARANTEE | 24-HOUR SLA TRACKER')}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ivory-100 font-heading">
              {bi('متابعة الفحص ومسار إعداد التقرير التشخيصي', 'Audit Tracking & Diagnostic Report Pipeline')}
            </h1>
            <p className="text-xs sm:text-sm text-ivory-300 max-w-xl leading-relaxed">
              {bi(
                'تتابع قيادة F.B.C التنفيذية كافة مراحل التدقيق والتحليل بدقة لضمان صدور تقريرك قبل انقضاء الـ SLA المعتمد.',
                'F.B.C executive leadership tracks every audit and analysis stage to ensure your report is delivered within the committed 24-hour SLA.'
              )}
            </p>
          </div>

          {/* SLA Counter Badge */}
          {tracking.status !== 'not_started' && tracking.status !== 'draft' && (
            <div className="p-5 rounded-2xl bg-[#101010] border border-[#dfba73]/40 flex flex-col items-center justify-center text-center shrink-0 min-w-[200px]">
              <span className="text-xs font-mono text-ivory-400 mb-1">
                {bi('الزمن المتبقي للتسليم:', 'Time Remaining to Delivery:')}
              </span>
              <div className="text-3xl font-extrabold font-mono text-gold-gradient">
                {tracking.remainingSlaHours > 0
                  ? `${formatNumber(tracking.remainingSlaHours)} ${bi('ساعة', 'hrs')}`
                  : bi('مكتمل ومعتمد', 'Completed & Approved')}
              </div>
              <span className="text-[11px] text-ivory-400 mt-1">
                {bi('تاريخ التسليم:', 'Delivery Date:')}{' '}
                {tracking.expectedDeliveryDate ? formatDateTime(tracking.expectedDeliveryDate) : '—'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 2. Timeline Step-by-Step Progress */}
      <div className="rounded-2xl p-6 sm:p-8 bg-[#191919] border border-[var(--border-subtle)] space-y-6">
        <h2 className="text-lg font-bold text-ivory-100 font-heading border-b border-[var(--border-subtle)] pb-4">
          {bi('المراحل التنفيذية لدورة الفحص التجاري', 'Executive Stages of the Business Diagnostic Cycle')}
        </h2>

        <div className="space-y-6 relative before:absolute before:inset-y-0 before:start-6 before:w-0.5 before:bg-[var(--border-subtle)]">
          {tracking.steps.map((step, idx) => {
            const stepTitle = lang === 'en' ? (STEP_TITLE_EN[step.key] || step.titleAr) : step.titleAr;
            return (
              <div key={step.key} className="relative flex items-start gap-4 ps-2">
                {/* Step Circle Indicator */}
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 z-10 transition-all ${
                    step.isCompleted
                      ? 'bg-emerald-500/20 border-2 border-emerald-400 text-emerald-400'
                      : step.isCurrent
                        ? 'bg-[#dfba73]/20 border-2 border-[#dfba73] text-accent-gold shadow-gold-sm'
                        : 'bg-[#101010] border-2 border-ivory-500/30 text-ivory-500'
                  }`}
                >
                  {getStepIcon(step.key, step.isCompleted, step.isCurrent)}
                </div>

                {/* Step Content */}
                <div
                  className={`flex-1 p-4 rounded-xl border transition-all ${
                    step.isCurrent
                      ? 'bg-[#121216] border-[#dfba73]/40 shadow-sm'
                      : 'bg-[#101010] border-[var(--border-subtle)]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                    <h3 className={`text-sm font-bold ${step.isCurrent ? 'text-[#dfba73]' : 'text-ivory-100'}`}>
                      {bi(`المرحلة ${idx + 1}: ${stepTitle}`, `Stage ${idx + 1}: ${stepTitle}`)}
                    </h3>
                    <span className="text-[11px] font-mono text-ivory-400">
                      {step.isCompleted
                        ? bi('✓ مكتملة', '✓ Completed')
                        : step.isCurrent
                          ? bi('⚡ قيد التنفيذ الآن', '⚡ In Progress')
                          : bi('في الانتظار', 'Pending')}
                    </span>
                  </div>

                  <p className="text-xs text-ivory-300 leading-relaxed">
                    {lang === 'en' ? (
                      STEP_DESC_EN[step.key] || ''
                    ) : (
                      <>
                        {idx === 0 && 'تعبئة مؤشرات الواقع التشغيلي وإرسال الإجابات عبر البوابة.'}
                        {idx === 1 && 'اعتماد واستلام الإجابات وبدء عداد الـ SLA التنفيذي (24 ساعة).'}
                        {idx === 2 && 'مطابقة الأرقام والتحقق من المؤشرات الحيوية وحساب تكرار الحالات.'}
                        {idx === 3 && 'استخراج خريطة تسرب الإيرادات (Revenue Leakage Map) ومعدل العائد على المصادر.'}
                        {idx === 4 && 'صياغة التوصيات الإجرائية المحددة ومصفوفة الأولوية والتنفيذ.'}
                        {idx === 5 && 'إصدار ملف الـ PDF المعتمد وتحديد موعد الجلسة الاستراتيجية لمناقشة النتائج.'}
                      </>
                    )}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Action Button depending on status */}
        <div className="pt-6 border-t border-[var(--border-subtle)] flex items-center justify-between">
          {tracking.status === 'draft' || tracking.status === 'not_started' ? (
            <button
              onClick={onNavigateToAssessment}
              className="btn-primary-gold px-6 py-3 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm"
            >
              <span>{bi('استكمال أسئلة الفحص', 'Continue Assessment Questions')}</span>
              <ForwardArrow className="w-4 h-4" />
            </button>
          ) : tracking.status === 'completed' ? (
            <button
              onClick={onNavigateToReports}
              className="btn-primary-gold px-6 py-3 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm"
            >
              <span>{bi('استعراض التقرير المعتمد', 'View Approved Report')}</span>
              <FileText className="w-4 h-4" />
            </button>
          ) : (
            <div className="flex items-center gap-2 text-xs font-mono text-[#dfba73]">
              <span className="w-2 h-2 rounded-full bg-[#dfba73] animate-ping" />
              <span>
                {bi(
                  'فريق التحليل يراجع بياناتك حالياً. سيصلك إشعار فوري فور جهوزية التقرير.',
                  'Our analysis team is currently reviewing your data. You will be notified as soon as your report is ready.'
                )}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
