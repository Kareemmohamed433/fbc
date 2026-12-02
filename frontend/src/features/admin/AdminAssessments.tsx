import React, { useState, useEffect } from 'react';
import {
  ClipboardCheck,
  Search,
  FileText,
  Upload,
  CheckCircle,
  Eye,
  X,
  Download,
  FileSpreadsheet,
  Trash2,
  Paperclip,
  Sparkles,
  BrainCircuit,
  RefreshCw,
  Save
} from 'lucide-react';
import { adminApi, sectorApi } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { PdfViewerModal } from '../../components/common/PdfViewerModal';

export const AdminAssessments: React.FC = () => {
  const { lang, dir, bi, formatDate, formatNumber } = useLanguage();
  const [assessments, setAssessments] = useState<any[]>([]);
  const [sectors, setSectors] = useState<any[]>([]);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [selectedSector, setSelectedSector] = useState<string>('');
  const [selectedStage, setSelectedStage] = useState<string>('');

  // Modals
  const [selectedAssessment, setSelectedAssessment] = useState<any>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);

  // Upload Form
  const [reportTitle, setReportTitle] = useState<string>('');
  const [overallScore, setOverallScore] = useState<number>(85);
  const [leakagePoint1, setLeakagePoint1] = useState<string>('');
  const [leakagePoint2, setLeakagePoint2] = useState<string>('');
  const [leakagePoint3, setLeakagePoint3] = useState<string>('');
  const [summaryFindings, setSummaryFindings] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Assessment Documents State
  const [assessmentDocs, setAssessmentDocs] = useState<any[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState<boolean>(false);
  const [newDocTitle, setNewDocTitle] = useState<string>('');
  const [newDocDesc, setNewDocDesc] = useState<string>('');
  const [selectedDocFile, setSelectedDocFile] = useState<File | null>(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState<boolean>(false);

  // Export Loading State
  const [isExportingExcel, setIsExportingExcel] = useState<boolean>(false);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);

  // In-app PDF Viewer State
  const [viewerDoc, setViewerDoc] = useState<any>(null);
  const [viewerBlobUrl, setViewerBlobUrl] = useState<string | null>(null);
  const [isViewerLoading, setIsViewerLoading] = useState<boolean>(false);
  const [isViewerOpen, setIsViewerOpen] = useState<boolean>(false);

  // Assessment Reports & AI Analysis State
  const [assessmentReports, setAssessmentReports] = useState<any[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState<boolean>(false);
  const [reportPdfFile, setReportPdfFile] = useState<File | null>(null);

  // AI Analysis Review & Approval Modal State
  const [isAnalysisReviewOpen, setIsAnalysisReviewOpen] = useState<boolean>(false);
  const [reviewReport, setReviewReport] = useState<any | null>(null);
  const [reviewAnalysis, setReviewAnalysis] = useState<any | null>(null);
  const [isLoadingAnalysisReview, setIsLoadingAnalysisReview] = useState<boolean>(false);
  const [isSavingAnalysis, setIsSavingAnalysis] = useState<boolean>(false);
  const [isApprovingReport, setIsApprovingReport] = useState<boolean>(false);
  const [isReanalyzing, setIsReanalyzing] = useState<boolean>(false);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [asmtRes, secRes, teamRes] = await Promise.all([
        adminApi.getAssessments({ sectorId: selectedSector, reviewStage: selectedStage, search }),
        sectorApi.getSectors(),
        adminApi.getTeam()
      ]);
      setAssessments(asmtRes.assessments || []);
      setSectors(secRes.sectors || []);
      setTeamMembers(teamRes.team || []);
    } catch (err) {
      console.error('Failed to load assessments', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedSector, selectedStage]);

  const fetchAssessmentDocs = async (assessmentId: string) => {
    try {
      setIsLoadingDocs(true);
      const res = await adminApi.getAssessmentDocuments(assessmentId);
      setAssessmentDocs(res.documents || []);
    } catch (err) {
      console.error('Failed to load assessment documents', err);
    } finally {
      setIsLoadingDocs(false);
    }
  };

  const fetchAssessmentReports = async (assessmentId: string) => {
    try {
      setIsLoadingReports(true);
      const res = await adminApi.getAssessmentReports(assessmentId);
      setAssessmentReports(res.reports || []);
    } catch (err) {
      console.error('Failed to load assessment reports', err);
    } finally {
      setIsLoadingReports(false);
    }
  };

  const handleOpenDetail = async (id: string) => {
    try {
      const res = await adminApi.getAssessmentDetail(id);
      setSelectedAssessment(res.assessment);
      setIsDetailModalOpen(true);
      fetchAssessmentDocs(id);
      fetchAssessmentReports(id);
    } catch (err) {
      alert(bi('فشل في جلب تفاصيل الفحص', 'Failed to load assessment details'));
    }
  };

  const handleOpenAnalysisReview = async (report: any) => {
    setReviewReport(report);
    setIsAnalysisReviewOpen(true);
    setIsLoadingAnalysisReview(true);
    setReviewAnalysis(null);
    try {
      const res = await adminApi.getReportAnalysis(report.id);
      setReviewAnalysis(res.analysis);
    } catch (err: any) {
      setMessage({ text: err.message || bi('فشل جلب تفاصيل التحليل الذكي', 'Failed to load AI analysis'), type: 'error' });
    } finally {
      setIsLoadingAnalysisReview(false);
    }
  };

  const handleSaveAnalysis = async () => {
    if (!reviewReport || !reviewAnalysis) return;
    setIsSavingAnalysis(true);
    try {
      await adminApi.updateReportAnalysis(reviewReport.id, reviewAnalysis);
      setMessage({ text: bi('تم حفظ تعديلات التحليل الذكي بنجاح', 'AI analysis updates saved successfully'), type: 'success' });
    } catch (err: any) {
      setMessage({ text: err.message || bi('فشل حفظ التعديلات', 'Failed to save updates'), type: 'error' });
    } finally {
      setIsSavingAnalysis(false);
    }
  };

  const handleApproveReport = async (reportId: string) => {
    setIsApprovingReport(true);
    try {
      await adminApi.reviewReport(reportId, { action: 'approve' });
      setMessage({ text: bi('تم اعتماد التقرير ونشره للعميل بنجاح', 'Report approved and published to client'), type: 'success' });
      setIsAnalysisReviewOpen(false);
      if (selectedAssessment) {
        fetchAssessmentReports(selectedAssessment.id);
        handleOpenDetail(selectedAssessment.id);
      }
    } catch (err: any) {
      setMessage({ text: err.message || bi('فشل اعتماد التقرير', 'Failed to approve report'), type: 'error' });
    } finally {
      setIsApprovingReport(false);
    }
  };

  const handleReanalyzeReport = async (reportId: string) => {
    setIsReanalyzing(true);
    try {
      await adminApi.reanalyzeReport(reportId);
      setMessage({ text: bi('تم بدء إعادة التحليل الذكي للتقرير بنجاح', 'AI reanalysis started successfully'), type: 'success' });
      setTimeout(() => {
        if (reviewReport) handleOpenAnalysisReview(reviewReport);
      }, 2500);
    } catch (err: any) {
      setMessage({ text: err.message || bi('فشل إعادة التحليل', 'Reanalysis failed'), type: 'error' });
    } finally {
      setIsReanalyzing(false);
    }
  };

  const handleUploadAssessmentDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssessment || !selectedDocFile || !newDocTitle.trim()) {
      alert(bi('يرجى تحديد ملف PDF وكتابة عنوان المستند', 'Please select a PDF file and enter a document title'));
      return;
    }
    setIsUploadingDoc(true);
    try {
      await adminApi.uploadAssessmentDocument(
        selectedAssessment.id,
        selectedDocFile,
        newDocTitle.trim(),
        newDocDesc.trim() || undefined
      );
      setMessage({ text: bi('تم رفع مستند التقييم بنجاح', 'Assessment document uploaded successfully'), type: 'success' });
      setNewDocTitle('');
      setNewDocDesc('');
      setSelectedDocFile(null);
      const fileInput = document.getElementById('admin-doc-file-input') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
      fetchAssessmentDocs(selectedAssessment.id);
    } catch (err: any) {
      setMessage({ text: err.message || bi('فشل رفع المستند', 'Failed to upload document'), type: 'error' });
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const handleDeleteAssessmentDoc = async (docId: string) => {
    if (!selectedAssessment || !window.confirm(bi('هل أنت متأكد من حذف هذا المستند نهائياً؟', 'Are you sure you want to permanently delete this document?'))) return;
    try {
      await adminApi.deleteAssessmentDocument(selectedAssessment.id, docId);
      setMessage({ text: bi('تم حذف المستند بنجاح', 'Document deleted successfully'), type: 'success' });
      fetchAssessmentDocs(selectedAssessment.id);
    } catch (err: any) {
      setMessage({ text: err.message || bi('فشل حذف المستند', 'Failed to delete document'), type: 'error' });
    }
  };

  const handleExportExcel = async () => {
    if (!selectedAssessment) return;
    setIsExportingExcel(true);
    try {
      await adminApi.exportAnswersExcel(selectedAssessment.id);
      setMessage({ text: bi('تم تنزيل ملف الإكسل بنجاح', 'Excel file downloaded successfully'), type: 'success' });
    } catch (err: any) {
      setMessage({ text: err.message || bi('فشل تنزيل ملف Excel', 'Failed to export Excel'), type: 'error' });
    } finally {
      setIsExportingExcel(false);
    }
  };

  const handleExportPdf = async () => {
    if (!selectedAssessment) return;
    setIsExportingPdf(true);
    try {
      await adminApi.exportAnswersPdf(selectedAssessment.id);
      setMessage({ text: bi('تم تنزيل تقرير إجابات PDF بنجاح', 'Answers PDF downloaded successfully'), type: 'success' });
    } catch (err: any) {
      setMessage({ text: err.message || bi('فشل تنزيل ملف PDF', 'Failed to export PDF'), type: 'error' });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleOpenDocViewer = async (doc: any) => {
    setViewerDoc(doc);
    setIsViewerOpen(true);
    setIsViewerLoading(true);
    setViewerBlobUrl(null);
    try {
      const url = await adminApi.getAssessmentDocumentBlobUrl(doc.assessmentId, doc.id);
      setViewerBlobUrl(url);
    } catch (err: any) {
      alert(err.message || bi('فشل فتح ملف PDF', 'Failed to open PDF file'));
      setIsViewerOpen(false);
    } finally {
      setIsViewerLoading(false);
    }
  };

  const handleAssignAnalyst = async (analystId: string) => {
    if (!selectedAssessment) return;
    try {
      await adminApi.assignAnalyst(selectedAssessment.id, { analystId });
      setMessage({ text: bi('تم تعيين المستشار بنجاح', 'Consultant assigned successfully'), type: 'success' });
      fetchData();
      handleOpenDetail(selectedAssessment.id);
    } catch (err: any) {
      setMessage({ text: err.message || bi('فشل التعيين', 'Assignment failed'), type: 'error' });
    }
  };

  const handleUpdateStage = async (newStage: string, newStatus?: string) => {
    if (!selectedAssessment) return;
    try {
      await adminApi.updateAssessmentStage(selectedAssessment.id, {
        reviewStage: newStage,
        status: newStatus || selectedAssessment.status
      });
      setMessage({
        text: bi(`تم تحديث المرحلة إلى: ${newStage}`, `Stage updated to: ${newStage}`),
        type: 'success'
      });
      fetchData();
      handleOpenDetail(selectedAssessment.id);
    } catch (err: any) {
      setMessage({ text: err.message || bi('فشل تحديث المرحلة', 'Failed to update stage'), type: 'error' });
    }
  };

  const handleUploadReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssessment) return;
    setIsSubmitting(true);
    try {
      const leakagePoints = [leakagePoint1, leakagePoint2, leakagePoint3].filter(Boolean);
      const title = reportTitle || bi(
        `تقرير الفحص التشخيصي - ${selectedAssessment.company?.companyName || 'شركة العميل'}`,
        `Diagnostic Report - ${selectedAssessment.company?.companyName || 'Client Company'}`
      );

      if (reportPdfFile) {
        const formData = new FormData();
        formData.append('assessmentId', selectedAssessment.id);
        formData.append('title', title);
        formData.append('scoreOverall', String(overallScore));
        formData.append('summaryFindings', summaryFindings);
        formData.append('file', reportPdfFile);
        await adminApi.uploadReport(formData);
      } else {
        await adminApi.uploadReport({
          assessmentId: selectedAssessment.id,
          title,
          scoreOverall: overallScore,
          revenueLeakagePoints: leakagePoints,
          summaryFindings,
          fileUrl: '/reports/fbc_diagnostic_report.pdf'
        });
      }
      setMessage({
        text: bi('تم رفع التقرير بنجاح وبدء معالجة واستخراج التحليل الذكي تلقائياً', 'Report uploaded and automatic AI analysis extraction started'),
        type: 'success'
      });
      setIsUploadModalOpen(false);
      setReportPdfFile(null);
      fetchData();
      handleOpenDetail(selectedAssessment.id);
    } catch (err: any) {
      setMessage({ text: err.message || bi('فشل رفع التقرير', 'Failed to upload report'), type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const stageBadges: Record<string, { label: string; class: string }> = {
    new: { label: bi('جديد (غير معين)', 'New (Unassigned)'), class: 'bg-blue-500/10 text-blue-400 border-blue-500/30' },
    assigned: { label: bi('تم تعيين المستشار', 'Consultant Assigned'), class: 'bg-purple-500/10 text-purple-400 border-purple-500/30' },
    in_progress: { label: bi('قيد التحليل الفني', 'Technical Analysis'), class: 'bg-amber-500/10 text-amber-400 border-amber-500/30' },
    pending_review: { label: bi('بانتظار اعتماد المدير', 'Pending Manager Review'), class: 'bg-[#C6A15B]/10 text-[#C6A15B] border-[#C6A15B]/30' },
    approved: { label: bi('معتمد وجاهز للتسليم', 'Approved & Ready'), class: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' },
    revision_required: { label: bi('مطلوب تعديلات', 'Revision Required'), class: 'bg-rose-500/10 text-rose-400 border-rose-500/30' },
    delivered: { label: bi('تم التسليم للعميل', 'Delivered to Client'), class: 'bg-neutral-800 text-neutral-300 border-neutral-700' }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#181818] p-6 rounded-2xl border border-[#262626]">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-[#C6A15B]" />
            <span>{bi('إدارة طلبات الفحص واعتماد التقارير', 'Assessments & Report Approvals')}</span>
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            {bi(
              'دورة عمل متكاملة: استلام الإجابات • تعيين المستشارين • تدقيق المؤشرات • رفع التقرير • الاعتماد الإداري والتسليم الفوري.',
              'End-to-end workflow: Receive submissions • Assign consultants • Audit KPIs • Upload reports • Admin approval & delivery.'
            )}
          </p>
        </div>
        <div className="text-xs text-[#C6A15B] bg-[#141414] px-3 py-2 rounded-xl border border-[#2E2E2E]">
          {bi('إجمالي الطلبات:', 'Total Requests:')} {formatNumber(assessments.length)}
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
              placeholder={bi('بحث باسم العميل أو الشركة أو البريد...', 'Search by client, company, or email...')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchData()}
              className="w-full bg-[#121212] border border-[#2D2D2D] rounded-xl ps-9 pe-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#C6A15B]"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedSector}
            onChange={(e) => setSelectedSector(e.target.value)}
            className="bg-[#121212] border border-[#2D2D2D] text-xs text-neutral-300 rounded-xl px-3 py-2 focus:outline-none focus:border-[#C6A15B]"
          >
            <option value="">{bi('جميع القطاعات (8)', 'All Sectors (8)')}</option>
            {sectors.map(s => (
              <option key={s.id} value={s.id}>
                {lang === 'en' ? (s.nameEn || s.nameAr) : s.nameAr}
              </option>
            ))}
          </select>

          <select
            value={selectedStage}
            onChange={(e) => setSelectedStage(e.target.value)}
            className="bg-[#121212] border border-[#2D2D2D] text-xs text-neutral-300 rounded-xl px-3 py-2 focus:outline-none focus:border-[#C6A15B]"
          >
            <option value="">{bi('جميع المراحل', 'All Stages')}</option>
            <option value="new">{bi('جديد (غير معين)', 'New (Unassigned)')}</option>
            <option value="assigned">{bi('تم تعيين المستشار', 'Consultant Assigned')}</option>
            <option value="in_progress">{bi('قيد التحليل الفني', 'Technical Analysis')}</option>
            <option value="pending_review">{bi('بانتظار اعتماد المدير', 'Pending Review')}</option>
            <option value="approved">{bi('معتمد وجاهز للتسليم', 'Approved')}</option>
            <option value="delivered">{bi('تم التسليم للعميل', 'Delivered')}</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#181818] rounded-2xl border border-[#262626] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="bg-[#141414] text-neutral-400 border-b border-[#252525]">
              <tr>
                <th className="py-3 px-4 text-start font-semibold">{bi('الشركة والعميل', 'Company & Client')}</th>
                <th className="py-3 px-4 text-start font-semibold">{bi('القطاع', 'Sector')}</th>
                <th className="py-3 px-4 text-start font-semibold">{bi('مرحلة الفحص', 'Review Stage')}</th>
                <th className="py-3 px-4 text-start font-semibold">{bi('المستشار المعين', 'Assigned Consultant')}</th>
                <th className="py-3 px-4 text-start font-semibold">{bi('متبقي SLA', 'Remaining SLA')}</th>
                <th className="py-3 px-4 text-start font-semibold">{bi('تاريخ التقديم', 'Submitted Date')}</th>
                <th className="py-3 px-4 text-end font-semibold">{bi('الإجراءات', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222]">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-neutral-500">
                    <div className="w-6 h-6 border-2 border-[#C6A15B] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    <span>{bi('جاري تحميل طلبات الفحص...', 'Loading assessments...')}</span>
                  </td>
                </tr>
              ) : assessments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-neutral-500">
                    {bi('لا توجد طلبات فحص مطابقة لمعايير البحث', 'No matching assessments found')}
                  </td>
                </tr>
              ) : (
                assessments.map(a => {
                  const stageInfo = stageBadges[a.reviewStage || 'new'] || { label: a.reviewStage, class: 'bg-neutral-800 text-neutral-300' };
                  return (
                    <tr key={a.id} className="hover:bg-[#1C1C1C] transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white">
                          {a.company?.companyName || bi('شركة غير معينة', 'Unspecified Company')}
                        </div>
                        <div className="text-[11px] text-neutral-400 mt-0.5">{a.client?.fullName} ({a.client?.phone})</div>
                      </td>
                      <td className="py-3.5 px-4 text-neutral-300">{a.sectorName}</td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-block px-2 py-0.5 rounded-full border text-[11px] font-medium ${stageInfo.class}`}>
                          {stageInfo.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-neutral-300">
                        {a.assignedAnalystName ? (
                          <span className="flex items-center gap-1.5 text-xs text-white">
                            <span className="w-2 h-2 rounded-full bg-[#C6A15B]" />
                            <span>{a.assignedAnalystName}</span>
                          </span>
                        ) : (
                          <span className="text-neutral-500 italic">{bi('غير معين', 'Unassigned')}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-xs text-amber-400 font-bold">
                          {formatNumber(a.remainingSlaHours || 0)} {bi('ساعة', 'hrs')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-neutral-400 text-[11px]">
                        {a.submissionDate ? formatDate(a.submissionDate) : bi('مسودة', 'Draft')}
                      </td>
                      <td className="py-3.5 px-4 text-end">
                        <button
                          onClick={() => handleOpenDetail(a.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#222] hover:bg-[#C6A15B] hover:text-black text-neutral-300 transition-colors font-semibold flex items-center gap-1 inline-flex"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{bi('تدقيق واعتماد', 'Audit & Approve')}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail & Review Modal */}
      {isDetailModalOpen && selectedAssessment && (
        <div dir={dir} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="bg-[#161616] border border-[#2D2D2D] rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden my-8 shadow-2xl">
            {/* Modal Header */}
            <div className="p-6 border-b border-[#252525] flex items-center justify-between bg-[#191919]">
              <div>
                <span className="text-xs text-[#C6A15B] font-mono tracking-wider block">ASSESSMENT AUDIT CONSOLE</span>
                <h2 className="text-lg font-bold text-white mt-1">
                  {bi('فحص', 'Audit:')} {selectedAssessment.company?.companyName} • {selectedAssessment.sectorName}
                </h2>
              </div>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="p-1 rounded-xl bg-[#222] text-neutral-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
              {/* Quick Actions Bar */}
              <div className="p-4 rounded-2xl bg-[#1C1C1C] border border-[#2B2B2B] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="text-neutral-400 font-semibold">{bi('المستشار المسؤول:', 'Assigned Consultant:')}</span>
                  <select
                    value={selectedAssessment.assignedAnalystId || ''}
                    onChange={(e) => handleAssignAnalyst(e.target.value)}
                    className="bg-[#121212] border border-[#333] text-white px-3 py-1.5 rounded-xl focus:outline-none focus:border-[#C6A15B]"
                  >
                    <option value="">{bi('اختر مستشاراً...', 'Select consultant...')}</option>
                    {teamMembers
                      .filter(m => ['analyst', 'manager', 'super_admin'].includes(m.role))
                      .map(m => (
                        <option key={m.id} value={m.id}>{m.fullName} ({m.role})</option>
                      ))}
                  </select>
                </div>

                <div className="flex items-center flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleExportExcel}
                    disabled={isExportingExcel}
                    className="px-3 py-1.5 rounded-xl bg-[#0D2818] hover:bg-[#133A24] text-emerald-400 border border-emerald-600/40 font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    title={bi('تصدير كافة إجابات الفحص بصيغة Excel منسقة', 'Export all assessment answers as Excel')}
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>{isExportingExcel ? bi('جاري التصدير...', 'Exporting...') : bi('تنزيل الإجابات Excel', 'Export Excel')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportPdf}
                    disabled={isExportingPdf}
                    className="px-3 py-1.5 rounded-xl bg-[#2A1515] hover:bg-[#3D1E1E] text-rose-400 border border-rose-600/40 font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    title={bi('تصدير تقرير إجابات الفحص بصيغة PDF رسمية', 'Export assessment answers as PDF')}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isExportingPdf ? bi('جاري التصدير...', 'Exporting...') : bi('تنزيل الإجابات PDF', 'Export PDF')}</span>
                  </button>

                  <button
                    onClick={() => handleUpdateStage('in_progress', 'analyzing')}
                    className="px-3 py-1.5 rounded-xl bg-[#222] hover:bg-[#333] text-neutral-200 border border-[#333]"
                  >
                    {bi('بدء التحليل', 'Start Analysis')}
                  </button>
                  <button
                    onClick={() => setIsUploadModalOpen(true)}
                    className="px-3 py-1.5 rounded-xl bg-[#C6A15B] hover:bg-[#dfba73] text-black font-bold flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{bi('رفع التقرير التشخيصي', 'Upload Diagnostic Report')}</span>
                  </button>
                </div>
              </div>

              {/* Company & Client Overview Card */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-2xl bg-[#141414] border border-[#222]">
                <div>
                  <span className="text-neutral-500 block mb-1">{bi('العميل والمسمى', 'Client & Role')}</span>
                  <span className="text-white font-bold block">{selectedAssessment.client?.fullName}</span>
                  <span className="text-neutral-400">{selectedAssessment.company?.jobTitle}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block mb-1">{bi('بيانات التواصل', 'Contact Info')}</span>
                  <span className="text-white block">{selectedAssessment.client?.phone}</span>
                  <span className="text-neutral-400">{selectedAssessment.client?.email}</span>
                </div>
                <div>
                  <span className="text-neutral-500 block mb-1">{bi('مؤشرات الأداء المستهدفة', 'Target Metrics')}</span>
                  <span className="text-neutral-300 block">
                    {selectedAssessment.metricsTargetActual || bi('لم تحدد بعد', 'Not specified')}
                  </span>
                </div>
              </div>

              {/* Answers Broken Down by Section */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-white border-b border-[#242424] pb-2">
                  {bi('الإجابات والتقييمات التفصيلية (حسب الأقسام الستة)', 'Detailed Answers & Scores (6 Stages)')}
                </h3>

                {selectedAssessment.structuredSections?.map((sec: any) => (
                  <div key={sec.id} className="p-4 rounded-2xl bg-[#181818] border border-[#242424]">
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-bold text-sm text-white">
                        {lang === 'en' ? (sec.titleEn || sec.titleAr) : sec.titleAr}
                      </span>
                      <span className="text-[11px] bg-[#C6A15B]/10 text-[#C6A15B] px-2 py-0.5 rounded font-mono">
                        {bi('الوزن النسبي:', 'Weight:')} {formatNumber(sec.weightPercent || 0)}%
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {sec.questions?.map((q: any, idx: number) => (
                        <div key={q.id} className="p-2.5 rounded-xl bg-[#131313] border border-[#1E1E1E]">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-neutral-300 font-medium">
                              {idx + 1}. {lang === 'en' ? (q.questionTextEn || q.questionTextAr) : q.questionTextAr}
                            </span>
                            {q.answer?.score && (
                              <span className="bg-[#242424] text-[#C6A15B] px-2 py-0.5 rounded text-[10px] font-bold shrink-0">
                                {formatNumber(q.answer.score)}/5
                              </span>
                            )}
                          </div>
                          <div className="mt-1.5 text-xs text-neutral-400 bg-[#0E0E0E] p-2 rounded-lg border border-[#1A1A1A]">
                            {q.answer?.answerValue || <span className="text-neutral-600 italic">{bi('لا توجد إجابة مسجلة', 'No answer recorded')}</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Assessment Documents Section */}
              <div className="space-y-4 pt-4 border-t border-[#242424]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Paperclip className="w-4 h-4 text-[#C6A15B]" />
                    <h3 className="text-sm font-bold text-white">
                      {bi('ملفات ومستندات التقييم', 'Assessment Documents & Attachments')}
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono text-[#C6A15B] bg-[#C6A15B]/10 px-2 py-0.5 rounded border border-[#C6A15B]/20">
                    {formatNumber(assessmentDocs.length)} {bi('مستندات', 'documents')}
                  </span>
                </div>

                {/* Upload New Document Box */}
                <form onSubmit={handleUploadAssessmentDoc} className="p-4 rounded-2xl bg-[#141414] border border-[#222] space-y-3">
                  <div className="font-semibold text-neutral-300">
                    {bi('إرفاق مستند أو تقرير تدقيق جديد (PDF)', 'Attach New Audit Document (PDF)')}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="text-neutral-400 block mb-1">{bi('عنوان المستند *', 'Document Title *')}</label>
                      <input
                        type="text"
                        required
                        value={newDocTitle}
                        onChange={(e) => setNewDocTitle(e.target.value)}
                        placeholder={bi('مثال: تقرير الفحص المالي الأولي', 'e.g., Initial Financial Audit Report')}
                        className="w-full bg-[#101010] border border-[#333] rounded-xl px-3 py-1.5 text-white focus:outline-none focus:border-[#C6A15B]"
                      />
                    </div>
                    <div>
                      <label className="text-neutral-400 block mb-1">{bi('ملف PDF *', 'PDF File *')}</label>
                      <input
                        id="admin-doc-file-input"
                        type="file"
                        required
                        accept=".pdf,application/pdf"
                        onChange={(e) => setSelectedDocFile(e.target.files?.[0] || null)}
                        className="w-full bg-[#101010] border border-[#333] rounded-xl px-3 py-1 text-white focus:outline-none focus:border-[#C6A15B] file:me-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-xs file:bg-[#C6A15B] file:text-black file:font-semibold"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-neutral-400 block mb-1">{bi('وصف أو ملاحظات (اختياري)', 'Description / Notes (Optional)')}</label>
                    <input
                      type="text"
                      value={newDocDesc}
                      onChange={(e) => setNewDocDesc(e.target.value)}
                      placeholder={bi('ملاحظات توضيحية حول المستند...', 'Explanatory notes about the document...')}
                      className="w-full bg-[#101010] border border-[#333] rounded-xl px-3 py-1.5 text-white focus:outline-none focus:border-[#C6A15B]"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isUploadingDoc || !selectedDocFile || !newDocTitle.trim()}
                      className="px-4 py-2 rounded-xl bg-[#C6A15B] hover:bg-[#dfba73] text-black font-bold flex items-center gap-1.5 disabled:opacity-50 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingDoc ? bi('جاري الرفع...', 'Uploading...') : bi('رفع المستند', 'Upload Document')}</span>
                    </button>
                  </div>
                </form>

                {/* Uploaded Documents List */}
                {isLoadingDocs ? (
                  <div className="p-4 text-center text-neutral-400 font-mono">
                    {bi('جاري تحميل المستندات...', 'Loading documents...')}
                  </div>
                ) : assessmentDocs.length === 0 ? (
                  <div className="p-4 text-center bg-[#141414] border border-[#222] rounded-xl text-neutral-500">
                    {bi('لا توجد مستندات إضافية مرفقة بهذا الفحص بعد.', 'No additional documents attached to this assessment yet.')}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {assessmentDocs.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-3 rounded-xl bg-[#141414] border border-[#222] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-red-950/40 text-red-400 border border-red-900/30 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">{doc.title}</div>
                            <div className="text-[10px] text-neutral-400 flex items-center gap-2 font-mono">
                              <span>{doc.originalFilename}</span>
                              <span>•</span>
                              <span>{doc.fileSizeFormatted}</span>
                              <span>•</span>
                              <span>{formatDate(doc.createdAt)}</span>
                              {doc.uploaderName && <span>• {doc.uploaderName}</span>}
                            </div>
                            {doc.description && (
                              <div className="text-[11px] text-neutral-300 mt-1">{doc.description}</div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleOpenDocViewer(doc)}
                            className="px-2.5 py-1 rounded-lg bg-[#222] hover:bg-[#333] text-neutral-200 hover:text-[#C6A15B] flex items-center gap-1 transition-colors"
                            title={bi('معاينة المستند', 'Preview document')}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{bi('معاينة', 'Preview')}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => adminApi.downloadAssessmentDocument(doc.assessmentId, doc.id, doc.originalFilename)}
                            className="px-2.5 py-1 rounded-lg bg-[#1B281B] hover:bg-[#253925] text-emerald-400 border border-emerald-600/30 flex items-center gap-1 transition-colors"
                            title={bi('تنزيل الملف', 'Download file')}
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{bi('تنزيل', 'Download')}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteAssessmentDoc(doc.id)}
                            className="p-1 rounded-lg bg-red-950/30 hover:bg-red-900/40 text-red-400 border border-red-800/30 transition-colors"
                            title={bi('حذف المستند', 'Delete document')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Assessment Reports & AI Analysis Section */}
              <div className="space-y-4 pt-4 border-t border-[#242424]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BrainCircuit className="w-4 h-4 text-[#C6A15B]" />
                    <h3 className="text-sm font-bold text-white">
                      {bi('التقارير التشخيصية والتحليل الاستراتيجي الذكي', 'Diagnostic Reports & AI Strategic Analysis')}
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono text-[#C6A15B] bg-[#C6A15B]/10 px-2 py-0.5 rounded border border-[#C6A15B]/20">
                    {formatNumber(assessmentReports.length)} {bi('تقارير', 'reports')}
                  </span>
                </div>

                {isLoadingReports ? (
                  <div className="p-4 text-center text-neutral-400 font-mono">
                    {bi('جاري تحميل التقارير...', 'Loading reports...')}
                  </div>
                ) : assessmentReports.length === 0 ? (
                  <div className="p-6 text-center bg-[#141414] border border-[#222] rounded-2xl space-y-2">
                    <p className="text-neutral-400 text-xs">
                      {bi('لم يتم إصدار أو رفع تقرير تشخيصي لهذا الفحص بعد.', 'No diagnostic report issued or uploaded for this assessment yet.')}
                    </p>
                    <button
                      onClick={() => setIsUploadModalOpen(true)}
                      className="px-4 py-1.5 rounded-xl bg-[#C6A15B] text-black font-bold text-xs inline-flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{bi('رفع التقرير الآن', 'Upload Report Now')}</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {assessmentReports.map((rep) => (
                      <div
                        key={rep.id}
                        className="p-4 rounded-2xl bg-[#141414] border border-[#282828] flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-sm">{rep.title}</span>
                            <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-[#222] text-[#C6A15B] border border-[#333]">
                              v{rep.version || 1}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              rep.approvalStatus === 'approved'
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : rep.status === 'analyzed'
                                ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                                : rep.status === 'processing'
                                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                                : 'bg-[#C6A15B]/15 text-[#C6A15B] border border-[#C6A15B]/30'
                            }`}>
                              {rep.approvalStatus === 'approved'
                                ? bi('معتمد ومنشور للعميل', 'Approved & Published')
                                : rep.status === 'analyzed'
                                ? bi('مكتمل التحليل - بانتظار الاعتماد', 'Analyzed - Pending Approval')
                                : rep.status === 'processing'
                                ? bi('جاري التحليل الذكي', 'AI Analyzing')
                                : bi('مسودة بانتظار الاعتماد', 'Draft Pending Approval')}
                            </span>
                          </div>
                          <div className="text-[11px] text-neutral-400 font-mono flex items-center gap-3">
                            <span>{bi('كود:', 'ID:')} {rep.reportNumber}</span>
                            <span>•</span>
                            <span>{bi('النتيجة:', 'Score:')} {formatNumber(rep.scoreOverall || 0)} / 100</span>
                            <span>•</span>
                            <span>{formatDate(rep.createdAt)}</span>
                          </div>
                        </div>

                        <div className="flex items-center flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenAnalysisReview(rep)}
                            className="px-3 py-1.5 rounded-xl bg-[#1C1C1C] hover:bg-[#252525] border border-[#C6A15B]/40 text-[#C6A15B] font-bold flex items-center gap-1.5 transition-colors"
                          >
                            <BrainCircuit className="w-3.5 h-3.5" />
                            <span>{bi('مراجعة وتعديل التحليل الذكي', 'Review & Edit AI Analysis')}</span>
                          </button>

                          {rep.fileUrl && (
                            <button
                              type="button"
                              onClick={() => adminApi.downloadReport(rep.id, `${rep.reportNumber}_Diagnostic_Report.pdf`)}
                              className="px-3 py-1.5 rounded-xl bg-[#222] hover:bg-[#333] text-neutral-200 flex items-center gap-1.5 transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>PDF</span>
                            </button>
                          )}

                          {rep.approvalStatus !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => handleApproveReport(rep.id)}
                              disabled={isApprovingReport}
                              className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>{bi('اعتماد ونشر', 'Approve & Publish')}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload Diagnostic Report Modal */}
      {isUploadModalOpen && selectedAssessment && (
        <div dir={dir} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#181818] border border-[#2E2E2E] rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#262626] pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Upload className="w-4 h-4 text-[#C6A15B]" />
                <span>{bi('رفع واعتماد التقرير التشخيصي', 'Upload & Approve Diagnostic Report')}</span>
              </h3>
              <button onClick={() => setIsUploadModalOpen(false)} className="text-neutral-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadReport} className="space-y-4 text-xs">
              <div>
                <label className="text-neutral-400 block mb-1">{bi('عنوان التقرير', 'Report Title')}</label>
                <input
                  type="text"
                  required
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  placeholder={bi(
                    `تقرير الفحص التشخيصي الشامل - ${selectedAssessment.company?.companyName}`,
                    `Comprehensive Diagnostic Report - ${selectedAssessment.company?.companyName}`
                  )}
                  className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                />
              </div>

              <div>
                <label className="text-neutral-400 block mb-1">
                  {bi('النتيجة الإجمالية للفحص (% أو من 100)', 'Overall Audit Score (% or out of 100)')}
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  required
                  value={overallScore}
                  onChange={(e) => setOverallScore(parseFloat(e.target.value))}
                  className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                />
              </div>

              <div className="space-y-2">
                <label className="text-neutral-400 block">
                  {bi('أهم ثلاث نقاط تسرب للإيرادات (Revenue Leakage Points)', 'Top 3 Revenue Leakage Points')}
                </label>
                <input
                  type="text"
                  placeholder={bi('نقطة التسرب الأولى (مثال: عدم أتمتة دورة تجديد الاشتراكات السنوية)', 'Leakage point 1 (e.g., manual renewal cycle)')}
                  value={leakagePoint1}
                  onChange={(e) => setLeakagePoint1(e.target.value)}
                  className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                />
                <input
                  type="text"
                  placeholder={bi('نقطة التسرب الثانية (مثال: فجوة تسعيرية بنسبة 25% في شريحة المؤسسات)', 'Leakage point 2 (e.g., 25% enterprise pricing gap)')}
                  value={leakagePoint2}
                  onChange={(e) => setLeakagePoint2(e.target.value)}
                  className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                />
                <input
                  type="text"
                  placeholder={bi('نقطة التسرب الثالثة (مثال: غياب مسارات الترقية الذاتية Upselling داخل النظام)', 'Leakage point 3 (e.g., missing upselling workflows)')}
                  value={leakagePoint3}
                  onChange={(e) => setLeakagePoint3(e.target.value)}
                  className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                />
              </div>

              <div>
                <label className="text-neutral-400 block mb-1">
                  {bi('ملف التقرير الرسمي (PDF) - لمعالجة واستخراج التحليل الذكي', 'Official Report PDF - For AI Analysis Extraction')}
                </label>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(e) => setReportPdfFile(e.target.files?.[0] || null)}
                  className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-1.5 text-white focus:outline-none focus:border-[#C6A15B] file:me-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-xs file:bg-[#C6A15B] file:text-black file:font-semibold"
                />
                <span className="text-[11px] text-[#C6A15B] mt-1 block font-mono">
                  {bi(
                    'اختياري: سيتم استخراج نصوص ملف الـ PDF وتقسيمها وتوليد التحليل الذكي من 10 محاور تلقائياً.',
                    'Optional: PDF text will be extracted, indexed, and analyzed into 10 strategic dimensions automatically.'
                  )}
                </span>
              </div>

              <div>
                <label className="text-neutral-400 block mb-1">
                  {bi('الخلاصة التنفيذية والتوصيات الاستراتيجية', 'Executive Summary & Strategic Recommendations')}
                </label>
                <textarea
                  rows={3}
                  value={summaryFindings}
                  onChange={(e) => setSummaryFindings(e.target.value)}
                  placeholder={bi('ملخص تحليلي للمدير التنفيذي ومجلس الإدارة...', 'Analytical summary for CEO and board...')}
                  className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#262626]">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[#222] text-neutral-300 hover:bg-[#2A2A2A]"
                >
                  {bi('إلغاء', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-[#C6A15B] hover:bg-[#dfba73] text-black font-bold"
                >
                  {isSubmitting ? bi('جاري الرفع...', 'Uploading...') : bi('رفع التقرير واعتماده', 'Upload & Approve Report')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin PDF In-App Viewer Modal */}
      {viewerDoc && (
        <PdfViewerModal
          isOpen={isViewerOpen}
          onClose={() => setIsViewerOpen(false)}
          title={viewerDoc.title}
          fileName={viewerDoc.originalFilename}
          blobUrl={viewerBlobUrl}
          isLoading={isViewerLoading}
          onDownload={() => adminApi.downloadAssessmentDocument(viewerDoc.assessmentId, viewerDoc.id, viewerDoc.originalFilename)}
        />
      )}

      {/* AI Analysis Review & Approval Modal */}
      {isAnalysisReviewOpen && reviewReport && (
        <div dir={dir} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="bg-[#161616] border border-[#2E2E2E] rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-[#252525] bg-[#191919] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#C6A15B]/15 text-[#C6A15B] flex items-center justify-center shrink-0">
                  <BrainCircuit className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#C6A15B] font-mono tracking-wider">
                      CGI-OS™ REPORT AUDIT & AI ANALYSIS REVIEW
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#222] text-[#C6A15B] border border-[#333]">
                      v{reviewReport.version || 1}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      reviewReport.approvalStatus === 'approved'
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                        : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                    }`}>
                      {reviewReport.approvalStatus === 'approved'
                        ? bi('معتمد ومنشور', 'Approved & Published')
                        : bi('بانتظار الاعتماد الإداري', 'Pending Admin Approval')}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-white mt-0.5">
                    {reviewReport.title} • {reviewReport.reportNumber}
                  </h2>
                </div>
              </div>

              <button
                onClick={() => setIsAnalysisReviewOpen(false)}
                className="p-1 rounded-xl bg-[#222] text-neutral-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
              {isLoadingAnalysisReview ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <div className="w-10 h-10 border-2 border-[#C6A15B] border-t-transparent rounded-full animate-spin mb-4" />
                  <p className="text-xs font-mono text-[#C6A15B]">
                    {bi('جاري تحميل بنود التحليل الاستراتيجي للتقرير...', 'Loading strategic AI analysis...')}
                  </p>
                </div>
              ) : reviewAnalysis ? (
                <>
                  {/* Executive Summary (Editable) */}
                  <div className="p-4 rounded-2xl bg-[#141414] border border-[#252525] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#C6A15B] flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        <span>{bi('1. الخلاصة التنفيذية (Executive Summary)', '1. Executive Summary')}</span>
                      </span>
                      <span className="text-[10px] text-neutral-500 font-mono">{bi('قابلة للتعديل', 'Editable')}</span>
                    </div>
                    <textarea
                      rows={4}
                      value={reviewAnalysis.executiveSummary || ''}
                      onChange={(e) => setReviewAnalysis({ ...reviewAnalysis, executiveSummary: e.target.value })}
                      className="w-full bg-[#101010] border border-[#333] rounded-xl p-3 text-white focus:outline-none focus:border-[#C6A15B] leading-relaxed"
                    />
                  </div>

                  {/* Company Condition (Editable) */}
                  <div className="p-4 rounded-2xl bg-[#141414] border border-[#252525] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#C6A15B] flex items-center gap-2">
                        <ClipboardCheck className="w-4 h-4" />
                        <span>{bi('2. تشخيص الوضع الراهن للشركة (Company Condition)', '2. Current Company Condition')}</span>
                      </span>
                      <span className="text-[10px] text-neutral-500 font-mono">{bi('قابلة للتعديل', 'Editable')}</span>
                    </div>
                    <textarea
                      rows={3}
                      value={reviewAnalysis.companyCondition || ''}
                      onChange={(e) => setReviewAnalysis({ ...reviewAnalysis, companyCondition: e.target.value })}
                      className="w-full bg-[#101010] border border-[#333] rounded-xl p-3 text-white focus:outline-none focus:border-[#C6A15B] leading-relaxed"
                    />
                  </div>

                  {/* Core Problems */}
                  {reviewAnalysis.coreProblems && reviewAnalysis.coreProblems.length > 0 && (
                    <div className="p-4 rounded-2xl bg-[#181212] border border-rose-900/30 space-y-2">
                      <span className="font-bold text-rose-400 block">
                        {bi('3. المشكلات الجوهرية المرصودة (Core Problems)', '3. Core Problems Identified')}
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {reviewAnalysis.coreProblems.map((prob: string, idx: number) => (
                          <div key={idx} className="p-2 rounded-xl bg-[#121212] text-neutral-300 flex items-start gap-2 border border-rose-950/40">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 mt-1.5 shrink-0" />
                            <span>{prob}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* SWOT Grid */}
                  {reviewAnalysis.swotAnalysis && (
                    <div className="space-y-2">
                      <span className="text-neutral-400 font-bold block">
                        {bi('4. تحليل الموقف الرباعي (SWOT Analysis)', '4. SWOT Analysis')}
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3.5 rounded-2xl bg-[#0D1F15] border border-emerald-900/40 space-y-1.5">
                          <span className="text-emerald-400 font-bold text-[11px] block">
                            {bi('نقاط القوة (Strengths)', 'Strengths')}
                          </span>
                          <ul className="space-y-1">
                            {reviewAnalysis.swotAnalysis.strengths?.map((s: string, i: number) => (
                              <li key={i} className="text-neutral-300 flex items-center gap-1.5 text-[11px]">
                                <span className="w-1 h-1 rounded-full bg-emerald-400" />
                                <span>{s}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-[#221711] border border-amber-900/40 space-y-1.5">
                          <span className="text-amber-400 font-bold text-[11px] block">
                            {bi('نقاط الضعف (Weaknesses)', 'Weaknesses')}
                          </span>
                          <ul className="space-y-1">
                            {reviewAnalysis.swotAnalysis.weaknesses?.map((w: string, i: number) => (
                              <li key={i} className="text-neutral-300 flex items-center gap-1.5 text-[11px]">
                                <span className="w-1 h-1 rounded-full bg-amber-400" />
                                <span>{w}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-[#0F1D2B] border border-blue-900/40 space-y-1.5">
                          <span className="text-blue-400 font-bold text-[11px] block">
                            {bi('فرص النمو (Opportunities)', 'Opportunities')}
                          </span>
                          <ul className="space-y-1">
                            {reviewAnalysis.swotAnalysis.opportunities?.map((o: string, i: number) => (
                              <li key={i} className="text-neutral-300 flex items-center gap-1.5 text-[11px]">
                                <span className="w-1 h-1 rounded-full bg-blue-400" />
                                <span>{o}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-[#281313] border border-rose-900/40 space-y-1.5">
                          <span className="text-rose-400 font-bold text-[11px] block">
                            {bi('التهديدات المحتملة (Threats)', 'Threats')}
                          </span>
                          <ul className="space-y-1">
                            {reviewAnalysis.swotAnalysis.threats?.map((t: string, i: number) => (
                              <li key={i} className="text-neutral-300 flex items-center gap-1.5 text-[11px]">
                                <span className="w-1 h-1 rounded-full bg-rose-400" />
                                <span>{t}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Recommendations (Editable) */}
                  <div className="p-4 rounded-2xl bg-[#141414] border border-[#C6A15B]/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#C6A15B] flex items-center gap-2">
                        <Sparkles className="w-4 h-4" />
                        <span>{bi('8. التوصيات التنفيذية (Executive Recommendations)', '8. Executive Recommendations')}</span>
                      </span>
                      <span className="text-[10px] text-neutral-500 font-mono">
                        {bi('قابلة للتعديل (توصية في كل سطر)', 'Editable (one per line)')}
                      </span>
                    </div>
                    <textarea
                      rows={4}
                      value={Array.isArray(reviewAnalysis.recommendations) ? reviewAnalysis.recommendations.join('\n') : (reviewAnalysis.recommendations || '')}
                      onChange={(e) => setReviewAnalysis({ ...reviewAnalysis, recommendations: e.target.value.split('\n').filter(Boolean) })}
                      className="w-full bg-[#101010] border border-[#333] rounded-xl p-3 text-white focus:outline-none focus:border-[#C6A15B] leading-relaxed"
                    />
                  </div>

                  {/* Action Plan & Next Steps Preview */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-[#121212] border border-[#2B2B2B] space-y-2">
                      <span className="text-[#C6A15B] font-bold block">
                        {bi('9. خطة العمل الزمنية (Action Plan)', '9. Action Plan')}
                      </span>
                      <ul className="space-y-1.5">
                        {reviewAnalysis.actionPlan?.map((ap: string, idx: number) => (
                          <li key={idx} className="text-neutral-300 flex items-start gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#C6A15B] mt-1.5 shrink-0" />
                            <span>{ap}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#121212] border border-[#2B2B2B] space-y-2">
                      <span className="text-[#C6A15B] font-bold block">
                        {bi('10. الخطوات العملية القادمة (Next Steps)', '10. Next Steps')}
                      </span>
                      <ul className="space-y-1.5">
                        {reviewAnalysis.nextSteps?.map((ns: string, idx: number) => (
                          <li key={idx} className="text-neutral-300 flex items-start gap-1.5">
                            <span className="text-[#C6A15B] font-bold shrink-0">•</span>
                            <span>{ns}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-8 text-center text-neutral-400">
                  {bi('لم يتم استخراج محاور التحليل الذكي لهذا التقرير بعد.', 'AI analysis has not been extracted for this report yet.')}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-[#252525] bg-[#191919] flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleReanalyzeReport(reviewReport.id)}
                  disabled={isReanalyzing}
                  className="px-3.5 py-2 rounded-xl bg-[#222] hover:bg-[#2c2c2c] text-neutral-300 border border-[#333] text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                  title={bi('إعادة تشغيل استخراج النصوص وتحليل الـ 10 محاور عبر الذكاء الاصطناعي', 'Re-run text extraction and 10-point AI analysis')}
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-[#C6A15B] ${isReanalyzing ? 'animate-spin' : ''}`} />
                  <span>{isReanalyzing ? bi('جاري التحليل...', 'Analyzing...') : bi('إعادة التحليل الذكي', 'Re-run AI Analysis')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveAnalysis}
                  disabled={isSavingAnalysis || !reviewAnalysis}
                  className="px-4 py-2 rounded-xl bg-[#222] hover:bg-[#2c2c2c] text-[#C6A15B] border border-[#C6A15B]/40 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingAnalysis ? bi('جاري الحفظ...', 'Saving...') : bi('حفظ التعديلات', 'Save Changes')}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAnalysisReviewOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[#222] text-neutral-400 hover:text-white text-xs font-semibold"
                >
                  {bi('إغلاق', 'Close')}
                </button>

                {reviewReport.approvalStatus !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => handleApproveReport(reviewReport.id)}
                    disabled={isApprovingReport}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50 shadow-lg shadow-emerald-950/40"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>{isApprovingReport ? bi('جاري الاعتماد...', 'Approving...') : bi('اعتماد التقرير ونشره للعميل', 'Approve & Publish Report')}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
