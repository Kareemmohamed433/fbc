import React, { useState, useEffect } from 'react';
import {
  TicketPercent,
  Plus,
  Trash2,
  X,
  Tag
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';

export const AdminCoupons: React.FC = () => {
  const { dir, bi, formatNumber } = useLanguage();
  const [coupons, setCoupons] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);

  // Form State
  const [code, setCode] = useState<string>('');
  const [discountType, setDiscountType] = useState<string>('percentage');
  const [discountValue, setDiscountValue] = useState<number>(20);
  const [minOrderAmount, setMinOrderAmount] = useState<number>(0);
  const [usageLimit, setUsageLimit] = useState<number>(100);
  const [description, setDescription] = useState<string>('');
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchCoupons = async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.getCoupons();
      setCoupons(res.coupons || []);
    } catch (err) {
      console.error('Failed to load coupons', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.createCoupon({
        code: code.trim().toUpperCase(),
        discountType,
        discountValue,
        minOrderAmount,
        usageLimit,
        description
      });
      setMessage({
        text: bi(`تم إنشاء الكوبون ${code.toUpperCase()} بنجاح`, `Coupon ${code.toUpperCase()} created successfully`),
        type: 'success'
      });
      setIsCreateOpen(false);
      setCode('');
      setDescription('');
      fetchCoupons();
    } catch (err: any) {
      setMessage({ text: err.message || bi('فشل إنشاء الكوبون', 'Failed to create coupon'), type: 'error' });
    }
  };

  const handleToggle = async (id: string) => {
    try {
      await adminApi.toggleCoupon(id);
      fetchCoupons();
    } catch (err: any) {
      setMessage({ text: err.message || bi('فشل تغيير حالة الكوبون', 'Failed to toggle coupon status'), type: 'error' });
    }
  };

  const handleDelete = async (id: string, couponCode: string) => {
    if (!confirm(bi(`هل أنت متأكد من حذف الكوبون ${couponCode}؟`, `Are you sure you want to delete coupon ${couponCode}?`))) return;
    try {
      await adminApi.deleteCoupon(id);
      setMessage({
        text: bi(`تم حذف الكوبون ${couponCode}`, `Coupon ${couponCode} deleted`),
        type: 'success'
      });
      fetchCoupons();
    } catch (err: any) {
      setMessage({ text: err.message || bi('فشل حذف الكوبون', 'Failed to delete coupon'), type: 'error' });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#181818] p-6 rounded-2xl border border-[#262626]">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <TicketPercent className="w-5 h-5 text-[#C6A15B]" />
            <span>{bi('إدارة الكوبونات والخصومات الترويجية', 'Coupons & Promotional Discounts')}</span>
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            {bi(
              'إنشاء أكواد الخصم • تحديد نسب أو مبالغ الخصم • تقييد سقف الاستخدام ومتابعة معدلات التحويل.',
              'Create promo codes • Set percentage or fixed discounts • Limit usage & track conversion.'
            )}
          </p>
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#C6A15B] hover:bg-[#dfba73] text-black font-bold rounded-xl text-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{bi('إنشاء كوبون جديد', 'Create New Coupon')}</span>
        </button>
      </div>

      {message && (
        <div className={`p-4 rounded-xl text-xs font-semibold flex items-center justify-between ${
          message.type === 'success' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-red-500/10 text-red-400 border border-red-500/30'
        }`}>
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} className="text-neutral-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Grid of Coupons */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {isLoading ? (
          <div className="col-span-full py-12 text-center text-neutral-500">
            <div className="w-6 h-6 border-2 border-[#C6A15B] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <span>{bi('جاري تحميل الكوبونات...', 'Loading coupons...')}</span>
          </div>
        ) : coupons.length === 0 ? (
          <div className="col-span-full py-12 text-center text-neutral-500 bg-[#181818] rounded-2xl border border-[#262626]">
            {bi('لا توجد كوبونات خصم نشطة حالياً', 'No active discount coupons found')}
          </div>
        ) : (
          coupons.map(c => (
            <div
              key={c.id}
              className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                c.isActive ? 'bg-[#181818] border-[#2C2C2C] hover:border-[#C6A15B]/50' : 'bg-[#141414] border-[#222] opacity-60'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-base font-black text-white bg-[#222] px-3 py-1 rounded-lg border border-[#333] tracking-wider">
                    {c.code}
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    c.isActive ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-neutral-800 text-neutral-400'
                  }`}>
                    {c.isActive ? bi('مفعّل', 'Active') : bi('معطّل', 'Disabled')}
                  </span>
                </div>

                <div className="text-2xl font-black text-[#C6A15B] mb-1">
                  {c.discountType === 'percentage'
                    ? bi(`${formatNumber(c.discountValue)}% خصم`, `${formatNumber(c.discountValue)}% OFF`)
                    : bi(`${formatNumber(c.discountValue)} ${c.currencyCode || 'SAR'} خصم`, `${formatNumber(c.discountValue)} ${c.currencyCode || 'SAR'} OFF`)}
                </div>
                <p className="text-xs text-neutral-400 mb-4">
                  {c.description || bi('خصم خاص على باقات الفحص', 'Special discount on diagnostic plans')}
                </p>

                <div className="space-y-1.5 text-xs text-neutral-400 bg-[#131313] p-3 rounded-xl border border-[#1E1E1E]">
                  <div className="flex justify-between">
                    <span>{bi('الاستخدام:', 'Usage:')}</span>
                    <strong className="text-white font-mono">
                      {formatNumber(c.usedCount)} / {formatNumber(c.usageLimit)}
                    </strong>
                  </div>
                  <div className="w-full bg-[#222] h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-[#C6A15B] h-full"
                      style={{ width: `${Math.min(100, (c.usedCount / c.usageLimit) * 100)}%` }}
                    />
                  </div>
                  {c.minOrderAmount > 0 && (
                    <div className="flex justify-between text-[11px] text-neutral-500 pt-1">
                      <span>{bi('الحد الأدنى للطلب:', 'Min. Order:')}</span>
                      <span>{formatNumber(c.minOrderAmount)} SAR</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 mt-4 border-t border-[#222] text-xs">
                <button
                  onClick={() => handleToggle(c.id)}
                  className={`font-semibold ${c.isActive ? 'text-amber-400 hover:text-amber-300' : 'text-emerald-400 hover:text-emerald-300'}`}
                >
                  {c.isActive ? bi('تعطيل الكوبون', 'Disable Coupon') : bi('تفعيل الكوبون', 'Enable Coupon')}
                </button>
                <button
                  onClick={() => handleDelete(c.id, c.code)}
                  className="p-1.5 rounded-lg text-neutral-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                  title={bi('حذف الكوبون', 'Delete coupon')}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Coupon Modal */}
      {isCreateOpen && (
        <div dir={dir} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#181818] border border-[#2E2E2E] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#252525] pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#C6A15B]" />
                <span>{bi('إنشاء كود خصم جديد', 'Create New Promo Code')}</span>
              </h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-neutral-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCoupon} className="space-y-4 text-xs">
              <div>
                <label className="text-neutral-400 block mb-1">
                  {bi('كود الكوبون (حروف وأرقام)', 'Coupon Code (Alphanumeric)')}
                </label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="SUMMER2026"
                  dir="ltr"
                  className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white font-mono uppercase focus:outline-none focus:border-[#C6A15B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-neutral-400 block mb-1">{bi('نوع الخصم', 'Discount Type')}</label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value)}
                    className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                  >
                    <option value="percentage">{bi('نسبة مئوية (%)', 'Percentage (%)')}</option>
                    <option value="fixed">{bi('مبلغ مقطوع (Fixed)', 'Fixed Amount')}</option>
                  </select>
                </div>

                <div>
                  <label className="text-neutral-400 block mb-1">{bi('قيمة الخصم', 'Discount Value')}</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={discountValue}
                    onChange={(e) => setDiscountValue(parseFloat(e.target.value))}
                    className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-neutral-400 block mb-1">{bi('الحد الأقصى للاستخدام', 'Usage Limit')}</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={usageLimit}
                    onChange={(e) => setUsageLimit(parseInt(e.target.value))}
                    className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                  />
                </div>

                <div>
                  <label className="text-neutral-400 block mb-1">{bi('الحد الأدنى للطلب', 'Min. Order Amount')}</label>
                  <input
                    type="number"
                    min="0"
                    value={minOrderAmount}
                    onChange={(e) => setMinOrderAmount(parseFloat(e.target.value))}
                    className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                  />
                </div>
              </div>

              <div>
                <label className="text-neutral-400 block mb-1">{bi('الوصف التسويقي', 'Promotional Description')}</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={bi('مثال: خصم حصري للشركات الناشئة...', 'e.g., Exclusive startup discount...')}
                  className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#252525]">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[#222] text-neutral-300 hover:bg-[#2A2A2A]"
                >
                  {bi('إلغاء', 'Cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#C6A15B] hover:bg-[#dfba73] text-black font-bold"
                >
                  {bi('حفظ الكوبون', 'Save Coupon')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
