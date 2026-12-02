import React, { useState, useEffect } from 'react';
import {
  History,
  Search,
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';

export const AdminAudit: React.FC = () => {
  const { bi, formatDateTime, formatNumber } = useLanguage();
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [actionFilter, setActionFilter] = useState<string>('');
  const [entityFilter, setEntityFilter] = useState<string>('');

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.getAuditLogs({ action: actionFilter, entityType: entityFilter });
      setLogs(res.logs || []);
    } catch (err) {
      console.error('Failed to load audit logs', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [entityFilter]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#181818] p-6 rounded-2xl border border-[#262626]">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <History className="w-5 h-5 text-[#C6A15B]" />
            <span>{bi('سجل الرقابة والعمليات الإدارية (Audit Trail)', 'Admin Audit Trail & Activity Log')}</span>
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            {bi(
              'سجل غير قابل للتعديل يوثق كافة الأنشطة الإدارية الحساسة: تغيير الحالات، التفعيلات اليدوية، واعتماد التقارير.',
              'Immutable log recording all sensitive admin actions: status changes, manual activations, and report approvals.'
            )}
          </p>
        </div>
        <div className="text-xs text-[#C6A15B] bg-[#141414] px-3 py-2 rounded-xl border border-[#2E2E2E]">
          {bi('إجمالي السجلات:', 'Total Logs:')} {formatNumber(logs.length)}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-[#181818] p-4 rounded-2xl border border-[#262626] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              placeholder={bi('بحث في اسم العملية (مثال: REPORT, STATUS, COUPON)...', 'Search by action name (e.g., REPORT, STATUS, COUPON)...')}
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchLogs()}
              className="w-full bg-[#121212] border border-[#2D2D2D] rounded-xl ps-9 pe-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#C6A15B]"
            />
          </div>
        </div>

        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="bg-[#121212] border border-[#2D2D2D] text-xs text-neutral-300 rounded-xl px-3 py-2 focus:outline-none focus:border-[#C6A15B]"
        >
          <option value="">{bi('جميع الكيانات (Entities)', 'All Entities')}</option>
          <option value="user">{bi('المستخدمين (User)', 'Users')}</option>
          <option value="assessment">{bi('الفحوصات (Assessment)', 'Assessments')}</option>
          <option value="report">{bi('التقارير (Report)', 'Reports')}</option>
          <option value="subscription">{bi('الاشتراكات (Subscription)', 'Subscriptions')}</option>
          <option value="coupon">{bi('الكوبونات (Coupon)', 'Coupons')}</option>
          <option value="team">{bi('فريق العمل (Team)', 'Team')}</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-[#181818] rounded-2xl border border-[#262626] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="bg-[#141414] text-neutral-400 border-b border-[#252525]">
              <tr>
                <th className="py-3 px-4 text-start font-semibold">{bi('العملية الإدارية', 'Action')}</th>
                <th className="py-3 px-4 text-start font-semibold">{bi('المسؤول المنفذ', 'Performed By')}</th>
                <th className="py-3 px-4 text-start font-semibold">{bi('الكيان المرتبط', 'Entity')}</th>
                <th className="py-3 px-4 text-start font-semibold">{bi('التفاصيل الفنية', 'Technical Details')}</th>
                <th className="py-3 px-4 text-start font-semibold">{bi('عنوان IP', 'IP Address')}</th>
                <th className="py-3 px-4 text-end font-semibold">{bi('التوقيت', 'Timestamp')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222]">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-neutral-500">
                    <div className="w-6 h-6 border-2 border-[#C6A15B] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    <span>{bi('جاري قراءة السجلات...', 'Loading audit logs...')}</span>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-neutral-500">
                    {bi('لا توجد سجلات مطابقة لمعايير البحث', 'No matching audit logs found')}
                  </td>
                </tr>
              ) : (
                logs.map(l => (
                  <tr key={l.id} className="hover:bg-[#1C1C1C] transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-white flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C6A15B]" />
                      <span>{l.action}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-white font-semibold">{l.userName || 'SYSTEM'}</span>
                      <span className="text-[10px] text-[#C6A15B] block font-mono">({l.userRole})</span>
                    </td>
                    <td className="py-3.5 px-4 text-neutral-300 font-mono">
                      {l.entityType} {l.entityId ? `#${l.entityId.slice(0, 8)}` : ''}
                    </td>
                    <td className="py-3.5 px-4 text-neutral-400 max-w-xs truncate">
                      {typeof l.details === 'object' ? JSON.stringify(l.details) : (l.details || '-')}
                    </td>
                    <td className="py-3.5 px-4 text-neutral-500 font-mono text-[11px]">
                      {l.ipAddress || '127.0.0.1'}
                    </td>
                    <td className="py-3.5 px-4 text-neutral-400 text-end text-[11px]">
                      {l.createdAt ? formatDateTime(l.createdAt) : ''}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
