import React, { useState } from 'react';
import {
  User as UserIcon,
  Lock,
  Save,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { authApi } from '../../services/api';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { lang, bi } = useLanguage();

  const [fullName, setFullName] = useState<string>(user?.fullName || '');
  const [phone, setPhone] = useState<string>(user?.phone || '');
  const [companyName, setCompanyName] = useState<string>(user?.company?.companyName || '');
  const [jobTitle, setJobTitle] = useState<string>(user?.company?.jobTitle || '');

  // Password fields
  const [oldPassword, setOldPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');

  const [isSavingProfile, setIsSavingProfile] = useState<boolean>(false);
  const [isChangingPassword, setIsChangingPassword] = useState<boolean>(false);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSavingProfile(true);
      setErrorMessage(null);
      await authApi.updateProfile({
        fullName,
        phone,
        companyName,
        jobTitle
      });
      await refreshUser();
      setProfileSuccess(bi('تم تحديث البيانات بنجاح', 'Profile updated successfully'));
      setTimeout(() => setProfileSuccess(null), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || bi('فشل تحديث البيانات', 'Failed to update profile'));
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setErrorMessage(bi('كلمتا المرور الجديدتان غير متطابقتين', 'New passwords do not match'));
      return;
    }

    try {
      setIsChangingPassword(true);
      setErrorMessage(null);
      await authApi.changePassword({
        oldPassword,
        newPassword
      });
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess(bi('تم تغيير كلمة المرور بنجاح', 'Password changed successfully'));
      setTimeout(() => setPasswordSuccess(null), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || bi('فشل تغيير كلمة المرور', 'Failed to change password'));
    } finally {
      setIsChangingPassword(false);
    }
  };

  const sectorName = lang === 'en'
    ? (user?.company?.sector?.nameEn || user?.company?.sector?.nameAr || 'Certified Sector')
    : (user?.company?.sector?.nameAr || 'قطاع معتمد');

  const countryName = lang === 'en'
    ? (user?.company?.country?.nameEn || user?.company?.country?.nameAr || '')
    : (user?.company?.country?.nameAr || '');

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Header */}
      <div className="rounded-2xl p-6 sm:p-8 bg-[#191919] border border-[var(--border-subtle)]">
        <span className="text-xs font-mono text-[#dfba73] tracking-widest uppercase">
          {bi('إعدادات الحساب والشركة', 'ACCOUNT & COMPANY SETTINGS')}
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ivory-100 font-heading mt-1">
          {bi('الملف الشخصي وبيانات المؤسسة', 'Profile & Organization Details')}
        </h1>
        <p className="text-xs sm:text-sm text-ivory-300 mt-2 max-w-2xl leading-relaxed">
          {bi(
            'إدارة بيانات الاتصال، معلومات شركتك المعتمدة في الفحص، وتأمين حسابك عبر كلمة المرور.',
            'Manage your contact details, company profile used in diagnostic assessments, and account password.'
          )}
        </p>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Form 1: Profile & Company Info */}
        <div className="rounded-2xl p-6 sm:p-8 bg-[#191919] border border-[var(--border-subtle)] space-y-6">
          <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div className="w-10 h-10 rounded-xl bg-[#dfba73]/10 text-accent-gold flex items-center justify-center">
              <UserIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-ivory-100 font-heading">
                {bi('البيانات الأساسية ومعلومات الشركة', 'Basic & Company Information')}
              </h2>
              <span className="text-xs text-ivory-400">
                {bi('تظهر هذه البيانات على نماذج الفحص والتقارير التنفيذية', 'Displayed on diagnostic assessments and executive reports')}
              </span>
            </div>
          </div>

          {profileSuccess && (
            <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{profileSuccess}</span>
            </div>
          )}

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ivory-300 mb-1.5">
                {bi('الاسم بالكامل:', 'Full Name:')}
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2.5 text-xs sm:text-sm text-ivory-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ivory-300 mb-1.5">
                {bi('البريد الإلكتروني (غير قابل للتعديل):', 'Email Address (Read Only):')}
              </label>
              <input
                type="email"
                disabled
                dir="ltr"
                value={user?.email || ''}
                className="w-full bg-[#101010]/50 border border-[var(--border-subtle)] rounded-xl px-4 py-2.5 text-xs sm:text-sm text-ivory-400 cursor-not-allowed text-start"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ivory-300 mb-1.5">
                {bi('رقم الهاتف:', 'Phone Number:')}
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2.5 text-xs sm:text-sm text-ivory-100 text-start"
                dir="ltr"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ivory-300 mb-1.5">
                  {bi('اسم الشركة:', 'Company Name:')}
                </label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2.5 text-xs sm:text-sm text-ivory-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ivory-300 mb-1.5">
                  {bi('المسمى الوظيفي:', 'Job Title:')}
                </label>
                <input
                  type="text"
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2.5 text-xs sm:text-sm text-ivory-100"
                />
              </div>
            </div>

            {/* Readonly Sector & Country info */}
            <div className="p-3.5 rounded-xl bg-[#101010] border border-[var(--border-subtle)] grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-ivory-400 block font-mono">
                  {bi('قطاع الأعمال المعتمد:', 'Business Sector:')}
                </span>
                <span className="font-bold text-[#dfba73] mt-0.5 block">{sectorName}</span>
              </div>
              <div>
                <span className="text-ivory-400 block font-mono">
                  {bi('الدولة والعملة:', 'Country & Currency:')}
                </span>
                <span className="font-bold text-ivory-200 mt-0.5 block">
                  {countryName} ({user?.company?.currencyCode})
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSavingProfile}
              className="btn-primary-gold w-full py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>{isSavingProfile ? bi('جاري الحفظ...', 'Saving...') : bi('حفظ تعديلات البيانات', 'Save Changes')}</span>
            </button>
          </form>
        </div>

        {/* Form 2: Change Password */}
        <div className="rounded-2xl p-6 sm:p-8 bg-[#191919] border border-[var(--border-subtle)] space-y-6">
          <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div className="w-10 h-10 rounded-xl bg-[#dfba73]/10 text-accent-gold flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-ivory-100 font-heading">
                {bi('تأمين الحساب وكلمة المرور', 'Account Security & Password')}
              </h2>
              <span className="text-xs text-ivory-400">
                {bi('يُنصح باستخدام كلمة مرور معقدة تحتوي على حروف وأرقام', 'Use a strong password with letters and numbers')}
              </span>
            </div>
          </div>

          {passwordSuccess && (
            <div className="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{passwordSuccess}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ivory-300 mb-1.5">
                {bi('كلمة المرور الحالية:', 'Current Password:')}
              </label>
              <input
                type="password"
                required
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder={bi('أدخل كلمة المرور الحالية...', 'Enter current password...')}
                className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2.5 text-xs sm:text-sm text-ivory-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ivory-300 mb-1.5">
                {bi('كلمة المرور الجديدة (6 أحرف فأكثر):', 'New Password (6+ characters):')}
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={bi('أدخل كلمة المرور الجديدة...', 'Enter new password...')}
                className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2.5 text-xs sm:text-sm text-ivory-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ivory-300 mb-1.5">
                {bi('تأكيد كلمة المرور الجديدة:', 'Confirm New Password:')}
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={bi('أعد إدخال كلمة المرور للتأكيد...', 'Re-enter new password...')}
                className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2.5 text-xs sm:text-sm text-ivory-100"
              />
            </div>

            <button
              type="submit"
              disabled={isChangingPassword}
              className="w-full py-3 rounded-xl text-xs font-bold bg-[#101010] border border-[var(--border-subtle)] hover:border-[#dfba73] text-ivory-100 hover:text-[#dfba73] transition-colors flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              <span>{isChangingPassword ? bi('جاري التحديث...', 'Updating...') : bi('تغيير كلمة المرور', 'Change Password')}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
