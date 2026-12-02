import React, { useState, useEffect } from 'react';
import {
  Globe,
  Plus,
  Edit3,
  DollarSign,
  RefreshCw,
  Clock,
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';

export const AdminPlansPricing: React.FC = () => {
  const { lang, dir, bi, formatNumber } = useLanguage();
  const [plans, setPlans] = useState<any[]>([]);
  const [countries, setCountries] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingPlan, setEditingPlan] = useState<any | null>(null);
  const [formData, setFormData] = useState({
    nameAr: '',
    nameEn: '',
    slug: '',
    durationDays: 30,
    descriptionAr: '',
    isActive: true,
    featuresText: '',
    countryPrices: {} as Record<string, { price: number; currencyCode: string; isAvailable: boolean }>
  });
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      setIsLoading(true);
      const res = await adminApi.getAdminPlans();
      setPlans(res.plans || []);
      setCountries(res.countries || []);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || bi('فشل تحميل الباقات والأسعار', 'Failed to load plans & pricing') });
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingPlan(null);
    const initialPrices: Record<string, any> = {};
    countries.forEach(c => {
      initialPrices[c.id] = { price: 0, currencyCode: c.currencyCode, isAvailable: true };
    });

    setFormData({
      nameAr: '',
      nameEn: '',
      slug: '',
      durationDays: 30,
      descriptionAr: '',
      isActive: true,
      featuresText: bi(
        'فحص تشخيصي شامل\nتقرير أداء تنفيذي معتمد\nجلسة استشارية متخصصة',
        'Comprehensive Diagnostic Audit\nCertified Executive Report\nDedicated Advisory Session'
      ),
      countryPrices: initialPrices
    });
    setShowModal(true);
  };

  const handleOpenEdit = (plan: any) => {
    setEditingPlan(plan);
    const initialPrices: Record<string, any> = {};
    countries.forEach(c => {
      const existing = plan.countryPrices && plan.countryPrices[c.id];
      initialPrices[c.id] = {
        price: existing ? existing.price : 0,
        currencyCode: existing ? existing.currencyCode : c.currencyCode,
        isAvailable: existing ? existing.isAvailable : true
      };
    });

    const feats = Array.isArray(plan.features) ? plan.features.join('\n') : '';

    setFormData({
      nameAr: plan.nameAr || '',
      nameEn: plan.nameEn || '',
      slug: plan.slug || '',
      durationDays: plan.durationDays || 30,
      descriptionAr: plan.descriptionAr || '',
      isActive: plan.isActive !== false,
      featuresText: feats,
      countryPrices: initialPrices
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nameAr.trim()) {
      setMessage({ type: 'error', text: bi('يرجى إدخال اسم الباقة بالعربية', 'Please enter the Arabic plan name') });
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        ...formData,
        features: formData.featuresText.split('\n').map(f => f.trim()).filter(Boolean)
      };

      if (editingPlan) {
        await adminApi.updateAdminPlan(editingPlan.id, payload);
        setMessage({ type: 'success', text: bi('تم تحديث بيانات الباقة والأسعار بنجاح', 'Plan & pricing updated successfully') });
      } else {
        await adminApi.createAdminPlan(payload);
        setMessage({ type: 'success', text: bi('تم إنشاء الباقة بنجاح', 'Plan created successfully') });
      }
      setShowModal(false);
      loadPlans();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || bi('فشل حفظ الباقة', 'Failed to save plan') });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (id: string) => {
    try {
      await adminApi.toggleAdminPlanStatus(id);
      loadPlans();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || bi('فشل تغيير حالة الباقة', 'Failed to toggle plan status') });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#EDE8D0] font-heading flex items-center gap-2">
            <Globe className="w-7 h-7 text-[#C6A15B]" />
            <span>{bi('الباقات والتسعير الدولي المحدد (Plans & Country Pricing)', 'Plans & Country-Specific Pricing')}</span>
          </h1>
          <p className="text-xs text-[#9E9E9E] mt-1">
            {bi(
              'إدارة باقات الاشتراك وتحديد الأسعار المباشرة لكل دولة بالعملة المحلية (بدون تقريب)',
              'Manage subscription plans and configure exact local-currency pricing per country'
            )}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadPlans}
            disabled={isLoading}
            className="p-2.5 rounded-xl bg-[#191919] border border-[#2A2A2A] text-[#EDE8D0] hover:border-[#C6A15B]/50"
            title={bi('تحديث', 'Refresh')}
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2.5 rounded-xl bg-[#C6A15B] text-[#101010] font-extrabold text-xs flex items-center gap-2 shadow-sm hover:brightness-110"
          >
            <Plus className="w-4 h-4" />
            <span>{bi('إضافة باقة جديدة', 'Add New Plan')}</span>
          </button>
        </div>
      </div>

      {message && (
        <div className={`p-4 rounded-xl border text-xs flex items-center justify-between ${
          message.type === 'success'
            ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
            : 'bg-red-950/30 border-red-500/30 text-red-300'
        }`}>
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} className="text-xs opacity-70 hover:opacity-100">✕</button>
        </div>
      )}

      {/* Plans List */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-[#9E9E9E]">
          {bi('جاري تحميل الباقات والتسعير...', 'Loading plans & pricing...')}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`p-6 rounded-2xl bg-[#191919] border transition-all space-y-5 flex flex-col justify-between ${
                plan.isActive
                  ? 'border-[#2A2A2A] hover:border-[#C6A15B]/40 shadow-sm'
                  : 'border-red-900/30 opacity-70'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-[#EDE8D0] font-heading">
                      {lang === 'en' ? (plan.nameEn || plan.nameAr) : plan.nameAr}
                    </h3>
                    <p className="text-xs text-[#9E9E9E] font-mono">{plan.nameEn || plan.slug}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                    plan.isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                  }`}>
                    {plan.isActive ? bi('نشطة', 'Active') : bi('معطلة', 'Inactive')}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-[#C6A15B] font-mono bg-[#141414] p-2.5 rounded-xl border border-[#2A2A2A]">
                  <Clock className="w-4 h-4" />
                  <span>
                    {bi(`مدة الصلاحية: ${formatNumber(plan.durationDays)} يوم`, `Validity: ${formatNumber(plan.durationDays)} days`)}
                  </span>
                </div>

                {plan.descriptionAr && (
                  <p className="text-xs text-[#9E9E9E] leading-relaxed">
                    {lang === 'en' ? (plan.descriptionEn || plan.descriptionAr) : plan.descriptionAr}
                  </p>
                )}

                {/* Country Pricing Table */}
                <div className="space-y-2 pt-2 border-t border-[#2A2A2A]">
                  <h4 className="text-xs font-bold text-[#EDE8D0] flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5 text-[#C6A15B]" />
                    <span>{bi('التسعير المباشر بالدول:', 'Direct Country Pricing:')}</span>
                  </h4>
                  <div className="space-y-1.5 bg-[#101010] p-3 rounded-xl border border-[#2A2A2A]">
                    {countries.map(c => {
                      const pInfo = plan.countryPrices && plan.countryPrices[c.id];
                      return (
                        <div key={c.id} className="flex items-center justify-between text-xs font-mono">
                          <span className="text-[#9E9E9E]">
                            {lang === 'en' ? (c.nameEn || c.nameAr) : c.nameAr} ({c.id}):
                          </span>
                          <span className="font-bold text-[#EDE8D0]">
                            {pInfo ? `${formatNumber(pInfo.price)} ${pInfo.currencyCode}` : '—'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Features */}
                {Array.isArray(plan.features) && plan.features.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    <h5 className="text-[11px] font-bold text-[#9E9E9E]">
                      {bi('المميزات المضمنة:', 'Included Features:')}
                    </h5>
                    <ul className="text-xs text-[#EDE8D0]/90 space-y-1">
                      {plan.features.map((f: string, i: number) => (
                        <li key={i} className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#C6A15B]" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-4 border-t border-[#2A2A2A]">
                <button
                  onClick={() => handleToggleStatus(plan.id)}
                  className="px-3 py-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-xs font-semibold text-[#9E9E9E] hover:text-[#EDE8D0]"
                >
                  {plan.isActive ? bi('تعطيل', 'Disable') : bi('تفعيل', 'Enable')}
                </button>
                <button
                  onClick={() => handleOpenEdit(plan)}
                  className="px-3 py-1.5 rounded-lg bg-[#C6A15B]/15 text-[#C6A15B] border border-[#C6A15B]/30 text-xs font-bold hover:bg-[#C6A15B]/25 flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{bi('تعديل الأسعار', 'Edit Pricing')}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit / Create Modal */}
      {showModal && (
        <div dir={dir} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070709]/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-2xl rounded-2xl bg-[#191919] border border-[#C6A15B]/30 p-6 sm:p-8 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-[#EDE8D0] font-heading">
              {editingPlan
                ? bi('تعديل الباقة والتسعير الدولي', 'Edit Plan & International Pricing')
                : bi('إضافة باقة اشتراك جديدة', 'Add New Subscription Plan')}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">
                    {bi('اسم الباقة بالعربية *', 'Plan Name (Arabic) *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nameAr}
                    onChange={(e) => setFormData({ ...formData, nameAr: e.target.value })}
                    className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">
                    {bi('مدة الصلاحية (بالأيام)', 'Validity Duration (Days)')}
                  </label>
                  <input
                    type="number"
                    value={formData.durationDays}
                    onChange={(e) => setFormData({ ...formData, durationDays: parseInt(e.target.value) || 30 })}
                    className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0] font-mono"
                  />
                </div>
              </div>

              {!editingPlan && (
                <div>
                  <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">
                    {bi('الرمز التعريفي (Slug) *', 'Identifier (Slug) *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    placeholder="plan_growth"
                    dir="ltr"
                    className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0] font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">
                  {bi('وصف الباقة', 'Plan Description')}
                </label>
                <textarea
                  rows={2}
                  value={formData.descriptionAr}
                  onChange={(e) => setFormData({ ...formData, descriptionAr: e.target.value })}
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                />
              </div>

              {/* Explicit Country Pricing Editor */}
              <div className="space-y-2 p-4 rounded-xl bg-[#101010] border border-[#2A2A2A]">
                <h4 className="text-xs font-bold text-[#C6A15B]">
                  {bi('تحديد السعر الصريح لكل دولة:', 'Set Explicit Price per Country:')}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {countries.map(c => {
                    const priceInfo = formData.countryPrices[c.id] || { price: 0, currencyCode: c.currencyCode, isAvailable: true };
                    return (
                      <div key={c.id} className="p-3 rounded-lg bg-[#191919] border border-[#2A2A2A] space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#EDE8D0]">
                            {lang === 'en' ? (c.nameEn || c.nameAr) : c.nameAr}
                          </span>
                          <span className="font-mono text-[#9E9E9E]">{c.currencyCode}</span>
                        </div>
                        <input
                          type="number"
                          step="any"
                          value={priceInfo.price}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) || 0;
                            setFormData({
                              ...formData,
                              countryPrices: {
                                ...formData.countryPrices,
                                [c.id]: { ...priceInfo, price: val }
                              }
                            });
                          }}
                          className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-lg px-2.5 py-1.5 text-xs text-[#EDE8D0] font-mono"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">
                  {bi('المميزات (ميزة في كل سطر)', 'Features (one per line)')}
                </label>
                <textarea
                  rows={3}
                  value={formData.featuresText}
                  onChange={(e) => setFormData({ ...formData, featuresText: e.target.value })}
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#2A2A2A]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#2A2A2A] text-xs text-[#9E9E9E] hover:text-[#EDE8D0]"
                >
                  {bi('إلغاء', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-[#C6A15B] text-[#101010] font-bold text-xs hover:brightness-110"
                >
                  {isSubmitting ? bi('جاري الحفظ...', 'Saving...') : bi('حفظ الباقة', 'Save Plan')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
