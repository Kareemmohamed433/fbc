import React, { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Save,
  Send,
  ChevronRight,
  ChevronLeft,
  HelpCircle,
  Lock,
  FileCheck2,
} from 'lucide-react';
import { assessmentApi } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  AssessmentSection,
  AssessmentAnswer,
  BusinessSector,
} from '../../types';

interface AssessmentPageProps {
  onNavigateToTracking?: () => void;
}

export const AssessmentPage: React.FC<AssessmentPageProps> = ({ onNavigateToTracking }) => {
  const { lang, isRtl, dir, bi, formatNumber } = useLanguage();
  const [sector, setSector] = useState<BusinessSector | null>(null);
  const [sections, setSections] = useState<AssessmentSection[]>([]);
  const [activeSectionIdx, setActiveSectionIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, AssessmentAnswer>>({});

  // Metadata fields
  const [periodFrom, setPeriodFrom] = useState<string>('');
  const [periodTo, setPeriodTo] = useState<string>('');
  const [businessModelNotes, setBusinessModelNotes] = useState<string>('');
  const [metricsTargetActual, setMetricsTargetActual] = useState<string>('');

  const [, setAssessmentStatus] = useState<string>('draft');
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showReviewModal, setShowReviewModal] = useState<boolean>(false);
  const [unansweredList, setUnansweredList] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Auto-save debounce timer
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadAssessmentData();
  }, []);

  const loadAssessmentData = async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);

      // 1. Fetch questions for client's subscribed sector
      const qRes = await assessmentApi.getQuestions();
      setSector(qRes.sector);
      setSections(qRes.sections);

      // 2. Fetch existing client assessment and saved answers
      const aRes = await assessmentApi.getMyAssessment();
      const currentAss = aRes.assessment;
      setAssessmentStatus(currentAss.status);

      if (['submitted', 'under_review', 'analyzing', 'report_prep', 'completed'].includes(currentAss.status)) {
        setIsLocked(true);
      }

      setPeriodFrom(currentAss.periodFrom || '');
      setPeriodTo(currentAss.periodTo || '');
      setBusinessModelNotes(currentAss.businessModelNotes || '');
      setMetricsTargetActual(currentAss.metricsTargetActual || '');

      if (currentAss.answers) {
        setAnswers(currentAss.answers);
      }
    } catch (err: any) {
      setErrorMessage(err.message || bi('حدث خطأ في تحميل أسئلة الفحص', 'Failed to load assessment questions'));
    } finally {
      setIsLoading(false);
    }
  };

  // Trigger autosave on answer change
  const handleAnswerChange = (
    qId: string,
    field: 'answerValue' | 'responseState' | 'explanationBasis' | 'lastStatusOrReason',
    val: string
  ) => {
    if (isLocked) return;

    setAnswers(prev => {
      const existing = prev[qId] || {
        questionId: qId,
        answerValue: '',
        responseState: 'confirmed',
        answerStatus: 'CONFIRMED',
        explanationBasis: '',
        lastStatusOrReason: ''
      };

      const updated = {
        ...existing,
        [field]: val
      };

      // Sync answerStatus with responseState
      if (field === 'responseState') {
        updated.answerStatus = val.toUpperCase() as any;
        if (val === 'zero') {
          updated.answerValue = '0';
        }
      }

      // Auto-trigger background save after 1.5 seconds of inactivity
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = setTimeout(() => {
        saveDraftToServer({ ...prev, [qId]: updated });
      }, 1500);

      return {
        ...prev,
        [qId]: updated
      };
    });
  };

  const saveDraftToServer = async (answersToSave = answers, showToast = false) => {
    if (isLocked) return;
    try {
      setIsSaving(true);
      await assessmentApi.saveDraft({
        periodFrom,
        periodTo,
        businessModelNotes,
        metricsTargetActual,
        answers: answersToSave
      });
      if (showToast) {
        setSaveSuccessMsg(bi('تم حفظ المسودة بنجاح', 'Draft saved successfully'));
        setTimeout(() => setSaveSuccessMsg(null), 3000);
      }
    } catch (err: any) {
      console.error('Failed to save draft:', err);
    } finally {
      setIsSaving(false);
    }
  };

  // Calculate completion statistics
  const allQuestions = sections.flatMap(s => s.questions || []);
  const totalQuestionsCount = allQuestions.length;

  const answeredQuestionsCount = allQuestions.filter(q => {
    const ans = answers[q.id];
    if (!ans) return false;
    if (['unavailable', 'not_applicable', 'zero'].includes(ans.responseState)) return true;
    return ans.answerValue !== undefined && ans.answerValue.trim() !== '';
  }).length;

  const progressPercentage = totalQuestionsCount > 0
    ? Math.round((answeredQuestionsCount / totalQuestionsCount) * 100)
    : 0;

  // Validation before submission
  const handleOpenReview = () => {
    const missing: string[] = [];
    for (const q of allQuestions) {
      if (q.isRequired) {
        const ans = answers[q.id];
        const isAnswered = ans && (
          ['unavailable', 'not_applicable', 'zero'].includes(ans.responseState) ||
          (ans.answerValue && ans.answerValue.trim() !== '')
        );
        if (!isAnswered) {
          const qText = lang === 'en' ? (q.questionTextEn || q.questionTextAr) : q.questionTextAr;
          missing.push(`${bi('سؤال', 'Question')} ${q.questionNumber}: ${qText}`);
        }
      }
    }
    setUnansweredList(missing);
    setShowReviewModal(true);
  };

  const handleFinalSubmit = async () => {
    try {
      setIsSubmitting(true);
      setErrorMessage(null);
      await assessmentApi.submitAssessment({
        periodFrom,
        periodTo,
        businessModelNotes,
        metricsTargetActual,
        answers
      });
      setIsLocked(true);
      setAssessmentStatus('submitted');
      setShowReviewModal(false);
      if (onNavigateToTracking) {
        onNavigateToTracking();
      }
    } catch (err: any) {
      setErrorMessage(err.message || bi('فشل تسليم الفحص، تأكد من استكمال كافة الإجابات الإجبارية', 'Submission failed. Ensure all required questions are completed.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[450px]">
        <div className="w-10 h-10 border-2 border-[#dfba73] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-mono text-[#dfba73]">
          {bi('جاري تحميل نموذج الفحص المعتمد لقطاعك...', 'Loading certified diagnostic assessment for your sector...')}
        </p>
      </div>
    );
  }

  if (errorMessage && !sector) {
    return (
      <div className="p-8 rounded-2xl bg-[#191919] border border-red-500/30 text-center max-w-lg mx-auto">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-ivory-100 mb-2">{bi('تنبيه هام', 'Important Notice')}</h3>
        <p className="text-sm text-red-300 leading-relaxed mb-6">{errorMessage}</p>
      </div>
    );
  }

  const currentSection = sections[activeSectionIdx];
  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* 1. Header Banner & Sector Workflow */}
      <div className="rounded-2xl p-6 sm:p-8 bg-[#191919] border border-[var(--border-subtle)] relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-[#dfba73]/10 text-accent-gold border border-[#dfba73]/30">
                {lang === 'en' ? (sector?.nameEn || sector?.nameAr) : sector?.nameAr}
              </span>
              <span className="text-xs text-ivory-400 font-mono">
                {bi('نموذج CGI-OS™ V2 التشغيلي', 'CGI-OS™ V2 Operational Model')}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-ivory-100 font-heading">
              {bi('فحص تسرب الإيرادات | أسئلة من واقع التشغيل', 'Revenue Leakage Audit | Operational Assessment')}
            </h1>
          </div>

          {/* Locked Badge or Save Status */}
          <div className="flex items-center gap-3">
            {isLocked ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold">
                <Lock className="w-3.5 h-3.5" />
                <span>{bi('تم التسليم (القراءة فقط)', 'Submitted (Read Only)')}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => saveDraftToServer(answers, true)}
                  disabled={isSaving}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#101010] border border-[var(--border-subtle)] hover:border-[#dfba73] text-ivory-200 hover:text-[#dfba73] transition-colors flex items-center gap-2"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSaving ? bi('جاري الحفظ...', 'Saving...') : bi('حفظ المسودة', 'Save Draft')}</span>
                </button>

                {saveSuccessMsg && (
                  <span className="text-xs font-mono text-emerald-400 animate-fadeIn">
                    {saveSuccessMsg}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Workflow Track */}
        {sector?.workflowStages && (
          <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] text-xs text-ivory-300 flex items-center gap-2">
            <span className="font-bold text-[#dfba73]">{bi('مسار العمل المعتمد:', 'Certified Workflow:')}</span>
            <span>{sector.workflowStages}</span>
          </div>
        )}

        {/* Instructions banner */}
        <div className="mt-4 p-3.5 rounded-xl bg-[#101010]/80 border border-[var(--border-subtle)] text-xs text-ivory-300 leading-relaxed">
          <strong className="text-[#dfba73]">{bi('إرشادات الإجابة:', 'Instructions:')}</strong>{' '}
          {bi(
            'اختر آخر 90 يوماً مكتملة. اكتب العدد والقيمة إن توفرت، أو اختر "تقدير" مع توضيح أساسه، أو "غير متاح"، أو "لا ينطبق".',
            'Select the last 90 completed days. Enter exact counts and values if available, or choose "Estimated" with basis, "Unavailable", or "Not Applicable".'
          )}{' '}
          <strong className="text-ivory-100">
            {bi('الصفر يعني عدم وجود حالات وليس عدم معرفة العدد.', 'Zero means 0 occurrences, not unknown count.')}
          </strong>{' '}
          {bi('لا ترسل بيانات شخصية.', 'Do not submit personal customer data.')}
        </div>
      </div>

      {/* 2. Progress Bar & Section Tabs */}
      <div className="rounded-2xl p-4 sm:p-6 bg-[#191919] border border-[var(--border-subtle)]">
        <div className="flex items-center justify-between text-xs font-mono mb-2">
          <span className="text-ivory-400">{bi('إجمالي التقدم في الإجابات:', 'Overall Progress:')}</span>
          <span className="font-bold text-[#dfba73]">
            {formatNumber(answeredQuestionsCount)} {bi('من', 'of')} {formatNumber(totalQuestionsCount)} {bi('سؤال', 'questions')} ({formatNumber(progressPercentage)}%)
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-[#101010] overflow-hidden mb-6">
          <div
            className="h-full bg-gold-metallic rounded-full transition-all duration-500"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>

        {/* Section Navigation Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {sections.map((sec, idx) => {
            const isCurrent = idx === activeSectionIdx;
            const secQuestions = sec.questions || [];
            const secAnswered = secQuestions.filter(q => {
              const a = answers[q.id];
              return a && (['unavailable', 'not_applicable', 'zero'].includes(a.responseState) || (a.answerValue && a.answerValue.trim() !== ''));
            }).length;
            const isSecDone = secQuestions.length > 0 && secAnswered === secQuestions.length;

            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveSectionIdx(idx)}
                className={`p-3 rounded-xl text-start transition-all border ${
                  isCurrent
                    ? 'bg-[#dfba73]/15 border-[#dfba73] text-ivory-100 shadow-sm'
                    : 'bg-[#101010] border-[var(--border-subtle)] text-ivory-400 hover:text-ivory-200'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                  <span>{bi(`قسم ${sec.sectionNumber}`, `Section ${sec.sectionNumber}`)}</span>
                  {isSecDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                </div>
                <div className="text-xs font-bold truncate">
                  {lang === 'en' ? (sec.titleEn || sec.titleAr) : sec.titleAr}
                </div>
                <div className="text-[10px] text-ivory-400 mt-1">
                  {formatNumber(secAnswered)} / {formatNumber(secQuestions.length)} {bi('مكتمل', 'done')}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Section Questions Container */}
      {currentSection && (
        <div className="rounded-2xl p-6 sm:p-8 bg-[#191919] border border-[var(--border-subtle)] space-y-8">
          <div className="border-b border-[var(--border-subtle)] pb-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-mono text-[#dfba73] uppercase tracking-wider">
                {bi(`القسم ${currentSection.sectionNumber} من 06`, `Section ${currentSection.sectionNumber} of 06`)}
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-ivory-100 font-heading mt-1">
                {lang === 'en' ? (currentSection.titleEn || currentSection.titleAr) : currentSection.titleAr}
              </h2>
            </div>
            <span className="text-xs text-ivory-400 font-mono">
              {formatNumber(currentSection.questions?.length || 0)} {bi('أسئلة تشغيلية', 'operational questions')}
            </span>
          </div>

          {/* Initial Period & Business Model Settings on Section 1 */}
          {activeSectionIdx === 0 && (
            <div className="p-4 rounded-xl bg-[#101010] border border-[var(--border-subtle)] space-y-4 mb-8">
              <h4 className="text-xs font-bold text-[#dfba73] uppercase font-mono">
                {bi('إعدادات قياس الفترة ونموذج العمل (للنشاط بالكامل)', 'Measurement Period & Business Model (Company-Wide)')}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-ivory-300 mb-1">
                    {bi('الفترة الزمنية المقاسة (من - إلى):', 'Measured Period (From - To):')}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder={bi('من (مثال: 01-01-2026)', 'From (e.g., 2026-01-01)')}
                      value={periodFrom}
                      disabled={isLocked}
                      onChange={(e) => setPeriodFrom(e.target.value)}
                      className="bg-[#191919] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-xs text-ivory-100 focus:border-[#dfba73] focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder={bi('إلى (مثال: 31-03-2026)', 'To (e.g., 2026-03-31)')}
                      value={periodTo}
                      disabled={isLocked}
                      onChange={(e) => setPeriodTo(e.target.value)}
                      className="bg-[#191919] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-xs text-ivory-100 focus:border-[#dfba73] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-ivory-300 mb-1">
                    {bi('نموذج العمل والقنوات الرئيسية:', 'Business Model & Primary Channels:')}
                  </label>
                  <input
                    type="text"
                    placeholder={bi('مثال: مبيعات مباشرة B2B، إعلانات رقمية، وسطاء...', 'e.g., Direct B2B sales, digital ads, brokers...')}
                    value={businessModelNotes}
                    disabled={isLocked}
                    onChange={(e) => setBusinessModelNotes(e.target.value)}
                    className="w-full bg-[#191919] border border-[var(--border-subtle)] rounded-lg px-3 py-2 text-xs text-ivory-100 focus:border-[#dfba73] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Questions List */}
          <div className="space-y-6">
            {currentSection.questions?.map((q) => {
              const currentAns = answers[q.id] || {
                questionId: q.id,
                answerValue: '',
                responseState: 'confirmed',
                explanationBasis: '',
                lastStatusOrReason: ''
              };
              const qText = lang === 'en' ? (q.questionTextEn || q.questionTextAr) : q.questionTextAr;
              const qHelp = lang === 'en' ? ((q as any).helpTextEn || q.helpText) : q.helpText;

              return (
                <div
                  key={q.id}
                  className="p-5 sm:p-6 rounded-xl bg-[#101010] border border-[var(--border-subtle)] hover:border-[#dfba73]/30 transition-all space-y-4"
                >
                  {/* Question Header */}
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <span className="w-7 h-7 rounded-lg bg-[#dfba73]/15 text-[#dfba73] flex items-center justify-center font-mono font-bold text-xs shrink-0 mt-0.5">
                        {q.questionNumber}
                      </span>
                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-ivory-100 leading-relaxed">
                          {qText}
                          {q.isRequired && <span className="text-amber-400 ms-1">*</span>}
                        </h3>
                        {qHelp && (
                          <p className="text-xs text-ivory-400 mt-1 flex items-center gap-1.5">
                            <HelpCircle className="w-3.5 h-3.5 text-[#dfba73]" />
                            <span>{qHelp}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* 5-Answer Options System Status Selector */}
                    <div className="space-y-1.5 shrink-0">
                      <div className="text-[11px] font-semibold text-ivory-400">
                        {bi('حالة البيانات / طبيعة الإجابة:', 'Data Status / Response Type:')}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {([
                          { key: 'confirmed', label: bi('مؤكد', 'Confirmed'), desc: bi('بيانات موثقة', 'Verified') },
                          { key: 'estimated', label: bi('تقديري', 'Estimated'), desc: bi('رقم تقريبي', 'Approx.') },
                          { key: 'zero', label: bi('صفر (لا يوجد)', 'Zero (None)'), desc: bi('0 حالات', '0 cases') },
                          { key: 'unavailable', label: bi('غير متاح', 'Unavailable'), desc: bi('غير مسجل', 'Not tracked') },
                          { key: 'not_applicable', label: bi('لا ينطبق', 'N/A'), desc: bi('خارج النشاط', 'Out of scope') }
                        ] as const).map((opt) => {
                          const isActive = currentAns.responseState === opt.key;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              disabled={isLocked}
                              onClick={() => {
                                handleAnswerChange(q.id, 'responseState', opt.key);
                              }}
                              className={`p-2.5 rounded-xl text-center transition-all border flex flex-col items-center justify-center gap-0.5 ${
                                isActive
                                  ? 'bg-gradient-to-b from-[#dfba73]/20 to-[#dfba73]/10 border-[#dfba73] text-ivory-100 shadow-[0_0_12px_rgba(223,186,115,0.15)] ring-1 ring-[#dfba73]/50'
                                  : 'bg-[#191919] text-ivory-400 hover:text-ivory-200 border-[var(--border-subtle)] hover:border-ivory-400/30'
                              }`}
                            >
                              <div className="flex items-center gap-1.5">
                                <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-[#dfba73]' : 'bg-ivory-600'}`} />
                                <span className={`text-xs font-bold ${isActive ? 'text-[#dfba73]' : ''}`}>
                                  {opt.label}
                                </span>
                              </div>
                              <span className="text-[10px] text-ivory-400/70">{opt.desc}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Separate Numeric / Value Input Based on Status */}
                  {['confirmed', 'estimated'].includes(currentAns.responseState) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      <div>
                        <label className="block text-xs font-semibold text-ivory-200 mb-1.5">
                          {currentAns.responseState === 'confirmed'
                            ? bi('القيمة / العدد المؤكد:', 'Confirmed Value / Count:')
                            : bi('القيمة / العدد التقديري:', 'Estimated Value / Count:')}
                          {q.isRequired && (
                            <span className="text-amber-400 ms-1">{bi('* (مطلوب)', '* (Required)')}</span>
                          )}
                        </label>
                        <input
                          type={q.answerType === 'number' ? 'number' : 'text'}
                          disabled={isLocked}
                          value={currentAns.answerValue}
                          onChange={(e) => handleAnswerChange(q.id, 'answerValue', e.target.value)}
                          placeholder={
                            q.answerType === 'number'
                              ? bi('أدخل الرقم أو القيمة العددية...', 'Enter numeric value or count...')
                              : bi('اكتب الإجابة هنا...', 'Type your answer here...')
                          }
                          className="w-full bg-[#191919] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2.5 text-sm text-ivory-100 transition-colors shadow-inner"
                        />
                      </div>

                      {/* Explanation Basis for Estimated Status */}
                      {currentAns.responseState === 'estimated' && (
                        <div>
                          <label className="block text-xs font-semibold text-amber-300 mb-1.5">
                            {bi('توضيح أساس التقدير (لماذا هذا الرقم؟):', 'Estimation Basis (How was this estimated?):')}
                          </label>
                          <input
                            type="text"
                            disabled={isLocked}
                            value={currentAns.explanationBasis || ''}
                            onChange={(e) => handleAnswerChange(q.id, 'explanationBasis', e.target.value)}
                            placeholder={bi('مثال: متوسط الربع الأخير، أو عينة من الصفقات...', 'e.g., Last quarter average, or deal sample...')}
                            className="w-full bg-[#191919] border border-amber-500/40 focus:border-amber-400 focus:outline-none rounded-xl px-4 py-2.5 text-sm text-ivory-100"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {currentAns.responseState === 'zero' && (
                    <div className="p-3.5 rounded-xl bg-[#191919]/60 border border-[var(--border-subtle)] flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 text-ivory-300">
                        <CheckCircle2 className="w-4 h-4 text-[#dfba73]" />
                        <span>
                          {bi('تم تثبيت القيمة تلقائياً كـ', 'Value automatically set to')}{' '}
                          <strong>{bi('0 (صفر حالات / انعدام التسرب)', '0 (Zero occurrences / No leakage)')}</strong>
                        </span>
                      </div>
                      <span className="font-mono text-xs px-2.5 py-1 bg-[#101010] border border-[var(--border-subtle)] rounded-lg text-[#dfba73] font-bold">
                        {bi('القيمة: 0', 'Value: 0')}
                      </span>
                    </div>
                  )}

                  {['unavailable', 'not_applicable'].includes(currentAns.responseState) && (
                    <div className="p-3.5 rounded-xl bg-[#191919]/60 border border-[var(--border-subtle)] text-xs text-ivory-400 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-ivory-500" />
                      <span>
                        {bi('تم تسجيل الحالة كـ', 'Marked as')}{' '}
                        <strong className="text-ivory-200">
                          {currentAns.responseState === 'unavailable'
                            ? bi('غير متاح', 'Unavailable')
                            : bi('لا ينطبق', 'Not Applicable')}
                        </strong>{' '}
                        {bi('— لا يتطلب هذا السؤال إدخال قيمة رقمية.', '— no numeric entry required for this question.')}
                      </span>
                    </div>
                  )}

                  {/* Field 2: Last known status / Explanation / Report reference */}
                  <div className="pt-2">
                    <label className="block text-xs font-semibold text-ivory-400 mb-1.5">
                      {bi('آخر حالة أو سبب معروف / مرجع التقرير:', 'Last Known Status / Reason / Report Reference:')}
                    </label>
                    <input
                      type="text"
                      disabled={isLocked}
                      value={currentAns.lastStatusOrReason || ''}
                      onChange={(e) => handleAnswerChange(q.id, 'lastStatusOrReason', e.target.value)}
                      placeholder={bi('اذكر آخر واقعة، كود التقرير في الـ CRM، أو سبب التسرب...', 'Mention latest incident, CRM report ID, or root cause...')}
                      className="w-full bg-[#191919] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2.5 text-xs text-ivory-200 placeholder:text-ivory-400/50"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Section Navigation Actions */}
          <div className="flex items-center justify-between pt-6 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              disabled={activeSectionIdx === 0}
              onClick={() => setActiveSectionIdx(prev => Math.max(0, prev - 1))}
              className="px-5 py-2.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-ivory-300 hover:text-ivory-100 disabled:opacity-30 disabled:pointer-events-none flex items-center gap-2"
            >
              <PrevIcon className="w-4 h-4" />
              <span>{bi('القسم السابق', 'Previous Section')}</span>
            </button>

            <div className="flex items-center gap-3">
              {activeSectionIdx < sections.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setActiveSectionIdx(prev => Math.min(sections.length - 1, prev + 1))}
                  className="btn-primary-gold px-6 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm"
                >
                  <span>{bi('القسم التالي', 'Next Section')}</span>
                  <NextIcon className="w-4 h-4" />
                </button>
              ) : (
                !isLocked && (
                  <button
                    type="button"
                    onClick={handleOpenReview}
                    className="px-7 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-[#070709] text-xs font-extrabold flex items-center gap-2 shadow-md hover:brightness-110 transition-all"
                  >
                    <FileCheck2 className="w-4 h-4" />
                    <span>{bi('مراجعة وتسليم الفحص', 'Review & Submit Assessment')}</span>
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Review & Final Submit Modal */}
      {showReviewModal && (
        <div dir={dir} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070709]/85 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-xl rounded-2xl bg-[#191919] border border-[#dfba73]/40 shadow-dark-card overflow-hidden p-6 sm:p-8">
            <h3 className="text-xl font-extrabold text-ivory-100 font-heading mb-2 flex items-center gap-2">
              <FileCheck2 className="w-6 h-6 text-accent-gold" />
              <span>{bi('مراجعة الفحص قبل الاعتماد والتسليم النهائي', 'Review Before Final Submission')}</span>
            </h3>

            <p className="text-xs text-ivory-300 leading-relaxed mb-6">
              {bi(
                'بمجرد التسليم، سيتم قفل الإجابات ويبدأ فريق F.B.C الاستشاري في دراسة الأرقام وحساب مؤشر النمو التجاري وتسرب الإيراد خلال 24 ساعة.',
                'Once submitted, your answers will be locked and the F.B.C consulting team will analyze your metrics and deliver your report within 24 hours.'
              )}
            </p>

            {/* Check for missing mandatory questions */}
            {unansweredList.length > 0 ? (
              <div className="p-4 rounded-xl bg-red-950/30 border border-red-500/30 space-y-3 mb-6">
                <div className="flex items-center gap-2 text-red-400 font-bold text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>
                    {bi(
                      `تنبيه: يوجد ${unansweredList.length} سؤال إجباري لم تكتمل إجابته بعد:`,
                      `Warning: ${unansweredList.length} required question(s) are still incomplete:`
                    )}
                  </span>
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1 pe-2">
                  {unansweredList.map((item, i) => (
                    <div key={i} className="text-[11px] text-red-200/90 truncate">
                      • {item}
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-ivory-300">
                  {bi(
                    'يرجى استكمال هذه الأسئلة أو اختيار حالة الإجابة المناسبة ("غير متاح" أو "لا ينطبق" أو "صفر") لتتمكن من التسليم.',
                    'Please complete these questions or select an appropriate status ("Unavailable", "N/A", or "Zero") to submit.'
                  )}
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 space-y-2 mb-6">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>{bi('اكتملت كافة الأسئلة الإجبارية بنجاح!', 'All required questions completed!')}</span>
                </div>
                <p className="text-xs text-emerald-200/80">
                  {bi(
                    'تمت الإجابة عن كافة المؤشرات بنجاح. أنت جاهز للتسليم والبدء في مرحلة التدقيق الفني.',
                    'All diagnostic indicators have been completed. You are ready to submit and begin the technical audit.'
                  )}
                </p>
              </div>
            )}

            {errorMessage && (
              <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-red-300 mb-4">
                {errorMessage}
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="px-5 py-2.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-ivory-300 hover:text-ivory-100"
              >
                {bi('العودة للتعديل', 'Back to Edit')}
              </button>

              <button
                type="button"
                disabled={unansweredList.length > 0 || isSubmitting}
                onClick={handleFinalSubmit}
                className="btn-primary-gold px-6 py-2.5 rounded-xl text-xs font-bold disabled:opacity-40 disabled:pointer-events-none flex items-center gap-2 shadow-sm"
              >
                <Send className="w-4 h-4 text-[#070709]" />
                <span>
                  {isSubmitting
                    ? bi('جاري الاعتماد والتسليم...', 'Submitting...')
                    : bi('تأكيد التسليم وبدء الـ SLA', 'Confirm Submission & Start SLA')}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
