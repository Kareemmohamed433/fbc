import React, { useState, useEffect, useRef } from 'react';
import { 
  FileCheck2, 
  Search, 
  Send, 
  Download, 
  Eye, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Building2, 
  Calendar,
  AlertCircle,
  ExternalLink,
  RefreshCw,
  Upload,
  UserCheck,
  FileText,
  X
} from 'lucide-react';
import { adminApi } from '../../services/api';

export const AdminReports: React.FC = () => {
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
  const [detailsModal, setDetailsModal] = useState<any | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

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
      setMessage({ type: 'error', text: err.message || 'فشل تحميل التقارير' });
    } finally {
      setIsLoading(false);
    }
  };

  const loadAnalysts = async () => {
    try {
      const res = await adminApi.getUsers({ limit: 100 });
      const users = res.users || [];
      // Filter analysts, managers, and admins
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
      setMessage({ type: 'success', text: 'تم تعيين المحلل بنجاح' });
      setAssignModal(null);
      loadReports();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل تعيين المحلل' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleUploadPdf = async () => {
    if (!uploadModal || !uploadModal.file) {
      setMessage({ type: 'error', text: 'يرجى اختيار ملف PDF أولاً' });
      return;
    }
    try {
      setActionLoading(uploadModal.report.id);
      await adminApi.uploadReportFile(uploadModal.report.id, uploadModal.file, {
        summaryFindings: uploadModal.summaryFindings
      });
      setMessage({ type: 'success', text: 'تم رفع مسودة ملف التقرير بنجاح وتحديث الإصدار' });
      setUploadModal(null);
      loadReports();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل رفع الملف' });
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
        notes: reviewModal.notes || (reviewModal.action === 'approve' ? 'تم الاعتماد النهائي' : 'بحاجة لإعادة مراجعة')
      });
      setMessage({ 
        type: 'success', 
        text: reviewModal.action === 'approve' ? 'تم اعتماد التقرير بنجاح وأصبح جاهزاً للإرسال' : 'تم رفض التقرير وإعادته للمحلل للتعديل' 
      });
      setReviewModal(null);
      loadReports();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل تنفيذ الاعتماد' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleDispatch = async (reportId: string) => {
    try {
      setActionLoading(reportId);
      await adminApi.dispatchReport(reportId);
      setMessage({ type: 'success', text: 'تم إرسال التقرير النهائي للعميل وتفعيل رابط التحميل بنجاح' });
      loadReports();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل إرسال التقرير' });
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
            <span>إدارة التقارير التشخيصية (Diagnostic Reports)</span>
          </h1>
          <p className="text-xs text-[#9E9E9E] mt-1">
            دورة حياة التقارير: التعيين ← رفع المسودة PDF ← الاعتماد الإداري ← إرسال التقرير النهائي للعميل
          </p>
        </div>

        <button
          onClick={loadReports}
          disabled={isLoading}
          className="px-4 py-2 rounded-xl bg-[#191919] border border-[#2A2A2A] text-xs font-semibold text-[#EDE8D0] hover:border-[#C6A15B]/50 flex items-center gap-2 self-start transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>تحديث</span>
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
            placeholder="بحث بالرقم، الشركة، أو العميل..."
            className="w-full bg-[#101010] border border-[#2A2A2A] rounded-xl pe-9 ps-4 py-2 text-xs text-[#EDE8D0] focus:border-[#C6A15B] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs text-[#9E9E9E] shrink-0">الحالة:</span>
          {[
            { id: 'all', label: 'الكل' },
            { id: 'preparing', label: 'قيد الإعداد' },
            { id: 'completed', label: 'مكتمل' }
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
          <div className="p-12 text-center text-xs text-[#9E9E9E]">جاري تحميل التقارير...</div>
        ) : filteredReports.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <FileCheck2 className="w-10 h-10 text-[#9E9E9E]/40 mx-auto" />
            <p className="text-sm font-semibold text-[#EDE8D0]">لا توجد تقارير مطابقة</p>
            <p className="text-xs text-[#9E9E9E]">يتم إنشاء التقارير تلقائياً بمجرد تقديم الفحص التشخيصي من قبل العملاء</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-end text-xs">
              <thead className="bg-[#141414] border-b border-[#2A2A2A] text-[#9E9E9E] font-medium">
                <tr>
                  <th className="p-4 text-start">رقم التقرير والشركة</th>
                  <th className="p-4 text-start">المحلل المسؤول</th>
                  <th className="p-4 text-start">حالة الاعتماد</th>
                  <th className="p-4 text-start">الإصدار / النتيجة</th>
                  <th className="p-4 text-start">تاريخ الإنشاء</th>
                  <th className="p-4 text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2A2A2A]">
                {filteredReports.map((r) => {
                  const getApprovalBadge = () => {
                    if (r.status === 'completed' || r.approvalStatus === 'delivered') {
                      return <span className="px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">تم التسليم للعميل</span>;
                    }
                    if (r.approvalStatus === 'approved') {
                      return <span className="px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/30">معتمد من الإدارة</span>;
                    }
                    if (r.approvalStatus === 'rejected') {
                      return <span className="px-2.5 py-1 rounded-md bg-red-500/10 text-red-400 border border-red-500/30">بحاجة لتعديل</span>;
                    }
                    return <span className="px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/30">قيد المراجعة</span>;
                  };

                  return (
                    <tr key={r.id} className="hover:bg-[#1f1f1f] transition-colors">
                      <td className="p-4 text-start">
                        <div className="font-mono font-bold text-[#C6A15B] text-[13px]">{r.reportNumber}</div>
                        <div className="font-bold text-[#EDE8D0] mt-0.5">{r.companyName || 'شركة غير محددة'}</div>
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
                            تعيين محلل +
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
                            {r.scoreOverall ? `${r.scoreOverall}%` : '—'}
                          </span>
                        </div>
                      </td>
                      <td className="p-4 text-start text-[#9E9E9E] font-mono text-[11px]">
                        {r.createdAt ? new Date(r.createdAt).toLocaleDateString('ar-EG') : '—'}
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-2 flex-wrap">
                          {/* Reassign analyst button */}
                          <button
                            onClick={() => setAssignModal({ report: r, selectedAnalystId: r.assignedAnalystId || analysts[0]?.id || '' })}
                            className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#9E9E9E] hover:text-[#EDE8D0]"
                            title="تعيين / تغيير المحلل"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                          </button>

                          {/* Upload PDF */}
                          <button
                            onClick={() => setUploadModal({ report: r, file: null, summaryFindings: r.summaryFindings || '' })}
                            className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#C6A15B] hover:bg-[#C6A15B]/10 hover:border-[#C6A15B]/40"
                            title="رفع مسودة PDF جديدة"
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
                                اعتماد
                              </button>
                              <button
                                onClick={() => setReviewModal({ report: r, action: 'reject', notes: '' })}
                                disabled={actionLoading === r.id}
                                className="px-2 py-1 bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30 rounded-lg text-[11px] font-bold"
                              >
                                رفض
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
                              <span>إرسال</span>
                            </button>
                          )}

                          {/* Preview / Download PDF */}
                          <a
                            href={adminApi.getReportFileUrl(r.id, false)}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#EDE8D0] hover:text-[#C6A15B] hover:border-[#C6A15B]/40"
                            title="معاينة الملف"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </a>

                          <a
                            href={adminApi.getReportFileUrl(r.id, true)}
                            download
                            className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#9E9E9E] hover:text-[#C6A15B]"
                            title="تحميل PDF"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#191919] border border-[#2A2A2A] rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2A2A2A]">
              <h3 className="text-base font-bold text-[#EDE8D0] flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-[#C6A15B]" />
                <span>تعيين المحلل المسؤول</span>
              </h3>
              <button onClick={() => setAssignModal(null)} className="text-[#9E9E9E] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#9E9E9E]">
              تقرير رقم <span className="font-mono text-[#C6A15B]">{assignModal.report.reportNumber}</span> لشركة {assignModal.report.companyName}
            </p>
            <div className="space-y-2">
              <label className="text-xs text-[#EDE8D0] block">اختر المحلل من الفريق:</label>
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
                إلغاء
              </button>
              <button
                onClick={handleAssignAnalyst}
                disabled={actionLoading === assignModal.report.id}
                className="px-4 py-2 rounded-xl bg-[#C6A15B] text-[#101010] text-xs font-bold hover:bg-[#C6A15B]/90"
              >
                تأكيد التعيين
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Upload PDF */}
      {uploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#191919] border border-[#2A2A2A] rounded-2xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2A2A2A]">
              <h3 className="text-base font-bold text-[#EDE8D0] flex items-center gap-2">
                <Upload className="w-5 h-5 text-[#C6A15B]" />
                <span>رفع ملف التقرير التشخيصي (PDF)</span>
              </h3>
              <button onClick={() => setUploadModal(null)} className="text-[#9E9E9E] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#9E9E9E]">
              سيتم فحص البايتات السحرية (%PDF-) والتأكد من سلامة الملف. الإصدار الحالي: v{uploadModal.report.version || 1}.
            </p>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-[#EDE8D0] block mb-1">ملف الـ PDF (أقصى حجم 15 ميجابايت):</label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setUploadModal({ ...uploadModal, file: f });
                  }}
                  className="w-full text-xs text-[#9E9E9E] file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#C6A15B] file:text-[#101010] hover:file:bg-[#C6A15B]/90 bg-[#101010] border border-[#2A2A2A] rounded-xl p-2"
                />
              </div>

              <div>
                <label className="text-xs text-[#EDE8D0] block mb-1">ملخص المخرجات والملاحظات:</label>
                <textarea
                  value={uploadModal.summaryFindings}
                  onChange={(e) => setUploadModal({ ...uploadModal, summaryFindings: e.target.value })}
                  placeholder="أدخل ملخص نتائج الفحص التشخيصي ونقاط تسرب الإيرادات..."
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
                إلغاء
              </button>
              <button
                onClick={handleUploadPdf}
                disabled={!uploadModal.file || actionLoading === uploadModal.report.id}
                className="px-4 py-2 rounded-xl bg-[#C6A15B] text-[#101010] text-xs font-bold hover:bg-[#C6A15B]/90 disabled:opacity-50"
              >
                رفع واعتماد المسودة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Review / Approval */}
      {reviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#191919] border border-[#2A2A2A] rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2A2A2A]">
              <h3 className="text-base font-bold text-[#EDE8D0] flex items-center gap-2">
                {reviewModal.action === 'approve' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-400" />
                )}
                <span>{reviewModal.action === 'approve' ? 'اعتماد التقرير التشخيصي' : 'رفض التقرير وإعادته للمحلل'}</span>
              </h3>
              <button onClick={() => setReviewModal(null)} className="text-[#9E9E9E] hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2">
              <label className="text-xs text-[#EDE8D0] block">ملاحظات الاعتماد / أسباب الرفض:</label>
              <textarea
                value={reviewModal.notes}
                onChange={(e) => setReviewModal({ ...reviewModal, notes: e.target.value })}
                placeholder={reviewModal.action === 'approve' ? 'ملاحظات إضافية (اختياري)...' : 'حدد النقاط الواجب تعديلها في التقرير...'}
                rows={3}
                className="w-full bg-[#101010] border border-[#2A2A2A] rounded-xl p-3 text-xs text-[#EDE8D0] focus:border-[#C6A15B] focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-3 pt-3 border-t border-[#2A2A2A]">
              <button
                onClick={() => setReviewModal(null)}
                className="px-4 py-2 rounded-xl bg-[#101010] border border-[#2A2A2A] text-xs text-[#9E9E9E] hover:text-[#EDE8D0]"
              >
                إلغاء
              </button>
              <button
                onClick={handleReviewSubmit}
                disabled={actionLoading === reviewModal.report.id}
                className={`px-4 py-2 rounded-xl text-xs font-bold text-white ${
                  reviewModal.action === 'approve' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-red-600 hover:bg-red-500'
                }`}
              >
                {reviewModal.action === 'approve' ? 'تأكيد الاعتماد' : 'تأكيد الرفض'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
