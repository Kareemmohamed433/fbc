import React, { useState, useEffect } from 'react';
import { 
  X, 
  User as UserIcon, 
  Mail, 
  Phone, 
  Lock, 
  Building2, 
  Briefcase, 
  Globe, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  ArrowLeft, 
  ArrowRight,
  CreditCard,
  Sparkles
} from 'lucide-react';
import { authApi, countryApi, sectorApi, subscriptionApi } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { Country, BusinessSector, SubscriptionPlan } from '../../types';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'login' | 'register';
  onClose: () => void;
  onSuccess: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode,
  onClose,
  onSuccess
}) => {
  const { login } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  
  // Registration Step (1, 2, 3, or 4 for checkout confirmation)
  const [step, setStep] = useState<number>(1);

  // Step 1: Account Info
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');

  // Step 2: Company & Sector
  const [companyName, setCompanyName] = useState<string>('');
  const [jobTitle, setJobTitle] = useState<string>('');
  const [sectorId, setSectorId] = useState<string>('');
  const [sectors, setSectors] = useState<BusinessSector[]>([]);

  // Step 3: Country, Currency & Plan
  const [countries, setCountries] = useState<Country[]>([]);
  const [selectedCountryId, setSelectedCountryId] = useState<string>('EG');
  const [countrySearch, setCountrySearch] = useState<string>('');
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('plan_diagnostic');

  // Checkout State after Step 3
  const [createdSubscriptionId, setCreatedSubscriptionId] = useState<string | null>(null);

  // UI status
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setStep(1);
    setErrorMessage(null);
  }, [initialMode, isOpen]);

  // Load Sectors & Countries on mount
  useEffect(() => {
    if (isOpen) {
      sectorApi.getSectors().then(res => {
        setSectors(res.sectors);
        if (res.sectors.length > 0 && !sectorId) {
          setSectorId(res.sectors[0].id);
        }
      }).catch(console.error);

      countryApi.getCountries().then(res => {
        setCountries(res.countries);
      }).catch(console.error);
    }
  }, [isOpen]);

  // Reload plans when country changes
  useEffect(() => {
    if (selectedCountryId) {
      countryApi.getCountryPlans(selectedCountryId).then(res => {
        setPlans(res.plans);
        if (res.plans.length > 0 && !selectedPlanId) {
          setSelectedPlanId(res.plans[0].id);
        }
      }).catch(console.error);
    }
  }, [selectedCountryId]);

  if (!isOpen) return null;

  // Login handler
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const res = await authApi.login({ email, password });
      login(res.token, res.user);
      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'بيانات الدخول غير صحيحة');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const res = await authApi.getGoogleAuthUrl();
      if (res.url) {
        window.location.href = res.url;
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'فشل الاتصال بخدمة Google');
      setIsLoading(false);
    }
  };

  // Step 1 validation
  const handleNextStep1 = () => {
    if (!fullName.trim()) return setErrorMessage('يرجى إدخال الاسم بالكامل');
    if (!email.trim() || !email.includes('@')) return setErrorMessage('يرجى إدخال بريد إلكتروني صحيح');
    if (!phone.trim()) return setErrorMessage('يرجى إدخال رقم الهاتف');
    if (password.length < 6) return setErrorMessage('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
    if (password !== confirmPassword) return setErrorMessage('كلمتا المرور غير متطابقتين');
    
    setErrorMessage(null);
    setStep(2);
  };

  // Step 2 validation
  const handleNextStep2 = () => {
    if (!companyName.trim()) return setErrorMessage('يرجى إدخال اسم الشركة');
    if (!jobTitle.trim()) return setErrorMessage('يرجى إدخال المسمى الوظيفي');
    if (!sectorId) return setErrorMessage('يرجى اختيار قطاع الأعمال');

    setErrorMessage(null);
    setStep(3);
  };

  // Step 3 submission & Registration Creation
  const handleRegisterSubmit = async () => {
    if (!selectedCountryId) return setErrorMessage('يرجى اختيار الدولة');
    if (!selectedPlanId) return setErrorMessage('يرجى اختيار باقة الاشتراك');

    try {
      setIsLoading(true);
      setErrorMessage(null);

      const res = await authApi.register({
        fullName,
        email,
        phone,
        password,
        confirmPassword,
        companyName,
        jobTitle,
        sectorId,
        countryId: selectedCountryId,
        planId: selectedPlanId,
        paymentMethod: 'card'
      });

      login(res.token, res.user);
      setCreatedSubscriptionId(res.subscription.id);
      setStep(4); // Move to checkout confirmation screen
    } catch (err: any) {
      setErrorMessage(err.message || 'فشل التسجيل، يرجى مراجعة البيانات المدخلة');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 4: Confirm Checkout & Activate Subscription
  const handleConfirmCheckout = async () => {
    if (!createdSubscriptionId) return;
    try {
      setIsLoading(true);
      setErrorMessage(null);
      await subscriptionApi.confirmPayment({
        subscriptionId: createdSubscriptionId,
        paymentMethod: 'card'
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'فشل تأكيد العملية، يرجى المحاولة لاحقاً');
    } finally {
      setIsLoading(false);
    }
  };

  const selectedPlan = plans.find(p => p.id === selectedPlanId);
  const selectedCountry = countries.find(c => c.id === selectedCountryId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070709]/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg rounded-2xl bg-[#191919] border border-[var(--border-subtle)] shadow-dark-card overflow-hidden">
        {/* Top Metallic Border */}
        <div className="h-1 bg-gold-metallic w-full" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 inset-inline-end-4 p-2 rounded-xl text-ivory-400 hover:text-[#dfba73] hover:bg-[#101010] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 sm:p-8">
          {/* Header */}
          <div className="flex items-center gap-3 mb-6">
            <img src="/logo.jpeg" alt="F.B.C" className="w-10 h-10 object-contain rounded-xl border border-[#dfba73]/40" />
            <div className="text-start">
              <h3 className="text-lg font-bold text-ivory-100 font-heading">
                {mode === 'login' ? 'تسجيل الدخول لبوابة العملاء' : 'إنشاء حساب عميل جديد'}
              </h3>
              <p className="text-xs text-[#dfba73]">
                F.B.C CONSULTING • BUILD BETTER TOMORROW
              </p>
            </div>
          </div>

          {/* Mode Switch Tabs (if not on final checkout step) */}
          {step !== 4 && (
            <div className="flex rounded-xl bg-[#101010] p-1 border border-[var(--border-subtle)] mb-6">
              <button
                type="button"
                onClick={() => { setMode('login'); setStep(1); setErrorMessage(null); }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                  mode === 'login' ? 'bg-gold-metallic text-[#070709] font-bold shadow-sm' : 'text-ivory-300 hover:text-white'
                }`}
              >
                تسجيل الدخول
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setStep(1); setErrorMessage(null); }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                  mode === 'register' ? 'bg-gold-metallic text-[#070709] font-bold shadow-sm' : 'text-ivory-300 hover:text-white'
                }`}
              >
                إنشاء حساب جديد
              </button>
            </div>
          )}

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-red-200 mb-4 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* LOGIN FORM */}
          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ivory-300 mb-1.5">البريد الإلكتروني:</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@company.com"
                  className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2.5 text-xs sm:text-sm text-ivory-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ivory-300 mb-1.5">كلمة المرور:</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2.5 text-xs sm:text-sm text-ivory-100"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="btn-primary-gold w-full py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm mt-6"
              >
                <span>{isLoading ? 'جاري التحقق...' : 'دخول إلى بوابة العملاء'}</span>
                <ArrowLeft className="w-4 h-4" />
              </button>

              {/* Google OAuth Login */}
              <div className="mt-4">
                <div className="relative flex py-2 items-center">
                  <div className="flex-grow border-t border-[var(--border-subtle)]"></div>
                  <span className="flex-shrink mx-3 text-[11px] text-ivory-400">أو المتابعة من خلال</span>
                  <div className="flex-grow border-t border-[var(--border-subtle)]"></div>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  disabled={isLoading}
                  className="w-full mt-2 py-2.5 px-4 rounded-xl bg-[#101010] hover:bg-[#1f1f1f] border border-[var(--border-subtle)] hover:border-[#dfba73]/50 text-xs font-bold text-ivory-100 flex items-center justify-center gap-3 transition-all shadow-sm"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>المتابعة باستخدام حساب Google</span>
                </button>
              </div>
            </form>
          ) : (
            /* 3-STEP REGISTRATION FLOW */
            <div>
              {/* Step indicator */}
              <div className="flex items-center justify-between mb-6 px-2">
                {[1, 2, 3].map((s) => (
                  <div key={s} className="flex items-center gap-2">
                    <div 
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono font-bold ${
                        step >= s 
                          ? 'bg-[#dfba73] text-[#070709]' 
                          : 'bg-[#101010] text-ivory-500 border border-[var(--border-subtle)]'
                      }`}
                    >
                      {s}
                    </div>
                    <span className="text-[11px] text-ivory-300 font-mono hidden sm:inline">
                      {s === 1 ? 'الحساب' : s === 2 ? 'الشركة والقطاع' : 'الدولة والباقة'}
                    </span>
                  </div>
                ))}
              </div>

              {/* STEP 1: Account Info */}
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-ivory-300 mb-1">الاسم بالكامل:</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="أدخل اسمك الكريم..."
                      className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2 text-xs sm:text-sm text-ivory-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ivory-300 mb-1">البريد الإلكتروني للعمل:</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="executive@company.com"
                      className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2 text-xs sm:text-sm text-ivory-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ivory-300 mb-1">رقم الهاتف للتواصل:</label>
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="010XXXXXXXX أو مع كود الدولة"
                      className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2 text-xs sm:text-sm text-ivory-100 text-start"
                      dir="ltr"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ivory-300 mb-1">كلمة المرور:</label>
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2 text-xs sm:text-sm text-ivory-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ivory-300 mb-1">تأكيد كلمة المرور:</label>
                      <input
                        type="password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2 text-xs sm:text-sm text-ivory-100"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextStep1}
                    className="btn-primary-gold w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm mt-4"
                  >
                    <span>المتابعة إلى بيانات الشركة</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>

                  {/* Quick Google Sign-Up */}
                  <div className="mt-3">
                    <div className="relative flex py-2 items-center">
                      <div className="flex-grow border-t border-[var(--border-subtle)]"></div>
                      <span className="flex-shrink mx-3 text-[11px] text-ivory-400">أو التسجيل السريع عبر</span>
                      <div className="flex-grow border-t border-[var(--border-subtle)]"></div>
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleAuth}
                      disabled={isLoading}
                      className="w-full mt-1.5 py-2.5 px-4 rounded-xl bg-[#101010] hover:bg-[#1f1f1f] border border-[var(--border-subtle)] hover:border-[#dfba73]/50 text-xs font-bold text-ivory-100 flex items-center justify-center gap-3 transition-all shadow-sm"
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                        />
                      </svg>
                      <span>التسجيل بحساب Google</span>
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2: Company & Sector */}
              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-ivory-300 mb-1">اسم الشركة أو المؤسسة:</label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="اسم المؤسسة التجاري..."
                      className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2 text-xs sm:text-sm text-ivory-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ivory-300 mb-1">المسمى الوظيفي للمسؤول:</label>
                    <input
                      type="text"
                      required
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="مثال: الرئيس التنفيذي، مدير عام، مدير العمليات..."
                      className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2 text-xs sm:text-sm text-ivory-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ivory-300 mb-1">
                      قطاع الأعمال المستهدف (يحدد أسئلة الفحص المعتمدة):
                    </label>
                    <div className="p-2.5 rounded-xl bg-[#101010] border border-[var(--border-subtle)] space-y-2 max-h-48 overflow-y-auto">
                      {sectors.map((sec) => (
                        <label
                          key={sec.id}
                          className={`flex items-center gap-3 p-2.5 rounded-lg cursor-pointer transition-colors border ${
                            sectorId === sec.id
                              ? 'bg-[#dfba73]/15 border-[#dfba73] text-ivory-100'
                              : 'border-transparent text-ivory-300 hover:bg-[#191919]'
                          }`}
                        >
                          <input
                            type="radio"
                            name="sector"
                            checked={sectorId === sec.id}
                            onChange={() => setSectorId(sec.id)}
                            className="text-accent-gold focus:ring-0"
                          />
                          <div className="text-start">
                            <span className="text-xs font-bold block">{sec.nameAr}</span>
                            <span className="text-[10px] text-ivory-400 block font-mono">{sec.nameEn}</span>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#101010] border border-[var(--border-subtle)] text-ivory-300"
                    >
                      السابق
                    </button>
                    <button
                      type="button"
                      onClick={handleNextStep2}
                      className="btn-primary-gold flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
                    >
                      <span>المتابعة إلى اختيار الدولة والباقة</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: Country, Currency & Plan */}
              {step === 3 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-ivory-300 mb-1">الدولة والعملة الرسمية:</label>
                    <select
                      value={selectedCountryId}
                      onChange={(e) => setSelectedCountryId(e.target.value)}
                      className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2.5 text-xs sm:text-sm text-ivory-100"
                    >
                      {countries.map((c) => (
                        <option key={c.id} value={c.id} className="bg-[#101010]">
                          {c.nameAr} ({c.currencyCode}) - {c.callingCode}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ivory-300 mb-1">باقات F.B.C المتاحة في دولتك:</label>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {plans.map((p) => {
                        const isSelected = selectedPlanId === p.id;
                        const price = p.pricing?.price || 0;
                        const symbol = p.pricing?.currencySymbol || p.pricing?.currencyCode || '';

                        return (
                          <div
                            key={p.id}
                            onClick={() => setSelectedPlanId(p.id)}
                            className={`p-3 rounded-xl border cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-[#dfba73]/15 border-[#dfba73] shadow-sm'
                                : 'bg-[#101010] border-[var(--border-subtle)] hover:border-[#dfba73]/40'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-ivory-100">{p.nameAr}</span>
                              <span className="text-sm font-extrabold text-gold-gradient font-mono">
                                {price.toLocaleString()} {symbol}
                              </span>
                            </div>
                            <span className="text-[11px] text-ivory-400 block mt-1 line-clamp-1">{p.descriptionAr}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Summary Card */}
                  {selectedPlan && selectedCountry && (
                    <div className="p-3.5 rounded-xl bg-[#101010] border border-[#dfba73]/30 text-xs flex items-center justify-between">
                      <div>
                        <span className="text-ivory-400 block font-mono">الإجمالي المستحق:</span>
                        <span className="text-base font-extrabold text-[#dfba73] font-mono">
                          {selectedPlan.pricing?.price.toLocaleString()} {selectedPlan.pricing?.currencySymbol}
                        </span>
                      </div>
                      <span className="text-[11px] text-emerald-400 font-semibold font-mono">
                        الدفع بالعملة المحلية المعتمدة
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#101010] border border-[var(--border-subtle)] text-ivory-300"
                    >
                      السابق
                    </button>
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={handleRegisterSubmit}
                      className="btn-primary-gold flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
                    >
                      <span>{isLoading ? 'جاري إنشاء الحساب...' : 'تأكيد التسجيل والمتابعة'}</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 4: Checkout & Payment Confirmation */}
              {step === 4 && (
                <div className="space-y-6 text-center py-2 animate-fadeIn">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-ivory-100 font-heading">
                      تم إنشاء حساب شركتك بنجاح!
                    </h3>
                    <p className="text-xs text-ivory-300 mt-1 max-w-sm mx-auto leading-relaxed">
                      باقة <strong className="text-[#dfba73]">{selectedPlan?.nameAr}</strong> جاهزة للتفعيل للدخول فوراً إلى نموذج الفحص الميداني.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#101010] border border-[var(--border-subtle)] text-start space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-ivory-400">الشركة:</span>
                      <span className="font-bold text-ivory-100">{companyName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ivory-400">قطاع النشاط:</span>
                      <span className="font-bold text-[#dfba73]">
                        {sectors.find(s => s.id === sectorId)?.nameAr}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2">
                      <span className="text-ivory-400 font-semibold">المبلغ النهائي:</span>
                      <span className="font-extrabold text-gold-gradient font-mono text-sm">
                        {selectedPlan?.pricing?.price.toLocaleString()} {selectedPlan?.pricing?.currencySymbol}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={handleConfirmCheckout}
                    className="btn-primary-gold w-full py-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md hover:scale-[1.01]"
                  >
                    <CreditCard className="w-4 h-4 text-[#070709]" />
                    <span>{isLoading ? 'جاري تفعيل الباقة...' : 'تأكيد السداد وبدء الفحص الآن'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
