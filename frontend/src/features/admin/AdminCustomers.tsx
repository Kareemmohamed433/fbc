import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  UserCheck,
  UserX,
  ExternalLink,
  ShieldCheck,
  Building,
  Mail,
  Phone,
  FileCheck2,
  Clock,
  X,
  Eye,
  AlertTriangle
} from 'lucide-react';
import { adminApi, countryApi } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

interface AdminCustomersProps {
  onImpersonateSuccess?: () => void;
}

export const AdminCustomers: React.FC<AdminCustomersProps> = ({ onImpersonateSuccess }) => {
  const { user: currentAdmin, startImpersonation } = useAuth();
  const [customers, setCustomers] = useState<any[]>([]);
  const [countries, setCountries] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [selectedCountry, setSelectedCountry] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');

  // 360 Modal
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [statusReason, setStatusReason] = useState<string>('');
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchCustomers = async () => {
    setIsLoading(true);
    try {
      const [custRes, cntRes] = await Promise.all([
        adminApi.getCustomers({ search, countryId: selectedCountry, status: selectedStatus }),
        countryApi.getCountries()
      ]);
      setCustomers(custRes.customers || []);
      setCountries(cntRes.countries || []);
    } catch (err) {
      console.error('Failed to load customers', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [selectedCountry, selectedStatus]);

  const handleOpen360 = async (id: string) => {
    try {
      const res = await adminApi.getCustomerDetails(id);
      setSelectedCustomer(res);
      setIsModalOpen(true);
    } catch (err) {
      alert('فشل في جلب ملف العميل الكامل');
    }
  };

  const handleToggleStatus = async (customerId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
    const reason = prompt(`يرجى كتابة سبب ${newStatus === 'suspended' ? 'إيقاف' : 'تفعيل'} الحساب:`) || 'قرار إداري';
    try {
      await adminApi.updateCustomerStatus(customerId, { status: newStatus, reason });
      setMessage({ text: `تم تحديث حالة العميل إلى: ${newStatus}`, type: 'success' });
      fetchCustomers();
      if (selectedCustomer && selectedCustomer.customer.id === customerId) {
        handleOpen360(customerId);
      }
    } catch (err: any) {
      setMessage({ text: err.message || 'فشل تحديث الحالة', type: 'error' });
    }
  };

  const handleImpersonate = async (customerId: string) => {
    if (!currentAdmin) return;
    try {
      const res = await adminApi.impersonateCustomer(customerId, {
        reason: 'فحص تجربة العميل وتقديم الدعم الفني المباشر'
      });
      startImpersonation(res.token, res.user, currentAdmin.fullName);
      if (onImpersonateSuccess) {
        onImpersonateSuccess();
      }
    } catch (err: any) {
      alert(err.message || 'فشل بدء جلسة المحاكاة الإدارية');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#181818] p-6 rounded-2xl border border-[#262626]">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-[#C6A15B]" />
            <span>إدارة العملاء والحسابات المؤسسية (Customer 360°)</span>
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            سجل شامل للشركات المشتركة • تدقيق الحسابات • إدارة الاشتراكات • محاكاة شاشة العميل في ثوانٍ.
          </p>
        </div>
        <div className="text-xs text-[#C6A15B] bg-[#141414] px-3 py-2 rounded-xl border border-[#2E2E2E]">
          إجمالي العملاء: {customers.length}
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
      <div className="bg-[#181818] p-4 rounded-2xl border border-[#262626] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              placeholder="بحث بالاسم أو اسم الشركة أو البريد..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchCustomers()}
              className="w-full bg-[#121212] border border-[#2D2D2D] rounded-xl ps-9 pe-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#C6A15B]"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedCountry}
            onChange={(e) => setSelectedCountry(e.target.value)}
            className="bg-[#121212] border border-[#2D2D2D] text-xs text-neutral-300 rounded-xl px-3 py-2 focus:outline-none focus:border-[#C6A15B]"
          >
            <option value="">جميع الدول ({countries.length})</option>
            {countries.map(c => (
              <option key={c.id} value={c.id}>{c.flag} {c.nameAr}</option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-[#121212] border border-[#2D2D2D] text-xs text-neutral-300 rounded-xl px-3 py-2 focus:outline-none focus:border-[#C6A15B]"
          >
            <option value="">جميع الحالات</option>
            <option value="active">نشط (Active)</option>
            <option value="suspended">موقوف (Suspended)</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#181818] rounded-2xl border border-[#262626] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="bg-[#141414] text-neutral-400 border-b border-[#252525]">
              <tr>
                <th className="py-3 px-4 text-start font-semibold">العميل والمؤسسة</th>
                <th className="py-3 px-4 text-start font-semibold">الدولة</th>
                <th className="py-3 px-4 text-start font-semibold">الخطة النشطة</th>
                <th className="py-3 px-4 text-start font-semibold">حالة الفحص</th>
                <th className="py-3 px-4 text-start font-semibold">الحالة</th>
                <th className="py-3 px-4 text-start font-semibold">تاريخ التسجيل</th>
                <th className="py-3 px-4 text-end font-semibold">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222]">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-neutral-500">
                    <div className="w-6 h-6 border-2 border-[#C6A15B] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    <span>جاري تحميل العملاء...</span>
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-neutral-500">
                    لا يوجد عملاء مطابقون للبحث
                  </td>
                </tr>
              ) : (
                customers.map(c => (
                  <tr key={c.id} className="hover:bg-[#1C1C1C] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white">{c.fullName}</div>
                      <div className="text-[11px] text-neutral-400 mt-0.5">{c.company?.companyName || 'شركة قيد التأسيس'}</div>
                      <div className="text-[10px] text-neutral-500">{c.email} • {c.phone}</div>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-300">
                      {c.countryName || c.countryId || 'غير محدد'}
                    </td>
                    <td className="py-3.5 px-4">
                      {c.activeSubscription ? (
                        <span className="inline-block px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[11px] font-medium">
                          {c.activeSubscription.planId}
                        </span>
                      ) : (
                        <span className="text-neutral-500 italic">بدون اشتراك نشط</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-block px-2 py-0.5 rounded bg-[#C6A15B]/10 text-[#C6A15B] border border-[#C6A15B]/20 text-[11px]">
                        {c.assessmentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        c.status === 'active' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                      }`}>
                        {c.status === 'active' ? 'نشط' : 'موقوف'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-400 text-[11px]">
                      {c.createdAt ? new Date(c.createdAt).toLocaleDateString('ar-EG') : ''}
                    </td>
                    <td className="py-3.5 px-4 text-end">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpen360(c.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#222] hover:bg-[#333] text-neutral-300 text-[11px] font-medium flex items-center gap-1"
                          title="عرض ملف العميل الشامل"
                        >
                          <Eye className="w-3 h-3 text-[#C6A15B]" />
                          <span>360°</span>
                        </button>
                        <button
                          onClick={() => handleImpersonate(c.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#C6A15B]/10 hover:bg-[#C6A15B] hover:text-black text-[#C6A15B] text-[11px] font-bold flex items-center gap-1 transition-all"
                          title="تصفح شاشة العميل"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>محاكاة</span>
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

      {/* Customer 360 Modal */}
      {isModalOpen && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="bg-[#161616] border border-[#2D2D2D] rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden my-8 shadow-2xl">
            {/* Modal Header */}
            <div className="p-6 border-b border-[#252525] flex items-center justify-between bg-[#191919]">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#9B7D3B] to-[#E6C687] text-black font-black text-lg flex items-center justify-center">
                  {selectedCustomer.customer.fullName[0]}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <span>{selectedCustomer.customer.fullName}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      selectedCustomer.customer.status === 'active' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                    }`}>
                      {selectedCustomer.customer.status === 'active' ? 'نشط' : 'موقوف'}
                    </span>
                  </h2>
                  <p className="text-xs text-neutral-400">
                    {selectedCustomer.company?.companyName} • {selectedCustomer.company?.jobTitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleImpersonate(selectedCustomer.customer.id)}
                  className="px-3 py-1.5 rounded-xl bg-[#C6A15B] hover:bg-[#dfba73] text-black font-bold text-xs flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>تصفح كعميل (Impersonate)</span>
                </button>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 rounded-xl bg-[#222] text-neutral-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
              {/* Account Operations Toolbar */}
              <div className="p-4 rounded-2xl bg-[#1C1C1C] border border-[#2B2B2B] flex items-center justify-between">
                <div className="text-neutral-400">
                  حالة الحساب الحالية: <strong className="text-white">{selectedCustomer.customer.status}</strong>
                </div>
                <button
                  onClick={() => handleToggleStatus(selectedCustomer.customer.id, selectedCustomer.customer.status)}
                  className={`px-3 py-1.5 rounded-xl font-bold ${
                    selectedCustomer.customer.status === 'active' 
                      ? 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30' 
                      : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  }`}
                >
                  {selectedCustomer.customer.status === 'active' ? 'إيقاف الحساب مؤقتاً' : 'تفعيل الحساب'}
                </button>
              </div>

              {/* Company & Details */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-2xl bg-[#141414] border border-[#222]">
                <div>
                  <span className="text-neutral-500 block mb-1">البريد الإلكتروني والهاتف</span>
                  <span className="text-white block font-medium">{selectedCustomer.customer.email}</span>
                  <span className="text-neutral-400 block">{selectedCustomer.customer.phone}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block mb-1">قطاع العمل</span>
                  <span className="text-white block font-bold">{selectedCustomer.company?.sector?.nameAr || 'غير محدد'}</span>
                  <span className="text-neutral-400 block">العملة: {selectedCustomer.company?.currencyCode}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block mb-1">الدولة والتسجيل</span>
                  <span className="text-white block">{selectedCustomer.customer.countryName || selectedCustomer.customer.countryId}</span>
                  <span className="text-neutral-400 block">{new Date(selectedCustomer.customer.createdAt).toLocaleDateString('ar-EG')}</span>
                </div>
              </div>

              {/* Subscriptions */}
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#C6A15B]" />
                  <span>الاشتراكات ({selectedCustomer.subscriptions?.length || 0})</span>
                </h3>
                {selectedCustomer.subscriptions?.map((sub: any) => (
                  <div key={sub.id} className="p-3 bg-[#181818] rounded-xl border border-[#262626] flex items-center justify-between">
                    <div>
                      <span className="font-bold text-white">{sub.plan?.nameAr || sub.planId}</span>
                      <span className="text-neutral-400 block text-[11px]">
                        صالح حتى: {sub.endDate ? new Date(sub.endDate).toLocaleDateString('ar-EG') : 'غير محدد'}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                      {sub.status}
                    </span>
                  </div>
                ))}
              </div>

              {/* Generated Reports */}
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[#C6A15B]" />
                  <span>التقارير الصادرة ({selectedCustomer.reports?.length || 0})</span>
                </h3>
                {selectedCustomer.reports?.length === 0 ? (
                  <div className="p-3 bg-[#181818] rounded-xl text-neutral-500">لا توجد تقارير صادرة لهذا العميل بعد</div>
                ) : (
                  selectedCustomer.reports?.map((rep: any) => (
                    <div key={rep.id} className="p-3 bg-[#181818] rounded-xl border border-[#262626] flex items-center justify-between">
                      <div>
                        <span className="font-bold text-white">{rep.title}</span>
                        <span className="text-neutral-400 block text-[11px]">رقم التقرير: {rep.reportNumber} • النتيجة: {rep.scoreOverall}%</span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-[#C6A15B]/10 text-[#C6A15B] text-[10px] font-bold">
                        {rep.approvalStatus || rep.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
