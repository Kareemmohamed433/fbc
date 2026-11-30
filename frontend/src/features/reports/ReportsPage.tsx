import React, { useEffect, useState } from 'react';
import { 
  FileText, 
  Download, 
  Eye, 
  CheckCircle2, 
  AlertCircle, 
  Calendar, 
  ShieldCheck, 
  TrendingUp, 
  X,
  ExternalLink,
  Sparkles,
  Bot,
  BrainCircuit,
  Target,
  ShieldAlert,
  Lightbulb,
  Check,
  ArrowRight
} from 'lucide-react';
import { reportApi } from '../../services/api';
import { Report } from '../../types';
import { AssessmentDocumentsSection } from '../../components/common/AssessmentDocumentsSection';

interface ReportsPageProps {
  onNavigate?: (page: string) => void;
}

export const ReportsPage: React.FC<ReportsPageProps> = ({ onNavigate }) => {
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  // AI Analysis Modal State
  const [selectedAnalysis, setSelectedAnalysis] = useState<any | null>(null);
  const [analysisReport, setAnalysisReport] = useState<Report | null>(null);
  const [isLoadingAnalysis, setIsLoadingAnalysis] = useState<boolean>(false);
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState<boolean>(false);

  const getReportFileUrl = (url?: string) => {
    if (!url) return '#';
    const token = localStorage.getItem('token');
    if (token && url.startsWith('/api/')) {
      const sep = url.includes('?') ? '&' : '?';
      return `${url}${sep}token=${encodeURIComponent(token)}`;
    }
    return url;
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      setIsLoading(true);
      const res = await reportApi.getReports();
      setReports(res.reports);
    } catch (err: any) {
      setError(err.message || 'فشل تحميل قائمة التقارير');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenAnalysis = async (report: Report) => {
    setAnalysisReport(report);
    setIsAnalysisModalOpen(true);
    setIsLoadingAnalysis(true);
    setSelectedAnalysis(null);
    try {
      const res = await reportApi.getReportAnalysis(report.id);
      setSelectedAnalysis(res.analysis);
    } catch (err: any) {
      console.error('Failed to load report analysis', err);
    } finally {
      setIsLoadingAnalysis(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-2 border-[#dfba73] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-mono text-[#dfba73]">جاري جلب التقارير التشخيصية الخاصة بشركتك...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header */}
      <div className="rounded-2xl p-6 sm:p-8 bg-[#191919] border border-[var(--border-subtle)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-mono text-[#dfba73] tracking-widest uppercase">
              مخرجات منظومة CGI-OS™ التشخيصية
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ivory-100 font-heading mt-1">
              التقارير التشخيصية التنفيذية
            </h1>
            <p className="text-xs sm:text-sm text-ivory-300 mt-2 max-w-2xl leading-relaxed">
              كافة التقارير التشخيصية الصادرة لشركتك معتمدة ومحمية بأعلى معايير الخصوصية. يمكنك الاطلاع عليها، تنزيلها بصيغة PDF، استعراض التحليل الذكي المفصل، أو استشارة مستشارك الخاص المدعوم بالذكاء الاصطناعي والمبني حصرياً على بيانات شركتك.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigate?.('private-ai')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#dfba73]/20 to-[#dfba73]/10 border border-[#dfba73]/50 text-xs font-bold text-[#dfba73] hover:brightness-125 transition-all shadow-sm"
            >
              <Bot className="w-4 h-4 text-[#dfba73]" />
              <span>مستشارك الذكي الخاص</span>
            </button>

            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#101010] border border-[var(--border-subtle)] text-xs font-mono text-[#dfba73]">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>{reports.length} تقارير معتمدة</span>
            </div>
          </div>
        </div>
      </div>

      {/* Reports List */}
      {reports.length === 0 ? (
        <div className="rounded-2xl p-12 bg-[#191919] border border-[var(--border-subtle)] text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#dfba73]/10 text-accent-gold flex items-center justify-center mx-auto">
            <FileText className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-ivory-100 font-heading">
            لا توجد تقارير مكتملة حتى الآن
          </h3>
          <p className="text-xs sm:text-sm text-ivory-300 max-w-md mx-auto leading-relaxed">
            يصدر التقرير التشخيصي التنفيذي تلقائياً خلال 24 ساعة من تسليم إجابات الفحص التجاري الخاص بشركتك.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {reports.map((report) => (
            <div 
              key={report.id}
              className="rounded-2xl p-6 bg-[#191919] border border-[var(--border-subtle)] hover:border-[#dfba73]/40 transition-all flex flex-col justify-between space-y-6"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#dfba73]/15 text-accent-gold flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-ivory-100 font-heading">
                        {report.title}
                      </h3>
                      <span className="text-[11px] font-mono text-ivory-400">
                        كود التقرير: {report.reportNumber}
                      </span>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
                    معتمد
                  </span>
                </div>

                {/* Report Score & Findings */}
                <div className="p-4 rounded-xl bg-[#101010] border border-[var(--border-subtle)] flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-ivory-400 block font-mono">مؤشر النمو التجاري (CGS)</span>
                    <span className="text-2xl font-extrabold text-gold-gradient font-mono">
                      {report.scoreOverall} / 100
                    </span>
                  </div>

                  <div className="text-end">
                    <span className="text-[11px] text-ivory-400 block font-mono">تاريخ الصدور</span>
                    <span className="text-xs font-semibold text-ivory-200">
                      {report.createdAt.slice(0, 10)}
                    </span>
                  </div>
                </div>

                {/* Leakage Points Preview */}
                {report.revenueLeakagePoints && report.revenueLeakagePoints.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-[#dfba73] block">أبرز مواضع تسرب الإيراد المرصودة:</span>
                    {report.revenueLeakagePoints.slice(0, 3).map((pt, i) => (
                      <div key={i} className="text-xs text-ivory-300 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#dfba73] shrink-0" />
                        <span className="truncate">{pt}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenAnalysis(report)}
                    className="flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-[#141414] border border-[#dfba73]/40 text-[#dfba73] hover:bg-[#dfba73]/10 transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>التحليل الذكي (10 محاور)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate?.('private-ai')}
                    className="flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-[#141414] border border-[var(--border-subtle)] hover:border-[#dfba73] text-ivory-200 hover:text-[#dfba73] transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Bot className="w-3.5 h-3.5 text-[#dfba73]" />
                    <span>استشارة المستشار الخاص</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedReport(report)}
                    className="flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-[#101010] border border-[var(--border-subtle)] hover:border-neutral-500 text-ivory-300 hover:text-white transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>معاينة الملخص</span>
                  </button>

                  <a
                    href={getReportFileUrl(report.fileUrl)}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary-gold flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تحميل PDF</span>
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Assessment Documents Section */}
      <div className="pt-6 border-t border-[var(--border-subtle)]">
        <AssessmentDocumentsSection />
      </div>

      {/* 10-Point AI Analysis Modal */}
      {isAnalysisModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-4xl rounded-3xl bg-[#161616] border border-[#dfba73]/40 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="p-6 border-b border-[#262626] flex items-center justify-between bg-[#191919]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#dfba73]/15 text-[#dfba73] flex items-center justify-center shrink-0">
                  <BrainCircuit className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-[#dfba73] uppercase tracking-wider">
                      CGI-OS™ INTELLIGENT REPORT ANALYSIS
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      معتمد ومكتمل
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white mt-0.5">
                    {analysisReport?.title}
                  </h3>
                </div>
              </div>

              <button
                onClick={() => setIsAnalysisModalOpen(false)}
                className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-[#222] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 text-xs flex-1">
              {isLoadingAnalysis ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <div className="w-10 h-10 border-2 border-[#dfba73] border-t-transparent rounded-full animate-spin mb-4" />
                  <p className="text-sm font-mono text-[#dfba73]">جاري تحميل التحليل الاستراتيجي للتقرير...</p>
                </div>
              ) : selectedAnalysis ? (
                <>
                  {/* Overview Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Executive Summary */}
                    <div className="p-4 rounded-2xl bg-[#121212] border border-[#2B2B2B] space-y-2">
                      <div className="flex items-center gap-2 text-[#dfba73] font-bold">
                        <FileText className="w-4 h-4" />
                        <span>1. الخلاصة التنفيذية (Executive Summary)</span>
                      </div>
                      <p className="text-neutral-300 leading-relaxed">
                        {selectedAnalysis.executiveSummary || 'لا توجد خلاصة متاحة'}
                      </p>
                    </div>

                    {/* Company Condition */}
                    <div className="p-4 rounded-2xl bg-[#121212] border border-[#2B2B2B] space-y-2">
                      <div className="flex items-center gap-2 text-[#dfba73] font-bold">
                        <TrendingUp className="w-4 h-4" />
                        <span>2. الوضع الراهن للشركة (Current Condition)</span>
                      </div>
                      <p className="text-neutral-300 leading-relaxed">
                        {selectedAnalysis.companyCondition || 'لا يوجد تشخيص متاح'}
                      </p>
                    </div>
                  </div>

                  {/* Core Problems Identified */}
                  {selectedAnalysis.coreProblems && selectedAnalysis.coreProblems.length > 0 && (
                    <div className="p-4 rounded-2xl bg-[#181212] border border-rose-900/30 space-y-2">
                      <div className="flex items-center gap-2 text-rose-400 font-bold">
                        <AlertCircle className="w-4 h-4" />
                        <span>3. المشكلات الجوهرية المرصودة (Core Problems)</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedAnalysis.coreProblems.map((prob: string, idx: number) => (
                          <div key={idx} className="p-2.5 rounded-xl bg-[#121212] text-neutral-300 flex items-start gap-2 border border-rose-950/40">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 mt-1.5 shrink-0" />
                            <span>{prob}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* SWOT Analysis Grid */}
                  {selectedAnalysis.swotAnalysis && (
                    <div className="space-y-2">
                      <span className="text-neutral-400 font-bold block">4. تحليل الموقف الرباعي (SWOT Analysis)</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3.5 rounded-2xl bg-[#0D1F15] border border-emerald-900/40 space-y-1.5">
                          <span className="text-emerald-400 font-bold text-[11px] block">نقاط القوة (Strengths)</span>
                          <ul className="space-y-1">
                            {selectedAnalysis.swotAnalysis.strengths?.map((s: string, i: number) => (
                              <li key={i} className="text-neutral-300 flex items-center gap-1.5 text-[11px]">
                                <span className="w-1 h-1 rounded-full bg-emerald-400" />
                                <span>{s}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-[#221711] border border-amber-900/40 space-y-1.5">
                          <span className="text-amber-400 font-bold text-[11px] block">نقاط الضعف (Weaknesses)</span>
                          <ul className="space-y-1">
                            {selectedAnalysis.swotAnalysis.weaknesses?.map((w: string, i: number) => (
                              <li key={i} className="text-neutral-300 flex items-center gap-1.5 text-[11px]">
                                <span className="w-1 h-1 rounded-full bg-amber-400" />
                                <span>{w}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-[#0F1D2B] border border-blue-900/40 space-y-1.5">
                          <span className="text-blue-400 font-bold text-[11px] block">فرص النمو (Opportunities)</span>
                          <ul className="space-y-1">
                            {selectedAnalysis.swotAnalysis.opportunities?.map((o: string, i: number) => (
                              <li key={i} className="text-neutral-300 flex items-center gap-1.5 text-[11px]">
                                <span className="w-1 h-1 rounded-full bg-blue-400" />
                                <span>{o}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-[#281313] border border-rose-900/40 space-y-1.5">
                          <span className="text-rose-400 font-bold text-[11px] block">التهديدات المحتملة (Threats)</span>
                          <ul className="space-y-1">
                            {selectedAnalysis.swotAnalysis.threats?.map((t: string, i: number) => (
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

                  {/* Indicators & Metrics */}
                  {selectedAnalysis.indicators && selectedAnalysis.indicators.length > 0 && (
                    <div className="p-4 rounded-2xl bg-[#121212] border border-[#2B2B2B] space-y-2">
                      <div className="flex items-center gap-2 text-[#dfba73] font-bold">
                        <Target className="w-4 h-4" />
                        <span>5. مؤشرات الأداء والقياس (Key Performance Indicators)</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {selectedAnalysis.indicators.map((ind: string, idx: number) => (
                          <div key={idx} className="p-2.5 rounded-xl bg-[#181818] text-neutral-300 border border-[#222]">
                            {ind}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Risks & Opportunities */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Risks */}
                    <div className="p-4 rounded-2xl bg-[#181212] border border-rose-950/40 space-y-2">
                      <div className="flex items-center gap-2 text-rose-400 font-bold">
                        <ShieldAlert className="w-4 h-4" />
                        <span>6. المخاطر الاستراتيجية والتشغيلية (Identified Risks)</span>
                      </div>
                      <ul className="space-y-1.5">
                        {selectedAnalysis.identifiedRisks?.map((r: string, idx: number) => (
                          <li key={idx} className="text-neutral-300 flex items-start gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-400 mt-1 shrink-0" />
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Opportunities */}
                    <div className="p-4 rounded-2xl bg-[#121B14] border border-emerald-950/40 space-y-2">
                      <div className="flex items-center gap-2 text-emerald-400 font-bold">
                        <Lightbulb className="w-4 h-4" />
                        <span>7. فرص التوسع ومضاعفة العائد (Growth Opportunities)</span>
                      </div>
                      <ul className="space-y-1.5">
                        {selectedAnalysis.growthOpportunities?.map((g: string, idx: number) => (
                          <li key={idx} className="text-neutral-300 flex items-start gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1 shrink-0" />
                            <span>{g}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Recommendations */}
                  {selectedAnalysis.recommendations && selectedAnalysis.recommendations.length > 0 && (
                    <div className="p-4 rounded-2xl bg-[#141414] border border-[#dfba73]/30 space-y-2">
                      <div className="flex items-center gap-2 text-[#dfba73] font-bold">
                        <Sparkles className="w-4 h-4" />
                        <span>8. التوصيات التنفيذية المباشرة (Executive Recommendations)</span>
                      </div>
                      <div className="space-y-2">
                        {selectedAnalysis.recommendations.map((rec: string, idx: number) => (
                          <div key={idx} className="p-2.5 rounded-xl bg-[#101010] text-neutral-300 border border-[#2B2B2B] flex items-start gap-2">
                            <Check className="w-4 h-4 text-[#dfba73] shrink-0 mt-0.5" />
                            <span>{rec}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Plan & Next Steps */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Action Plan */}
                    <div className="p-4 rounded-2xl bg-[#121212] border border-[#2B2B2B] space-y-2">
                      <span className="text-[#dfba73] font-bold block">9. خطة العمل الزمنية (Action Plan)</span>
                      <ul className="space-y-1.5">
                        {selectedAnalysis.actionPlan?.map((ap: string, idx: number) => (
                          <li key={idx} className="text-neutral-300 flex items-start gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#dfba73] mt-1.5 shrink-0" />
                            <span>{ap}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Next Steps */}
                    <div className="p-4 rounded-2xl bg-[#121212] border border-[#2B2B2B] space-y-2">
                      <span className="text-[#dfba73] font-bold block">10. الخطوات العملية القادمة (Next Steps)</span>
                      <ul className="space-y-1.5">
                        {selectedAnalysis.nextSteps?.map((ns: string, idx: number) => (
                          <li key={idx} className="text-neutral-300 flex items-start gap-1.5">
                            <ArrowRight className="w-3.5 h-3.5 text-[#dfba73] mt-0.5 shrink-0" />
                            <span>{ns}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-8 text-center text-neutral-400">
                  لم يتم استخراج محاور التحليل الذكي لهذا التقرير بعد.
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-[#262626] bg-[#191919] flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setIsAnalysisModalOpen(false);
                  onNavigate?.('private-ai');
                }}
                className="btn-primary-gold px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm"
              >
                <Bot className="w-4 h-4" />
                <span>محادثة استشارية فورية مع مستشارك الخاص</span>
              </button>

              <button
                type="button"
                onClick={() => setIsAnalysisModalOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-[#222] text-neutral-300 hover:text-white text-xs font-semibold"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Preview Modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070709]/85 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-3xl rounded-2xl bg-[#191919] border border-[#dfba73]/40 shadow-dark-card overflow-hidden p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-[var(--border-subtle)] pb-4">
              <div>
                <span className="text-xs font-mono text-[#dfba73] uppercase">
                  {selectedReport.reportNumber}
                </span>
                <h3 className="text-xl font-extrabold text-ivory-100 font-heading mt-1">
                  {selectedReport.title}
                </h3>
              </div>

              <button
                onClick={() => setSelectedReport(null)}
                className="p-2 rounded-xl text-ivory-400 hover:text-ivory-100 hover:bg-[#101010]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Score & Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#101010] border border-[var(--border-subtle)]">
                <span className="text-xs text-ivory-400 block font-mono">مؤشر النمو التجاري النهائي</span>
                <div className="text-3xl font-extrabold text-gold-gradient font-mono mt-1">
                  {selectedReport.scoreOverall} / 100
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#101010] border border-[var(--border-subtle)]">
                <span className="text-xs text-ivory-400 block font-mono">حالة الاعتماد</span>
                <div className="text-base font-bold text-emerald-400 mt-1 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>تقرير تشخيصي نهائي معتمد</span>
                </div>
              </div>
            </div>

            {/* Summary Findings */}
            {selectedReport.summaryFindings && (
              <div className="space-y-2">
                <h4 className="text-sm font-bold text-ivory-100 font-heading">
                  الخلاصة التنفيذية والتشخيص التجاري:
                </h4>
                <div className="p-4 rounded-xl bg-[#101010] border border-[var(--border-subtle)] text-xs text-ivory-200 leading-relaxed whitespace-pre-line">
                  {selectedReport.summaryFindings}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="px-5 py-2.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-ivory-300 hover:text-ivory-100"
              >
                إغلاق
              </button>

              <a
                href={getReportFileUrl(selectedReport.fileUrl)}
                download
                className="btn-primary-gold px-6 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>تحميل المستند الرسمي (PDF)</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
