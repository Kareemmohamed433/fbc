import React, { useState, useEffect } from 'react';
import { 
  LayoutTemplate, 
  Save, 
  Plus, 
  Trash2, 
  HelpCircle, 
  Sparkles, 
  RefreshCw,
  Phone,
  Mail,
  MapPin
} from 'lucide-react';
import { adminApi } from '../../services/api';

export const AdminCms: React.FC = () => {
  const [cms, setCms] = useState<any>({
    brandName: 'F.B.C CONSULTING',
    sloganAr: 'نبني مستقبلاً أفضل',
    sloganEn: 'BUILD BETTER TOMORROW',
    keywordsAr: 'رؤية | استثمار | نمو',
    keywordsEn: 'INSIGHT | INVESTMENT | GROWTH',
    heroTitleAr: '',
    heroSubtitleAr: '',
    heroCtaAr: '',
    consultingNoticeAr: '',
    supportPhone: '',
    supportEmail: '',
    supportAddressAr: '',
    faqs: []
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadCms();
  }, []);

  const loadCms = async () => {
    try {
      setIsLoading(true);
      const res = await adminApi.getCms();
      setCms(res.cms || {});
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل تحميل محتوى الموقع' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      await adminApi.updateCms(cms);
      setMessage({ type: 'success', text: 'تم حفظ وتحديث محتوى الموقع بنجاح' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل حفظ محتوى الموقع' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddFaq = () => {
    const newFaq = {
      id: Date.now().toString(),
      questionAr: '',
      answerAr: ''
    };
    setCms({
      ...cms,
      faqs: [...(cms.faqs || []), newFaq]
    });
  };

  const handleUpdateFaq = (index: number, field: 'questionAr' | 'answerAr', value: string) => {
    const updated = [...(cms.faqs || [])];
    updated[index] = { ...updated[index], [field]: value };
    setCms({ ...cms, faqs: updated });
  };

  const handleRemoveFaq = (index: number) => {
    const updated = (cms.faqs || []).filter((_: any, i: number) => i !== index);
    setCms({ ...cms, faqs: updated });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#EDE8D0] font-heading flex items-center gap-2">
            <LayoutTemplate className="w-7 h-7 text-[#C6A15B]" />
            <span>إدارة محتوى الموقع والواجهة (Website CMS)</span>
          </h1>
          <p className="text-xs text-[#9E9E9E] mt-1">
            تخصيص نصوص الهوية المؤسسية، واجهة البداية (Hero)، وقسم الأسئلة الشائعة (FAQ)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadCms}
            disabled={isLoading || isSaving}
            className="p-2.5 rounded-xl bg-[#191919] border border-[#2A2A2A] text-[#EDE8D0] hover:border-[#C6A15B]/50"
            title="تحديث"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl bg-[#C6A15B] text-[#101010] font-extrabold text-xs flex items-center gap-2 shadow-sm hover:brightness-110 transition-all"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'جاري الحفظ...' : 'حفظ التعديلات'}</span>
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

      {/* Main CMS Form */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-[#9E9E9E]">جاري تحميل محتوى الموقع...</div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          {/* Identity & Slogans */}
          <div className="p-6 rounded-2xl bg-[#191919] border border-[#2A2A2A] space-y-4">
            <h3 className="text-sm font-bold text-[#EDE8D0] font-heading flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#C6A15B]" />
              <span>الهوية المؤسسية والشعارات المعتمدة</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">اسم العلامة التجارية</label>
                <input
                  type="text"
                  value={cms.brandName || ''}
                  onChange={(e) => setCms({ ...cms, brandName: e.target.value })}
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">الشعار الرسمي (بالعربية)</label>
                <input
                  type="text"
                  value={cms.sloganAr || ''}
                  onChange={(e) => setCms({ ...cms, sloganAr: e.target.value })}
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">Official Slogan (English)</label>
                <input
                  type="text"
                  value={cms.sloganEn || ''}
                  onChange={(e) => setCms({ ...cms, sloganEn: e.target.value })}
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0] font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">الكلمات المفتاحية للهوية</label>
                <input
                  type="text"
                  value={cms.keywordsAr || ''}
                  onChange={(e) => setCms({ ...cms, keywordsAr: e.target.value })}
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                />
              </div>
            </div>
          </div>

          {/* Hero Section Texts */}
          <div className="p-6 rounded-2xl bg-[#191919] border border-[#2A2A2A] space-y-4">
            <h3 className="text-sm font-bold text-[#EDE8D0] font-heading">
              نصوص واجهة الموقع الرئيسية (Hero Section)
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">العنوان الرئيسي (Hero Title)</label>
                <input
                  type="text"
                  value={cms.heroTitleAr || ''}
                  onChange={(e) => setCms({ ...cms, heroTitleAr: e.target.value })}
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">النص التوضيحي (Hero Subtitle)</label>
                <textarea
                  rows={2}
                  value={cms.heroSubtitleAr || ''}
                  onChange={(e) => setCms({ ...cms, heroSubtitleAr: e.target.value })}
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">نص زر الدعوة للإجراء (CTA Button)</label>
                  <input
                    type="text"
                    value={cms.heroCtaAr || ''}
                    onChange={(e) => setCms({ ...cms, heroCtaAr: e.target.value })}
                    className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">ملاحظة التخصص الاستشاري</label>
                  <input
                    type="text"
                    value={cms.consultingNoticeAr || ''}
                    onChange={(e) => setCms({ ...cms, consultingNoticeAr: e.target.value })}
                    className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Contact Details */}
          <div className="p-6 rounded-2xl bg-[#191919] border border-[#2A2A2A] space-y-4">
            <h3 className="text-sm font-bold text-[#EDE8D0] font-heading">
              بيانات التواصل والمقر
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#C6A15B]" />
                  <span>هاتف / واتساب الدعم</span>
                </label>
                <input
                  type="text"
                  value={cms.supportPhone || ''}
                  onChange={(e) => setCms({ ...cms, supportPhone: e.target.value })}
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0] font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#C6A15B]" />
                  <span>البريد الإلكتروني الرسمي</span>
                </label>
                <input
                  type="email"
                  value={cms.supportEmail || ''}
                  onChange={(e) => setCms({ ...cms, supportEmail: e.target.value })}
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0] font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#C6A15B]" />
                  <span>الموقع الجغرافي / العناوين</span>
                </label>
                <input
                  type="text"
                  value={cms.supportAddressAr || ''}
                  onChange={(e) => setCms({ ...cms, supportAddressAr: e.target.value })}
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                />
              </div>
            </div>
          </div>

          {/* FAQs Editor */}
          <div className="p-6 rounded-2xl bg-[#191919] border border-[#2A2A2A] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#EDE8D0] font-heading flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[#C6A15B]" />
                <span>الأسئلة الشائعة (FAQ Items)</span>
              </h3>
              <button
                type="button"
                onClick={handleAddFaq}
                className="px-3 py-1.5 rounded-lg bg-[#C6A15B]/15 text-[#C6A15B] border border-[#C6A15B]/30 font-bold text-xs flex items-center gap-1 hover:bg-[#C6A15B]/25"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة سؤال شائع</span>
              </button>
            </div>

            <div className="space-y-4">
              {(cms.faqs || []).map((faq: any, idx: number) => (
                <div key={idx} className="p-4 rounded-xl bg-[#101010] border border-[#2A2A2A] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-[#C6A15B]">السؤال {idx + 1}:</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFaq(idx)}
                      className="p-1 rounded-lg text-red-400 hover:bg-red-500/10"
                      title="حذف السؤال"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={faq.questionAr || ''}
                    onChange={(e) => handleUpdateFaq(idx, 'questionAr', e.target.value)}
                    placeholder="نص السؤال..."
                    className="w-full bg-[#191919] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-lg px-3 py-1.5 text-xs text-[#EDE8D0]"
                  />
                  <textarea
                    rows={2}
                    value={faq.answerAr || ''}
                    onChange={(e) => handleUpdateFaq(idx, 'answerAr', e.target.value)}
                    placeholder="الإجابة والتوضيح..."
                    className="w-full bg-[#191919] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-lg px-3 py-1.5 text-xs text-[#EDE8D0]"
                  />
                </div>
              ))}
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
