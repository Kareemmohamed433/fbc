import React, { useState, useEffect } from 'react';
import { 
  ListFilter, 
  Plus, 
  Layers, 
  Edit3, 
  Trash2, 
  Copy, 
  CheckCircle2, 
  XCircle, 
  HelpCircle,
  Search,
  RefreshCw,
  FolderPlus
} from 'lucide-react';
import { adminApi } from '../../services/api';

export const AdminQuestions: React.FC = () => {
  const [sectors, setSectors] = useState<any[]>([]);
  const [selectedSectorId, setSelectedSectorId] = useState<string>('');
  const [sections, setSections] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Question Modal
  const [showQuestionModal, setShowQuestionModal] = useState<boolean>(false);
  const [editingQuestion, setEditingQuestion] = useState<any | null>(null);
  const [targetSectionId, setTargetSectionId] = useState<string>('');
  const [questionForm, setQuestionForm] = useState({
    questionNumber: '',
    questionTextAr: '',
    questionTextEn: '',
    answerType: 'number',
    isRequired: true,
    helpText: '',
    statusOptionsEnabled: true,
    displayOrder: 1
  });

  // Section Modal
  const [showSectionModal, setShowSectionModal] = useState<boolean>(false);
  const [editingSection, setEditingSection] = useState<any | null>(null);
  const [sectionForm, setSectionForm] = useState({
    sectionNumber: '',
    titleAr: '',
    titleEn: '',
    displayOrder: 1,
    isActive: true
  });

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    loadSectors();
  }, []);

  useEffect(() => {
    if (selectedSectorId) {
      loadSections(selectedSectorId);
    }
  }, [selectedSectorId]);

  const loadSectors = async () => {
    try {
      setIsLoading(true);
      const res = await adminApi.getSectors();
      const list = res.sectors || [];
      setSectors(list);
      if (list.length > 0 && !selectedSectorId) {
        setSelectedSectorId(list[0].id);
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل تحميل القطاعات' });
    } finally {
      setIsLoading(false);
    }
  };

  const loadSections = async (sectorId: string) => {
    try {
      setIsLoading(true);
      const res = await adminApi.getSections(sectorId);
      setSections(res.sections || []);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل تحميل أقسام وأسئلة القطاع' });
    } finally {
      setIsLoading(false);
    }
  };

  // Section Handlers
  const handleOpenCreateSection = () => {
    setEditingSection(null);
    setSectionForm({
      sectionNumber: `0${sections.length + 1}`,
      titleAr: '',
      titleEn: '',
      displayOrder: sections.length + 1,
      isActive: true
    });
    setShowSectionModal(true);
  };

  const handleOpenEditSection = (sec: any) => {
    setEditingSection(sec);
    setSectionForm({
      sectionNumber: sec.sectionNumber || '',
      titleAr: sec.titleAr || '',
      titleEn: sec.titleEn || '',
      displayOrder: sec.displayOrder || 1,
      isActive: sec.isActive !== false
    });
    setShowSectionModal(true);
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sectionForm.titleAr.trim()) {
      setMessage({ type: 'error', text: 'يرجى كتابة عنوان القسم بالعربية' });
      return;
    }

    try {
      setIsSubmitting(true);
      if (editingSection) {
        await adminApi.updateSection(editingSection.id, sectionForm);
        setMessage({ type: 'success', text: 'تم تحديث بيانات القسم بنجاح' });
      } else {
        await adminApi.createSection(selectedSectorId, sectionForm);
        setMessage({ type: 'success', text: 'تم إضافة القسم بنجاح' });
      }
      setShowSectionModal(false);
      loadSections(selectedSectorId);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل حفظ بيانات القسم' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Question Handlers
  const handleOpenCreateQuestion = (sectionId: string, currentQuestionsCount: number) => {
    setTargetSectionId(sectionId);
    setEditingQuestion(null);
    setQuestionForm({
      questionNumber: `0${currentQuestionsCount + 1}`,
      questionTextAr: '',
      questionTextEn: '',
      answerType: 'number',
      isRequired: true,
      helpText: '',
      statusOptionsEnabled: true,
      displayOrder: currentQuestionsCount + 1
    });
    setShowQuestionModal(true);
  };

  const handleOpenEditQuestion = (q: any) => {
    setEditingQuestion(q);
    setTargetSectionId(q.sectionId);
    setQuestionForm({
      questionNumber: q.questionNumber || '',
      questionTextAr: q.questionTextAr || '',
      questionTextEn: q.questionTextEn || '',
      answerType: q.answerType || 'number',
      isRequired: q.isRequired !== false,
      helpText: q.helpText || '',
      statusOptionsEnabled: q.statusOptionsEnabled !== false,
      displayOrder: q.displayOrder || 1
    });
    setShowQuestionModal(true);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionForm.questionTextAr.trim()) {
      setMessage({ type: 'error', text: 'يرجى كتابة نص السؤال بالعربية' });
      return;
    }

    try {
      setIsSubmitting(true);
      if (editingQuestion) {
        await adminApi.updateQuestion(editingQuestion.id, questionForm);
        setMessage({ type: 'success', text: 'تم تحديث السؤال بنجاح' });
      } else {
        await adminApi.createQuestion({
          ...questionForm,
          sectorId: selectedSectorId,
          sectionId: targetSectionId
        });
        setMessage({ type: 'success', text: 'تم إضافة السؤال بنجاح' });
      }
      setShowQuestionModal(false);
      loadSections(selectedSectorId);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل حفظ بيانات السؤال' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleQuestion = async (id: string) => {
    try {
      await adminApi.toggleQuestionStatus(id);
      loadSections(selectedSectorId);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل تغيير حالة السؤال' });
    }
  };

  const handleDuplicateQuestion = async (id: string) => {
    try {
      await adminApi.duplicateQuestion(id);
      setMessage({ type: 'success', text: 'تم نسخ السؤال بنجاح' });
      loadSections(selectedSectorId);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل نسخ السؤال' });
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!window.confirm('هل تريد حذف هذا السؤال؟')) return;
    try {
      await adminApi.deleteQuestion(id);
      setMessage({ type: 'success', text: 'تم حذف السؤال بنجاح' });
      loadSections(selectedSectorId);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل حذف السؤال' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#EDE8D0] font-heading flex items-center gap-2">
            <ListFilter className="w-7 h-7 text-[#C6A15B]" />
            <span>إدارة الأقسام والأسئلة التشخيصية</span>
          </h1>
          <p className="text-xs text-[#9E9E9E] mt-1">
            التحكم في محاور الفحص (6 أقسام × 5 أسئلة لكل قطاع) وتخصيص الصياغة والخيارات الخمسة
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => loadSections(selectedSectorId)}
            disabled={isLoading}
            className="p-2.5 rounded-xl bg-[#191919] border border-[#2A2A2A] text-[#EDE8D0] hover:border-[#C6A15B]/50"
            title="تحديث"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleOpenCreateSection}
            className="px-4 py-2.5 rounded-xl bg-[#191919] border border-[#C6A15B]/50 text-[#C6A15B] font-bold text-xs flex items-center gap-2 hover:bg-[#C6A15B]/10 transition-all"
          >
            <FolderPlus className="w-4 h-4" />
            <span>إضافة قسم جديد</span>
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

      {/* Sector Selector & Search */}
      <div className="p-4 rounded-2xl bg-[#191919] border border-[#2A2A2A] flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <span className="text-xs text-[#9E9E9E] shrink-0 font-bold">القطاع النشط:</span>
          <select
            value={selectedSectorId}
            onChange={(e) => setSelectedSectorId(e.target.value)}
            className="bg-[#101010] border border-[#2A2A2A] rounded-xl px-4 py-2 text-xs text-[#EDE8D0] focus:border-[#C6A15B] focus:outline-none"
          >
            {sectors.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nameAr} ({s.questionsCount || 30} سؤال)
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#9E9E9E] absolute end-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث داخل نصوص الأسئلة..."
            className="w-full bg-[#101010] border border-[#2A2A2A] rounded-xl pe-9 ps-4 py-2 text-xs text-[#EDE8D0] focus:border-[#C6A15B] focus:outline-none"
          />
        </div>
      </div>

      {/* Sections and Questions List */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-[#9E9E9E]">جاري تحميل الأقسام والأسئلة...</div>
      ) : sections.length === 0 ? (
        <div className="p-12 text-center text-xs text-[#9E9E9E]">لا توجد أقسام مسجلة لهذا القطاع</div>
      ) : (
        <div className="space-y-6">
          {sections.map((sec) => {
            const filteredQuestions = (sec.questions || []).filter((q: any) => {
              if (!search) return true;
              return (
                (q.questionTextAr && q.questionTextAr.includes(search)) ||
                (q.questionNumber && q.questionNumber.includes(search))
              );
            });

            return (
              <div 
                key={sec.id}
                className="rounded-2xl bg-[#191919] border border-[#2A2A2A] overflow-hidden shadow-sm"
              >
                {/* Section Header */}
                <div className="p-4 sm:p-5 bg-[#141414] border-b border-[#2A2A2A] flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-[#C6A15B]/15 text-[#C6A15B] font-mono font-bold flex items-center justify-center text-xs">
                      {sec.sectionNumber}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-[#EDE8D0] font-heading">
                        {sec.titleAr}
                      </h3>
                      <p className="text-[11px] text-[#9E9E9E]">{sec.questions?.length || 0} أسئلة</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleOpenCreateQuestion(sec.id, sec.questions?.length || 0)}
                      className="px-3 py-1.5 rounded-lg bg-[#C6A15B] text-[#101010] font-bold text-xs flex items-center gap-1.5 hover:brightness-110"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>إضافة سؤال</span>
                    </button>
                    <button
                      onClick={() => handleOpenEditSection(sec)}
                      className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#9E9E9E] hover:text-[#C6A15B]"
                      title="تعديل عنوان القسم"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Questions in Section */}
                <div className="divide-y divide-[#2A2A2A]/60">
                  {filteredQuestions.map((q: any) => (
                    <div 
                      key={q.id}
                      className={`p-4 sm:p-5 transition-colors flex items-start justify-between gap-4 ${
                        q.isActive ? 'hover:bg-[#1d1d1d]' : 'opacity-60 bg-[#141414]'
                      }`}
                    >
                      <div className="flex items-start gap-3 flex-1">
                        <span className="font-mono text-xs font-bold text-[#C6A15B] shrink-0 mt-0.5">
                          {q.questionNumber}.
                        </span>
                        <div className="space-y-1">
                          <p className="text-xs sm:text-sm font-medium text-[#EDE8D0] leading-relaxed">
                            {q.questionTextAr}
                            {q.isRequired && <span className="text-amber-400 ms-1">*</span>}
                          </p>
                          {q.helpText && (
                            <p className="text-[11px] text-[#9E9E9E] flex items-center gap-1">
                              <HelpCircle className="w-3 h-3 text-[#C6A15B]" />
                              <span>{q.helpText}</span>
                            </p>
                          )}
                          <div className="flex items-center gap-2 pt-1 text-[10px] text-[#9E9E9E]">
                            <span className="px-2 py-0.5 rounded bg-[#101010] border border-[#2A2A2A]">
                              النوع: {q.answerType}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[#101010] border border-[#2A2A2A]">
                              نظام الـ 5 حالات: {q.statusOptionsEnabled ? 'مفعل' : 'معطل'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleToggleQuestion(q.id)}
                          className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#9E9E9E] hover:text-[#EDE8D0]"
                          title={q.isActive ? 'تعطيل السؤال' : 'تفعيل السؤال'}
                        >
                          {q.isActive ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-neutral-500" />}
                        </button>
                        <button
                          onClick={() => handleDuplicateQuestion(q.id)}
                          className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#9E9E9E] hover:text-[#C6A15B]"
                          title="نسخ السؤال"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEditQuestion(q)}
                          className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#9E9E9E] hover:text-[#C6A15B]"
                          title="تعديل السؤال"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteQuestion(q.id)}
                          className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-red-400 hover:bg-red-500/10"
                          title="حذف السؤال"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Question Modal */}
      {showQuestionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070709]/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg rounded-2xl bg-[#191919] border border-[#C6A15B]/30 p-6 sm:p-8 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-[#EDE8D0] font-heading">
              {editingQuestion ? 'تعديل السؤال التشخيصي' : 'إضافة سؤال تشخيصي جديد'}
            </h3>

            <form onSubmit={handleSaveQuestion} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">رقم السؤال</label>
                  <input
                    type="text"
                    value={questionForm.questionNumber}
                    onChange={(e) => setQuestionForm({ ...questionForm, questionNumber: e.target.value })}
                    className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">نوع الإجابة</label>
                  <select
                    value={questionForm.answerType}
                    onChange={(e) => setQuestionForm({ ...questionForm, answerType: e.target.value })}
                    className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                  >
                    <option value="number">عدد / رقم (Numeric)</option>
                    <option value="currency">قيمة نقدية (Currency)</option>
                    <option value="percentage">نسبة مئوية (Percentage)</option>
                    <option value="short_text">نص قصير (Short Text)</option>
                    <option value="long_text">شرح تفصيلي (Long Text)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">نص السؤال بالعربية *</label>
                <textarea
                  rows={3}
                  required
                  value={questionForm.questionTextAr}
                  onChange={(e) => setQuestionForm({ ...questionForm, questionTextAr: e.target.value })}
                  placeholder="اكتب صياغة السؤال التشخيصي هنا..."
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">إرشادات مساعدة للعميل (Help Text)</label>
                <input
                  type="text"
                  value={questionForm.helpText}
                  onChange={(e) => setQuestionForm({ ...questionForm, helpText: e.target.value })}
                  placeholder="ملاحظة توضيحية تظهر أسفل السؤال..."
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <label className="flex items-center gap-2 p-3 rounded-xl bg-[#101010] border border-[#2A2A2A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={questionForm.isRequired}
                    onChange={(e) => setQuestionForm({ ...questionForm, isRequired: e.target.checked })}
                    className="accent-[#C6A15B]"
                  />
                  <span className="text-xs text-[#EDE8D0]">سؤال إجباري</span>
                </label>

                <label className="flex items-center gap-2 p-3 rounded-xl bg-[#101010] border border-[#2A2A2A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={questionForm.statusOptionsEnabled}
                    onChange={(e) => setQuestionForm({ ...questionForm, statusOptionsEnabled: e.target.checked })}
                    className="accent-[#C6A15B]"
                  />
                  <span className="text-xs text-[#EDE8D0]">تفعيل الـ 5 حالات</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#2A2A2A]">
                <button
                  type="button"
                  onClick={() => setShowQuestionModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#2A2A2A] text-xs text-[#9E9E9E] hover:text-[#EDE8D0]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-[#C6A15B] text-[#101010] font-bold text-xs hover:brightness-110"
                >
                  {isSubmitting ? 'جاري الحفظ...' : 'حفظ السؤال'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Section Modal */}
      {showSectionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070709]/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md rounded-2xl bg-[#191919] border border-[#C6A15B]/30 p-6 sm:p-8 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-[#EDE8D0] font-heading">
              {editingSection ? 'تعديل القسم' : 'إضافة قسم جديد'}
            </h3>

            <form onSubmit={handleSaveSection} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">رقم القسم</label>
                <input
                  type="text"
                  value={sectionForm.sectionNumber}
                  onChange={(e) => setSectionForm({ ...sectionForm, sectionNumber: e.target.value })}
                  placeholder="01"
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0] font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">عنوان القسم بالعربية *</label>
                <input
                  type="text"
                  required
                  value={sectionForm.titleAr}
                  onChange={(e) => setSectionForm({ ...sectionForm, titleAr: e.target.value })}
                  placeholder="مثال: مسار المبيعات وتكلفة الاستحواذ"
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#2A2A2A]">
                <button
                  type="button"
                  onClick={() => setShowSectionModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#2A2A2A] text-xs text-[#9E9E9E] hover:text-[#EDE8D0]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-[#C6A15B] text-[#101010] font-bold text-xs hover:brightness-110"
                >
                  {isSubmitting ? 'جاري الحفظ...' : 'حفظ القسم'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
