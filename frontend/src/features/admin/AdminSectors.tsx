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
  Building2, 
  ListFilter,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { adminApi } from '../../services/api';

export const AdminSectors: React.FC = () => {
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
      setMessage({ type: 'error', text: err.message || 'فشل تحميل القطاعات' });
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
      displayOrder: (sectors.length + 1),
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
      setMessage({ type: 'error', text: 'يرجى إدخال اسم القطاع بالعربية' });
      return;
    }

    try {
      setIsSubmitting(true);
      if (editingSector) {
        await adminApi.updateSector(editingSector.id, formData);
        setMessage({ type: 'success', text: 'تم تحديث بيانات القطاع بنجاح' });
      } else {
        await adminApi.createSector(formData);
        setMessage({ type: 'success', text: 'تم إنشاء القطاع بنجاح' });
      }
      setShowModal(false);
      loadSectors();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'حدث خطأ في حفظ بيانات القطاع' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (id: string) => {
    try {
      await adminApi.toggleSectorStatus(id);
      loadSectors();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل تغيير حالة القطاع' });
    }
  };

  const handleToggleRegistration = async (id: string) => {
    try {
      await adminApi.toggleSectorRegistration(id);
      loadSectors();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل تغيير ظهور القطاع في التسجيل' });
    }
  };

  const handleDuplicate = async (id: string) => {
    if (!window.confirm('هل تريد نسخ هذا القطاع وكافة أقسامه وأسئلته؟')) return;
    try {
      await adminApi.duplicateSector(id);
      setMessage({ type: 'success', text: 'تم نسخ القطاع بنجاح (المسودة غير مفعلة افتراضياً)' });
      loadSectors();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل نسخ القطاع' });
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`هل أنت متأكد من حذف قطاع "${name}" نهائياً؟`)) return;
    try {
      await adminApi.deleteSector(id);
      setMessage({ type: 'success', text: 'تم حذف القطاع بنجاح' });
      loadSectors();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'فشل حذف القطاع' });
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
            <span>إدارة المجالات والقطاعات الاقتصادية</span>
          </h1>
          <p className="text-xs text-[#9E9E9E] mt-1">
            إدارة القطاعات، وتخصيص ظهورها في استمارة التسجيل، والتحكم في الأسئلة المرتبطة بكل نشاط
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadSectors}
            disabled={isLoading}
            className="p-2.5 rounded-xl bg-[#191919] border border-[#2A2A2A] text-[#EDE8D0] hover:border-[#C6A15B]/50"
            title="تحديث"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleOpenCreate}
            className="px-4 py-2.5 rounded-xl bg-[#C6A15B] text-[#101010] font-extrabold text-xs flex items-center gap-2 shadow-sm hover:brightness-110 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة قطاع جديد</span>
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
            placeholder="بحث باسم القطاع أو الرمز..."
            className="w-full bg-[#101010] border border-[#2A2A2A] rounded-xl pe-9 ps-4 py-2 text-xs text-[#EDE8D0] focus:border-[#C6A15B] focus:outline-none"
          />
        </div>
        <div className="text-xs text-[#9E9E9E] font-mono">
          إجمالي القطاعات: {sectors.length}
        </div>
      </div>

      {/* Sectors Grid */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-[#9E9E9E]">جاري تحميل القطاعات...</div>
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
                    {sector.nameAr}
                  </h3>
                  <p className="text-xs text-[#9E9E9E] font-mono">{sector.nameEn || sector.slug}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    sector.isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                  }`}>
                    {sector.isActive ? 'مفعل' : 'معطل'}
                  </span>
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    sector.showInRegistration ? 'bg-[#C6A15B]/15 text-[#C6A15B]' : 'bg-neutral-800 text-neutral-400'
                  }`}>
                    {sector.showInRegistration ? 'ظاهر بالتسجيل' : 'مخفي'}
                  </span>
                </div>
              </div>

              {sector.descriptionAr && (
                <p className="text-xs text-[#9E9E9E] line-clamp-2 leading-relaxed">
                  {sector.descriptionAr}
                </p>
              )}

              {/* Counts */}
              <div className="grid grid-cols-3 gap-2 py-2 border-y border-[#2A2A2A] text-center font-mono">
                <div>
                  <div className="text-[10px] text-[#9E9E9E]">الأقسام</div>
                  <div className="text-sm font-bold text-[#EDE8D0]">{sector.sectionsCount || 6}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#9E9E9E]">الأسئلة</div>
                  <div className="text-sm font-bold text-[#C6A15B]">{sector.questionsCount || 30}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#9E9E9E]">الشركات</div>
                  <div className="text-sm font-bold text-[#EDE8D0]">{sector.companiesCount || 0}</div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-1 text-xs">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleToggleStatus(sector.id)}
                    className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#9E9E9E] hover:text-[#EDE8D0]"
                    title={sector.isActive ? 'تعطيل القطاع' : 'تفعيل القطاع'}
                  >
                    {sector.isActive ? <XCircle className="w-4 h-4 text-amber-400" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                  </button>

                  <button
                    onClick={() => handleToggleRegistration(sector.id)}
                    className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#9E9E9E] hover:text-[#EDE8D0]"
                    title={sector.showInRegistration ? 'إخفاء من التسجيل' : 'إظهار في التسجيل'}
                  >
                    {sector.showInRegistration ? <EyeOff className="w-4 h-4 text-neutral-400" /> : <Eye className="w-4 h-4 text-[#C6A15B]" />}
                  </button>

                  <button
                    onClick={() => handleDuplicate(sector.id)}
                    className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#9E9E9E] hover:text-[#C6A15B]"
                    title="نسخ القطاع وأسئلته"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleOpenEdit(sector)}
                    className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-[#9E9E9E] hover:text-[#C6A15B]"
                    title="تعديل القطاع"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(sector.id, sector.nameAr)}
                    className="p-1.5 rounded-lg bg-[#101010] border border-[#2A2A2A] text-red-400 hover:bg-red-500/10"
                    title="حذف القطاع"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070709]/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg rounded-2xl bg-[#191919] border border-[#C6A15B]/30 p-6 sm:p-8 space-y-5 shadow-2xl">
            <h3 className="text-lg font-bold text-[#EDE8D0] font-heading">
              {editingSector ? 'تعديل بيانات القطاع' : 'إضافة قطاع اقتصادي جديد'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">اسم القطاع بالعربية *</label>
                <input
                  type="text"
                  required
                  value={formData.nameAr}
                  onChange={(e) => setFormData({ ...formData, nameAr: e.target.value })}
                  placeholder="مثال: قطاع الخدمات اللوجستية والشحن"
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">اسم القطاع بالإنجليزية</label>
                <input
                  type="text"
                  value={formData.nameEn}
                  onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                  placeholder="e.g. Logistics & Supply Chain"
                  className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0]"
                />
              </div>

              {!editingSector && (
                <div>
                  <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">الرمز التعريفي (Slug)</label>
                  <input
                    type="text"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    placeholder="logistics (اتركه فارغاً للتوليد التلقائي)"
                    className="w-full bg-[#101010] border border-[#2A2A2A] focus:border-[#C6A15B] focus:outline-none rounded-xl px-3.5 py-2 text-xs text-[#EDE8D0] font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#EDE8D0] mb-1">وصف القطاع</label>
                <textarea
                  rows={3}
                  value={formData.descriptionAr}
                  onChange={(e) => setFormData({ ...formData, descriptionAr: e.target.value })}
                  placeholder="وصف طبيعة الشركات المندرجة تحت هذا القطاع..."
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
                  <span className="text-xs text-[#EDE8D0]">تفعيل القطاع</span>
                </label>

                <label className="flex items-center gap-2 p-3 rounded-xl bg-[#101010] border border-[#2A2A2A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.showInRegistration}
                    onChange={(e) => setFormData({ ...formData, showInRegistration: e.target.checked })}
                    className="accent-[#C6A15B]"
                  />
                  <span className="text-xs text-[#EDE8D0]">إظهار في التسجيل</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#2A2A2A]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#2A2A2A] text-xs text-[#9E9E9E] hover:text-[#EDE8D0]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-[#C6A15B] text-[#101010] font-bold text-xs hover:brightness-110"
                >
                  {isSubmitting ? 'جاري الحفظ...' : 'حفظ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
