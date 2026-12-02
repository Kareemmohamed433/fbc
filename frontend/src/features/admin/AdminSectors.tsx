import React, { useState, useEffect } from 'react';
import {
  Layers,
  Plus,
  Search,
  Copy,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Edit3,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';

export const AdminSectors: React.FC = () => {
  const { lang, dir, bi, formatNumber } = useLanguage();
  const [sectors, setSectors] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal states
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingSector, setEditingSector] = useState<any | null>(null);
  const [formData, setFormData] = useState({
    nameAr: '',
    nameEn: '',
    slug: '',
    descriptionAr: '',
    workflowStages: '',
    displayOrder: 0,
    isActive: true,
    showInRegistration: true
  });
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    loadSectors();
  }, []);

  const loadSectors = async () => {
    try {
      setIsLoading(true);
      const res = await adminApi.getSectors();
      setSectors(res.sectors || []);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || bi('فشل تحميل القطاعات', 'Failed to load sectors') });
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingSector(null);
    setFormData({
      nameAr: '',
      nameEn: '',
      slug: '',
      descriptionAr: '',
      workflowStages: '',
      displayOrder: sectors.length + 1,
      isActive: true,
      showInRegistration: true
    });
    setShowModal(true);
  };

  const handleOpenEdit = (sector: any) => {
    setEditingSector(sector);
    setFormData({
      nameAr: sector.nameAr || '',
      nameEn: sector.nameEn || '',
      slug: sector.slug || '',
      descriptionAr: sector.descriptionAr || '',
      workflowStages: sector.workflowStages || '',
      displayOrder: sector.displayOrder || 0,
      isActive: sector.isActive !== false,
      showInRegistration: sector.showInRegistration !== false
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nameAr.trim()) {
      setMessage({ type: 'error', text: bi('يرجى إدخال اسم القطاع بالعربية', 'Please enter the Arabic sector name') });
      return;
    }

    try {
      setIsSubmitting(true);
      if (editingSector) {
        await adminApi.updateSector(editingSector.id, formData);
        setMessage({ type: 'success', text: bi('تم تحديث بيانات القطاع بنجاح', 'Sector updated successfully') });
      } else {
        await adminApi.createSector(formData);
        setMessage({ type: 'success', text: bi('تم إنشاء القطاع بنجاح', 'Sector created successfully') });
      }
      setShowModal(false);
      loadSectors();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || bi('حدث خطأ في حفظ بيانات القطاع', 'Error saving sector') });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (id: string) => {
    try {
      await adminApi.toggleSectorStatus(id);
      loadSectors();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || bi('فشل تغيير حالة القطاع', 'Failed to toggle sector status') });
    }
  };

  const handleToggleRegistration = async (id: string) => {
    try {
      await adminApi.toggleSectorRegistration(id);
      loadSectors();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || bi('فشل تغيير ظهور القطاع في التسجيل', 'Failed to toggle registration visibility') });
    }
  };

  const handleDuplicate = async (id: string) => {
    if (!window.confirm(bi('هل تريد نسخ هذا القطاع وكافة أقسامه وأسئلته؟', 'Duplicate this sector along with all its sections and questions?'))) return;
    try {
      await adminApi.duplicateSector(id);
      setMessage({ type: 'success', text: bi('تم نسخ القطاع بنجاح (المسودة غير مفعلة افتراضياً)', 'Sector duplicated successfully (draft is inactive by default)') });
      loadSectors();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || bi('فشل نسخ القطاع', 'Failed to duplicate sector') });
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(bi(`هل أنت متأكد من حذف قطاع "${name}" نهائياً؟`, `Are you sure you want to permanently delete sector "${name}"?`))) return;
    try {
      await adminApi.deleteSector(id);
      setMessage({ type: 'success', text: bi('تم حذف القطاع بنجاح', 'Sector deleted successfully') });
      loadSectors();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || bi('فشل حذف القطاع', 'Failed to delete sector') });
    }
  };

  const filteredSectors = sectors.filter(s => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      (s.nameAr && s.nameAr.toLowerCase().includes(term)) ||
      (s.nameEn && s.nameEn.toLowerCase().includes(term)) ||
      (s.slug && s.slug.toLowerCase().includes(term))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#EDE8D0] font-heading flex items-center gap-2">
            <Layers className="w-7 h-7 text-[#C6A15B]" />
            <span>{bi('إدارة المجالات والقطاعات الاقتصادية', 'Business Sectors Management')}</span>
          </h1>
          <p className="text-xs text-[#9E9E9E] mt-1">
            {bi(
              'إدارة القطاعات، وتخصيص ظهورها في استمارة التسجيل، والتحكم في الأسئلة المرتبطة بكل نشاط',
              'Manage business sectors, registration visibility, and sector-specific diagnostic questions'
            )}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadSectors}
            disabled={isLoading}
            className="p-2.5 rounded-xl bg-[#191919] border border-[#2A2A2A] text-[#EDE8D0] hover:border-[#C6A15B]/50"
            title={bi('تحديث', 'Refresh')}
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2.5 rounded-xl bg-[#C6A15B] text-[#101010] font-extrabold text-xs flex items-center gap-2 shadow-sm hover:brightness-110 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>{bi('إضافة قطاع جديد', 'Add New Sector')}</span>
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

      {/* Search */}
      <div className="p-4 rounded-2xl bg-[#191919] border border-[#2A2A2A] flex items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#9E9E9E] absolute end-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={bi('بحث باسم القطاع أو الرمز...', 'Search by sector name or slug...')}
            className="w-full bg-[#101010] border border-[#2A2A2A] rounded-xl pe-9 ps-4 py-2 text-xs text-[#EDE8D0] focus:border-[#C6A15B] focus:outline-none"
          />
        </div>
        <div className="text-xs text-[#9E9E9E] font-mono">
          {bi('إجمالي القطاعات:', 'Total Sectors:')} {formatNumber(sectors.length)}
        </div>
      </div>

      {/* Sectors Grid */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-[#9E9E9E]">
          {bi('جاري تحميل القطاعات...', 'Loading sectors...')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSectors.map((sector) => (
            <div
              key={sector.id}
              className={`p-5 rounded-2xl bg-[#191919] border transition-all space-y-4 ${
                sector.isActive
                  ? 'border-[#2A2A2A] hover:border-[#C6A15B]/40'
                  : 'border-red-900/30 opacity-70'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#EDE8D0] font-heading">
                    {lang === 'en' ? (sector.nameEn || sector.nameAr) : sector.nameAr}
                  </h3>
                  <p className="text-xs text-[#9E9E9E] font-mono">
                    {lang === 'en' ? sector.nameAr : (sector.nameEn || sector.slug)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    sector.isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                  }`}>
                    {sector.isActive ? bi('مفعل', 'Active') : bi('معطل', 'Inactive')}
                  </span>
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    sector.showInRegistration ? 'bg-[#C6A15B]/15 text-[#C6A15B]' : 'bg-neutral-800 text-neutral-400'
                  }`}>
                    {sector.showInRegistration ? bi('ظاهر بالتسجيل', 'In Signup') : bi('مخفي', 'Hidden')}
                  </span>
                </div>
              </div>

              {sector.descriptionAr && (
                <p className="text-xs text-[#9E9E9E] line-clamp-2 leading-relaxed">
                  {lang === 'en' ? (sector.descriptionEn || sector.descriptionAr) : sector.descriptionAr}
                </p>
              )}

              {/* Counts */}
              <div className="grid grid-cols-3 gap-2 py-2 border-y border-[#2A2A2A] text-center font-mono">
                <div>
                  <div className="text-[10px] text-[#9E9E9E]">{bi('الأقسام', 'Sections')}</div>
                  <div className="text-sm font-bold text-[#EDE8D0]">{formatNumber(sector.sectionsCount || 6)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#9E9E9E]">{bi('الأسئلة', 'Questions')}</div>
                  <div className="text-sm font-bold text-[#C6A15B]">{formatNumber(sector.questionsCount || 30)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#9E9E9E]">{bi('الشركات', 'Companies')}</div>
                  <div className="text-sm font-bold text-[#EDE8D0]">{formatNumber(sector.companiesCount || 0)}</div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-1 text-xs">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleToggleStatus(sector.id)}
                    className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#9E9E9E] hover:text-[#EDE8D0]"
                    title={sector.isActive ? bi('تعطيل القطاع', 'Disable sector') : bi('تفعيل القطاع', 'Enable sector')}
                  >
                    {sector.isActive ? <XCircle className="w-4 h-4 text-amber-400" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                  </button>

                  <button
                    onClick={() => handleToggleRegistration(sector.id)}
                    className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#9E9E9E] hover:text-[#EDE8D0]"
                    title={sector.showInRegistration ? bi('إخفاء من التسجيل', 'Hide from registration') : bi('إظهار في التسجيل', 'Show in registration')}
                  >
                    {sector.showInRegistration ? <EyeOff className="w-4 h-4 text-neutral-400" /> : <Eye className="w-4 h-4 text-[#C6A15B]" />}
                  </button>

                  <button
                    onClick={() => handleDuplicate(sector.id)}
                    className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#9E9E9E] hover:text-[#C6A15B]"
                    title={bi('نسخ القطاع وأسئلته', 'Duplicate sector & questions')}
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleOpenEdit(sector)}
                    className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#9E9E9E] hover:text-[#C6A15B]"
                    title={bi('تعديل القطاع', 'Edit sector')}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(sector.id, sector.nameAr)}
                    className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-red-400 hover:bg-red-500/10"
                    title={bi('حذف القطاع', 'Delete sector')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sector Create / Edit Modal */}
      {showModal && (
        <div dir={dir} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070709]/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg rounded-2xl bg-[#191919] border border-[#C6A15B]/30 p-6 sm:p-8 space-y-5 shadow-2xl">
            <h3 className="text-lg font-bold text-[#EDE8D0] font-heading">
              {editingSector
                ? bi('تعديل بيانات القطاع', 'Edit Sector Details')
                : bi('إضافة قطاع اقتصادي جديد', 'Add New Business Sector')}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">
                  {bi('اسم القطاع بالعربية *', 'Sector Name (Arabic) *')}
                </label>
                <input
                  type="text"
                  required
                  value={formData.nameAr}
                  onChange={(e) => setFormData({ ...formData, nameAr: e.target.value })}
                  placeholder={bi('مثال: قطاع الخدمات اللوجستية والشحن', 'e.g., Logistics & Shipping')}
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">
                  {bi('اسم القطاع بالإنجليزية', 'Sector Name (English)')}
                </label>
                <input
                  type="text"
                  value={formData.nameEn}
                  onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                  placeholder="e.g. Logistics & Supply Chain"
                  dir="ltr"
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                />
              </div>

              {!editingSector && (
                <div>
                  <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">
                    {bi('الرمز التعريفي (Slug)', 'Identifier (Slug)')}
                  </label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    placeholder={bi('logistics (اتركه فارغاً للتوليد التلقائي)', 'logistics (leave blank to auto-generate)')}
                    dir="ltr"
                    className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0] font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">
                  {bi('وصف القطاع', 'Sector Description')}
                </label>
                <textarea
                  rows={3}
                  value={formData.descriptionAr}
                  onChange={(e) => setFormData({ ...formData, descriptionAr: e.target.value })}
                  placeholder={bi('وصف طبيعة الشركات المندرجة تحت هذا القطاع...', 'Describe companies belonging to this sector...')}
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <label className="flex items-center gap-2 p-3 rounded-xl bg-[#101010] border border-[#2A2A2A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="accent-[#C6A15B]"
                  />
                  <span className="text-xs text-[#EDE8D0]">{bi('تفعيل القطاع', 'Activate Sector')}</span>
                </label>

                <label className="flex items-center gap-2 p-3 rounded-xl bg-[#101010] border border-[#2A2A2A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.showInRegistration}
                    onChange={(e) => setFormData({ ...formData, showInRegistration: e.target.checked })}
                    className="accent-[#C6A15B]"
                  />
                  <span className="text-xs text-[#EDE8D0]">{bi('إظهار في التسجيل', 'Show in Registration')}</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#2A2A2A]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#2A2A2A] text-xs text-[#9E9E9E] hover:text-[#EDE8D0]"
                >
                  {bi('إلغاء', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-[#C6A15B] text-[#101010] font-bold text-xs hover:brightness-110"
                >
                  {isSubmitting ? bi('جاري الحفظ...', 'Saving...') : bi('حفظ', 'Save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
