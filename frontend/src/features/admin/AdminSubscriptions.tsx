import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Search,
  CheckCircle,
  PlusCircle,
  Clock,
  ShieldCheck,
  AlertCircle,
  X,
  Calendar
} from 'lucide-react';
import { adminApi } from '../../services/api';

export const AdminSubscriptions: React.FC = () => {
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>('');

  // Modals
  const [activateSubId, setActivateSubId] = useState<string | null>(null);
  const [activateReason, setActivateReason] = useState<string>('');

  const [extendSubId, setExtendSubId] = useState<string | null>(null);
  const [extendDays, setExtendDays] = useState<number>(30);
  const [extendReason, setExtendReason] = useState<string>('');

  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchSubscriptions = async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.getSubscriptions({ status: statusFilter });
      setSubscriptions(res.subscriptions || []);
    } catch (err) {
      console.error('Failed to load subscriptions', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscriptions();
  }, [statusFilter]);

  const handleManualActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activateSubId || !activateReason) return;
    try {
      await adminApi.manualActivateSubscription(activateSubId, { reason: activateReason });
      setMessage({ text: 'تم تفعيل الاشتراك يدوياً بنجاح', type: 'success' });
      setActivateSubId(null);
      setActivateReason('');
      fetchSubscriptions();
    } catch (err: any) {
      setMessage({ text: err.message || 'فشل التفعيل اليدوي', type: 'error' });
    }
  };

  const handleExtend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendSubId || !extendReason) return;
    try {
      await adminApi.extendSubscription(extendSubId, { days: extendDays, reason: extendReason });
      setMessage({ text: `تم تمديد الاشتراك بنجاح بمقدار ${extendDays} يوماً`, type: 'success' });
      setExtendSubId(null);
      setExtendReason('');
      fetchSubscriptions();
    } catch (err: any) {
      setMessage({ text: err.message || 'فشل التمديد', type: 'error' });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#181818] p-6 rounded-2xl border border-[#262626]">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#C6A15B]" />
            <span>إدارة الاشتراكات والتفعيل اليدوي</span>
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            متابعة دورات الفوترة • تفعيل الحسابات للتحويل البنكي • تمديد الفترات الاستشارية وسجل التوثيق.
          </p>
        </div>
        <div className="text-xs text-[#C6A15B] bg-[#141414] px-3 py-2 rounded-xl border border-[#2E2E2E]">
          الاشتراكات المسجلة: {subscriptions.length}
        </div>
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

      {/* Filter Toolbar */}
      <div className="bg-[#181818] p-4 rounded-2xl border border-[#262626] flex items-center justify-between">
        <span className="text-xs text-neutral-400 font-medium">تصفية حسب حالة الاشتراك:</span>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-[#121212] border border-[#2D2D2D] text-xs text-neutral-300 rounded-xl px-3 py-2 focus:outline-none focus:border-[#C6A15B]"
        >
          <option value="">جميع الاشتراكات</option>
          <option value="active">نشط (Active)</option>
          <option value="pending">معلق (Pending)</option>
          <option value="expired">منتهي (Expired)</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-[#181818] rounded-2xl border border-[#262626] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="bg-[#141414] text-neutral-400 border-b border-[#252525]">
              <tr>
                <th className="py-3 px-4 text-start font-semibold">العميل والمؤسسة</th>
                <th className="py-3 px-4 text-start font-semibold">باقة الاشتراك</th>
                <th className="py-3 px-4 text-start font-semibold">الحالة</th>
                <th className="py-3 px-4 text-start font-semibold">تاريخ البدء</th>
                <th className="py-3 px-4 text-start font-semibold">تاريخ الانتهاء</th>
                <th className="py-3 px-4 text-start font-semibold">الأيام المتبقية</th>
                <th className="py-3 px-4 text-end font-semibold">الإجراءات الإدارية</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222]">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-neutral-500">
                    <div className="w-6 h-6 border-2 border-[#C6A15B] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    <span>جاري تحميل الاشتراكات...</span>
                  </td>
                </tr>
              ) : subscriptions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-neutral-500">
                    لا توجد اشتراكات مسجلة
                  </td>
                </tr>
              ) : (
                subscriptions.map(s => (
                  <tr key={s.id} className="hover:bg-[#1C1C1C] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white">{s.clientName}</div>
                      <div className="text-[11px] text-neutral-400 mt-0.5">{s.companyName}</div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-white">{s.plan?.nameAr || s.planId}</td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        s.status === 'active' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                        {s.status === 'active' ? 'ساري' : s.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-400 text-[11px]">
                      {s.startDate ? new Date(s.startDate).toLocaleDateString('ar-EG') : '-'}
                    </td>
                    <td className="py-3.5 px-4 text-neutral-400 text-[11px]">
                      {s.endDate ? new Date(s.endDate).toLocaleDateString('ar-EG') : '-'}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-xs text-[#C6A15B]">
                      {s.daysRemaining} يوم
                    </td>
                    <td className="py-3.5 px-4 text-end">
                      <div className="flex items-center justify-end gap-1.5">
                        {s.status !== 'active' && (
                          <button
                            onClick={() => { setActivateSubId(s.id); setActivateReason(''); }}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-[11px] font-bold"
                          >
                            تفعيل يدوي
                          </button>
                        )}
                        <button
                          onClick={() => { setExtendSubId(s.id); setExtendReason(''); }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#222] hover:bg-[#333] text-[#C6A15B] text-[11px] font-medium"
                        >
                          تمديد
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Activate Modal */}
      {activateSubId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#181818] border border-[#2E2E2E] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-emerald-400" />
              <span>تفعيل الاشتراك يدوياً</span>
            </h3>
            <p className="text-xs text-neutral-400">
              سيتم تفعيل الاشتراك وتعيين تاريخ الانتهاء تلقائياً وفق مدة الخطة المحددة، وسيتم تسجيل سبب التفعيل في سجل الرقابة.
            </p>

            <form onSubmit={handleManualActivate} className="space-y-4 text-xs">
              <div>
                <label className="text-neutral-400 block mb-1">سبب التفعيل اليدوي (إلزامي)</label>
                <textarea
                  required
                  rows={3}
                  value={activateReason}
                  onChange={(e) => setActivateReason(e.target.value)}
                  placeholder="مثال: تم استلام إيصال التحويل البنكي من العميل برقم مرجعي #99281..."
                  className="w-full bg-[#121212] border border-[#333] rounded-xl p-3 text-white focus:outline-none focus:border-[#C6A15B]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActivateSubId(null)}
                  className="px-4 py-2 rounded-xl bg-[#222] text-neutral-300 hover:bg-[#2A2A2A]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black font-bold"
                >
                  تأكيد التفعيل
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Extend Modal */}
      {extendSubId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#181818] border border-[#2E2E2E] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#C6A15B]" />
              <span>تمديد فترة الاشتراك</span>
            </h3>

            <form onSubmit={handleExtend} className="space-y-4 text-xs">
              <div>
                <label className="text-neutral-400 block mb-1">عدد الأيام الإضافية</label>
                <input
                  type="number"
                  min="1"
                  max="365"
                  required
                  value={extendDays}
                  onChange={(e) => setExtendDays(parseInt(e.target.value))}
                  className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                />
              </div>

              <div>
                <label className="text-neutral-400 block mb-1">سبب التمديد (إلزامي)</label>
                <textarea
                  required
                  rows={3}
                  value={extendReason}
                  onChange={(e) => setExtendReason(e.target.value)}
                  placeholder="مثال: منحة استثنائية من المدير التنفيذي لمتابعة التوصيات..."
                  className="w-full bg-[#121212] border border-[#333] rounded-xl p-3 text-white focus:outline-none focus:border-[#C6A15B]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setExtendSubId(null)}
                  className="px-4 py-2 rounded-xl bg-[#222] text-neutral-300 hover:bg-[#2A2A2A]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#C6A15B] hover:bg-[#dfba73] text-black font-bold"
                >
                  تأكيد التمديد
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
