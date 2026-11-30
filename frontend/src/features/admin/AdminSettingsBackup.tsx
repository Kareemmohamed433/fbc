import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  Database, 
  Save, 
  Download, 
  ShieldCheck, 
  Clock, 
  RefreshCw,
  HardDrive,
  FileCheck2,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  RotateCcw,
  Archive,
  Layers,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { adminApi } from '../../services/api';

export const AdminSettingsBackup: React.FC = () => {
  const [settings, setSettings] = useState<any>({
    slaReportHours: 24,
    supportWhatsappNumber: '+201015494200',
    supportWhatsappLink: 'https://wa.me/201015494200',
    supportEmail: 'executive@fairbest.com',
    systemTimezone: 'Africa/Cairo',
    autoArchiveDays: 90,
    maintenanceMode: false
  });
  const [backups, setBackups] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isBackingUp, setIsBackingUp] = useState<boolean>(false);
  const [backupActionLoading, setBackupActionLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Restore Modal State
  const [restoreModal, setRestoreModal] = useState<{
    isOpen: boolean;
    backup: any | null;
    testIsolated: boolean;
    confirmText: string;
  }>({
    isOpen: false,
    backup: null,
    testIsolated: true,
    confirmText: ''
  });

  // Delete Modal State
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    backup: any | null;
  }>({
    isOpen: false,
    backup: null
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [sRes, bRes] = await Promise.all([
        adminApi.getSettings(),
        adminApi.getBackups()
      ]);
      setSettings(sRes.settings || {});
      setBackups(bRes.backups || []);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل تحميل إعدادات النظام والنسخ الاحتياطية' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      await adminApi.updateSettings(settings);
      setMessage({ type: 'success', text: 'تم تحديث إعدادات النظام بنجاح' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل حفظ الإعدادات' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateBackup = async (type: 'full' | 'database_only' = 'full') => {
    try {
      setIsBackingUp(true);
      const res = await adminApi.createBackup({ type });
      setMessage({ 
        type: 'success', 
        text: `تم إنشاء النسخة الاحتياطية (${type === 'full' ? 'الشاملة للبيانات والملفات والكود' : 'لقاعدة البيانات'}) بنجاح: ${res.backup?.filename}` 
      });
      const bRes = await adminApi.getBackups();
      setBackups(bRes.backups || []);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل إنشاء النسخة الاحتياطية' });
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleDownload = (filename: string) => {
    const token = localStorage.getItem('fbc_token');
    const downloadUrl = adminApi.downloadBackupUrl(filename);
    
    // Download using authenticated fetch to avoid exposure
    fetch(downloadUrl, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
    .then(response => {
      if (!response.ok) throw new Error('فشل تنزيل ملف النسخة الاحتياطية');
      return response.blob();
    })
    .then(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    })
    .catch(err => {
      setMessage({ type: 'error', text: err.message || 'فشل تنزيل النسخة الاحتياطية' });
    });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.backup) return;
    const filename = deleteModal.backup.filename;
    try {
      setBackupActionLoading(filename);
      await adminApi.deleteBackup(filename);
      setMessage({ type: 'success', text: `تم حذف النسخة الاحتياطية (${filename}) بنجاح` });
      setDeleteModal({ isOpen: false, backup: null });
      const bRes = await adminApi.getBackups();
      setBackups(bRes.backups || []);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل حذف النسخة الاحتياطية' });
    } finally {
      setBackupActionLoading(null);
    }
  };

  const handleRestoreSubmit = async () => {
    if (!restoreModal.backup) return;
    const filename = restoreModal.backup.filename;

    if (!restoreModal.testIsolated && restoreModal.confirmText.trim() !== 'RESTORE') {
      setMessage({ type: 'error', text: 'يرجى كتابة كلمة RESTORE للتأكيد النهائي على عملية الاستعادة الحية' });
      return;
    }

    try {
      setBackupActionLoading(filename);
      const res = await adminApi.restoreBackup(filename, {
        confirm: !restoreModal.testIsolated,
        testIsolated: restoreModal.testIsolated
      });

      if (restoreModal.testIsolated) {
        setMessage({
          type: 'success',
          text: `[فحص البيئة المعزولة ناجح]: تم التحقق من سلامة الأرشيف وقاعدة البيانات بنجاح تام دون المساس بالبيانات الحية (${res.message})`
        });
      } else {
        setMessage({
          type: 'success',
          text: `[اكتملت الاستعادة الحية]: تم استعادة النظام بنجاح وإنشاء نسخة أمان تلقائية (${res.safetyBackupCreated})`
        });
      }

      setRestoreModal({ isOpen: false, backup: null, testIsolated: true, confirmText: '' });
      const bRes = await adminApi.getBackups();
      setBackups(bRes.backups || []);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشلت عملية الاستعادة أو فحص السلامة' });
    } finally {
      setBackupActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#EDE8D0] font-heading flex items-center gap-2">
            <Settings className="w-7 h-7 text-[#C6A15B]" />
            <span>إعدادات النظام والنسخ الاحتياطي (System Settings & Backup)</span>
          </h1>
          <p className="text-xs text-[#9E9E9E] mt-1">
            إدارة معايير التشغيل وSLA، والنسخ الاحتياطي الشامل (قاعدة البيانات، التقارير، السجلات، الكود) والاستعادة المحمية
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={isLoading || isSaving || isBackingUp}
          className="p-2.5 rounded-xl bg-[#191919] border border-[#2A2A2A] text-[#EDE8D0] hover:border-[#C6A15B]/50 self-start"
          title="تحديث"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Operational Settings */}
        <div className="p-6 rounded-2xl bg-[#191919] border border-[#2A2A2A] space-y-5">
          <div className="flex items-center justify-between border-b border-[#2A2A2A] pb-4">
            <h3 className="text-sm font-bold text-[#EDE8D0] font-heading flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#C6A15B]" />
              <span>معايير التشغيل ومستوى الخدمة (SLA)</span>
            </h3>
            <button
              onClick={handleSaveSettings}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl bg-[#C6A15B] text-[#101010] font-bold text-xs flex items-center gap-1.5 hover:brightness-110"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'جاري الحفظ...' : 'حفظ الإعدادات'}</span>
            </button>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">
                مدة الالتزام بتسليم التقرير بعد الفحص (SLA بالساعات)
              </label>
              <input
                type="number"
                value={settings.slaReportHours}
                onChange={(e) => setSettings({ ...settings, slaReportHours: parseInt(e.target.value) || 24 })}
                className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0] font-mono"
              />
              <p className="text-[10px] text-[#9E9E9E] mt-1">القيمة القياسية المعتمدة: 24 ساعة</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">رقم هاتف WhatsApp للدعم الاستشاري</label>
              <input
                type="text"
                value={settings.supportWhatsappNumber}
                onChange={(e) => setSettings({ ...settings, supportWhatsappNumber: e.target.value })}
                className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0] font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">رابط المحادثة المباشرة (WhatsApp Link)</label>
              <input
                type="text"
                value={settings.supportWhatsappLink}
                onChange={(e) => setSettings({ ...settings, supportWhatsappLink: e.target.value })}
                className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0] font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">البريد الإلكتروني المعتمد للإشعارات</label>
              <input
                type="email"
                value={settings.supportEmail}
                onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0] font-mono"
              />
            </div>

            <div className="pt-2">
              <label className="flex items-center gap-2 p-3 rounded-xl bg-[#101010] border border-[#2A2A2A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.maintenanceMode}
                  onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })}
                  className="accent-[#C6A15B]"
                />
                <div>
                  <span className="text-xs text-[#EDE8D0] font-bold">وضع الصيانة العامة</span>
                  <p className="text-[10px] text-[#9E9E9E]">إظهار شاشة الصيانة المؤقتة للمستخدمين العاديين</p>
                </div>
              </label>
            </div>
          </form>
        </div>

        {/* Database & System Backup Management */}
        <div className="p-6 rounded-2xl bg-[#191919] border border-[#2A2A2A] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#2A2A2A] pb-4">
            <div>
              <h3 className="text-sm font-bold text-[#EDE8D0] font-heading flex items-center gap-2">
                <Database className="w-4 h-4 text-[#C6A15B]" />
                <span>إدارة النسخ الاحتياطي الشامل (Full Backup System)</span>
              </h3>
              <p className="text-[11px] text-[#9E9E9E] mt-0.5">أرشيف مضغوط ZIP يحوي قاعدة البيانات وملفات الفحص والمصدر</p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCreateBackup('full')}
                disabled={isBackingUp}
                className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-bold text-xs flex items-center gap-1.5 hover:bg-emerald-500/25 transition-all shadow-sm"
                title="نسخ شامل لقاعدة البيانات وكافة ملفات التقارير والكود المصدري"
              >
                <Archive className={`w-3.5 h-3.5 ${isBackingUp ? 'animate-spin' : ''}`} />
                <span>{isBackingUp ? 'جاري النسخ...' : 'نسخ شامل (ZIP)'}</span>
              </button>
            </div>
          </div>

          {/* Backup List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-[#EDE8D0] font-mono">النسخ الاحتياطية المتوفرة:</h4>
              <span className="text-[11px] text-[#9E9E9E] font-mono">{backups.length} أرشيف</span>
            </div>

            {backups.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#9E9E9E] bg-[#101010] rounded-xl border border-[#2A2A2A] space-y-2">
                <Database className="w-8 h-8 text-[#9E9E9E]/40 mx-auto" />
                <p>لا توجد نسخ احتياطية مسجلة بعد.</p>
                <p className="text-[10px]">انقر على "نسخ شامل (ZIP)" لإنشاء أول أرشيف متكامل للنظام.</p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pe-1">
                {backups.map((b, idx) => {
                  const isZip = b.filename.endsWith('.zip');
                  return (
                    <div 
                      key={idx}
                      className="p-4 rounded-xl bg-[#101010] border border-[#2A2A2A] hover:border-[#C6A15B]/30 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-start gap-3">
                        {isZip ? (
                          <div className="p-2 rounded-lg bg-[#C6A15B]/10 text-[#C6A15B] shrink-0 mt-0.5">
                            <Archive className="w-4 h-4" />
                          </div>
                        ) : (
                          <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 shrink-0 mt-0.5">
                            <Database className="w-4 h-4" />
                          </div>
                        )}
                        <div>
                          <div className="font-mono font-bold text-[#EDE8D0] break-all">{b.filename}</div>
                          <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#9E9E9E] mt-1 font-mono">
                            <span>الحجم: {b.sizeMb > 1 ? `${b.sizeMb} MB` : `${b.sizeKb} KB`}</span>
                            <span>•</span>
                            <span className="text-[#C6A15B]">{isZip ? 'أرشيف شامل (ZIP)' : 'قاعدة بيانات فقط'}</span>
                            {b.totalFiles && <span>• {b.totalFiles} ملف</span>}
                            <span>•</span>
                            <span>{new Date(b.createdAt).toLocaleDateString('ar-EG')}</span>
                          </div>
                        </div>
                      </div>

                      {/* Action buttons: Download, Restore, Delete */}
                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <button
                          onClick={() => handleDownload(b.filename)}
                          className="p-2 rounded-lg bg-[#191919] border border-[#2A2A2A] text-[#EDE8D0] hover:text-[#C6A15B] hover:border-[#C6A15B]/40 transition-colors"
                          title="تنزيل الأرشيف"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => setRestoreModal({ isOpen: true, backup: b, testIsolated: true, confirmText: '' })}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 font-bold text-[11px] hover:bg-amber-500/20 flex items-center gap-1 transition-colors"
                          title="استعادة أو فحص النسخة الاحتياطية"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>استعادة</span>
                        </button>

                        <button
                          onClick={() => setDeleteModal({ isOpen: true, backup: b })}
                          className="p-2 rounded-lg bg-[#191919] border border-[#2A2A2A] text-red-400 hover:bg-red-500/10 hover:border-red-500/30 transition-colors"
                          title="حذف الأرشيف"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Restore Workflow Modal */}
      {restoreModal.isOpen && restoreModal.backup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070709]/85 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-lg rounded-2xl bg-[#191919] border border-[#C6A15B]/40 p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-center gap-3 text-amber-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-bold text-[#EDE8D0] font-heading">
                إجراء استعادة النسخة الاحتياطية المحمي
              </h3>
            </div>

            <div className="p-3.5 rounded-xl bg-[#101010] border border-[#2A2A2A] text-xs font-mono text-[#EDE8D0] break-all">
              الملف المستهدف: <span className="text-[#C6A15B] font-bold">{restoreModal.backup.filename}</span>
            </div>

            {/* Mode selection: Test in isolated sandbox vs Real live restore */}
            <div className="space-y-3">
              <label 
                className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                  restoreModal.testIsolated 
                    ? 'bg-[#C6A15B]/10 border-[#C6A15B] text-[#EDE8D0]' 
                    : 'bg-[#101010] border-[#2A2A2A] text-[#9E9E9E]'
                }`}
                onClick={() => setRestoreModal({ ...restoreModal, testIsolated: true })}
              >
                <input 
                  type="radio" 
                  name="restoreMode" 
                  checked={restoreModal.testIsolated} 
                  onChange={() => {}} 
                  className="accent-[#C6A15B] mt-0.5" 
                />
                <div>
                  <div className="font-bold text-xs">فحص وسلامة في بيئة معزولة (Test in Isolated Environment)</div>
                  <div className="text-[11px] opacity-80 mt-0.5">
                    يقوم بفك الأرشيف والتحقق من سلامة قاعدة البيانات SQLite والبيانات الوصفية في مجلد مؤقت دون لمس أي بيانات حية.
                  </div>
                </div>
              </label>

              <label 
                className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                  !restoreModal.testIsolated 
                    ? 'bg-red-950/30 border-red-500/40 text-red-300' 
                    : 'bg-[#101010] border-[#2A2A2A] text-[#9E9E9E]'
                }`}
                onClick={() => setRestoreModal({ ...restoreModal, testIsolated: false })}
              >
                <input 
                  type="radio" 
                  name="restoreMode" 
                  checked={!restoreModal.testIsolated} 
                  onChange={() => {}} 
                  className="accent-red-500 mt-0.5" 
                />
                <div>
                  <div className="font-bold text-xs text-red-400">استعادة حية كاملة للنظام (Live Production Restore)</div>
                  <div className="text-[11px] opacity-80 mt-0.5 text-ivory-300">
                    يقوم بإنشاء نسخة أمان فورية من قاعدة البيانات الحالية أولاً، ثم يستبدل قاعدة البيانات والملفات بالأرشيف المسترجع.
                  </div>
                </div>
              </label>
            </div>

            {!restoreModal.testIsolated && (
              <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 space-y-2 text-xs text-red-200">
                <p className="font-bold text-red-400">تأكيد أمان إلزامي:</p>
                <p>اكتب كلمة <strong>RESTORE</strong> باللغة الإنجليزية في المربع أدناه للمتابعة:</p>
                <input
                  type="text"
                  value={restoreModal.confirmText}
                  onChange={(e) => setRestoreModal({ ...restoreModal, confirmText: e.target.value })}
                  placeholder="RESTORE"
                  className="w-full bg-[#101010] border border-red-500/50 rounded-lg px-3 py-1.5 font-mono text-xs text-red-200 focus:outline-none"
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#2A2A2A]">
              <button
                type="button"
                onClick={() => setRestoreModal({ isOpen: false, backup: null, testIsolated: true, confirmText: '' })}
                className="px-4 py-2 rounded-xl border border-[#2A2A2A] text-xs text-[#9E9E9E] hover:text-[#EDE8D0]"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={backupActionLoading !== null}
                onClick={handleRestoreSubmit}
                className={`px-5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${
                  restoreModal.testIsolated 
                    ? 'bg-[#C6A15B] text-[#101010] hover:brightness-110' 
                    : 'bg-red-500 text-white hover:bg-red-600'
                }`}
              >
                <RotateCcw className={`w-3.5 h-3.5 ${backupActionLoading ? 'animate-spin' : ''}`} />
                <span>
                  {backupActionLoading 
                    ? 'جاري التنفيذ...' 
                    : (restoreModal.testIsolated ? 'بدء الفحص المعزول' : 'تأكيد الاستعادة الحية')}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.isOpen && deleteModal.backup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070709]/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md rounded-2xl bg-[#191919] border border-red-500/30 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-red-400">
              <Trash2 className="w-6 h-6 shrink-0" />
              <h3 className="text-base font-bold text-[#EDE8D0] font-heading">
                تأكيد حذف النسخة الاحتياطية
              </h3>
            </div>

            <p className="text-xs text-[#9E9E9E] leading-relaxed">
              هل أنت متأكد من حذف ملف النسخة الاحتياطية التالي نهائياً من الخادم؟
            </p>
            <div className="p-3 rounded-xl bg-[#101010] border border-[#2A2A2A] font-mono text-xs text-[#EDE8D0] break-all">
              {deleteModal.backup.filename}
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#2A2A2A]">
              <button
                type="button"
                onClick={() => setDeleteModal({ isOpen: false, backup: null })}
                className="px-4 py-2 rounded-xl border border-[#2A2A2A] text-xs text-[#9E9E9E] hover:text-[#EDE8D0]"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={backupActionLoading !== null}
                onClick={handleDeleteConfirm}
                className="px-4 py-2 rounded-xl bg-red-500 text-white font-bold text-xs hover:bg-red-600 transition-all"
              >
                {backupActionLoading ? 'جاري الحذف...' : 'تأكيد الحذف'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
