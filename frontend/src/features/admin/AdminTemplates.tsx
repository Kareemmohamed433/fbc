import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Save,
  RefreshCw,
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';

export const AdminTemplates: React.FC = () => {
  const { bi } = useLanguage();
  const [templates, setTemplates] = useState<Record<string, any>>({});
  const [selectedKey, setSelectedKey] = useState<string>('welcome_client');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Active template state
  const [activeForm, setActiveForm] = useState({
    subject: '',
    bodyAr: '',
    channel: 'both'
  });

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      setIsLoading(true);
      const res = await adminApi.getTemplates();
      const tmps = res.templates || {};
      setTemplates(tmps);
      if (tmps[selectedKey]) {
        setActiveForm({
          subject: tmps[selectedKey].subject || '',
          bodyAr: tmps[selectedKey].bodyAr || '',
          channel: tmps[selectedKey].channel || 'both'
        });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || bi('فشل تحميل قوالب الرسائل', 'Failed to load message templates') });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectTemplate = (key: string) => {
    setSelectedKey(key);
    if (templates[key]) {
      setActiveForm({
        subject: templates[key].subject || '',
        bodyAr: templates[key].bodyAr || '',
        channel: templates[key].channel || 'both'
      });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      await adminApi.updateTemplate(selectedKey, activeForm);
      setMessage({ type: 'success', text: bi('تم حفظ قالب الرسالة بنجاح', 'Message template saved successfully') });
      setTemplates({
        ...templates,
        [selectedKey]: {
          ...templates[selectedKey],
          ...activeForm
        }
      });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || bi('فشل حفظ القالب', 'Failed to save template') });
    } finally {
      setIsSaving(false);
    }
  };

  const handleInsertVariable = (varName: string) => {
    const placeholder = `{{${varName}}}`;
    setActiveForm({
      ...activeForm,
      bodyAr: activeForm.bodyAr + ' ' + placeholder
    });
  };

  const currentTemplateMeta = templates[selectedKey] || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#EDE8D0] font-heading flex items-center gap-2">
            <MessageSquare className="w-7 h-7 text-[#C6A15B]" />
            <span>{bi('قوالب الرسائل والإشعارات (Notification & Message Templates)', 'Notification & Message Templates')}</span>
          </h1>
          <p className="text-xs text-[#9E9E9E] mt-1">
            {bi(
              'صياغة رسائل WhatsApp والبريد الإلكتروني التلقائية للعملاء مع دعم المتغيرات الديناميكية',
              'Author automated WhatsApp and email messages for clients with dynamic variables'
            )}
          </p>
        </div>

        <button
          onClick={loadTemplates}
          disabled={isLoading || isSaving}
          className="p-2.5 rounded-xl bg-[#191919] border border-[#2A2A2A] text-[#EDE8D0] hover:border-[#C6A15B]/50 self-start"
          title={bi('تحديث', 'Refresh')}
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {message && (
        <div className={`p-4 rounded-xl border text-xs flex items-center justify-between ${message.type === 'success'
          ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300'
          : 'bg-red-950/30 border-red-500/30 text-red-300'
          }`}>
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} className="text-xs opacity-70 hover:opacity-100">✕</button>
        </div>
      )}

      {/* Editor Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Templates Selector Column */}
        <div className="rounded-2xl bg-[#191919] border border-[#2A2A2A] p-4 space-y-2">
          <h3 className="text-xs font-bold text-[#9E9E9E] px-2 mb-2 font-mono">
            {bi('قوائم القوالب المعتمدة:', 'Approved Templates:')}
          </h3>
          {Object.entries(templates).map(([key, t]: [string, any]) => {
            const isSelected = selectedKey === key;
            return (
              <button
                key={key}
                onClick={() => handleSelectTemplate(key)}
                className={`w-full p-3.5 rounded-xl text-start transition-all border ${isSelected
                  ? 'bg-[#C6A15B]/15 border-[#C6A15B] text-[#EDE8D0] shadow-sm'
                  : 'bg-[#101010] border-[#2A2A2A] text-[#9E9E9E] hover:text-[#EDE8D0]'
                  }`}
              >
                <div className="text-xs font-bold">{t.title || key}</div>
                <div className="text-[11px] text-[#9E9E9E] truncate mt-1">
                  {t.subject || bi('بدون عنوان', 'No Subject')}
                </div>
              </button>
            );
          })}
        </div>

        {/* Editor & Preview Column */}
        <div className="lg:col-span-2 rounded-2xl bg-[#191919] border border-[#2A2A2A] p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#2A2A2A] pb-4">
            <div>
              <h3 className="text-base font-bold text-[#EDE8D0] font-heading">
                {currentTemplateMeta.title || selectedKey}
              </h3>
              <p className="text-xs text-[#9E9E9E] font-mono">
                {bi('المفتاح:', 'Key:')} {selectedKey}
              </p>
            </div>

            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-5 py-2 rounded-xl bg-[#C6A15B] text-[#101010] font-bold text-xs flex items-center gap-1.5 hover:brightness-110 shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? bi('جاري الحفظ...', 'Saving...') : bi('حفظ القالب', 'Save Template')}</span>
            </button>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">
                {bi('قناة الإرسال', 'Delivery Channel')}
              </label>
              <select
                value={activeForm.channel}
                onChange={(e) => setActiveForm({ ...activeForm, channel: e.target.value })}
                className="bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
              >
                <option value="both">{bi('كلاهما (WhatsApp + Email)', 'Both (WhatsApp + Email)')}</option>
                <option value="whatsapp">{bi('رسالة WhatsApp فقط', 'WhatsApp Only')}</option>
                <option value="email">{bi('بريد إلكتروني فقط', 'Email Only')}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">
                {bi('عنوان البريد الإلكتروني (Subject)', 'Email Subject')}
              </label>
              <input
                type="text"
                value={activeForm.subject}
                onChange={(e) => setActiveForm({ ...activeForm, subject: e.target.value })}
                className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">
                {bi('نص الرسالة', 'Message Body')}
              </label>
              <textarea
                rows={6}
                value={activeForm.bodyAr}
                onChange={(e) => setActiveForm({ ...activeForm, bodyAr: e.target.value })}
                className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2.5 text-xs text-[#EDE8D0] leading-relaxed"
              />
            </div>

            {/* Variable Pills */}
            {Array.isArray(currentTemplateMeta.variables) && currentTemplateMeta.variables.length > 0 && (
              <div className="space-y-2 pt-1">
                <span className="text-[11px] text-[#9E9E9E] font-bold">
                  {bi('المتغيرات المتاحة (انقر لإدراجها بالرسالة):', 'Available Variables (click to insert):')}
                </span>
                <div className="flex flex-wrap gap-2">
                  {currentTemplateMeta.variables.map((v: string) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => handleInsertVariable(v)}
                      className="px-2.5 py-1 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#C6A15B] hover:border-[#C6A15B] text-[11px] font-mono flex items-center gap-1 transition-all"
                    >
                      <span>&#123;&#123;{v}&#125;&#125;</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
