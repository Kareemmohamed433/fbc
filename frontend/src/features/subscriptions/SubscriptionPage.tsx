import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { subscriptionApi } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { Subscription, SubscriptionPlan } from '../../types';

export const SubscriptionPage: React.FC = () => {
  const { lang, bi, formatDate, formatNumber } = useLanguage();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchSubscriptionData();
  }, []);

  const fetchSubscriptionData = async () => {
    try {
      setIsLoading(true);
      const subRes = await subscriptionApi.getCurrent();
      setSubscription(subRes.subscription);

      const countryId = subRes.subscription?.countryId || 'EG';
      const plansRes = await subscriptionApi.getPlans(countryId);
      setPlans(plansRes.plans);
    } catch (err: any) {
      setErrorMessage(err.message || bi('فشل تحميل بيانات الاشتراك', 'Failed to load subscription details'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmPendingPayment = async () => {
    if (!subscription) return;
    try {
      setIsProcessing(true);
      setErrorMessage(null);
      const res = await subscriptionApi.confirmPayment({
        subscriptionId: subscription.id,
        paymentMethod: 'card'
      });
      setSubscription(res.subscription);
      setSuccessMessage(bi('تم تأكيد السداد وتفعيل اشتراكك بنجاح!', 'Payment confirmed and subscription activated!'));
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setErrorMessage(err.message || bi('فشل تأكيد عملية الدفع', 'Payment confirmation failed'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRenewOrUpgrade = async (planId: string) => {
    try {
      setIsProcessing(true);
      setErrorMessage(null);
      const res = await subscriptionApi.renew({
        planId,
        countryId: subscription?.countryId || 'EG'
      });
      const confirmRes = await subscriptionApi.confirmPayment({
        subscriptionId: res.subscription.id,
        paymentMethod: 'card'
      });
      setSubscription(confirmRes.subscription);
      setSuccessMessage(bi('تم تجديد الباقة وتفعيل الاشتراك بنجاح!', 'Plan renewed and subscription activated!'));
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      setErrorMessage(err.message || bi('فشل تجديد الاشتراك', 'Failed to renew subscription'));
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-2 border-[#dfba73] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-mono text-[#dfba73]">
          {bi('جاري تحميل تفاصيل باقتك واشتراكك...', 'Loading subscription details...')}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Header */}
      <div className="rounded-2xl p-6 sm:p-8 bg-[#191919] border border-[var(--border-subtle)]">
        <span className="text-xs font-mono text-[#dfba73] tracking-widest uppercase">
          {bi('إدارة باقات النمو التجاري', 'BUSINESS GROWTH PLANS')}
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ivory-100 font-heading mt-1">
          {bi('تفاصيل الاشتراك والباقة الحالية', 'Subscription & Current Plan Details')}
        </h1>
        <p className="text-xs sm:text-sm text-ivory-300 mt-2 max-w-2xl leading-relaxed">
          {bi(
            'تمنحك باقة F.B.C وصولاً حصرياً لمنظومة CGI-OS™ لتشخيص تسرب الإيرادات، وتتبع مؤشرات الأداء، واستشارات النمو التجاري المستدام.',
            'Your F.B.C plan grants exclusive access to the CGI-OS™ revenue leakage diagnostic system, KPI tracking, and sustainable growth advisory.'
          )}
        </p>
      </div>

      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Current Subscription Card */}
      {subscription && (
        <div className="rounded-2xl p-6 sm:p-8 bg-gradient-to-r from-[#191919] to-[#141418] border border-[#dfba73]/40 shadow-dark-card space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-mono text-[#dfba73]">
                  {bi('الباقة المفعلة حالياً', 'Current Active Plan')}
                </span>
                {subscription.status === 'active' ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    {bi('نشط ومفعّل', 'Active')}
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    {bi('في انتظار السداد', 'Pending Payment')}
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-ivory-100 font-heading">
                {lang === 'en'
                  ? (subscription.plan?.nameEn || subscription.plan?.nameAr || 'Business Diagnostic Session')
                  : (subscription.plan?.nameAr || 'جلسة التشخيص التجاري')}
              </h2>
            </div>

            <div className="text-start sm:text-end">
              <span className="text-xs text-ivory-400 block font-mono">
                {bi('قيمة الباقة الرسمية', 'Official Plan Amount')}
              </span>
              <span className="text-2xl font-extrabold text-gold-gradient font-mono">
                {formatNumber(subscription.pricePaid)} {subscription.currencySymbol || subscription.currencyCode}
              </span>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-[#101010] border border-[var(--border-subtle)]">
              <span className="text-[11px] text-ivory-400 block font-mono">
                {bi('قطاع النشاط', 'Business Sector')}
              </span>
              <span className="text-xs font-bold text-ivory-100 mt-1 block">
                {subscription.sectorName || bi('قطاع معتمد', 'Certified Sector')}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-[#101010] border border-[var(--border-subtle)]">
              <span className="text-[11px] text-ivory-400 block font-mono">
                {bi('الدولة والعملة', 'Country & Currency')}
              </span>
              <span className="text-xs font-bold text-ivory-100 mt-1 block">
                {subscription.countryName} ({subscription.currencyCode})
              </span>
            </div>

            <div className="p-4 rounded-xl bg-[#101010] border border-[var(--border-subtle)]">
              <span className="text-[11px] text-ivory-400 block font-mono">
                {bi('تاريخ الانتهاء', 'Expiration Date')}
              </span>
              <span className="text-xs font-bold text-ivory-100 mt-1 block">
                {subscription.endDate
                  ? formatDate(subscription.endDate)
                  : bi('فور تأكيد السداد', 'Upon payment confirmation')}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-[#101010] border border-[var(--border-subtle)]">
              <span className="text-[11px] text-ivory-400 block font-mono">
                {bi('الأيام المتبقية', 'Remaining Days')}
              </span>
              <span className="text-base font-extrabold text-[#dfba73] font-mono mt-0.5 block">
                {formatNumber(subscription.remainingDays)} {bi('يوم', 'days')}
              </span>
            </div>
          </div>

          {/* Complete Pending Payment Action */}
          {subscription.status === 'pending' && (
            <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs text-amber-200">
                {bi(
                  'حسابك بانتظار تأكيد سداد الباقة لتتمكن من تسليم نموذج الفحص والحصول على التقرير التنفيذي.',
                  'Your account is awaiting payment confirmation to submit the assessment and receive your executive report.'
                )}
              </div>

              <button
                type="button"
                disabled={isProcessing}
                onClick={handleConfirmPendingPayment}
                className="btn-primary-gold px-6 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shrink-0 shadow-sm"
              >
                <CreditCard className="w-4 h-4 text-[#070709]" />
                <span>
                  {isProcessing
                    ? bi('جاري التأكيد...', 'Confirming...')
                    : bi('تأكيد السداد وتفعيل الباقة', 'Confirm Payment & Activate')}
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Available Plans for Upgrade or Renewal */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-ivory-100 font-heading">
          {bi(
            `باقات F.B.C المتاحة في دولتك (${subscription?.countryName || 'مصر'})`,
            `Available F.B.C Plans in Your Country (${subscription?.countryName || 'Egypt'})`
          )}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((p) => {
            const isCurrentPlan = subscription?.planId === p.id && subscription.status === 'active';
            const price = p.pricing?.price || 0;
            const symbol = p.pricing?.currencySymbol || p.pricing?.currencyCode || '';

            return (
              <div
                key={p.id}
                className={`rounded-2xl p-6 bg-[#191919] border transition-all flex flex-col justify-between space-y-6 ${
                  isCurrentPlan
                    ? 'border-[#dfba73] shadow-gold-sm bg-gradient-to-b from-[#191919] to-[#131317]'
                    : 'border-[var(--border-subtle)] hover:border-[#dfba73]/40'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-[#dfba73] font-semibold">
                      {bi(`صلاحية ${formatNumber(p.durationDays)} يوماً`, `${formatNumber(p.durationDays)} Days Validity`)}
                    </span>
                    {isCurrentPlan && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#dfba73] text-[#070709]">
                        {bi('باقتك الحالية', 'Current Plan')}
                      </span>
                    )}
                  </div>

                  <h4 className="text-base font-bold text-ivory-100 font-heading">
                    {lang === 'en' ? (p.nameEn || p.nameAr) : p.nameAr}
                  </h4>

                  <div className="text-2xl font-extrabold text-gold-gradient font-mono">
                    {formatNumber(price)} <span className="text-xs text-ivory-300 font-sans">{symbol}</span>
                  </div>

                  <p className="text-xs text-ivory-300 leading-relaxed">
                    {lang === 'en' ? (p.descriptionEn || p.descriptionAr) : p.descriptionAr}
                  </p>

                  {/* Features list */}
                  <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
                    {p.features?.map((feat, i) => (
                      <div key={i} className="text-xs text-ivory-200 flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-accent-gold shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isProcessing || isCurrentPlan}
                  onClick={() => handleRenewOrUpgrade(p.id)}
                  className={`w-full py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                    isCurrentPlan
                      ? 'bg-[#101010] text-ivory-400 border border-[var(--border-subtle)] cursor-default'
                      : 'btn-primary-gold shadow-sm'
                  }`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
                  <span>
                    {isCurrentPlan
                      ? bi('مفعلة حالياً', 'Currently Active')
                      : bi('اختيار هذه الباقة', 'Select This Plan')}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
