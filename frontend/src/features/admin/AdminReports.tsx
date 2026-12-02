import React, { useState, useEffect } from 'react';
import {
  FileCheck2,
  Search,
  Send,
  Download,
  Eye,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Upload,
  UserCheck,
  X
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';

export const AdminReports: React.FC = () => {
  const { dir, bi, formatDate, formatNumber } = useLanguage();
  const [reports, setReports] = useState<any[]>([]);
  const [analysts, setAnalysts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modals state
  const [assignModal, setAssignModal] = useState<{ report: any; selectedAnalystId: string } | null>(null);
  const [uploadModal, setUploadModal] = useState<{ report: any; file: File | null; summaryFindings: string } | null>(null);
  const [reviewModal, setReviewModal] = useState<{ report: any; action: 'approve' | 'reject'; notes: string } | null>(null);

  useEffect(() => {
    loadReports();
    loadAnalysts();
  }, [statusFilter]);

  const loadReports = async () => {
    try {
      setIsLoading(true);
      const params: any = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      const res = await adminApi.getReports(params);
      setReports(res.reports || []);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || bi('فشل تحميل التقارير', 'Failed to load reports') });
    } finally {
      setIsLoading(false);
    }
  };

  const loadAnalysts = async () => {
    try {
      const res = await adminApi.getTeam();
      const users = res.team || [];
      const team = users.filter((u: any) => ['analyst', 'manager', 'super_admin', 'admin'].includes(u.role || u.normalizedRole));
      setAnalysts(team);
    } catch (e) {
      console.warn('Could not load team members', e);
    }
  };

  const handleAssignAnalyst = async () => {
    if (!assignModal || !assignModal.selectedAnalystId) return;
    try {
      setActionLoading(assignModal.report.id);
      await adminApi.assignReportAnalyst(assignModal.report.id, assignModal.selectedAnalystId);
      setMessage({ type: 'success', text: bi('تم تعيين المحلل بنجاح', 'Analyst assigned successfully') });
      setAssignModal(null);
      loadReports();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || bi('فشل تعيين المحلل', 'Failed to assign analyst') });
    } finally {
      setActionLoading(null);
    }
  };

  const handleUploadPdf = async () => {
    if (!uploadModal || !uploadModal.file) {
      setMessage({ type: 'error', text: bi('يرجى اختيار ملف PDF أولاً', 'Please select a PDF file first') });
      return;
    }
    try {
      setActionLoading(uploadModal.report.id);
      await adminApi.uploadReportFile(uploadModal.report.id, uploadModal.file, {
        summaryFindings: uploadModal.summaryFindings
      });
      setMessage({ type: 'success', text: bi('تم رفع مسودة ملف التقرير بنجاح وتحديث الإصدار', 'Report PDF draft uploaded and version updated') });
      setUploadModal(null);
      loadReports();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || bi('فشل رفع الملف', 'Failed to upload file') });
    } finally {
      setActionLoading(null);
    }
  };

  const handleReviewSubmit = async () => {
    if (!reviewModal) return;
    try {
      setActionLoading(reviewModal.report.id);
      await adminApi.reviewReport(reviewModal.report.id, {
        action: reviewModal.action,
        notes: reviewModal.notes || (reviewModal.action === 'approve'
          ? bi('تم الاعتماد النهائي', 'Final approval granted')
          : bi('بحاجة لإعادة مراجعة', 'Requires revision'))
      });
      setMessage({
        type: 'success',
        text: reviewModal.action === 'approve'
          ? bi('تم اعتماد التقرير بنجاح وأصبح جاهزاً للإرسال', 'Report approved and ready for dispatch')
          : bi('تم رفض التقرير وإعادته للمحلل للتعديل', 'Report rejected and returned to analyst for revision')
      });
      setReviewModal(null);
      loadReports();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || bi('فشل تنفيذ الاعتماد', 'Failed to submit review') });
    } finally {
      setActionLoading(null);
    }
  };

  const handleDispatch = async (reportId: string) => {
    try {
      setActionLoading(reportId);
      await adminApi.dispatchReport(reportId);
      setMessage({ type: 'success', text: bi('تم إرسال التقرير النهائي للعميل وتفعيل رابط التحميل بنجاح', 'Final report dispatched to client and download enabled') });
      loadReports();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || bi('فشل إرسال التقرير', 'Failed to dispatch report') });
    } finally {
      setActionLoading(null);
    }
  };

  const filteredReports = reports.filter(r => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      (r.companyName && r.companyName.toLowerCase().includes(term)) ||
      (r.clientName && r.clientName.toLowerCase().includes(term)) ||
      (r.reportNumber && r.reportNumber.toLowerCase().includes(term)) ||
      (r.title && r.title.toLowerCase().includes(term))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#EDE8D0] font-heading flex items-center gap-2">
            <FileCheck2 className="w-7 h-7 text-[#C6A15B]" />
            <span>{bi('إدارة التقارير التشخيصية (Diagnostic Reports)', 'Diagnostic Reports Management')}</span>
          </h1>
          <p className="text-xs text-[#9E9E9E] mt-1">
            {bi(
              'دورة حياة التقارير: التعيين ← رفع المسودة PDF ← الاعتماد الإداري ← إرسال التقرير النهائي للعميل',
              'Report Lifecycle: Assign Analyst → Upload PDF Draft → Admin Approval → Dispatch to Client'
            )}
          </p>
        </div>

        <button
          onClick={loadReports}
          disabled={isLoading}
          className="px-4 py-2 rounded-xl bg-[#191919] border border-[#2A2A2A] text-xs font-semibold text-[#EDE8D0] hover:border-[#C6A15B]/50 flex items-center gap-2 self-start transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{bi('تحديث', 'Refresh')}</span>
        </button>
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

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-[#191919] border border-[#2A2A2A] flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#9E9E9E] absolute end-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={bi('بحث بالرقم، الشركة، أو العميل...', 'Search by report #, company, or client...')}
            className="w-full bg-[#101010] border border-[#2A2A2A] rounded-xl pe-9 ps-4 py-2 text-xs text-[#EDE8D0] focus:border-[#C6A15B] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs text-[#9E9E9E] shrink-0">{bi('الحالة:', 'Status:')}</span>
          {[
            { id: 'all', label: bi('الكل', 'All') },
            { id: 'preparing', label: bi('قيد الإعداد', 'Preparing') },
            { id: 'completed', label: bi('مكتمل', 'Completed') }
          ].map(st => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-all ${
                statusFilter === st.id
                  ? 'bg-[#C6A15B] text-[#101010]'
                  : 'bg-[#101010] text-[#9E9E9E] hover:text-[#EDE8D0] border border-[#2A2A2A]'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Reports Table */}
      <div className="rounded-2xl bg-[#191919] border border-[#2A2A2A] overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-xs text-[#9E9E9E]">
            {bi('جاري تحميل التقارير...', 'Loading reports...')}
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <FileCheck2 className="w-10 h-10 text-[#9E9E9E]/40 mx-auto" />
            <p className="text-sm font-semibold text-[#EDE8D0]">
              {bi('لا توجد تقارير مطابقة', 'No matching reports found')}
            </p>
            <p className="text-xs text-[#9E9E9E]">
              {bi(
                'يتم إنشاء التقارير تلقائياً بمجرد تقديم الفحص التشخيصي من قبل العملاء',
                'Reports are automatically generated when clients submit their diagnostic assessments'
              )}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead className="bg-[#141414] border-b border-[#2A2A2A] text-[#9E9E9E] font-medium">
                <tr>
                  <th className="p-4 text-start">{bi('رقم التقرير والشركة', 'Report # & Company')}</th>
                  <th className="p-4 text-start">{bi('المحلل المسؤول', 'Assigned Analyst')}</th>
                  <th className="p-4 text-start">{bi('حالة الاعتماد', 'Approval Status')}</th>
                  <th className="p-4 text-start">{bi('الإصدار / النتيجة', 'Version / Score')}</th>
                  <th className="p-4 text-start">{bi('تاريخ الإنشاء', 'Created Date')}</th>
                  <th className="p-4 text-center">{bi('الإجراءات', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2A2A2A]">
                {filteredReports.map((r) => {
                  const getApprovalBadge = () => {
                    if (r.status === 'completed' || r.approvalStatus === 'delivered') {
                      return (
                        <span className="px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                          {bi('تم التسليم للعميل', 'Delivered to Client')}
                        </span>
                      );
                    }
                    if (r.approvalStatus === 'approved') {
                      return (
                        <span className="px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/30">
                          {bi('معتمد من الإدارة', 'Admin Approved')}
                        </span>
                      );
                    }
                    if (r.approvalStatus === 'rejected') {
                      return (
                        <span className="px-2.5 py-1 rounded-md bg-red-500/10 text-red-400 border border-red-500/30">
                          {bi('بحاجة لتعديل', 'Needs Revision')}
                        </span>
                      );
                    }
                    return (
                      <span className="px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/30">
                        {bi('قيد المراجعة', 'Under Review')}
                      </span>
                    );
                  };

                  return (
                    <tr key={r.id} className="hover:bg-[#1f1f1f] transition-colors">
                      <td className="p-4 text-start">
                        <div className="font-mono font-bold text-[#C6A15B] text-[13px]">{r.reportNumber}</div>
                        <div className="font-bold text-[#EDE8D0] mt-0.5">
                          {r.companyName || bi('شركة غير محددة', 'Unspecified Company')}
                        </div>
                        <div className="text-[11px] text-[#9E9E9E]">{r.clientName}</div>
                      </td>
                      <td className="p-4 text-start">
                        {r.assignedAnalystName ? (
                          <div className="flex items-center gap-1.5 text-[#EDE8D0]">
                            <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                            <span>{r.assignedAnalystName}</span>
                          </div>
                        ) : (
                          <button
                            onClick={() => setAssignModal({ report: r, selectedAnalystId: analysts[0]?.id || '' })}
                            className="px-2 py-1 rounded-md bg-[#101010] border border-[#2A2A2A] text-[11px] text-[#C6A15B] hover:border-[#C6A15B]/50"
                          >
                            {bi('تعيين محلل +', '+ Assign Analyst')}
                          </button>
                        )}
                      </td>
                      <td className="p-4 text-start">{getApprovalBadge()}</td>
                      <td className="p-4 text-start">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-neutral-800 text-[10px] font-mono text-[#EDE8D0]">
                            v{r.version || 1}
                          </span>
                          <span className="font-mono font-bold text-[#C6A15B]">
                            {r.scoreOverall ? `${formatNumber(r.scoreOverall)}%` : '—'}
                          </span>
                        </div>
                      </td>
                      <td className="p-4 text-start text-[#9E9E9E] font-mono text-[11px]">
                        {r.createdAt ? formatDate(r.createdAt) : '—'}
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-2 flex-wrap">
                          {/* Reassign analyst button */}
                          <button
                            onClick={() => setAssignModal({ report: r, selectedAnalystId: r.assignedAnalystId || analysts[0]?.id || '' })}
                            className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#9E9E9E] hover:text-[#EDE8D0]"
                            title={bi('تعيين / تغيير المحلل', 'Assign / Change Analyst')}
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                          </button>

                          {/* Upload PDF */}
                          <button
                            onClick={() => setUploadModal({ report: r, file: null, summaryFindings: r.summaryFindings || '' })}
                            className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#C6A15B] hover:bg-[#C6A15B]/10 hover:border-[#C6A15B]/40"
                            title={bi('رفع مسودة PDF جديدة', 'Upload new PDF draft')}
                          >
                            <Upload className="w-3.5 h-3.5" />
                          </button>

                          {/* Review buttons if pending approval */}
                          {r.approvalStatus !== 'approved' && r.approvalStatus !== 'delivered' && (
                            <>
                              <button
                                onClick={() => setReviewModal({ report: r, action: 'approve', notes: '' })}
                                disabled={actionLoading === r.id}
                                className="px-2 py-1 bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/30 rounded-lg text-[11px] font-bold"
                              >
                                {bi('اعتماد', 'Approve')}
                              </button>
                              <button
                                onClick={() => setReviewModal({ report: r, action: 'reject', notes: '' })}
                                disabled={actionLoading === r.id}
                                className="px-2 py-1 bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30 rounded-lg text-[11px] font-bold"
                              >
                                {bi('رفض', 'Reject')}
                              </button>
                            </>
                          )}

                          {/* Dispatch button if approved */}
                          {r.approvalStatus === 'approved' && r.status !== 'completed' && (
                            <button
                              onClick={() => handleDispatch(r.id)}
                              disabled={actionLoading === r.id}
                              className="px-2.5 py-1 bg-[#C6A15B] text-[#101010] hover:bg-[#C6A15B]/90 rounded-lg text-[11px] font-extrabold flex items-center gap-1 shadow-sm"
                            >
                              <Send className="w-3 h-3" />
                              <span>{bi('إرسال', 'Dispatch')}</span>
                            </button>
                          )}

                          {/* Preview / Download PDF */}
                          <a
                            href={adminApi.getReportFileUrl(r.id, false)}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#EDE8D0] hover:text-[#C6A15B] hover:border-[#C6A15B]/40"
                            title={bi('معاينة الملف', 'Preview File')}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </a>

                          <a
                            href={adminApi.getReportFileUrl(r.id, true)}
                            download
                            className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#9E9E9E] hover:text-[#C6A15B]"
                            title={bi('تحميل PDF', 'Download PDF')}
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: Assign Analyst */}
      {assignModal && (
        <div dir={dir} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#191919] border border-[#2A2A2A] rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2A2A2A]">
              <h3 className="text-base font-bold text-[#EDE8D0] flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-[#C6A15B]" />
                <span>{bi('تعيين المحلل المسؤول', 'Assign Responsible Analyst')}</span>
              </h3>
              <button onClick={() => setAssignModal(null)} className="text-[#9E9E9E] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#9E9E9E]">
              {bi('تقرير رقم', 'Report #')}{' '}
              <span className="font-mono text-[#C6A15B]">{assignModal.report.reportNumber}</span>{' '}
              {bi('لشركة', 'for')} {assignModal.report.companyName}
            </p>
            <div className="space-y-2">
              <label className="text-xs text-[#EDE8D0] block">
                {bi('اختر المحلل من الفريق:', 'Select analyst from team:')}
              </label>
              <select
                value={assignModal.selectedAnalystId}
                onChange={(e) => setAssignModal({ ...assignModal, selectedAnalystId: e.target.value })}
                className="w-full bg-[#101010] border border-[#2A2A2A] rounded-xl px-3 py-2 text-xs text-[#EDE8D0] focus:border-[#C6A15B] focus:outline-none"
              >
                {analysts.map((a: any) => (
                  <option key={a.id} value={a.id}>
                    {a.fullName || a.email} ({a.role || a.normalizedRole})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-3 pt-3 border-t border-[#2A2A2A]">
              <button
                onClick={() => setAssignModal(null)}
                className="px-4 py-2 rounded-xl bg-[#101010] border border-[#2A2A2A] text-xs text-[#9E9E9E] hover:text-[#EDE8D0]"
              >
                {bi('إلغاء', 'Cancel')}
              </button>
              <button
                onClick={handleAssignAnalyst}
                disabled={actionLoading === assignModal.report.id}
                className="px-4 py-2 rounded-xl bg-[#C6A15B] text-[#101010] text-xs font-bold hover:bg-[#C6A15B]/90"
              >
                {bi('تأكيد التعيين', 'Confirm Assignment')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Upload PDF */}
      {uploadModal && (
        <div dir={dir} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#191919] border border-[#2A2A2A] rounded-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2A2A2A]">
              <h3 className="text-base font-bold text-[#EDE8D0] flex items-center gap-2">
                <Upload className="w-5 h-5 text-[#C6A15B]" />
                <span>{bi('رفع ملف التقرير التشخيصي (PDF)', 'Upload Diagnostic Report (PDF)')}</span>
              </h3>
              <button onClick={() => setUploadModal(null)} className="text-[#9E9E9E] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#9E9E9E]">
              {bi(
                `سيتم فحص البايتات السحرية (%PDF-) والتأكد من سلامة الملف. الإصدار الحالي: v${uploadModal.report.version || 1}.`,
                `PDF file integrity (%PDF- header) will be verified. Current version: v${uploadModal.report.version || 1}.`
              )}
            </p>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-[#EDE8D0] block mb-1">
                  {bi('ملف الـ PDF (أقصى حجم 15 ميجابايت):', 'PDF File (Max 15 MB):')}
                </label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setUploadModal({ ...uploadModal, file: f });
                  }}
                  className="w-full text-xs text-[#9E9E9E] file:me-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#C6A15B] file:text-[#101010] hover:file:bg-[#C6A15B]/90 bg-[#101010] border border-[#2A2A2A] rounded-xl p-2"
                />
              </div>

              <div>
                <label className="text-xs text-[#EDE8D0] block mb-1">
                  {bi('ملخص المخرجات والملاحظات:', 'Summary Findings & Notes:')}
                </label>
                <textarea
                  value={uploadModal.summaryFindings}
                  onChange={(e) => setUploadModal({ ...uploadModal, summaryFindings: e.target.value })}
                  placeholder={bi('أدخل ملخص نتائج الفحص التشخيصي ونقاط تسرب الإيرادات...', 'Enter diagnostic summary findings and leakage points...')}
                  rows={3}
                  className="w-full bg-[#101010] border border-[#2A2A2A] rounded-xl p-3 text-xs text-[#EDE8D0] focus:border-[#C6A15B] focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-3 border-t border-[#2A2A2A]">
              <button
                onClick={() => setUploadModal(null)}
                className="px-4 py-2 rounded-xl bg-[#101010] border border-[#2A2A2A] text-xs text-[#9E9E9E] hover:text-[#EDE8D0]"
              >
                {bi('إلغاء', 'Cancel')}
              </button>
              <button
                onClick={handleUploadPdf}
                disabled={!uploadModal.file || actionLoading === uploadModal.report.id}
                className="px-4 py-2 rounded-xl bg-[#C6A15B] text-[#101010] text-xs font-bold hover:bg-[#C6A15B]/90 disabled:opacity-50"
              >
                {bi('رفع واعتماد المسودة', 'Upload & Save Draft')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Review / Approval */}
      {reviewModal && (
        <div dir={dir} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#191919] border border-[#2A2A2A] rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2A2A2A]">
              <h3 className="text-base font-bold text-[#EDE8D0] flex items-center gap-2">
                {reviewModal.action === 'approve' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-400" />
                )}
                <span>
                  {reviewModal.action === 'approve'
                    ? bi('اعتماد التقرير التشخيصي', 'Approve Diagnostic Report')
                    : bi('رفض التقرير وإعادته للمحلل', 'Reject & Return to Analyst')}
                </span>
              </h3>
              <button onClick={() => setReviewModal(null)} className="text-[#9E9E9E] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2">
              <label className="text-xs text-[#EDE8D0] block">
                {bi('ملاحظات الاعتماد / أسباب الرفض:', 'Approval Notes / Rejection Reason:')}
              </label>
              <textarea
                value={reviewModal.notes}
                onChange={(e) => setReviewModal({ ...reviewModal, notes: e.target.value })}
                placeholder={
                  reviewModal.action === 'approve'
                    ? bi('ملاحظات إضافية (اختياري)...', 'Additional notes (optional)...')
                    : bi('حدد النقاط الواجب تعديلها في التقرير...', 'Specify required revisions...')
                }
                rows={3}
                className="w-full bg-[#101010] border border-[#2A2A2A] rounded-xl p-3 text-xs text-[#EDE8D0] focus:border-[#C6A15B] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-3 pt-3 border-t border-[#2A2A2A]">
              <button
                onClick={() => setReviewModal(null)}
                className="px-4 py-2 rounded-xl bg-[#101010] border border-[#2A2A2A] text-xs text-[#9E9E9E] hover:text-[#EDE8D0]"
              >
                {bi('إلغاء', 'Cancel')}
              </button>
              <button
                onClick={handleReviewSubmit}
                disabled={actionLoading === reviewModal.report.id}
                className={`px-4 py-2 rounded-xl text-xs font-bold text-white ${
                  reviewModal.action === 'approve' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-red-600 hover:bg-red-500'
                }`}
              >
                {reviewModal.action === 'approve'
                  ? bi('تأكيد الاعتماد', 'Confirm Approval')
                  : bi('تأكيد الرفض', 'Confirm Rejection')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
