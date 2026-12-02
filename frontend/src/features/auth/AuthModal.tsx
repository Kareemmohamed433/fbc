import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CreditCard,
} from 'lucide-react';
import { authApi, countryApi, sectorApi, subscriptionApi } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher';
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
  const { lang, isRtl, dir, bi, formatNumber } = useLanguage();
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

  const ForwardArrow = isRtl ? ArrowLeft : ArrowRight;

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
      setErrorMessage(err.message || bi('بيانات الدخول غير صحيحة', 'Invalid login credentials'));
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
      setErrorMessage(err.message || bi('فشل الاتصال بخدمة Google', 'Failed to connect to Google authentication'));
      setIsLoading(false);
    }
  };

  // Step 1 validation
  const handleNextStep1 = () => {
    if (!fullName.trim()) return setErrorMessage(bi('يرجى إدخال الاسم بالكامل', 'Please enter your full name'));
    if (!email.trim() || !email.includes('@')) return setErrorMessage(bi('يرجى إدخال بريد إلكتروني صحيح', 'Please enter a valid email address'));
    if (!phone.trim()) return setErrorMessage(bi('يرجى إدخال رقم الهاتف', 'Please enter your phone number'));
    if (password.length < 6) return setErrorMessage(bi('كلمة المرور يجب أن تكون 6 أحرف على الأقل', 'Password must be at least 6 characters'));
    if (password !== confirmPassword) return setErrorMessage(bi('كلمتا المرور غير متطابقتين', 'Passwords do not match'));

    setErrorMessage(null);
    setStep(2);
  };

  // Step 2 validation
  const handleNextStep2 = () => {
    if (!companyName.trim()) return setErrorMessage(bi('يرجى إدخال اسم الشركة', 'Please enter your company name'));
    if (!jobTitle.trim()) return setErrorMessage(bi('يرجى إدخال المسمى الوظيفي', 'Please enter your job title'));
    if (!sectorId) return setErrorMessage(bi('يرجى اختيار قطاع الأعمال', 'Please select your business sector'));

    setErrorMessage(null);
    setStep(3);
  };

  // Step 3 submission & Registration Creation
  const handleRegisterSubmit = async () => {
    if (!selectedCountryId) return setErrorMessage(bi('يرجى اختيار الدولة', 'Please select your country'));
    if (!selectedPlanId) return setErrorMessage(bi('يرجى اختيار باقة الاشتراك', 'Please select a subscription plan'));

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
      setErrorMessage(err.message || bi('فشل التسجيل، يرجى مراجعة البيانات المدخلة', 'Registration failed. Please check your details.'));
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
      setErrorMessage(err.message || bi('فشل تأكيد العملية، يرجى المحاولة لاحقاً', 'Payment confirmation failed. Please try again later.'));
    } finally {
      setIsLoading(false);
    }
  };

  const selectedPlan = plans.find(p => p.id === selectedPlanId);
  const selectedCountry = countries.find(c => c.id === selectedCountryId);
  const selectedSector = sectors.find(s => s.id === sectorId);

  return (
    <div dir={dir} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070709]/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg rounded-2xl bg-[#191919] border border-[var(--border-subtle)] shadow-dark-card overflow-hidden">
        {/* Top Metallic Border */}
        <div className="h-1 bg-gold-metallic w-full" />

        {/* Top Controls: Language Switcher & Close Button */}
        <div className="absolute top-4 inset-inline-end-4 flex items-center gap-2">
          <LanguageSwitcher compact />
          <button
            onClick={onClose}
            aria-label={bi('إغلاق', 'Close')}
            className="p-2 rounded-xl text-ivory-400 hover:text-[#dfba73] hover:bg-[#101010] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8">
          {/* Header */}
          <div className="flex items-center gap-3 mb-6 pe-20">
            <img src="/logo.jpeg" alt="F.B.C" className="w-10 h-10 object-contain rounded-xl border border-[#dfba73]/40" />
            <div className="text-start">
              <h3 className="text-lg font-bold text-ivory-100 font-heading">
                {mode === 'login'
                  ? bi('تسجيل الدخول لبوابة العملاء', 'Client Portal Sign In')
                  : bi('إنشاء حساب عميل جديد', 'Create New Client Account')}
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
                {bi('تسجيل الدخول', 'Sign In')}
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setStep(1); setErrorMessage(null); }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                  mode === 'register' ? 'bg-gold-metallic text-[#070709] font-bold shadow-sm' : 'text-ivory-300 hover:text-white'
                }`}
              >
                {bi('إنشاء حساب جديد', 'Create Account')}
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
                <label className="block text-xs font-semibold text-ivory-300 mb-1.5">
                  {bi('البريد الإلكتروني:', 'Email Address:')}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@company.com"
                  dir="ltr"
                  className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2.5 text-xs sm:text-sm text-ivory-100 text-start"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ivory-300 mb-1.5">
                  {bi('كلمة المرور:', 'Password:')}
                </label>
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
                <span>
                  {isLoading
                    ? bi('جاري التحقق...', 'Verifying...')
                    : bi('دخول إلى بوابة العملاء', 'Enter Client Portal')}
                </span>
                <ForwardArrow className="w-4 h-4" />
              </button>

              {/* Google OAuth Login */}
              <div className="mt-4">
                <div className="relative flex py-2 items-center">
                  <div className="flex-grow border-t border-[var(--border-subtle)]"></div>
                  <span className="flex-shrink mx-3 text-[11px] text-ivory-400">
                    {bi('أو المتابعة من خلال', 'Or continue with')}
                  </span>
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
                  <span>{bi('المتابعة باستخدام حساب Google', 'Continue with Google')}</span>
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
                      {s === 1
                        ? bi('الحساب', 'Account')
                        : s === 2
                          ? bi('الشركة والقطاع', 'Company & Sector')
                          : bi('الدولة والباقة', 'Country & Plan')}
                    </span>
                  </div>
                ))}
              </div>

              {/* STEP 1: Account Info */}
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-ivory-300 mb-1">
                      {bi('الاسم بالكامل:', 'Full Name:')}
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={bi('أدخل اسمك الكريم...', 'Enter your full name...')}
                      className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2 text-xs sm:text-sm text-ivory-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ivory-300 mb-1">
                      {bi('البريد الإلكتروني للعمل:', 'Work Email:')}
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="executive@company.com"
                      dir="ltr"
                      className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2 text-xs sm:text-sm text-ivory-100 text-start"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ivory-300 mb-1">
                      {bi('رقم الهاتف للتواصل:', 'Contact Phone Number:')}
                    </label>
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={bi('010XXXXXXXX أو مع كود الدولة', '+20 10XXXXXXXX or with country code')}
                      className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2 text-xs sm:text-sm text-ivory-100 text-start"
                      dir="ltr"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ivory-300 mb-1">
                        {bi('كلمة المرور:', 'Password:')}
                      </label>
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
                      <label className="block text-xs font-semibold text-ivory-300 mb-1">
                        {bi('تأكيد كلمة المرور:', 'Confirm Password:')}
                      </label>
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
                    <span>{bi('المتابعة إلى بيانات الشركة', 'Continue to Company Info')}</span>
                    <ForwardArrow className="w-4 h-4" />
                  </button>

                  {/* Quick Google Sign-Up */}
                  <div className="mt-3">
                    <div className="relative flex py-2 items-center">
                      <div className="flex-grow border-t border-[var(--border-subtle)]"></div>
                      <span className="flex-shrink mx-3 text-[11px] text-ivory-400">
                        {bi('أو التسجيل السريع عبر', 'Or quick sign up with')}
                      </span>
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
                      <span>{bi('التسجيل بحساب Google', 'Sign up with Google')}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2: Company & Sector */}
              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-ivory-300 mb-1">
                      {bi('اسم الشركة أو المؤسسة:', 'Company or Organization Name:')}
                    </label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder={bi('اسم المؤسسة التجاري...', 'Enter company name...')}
                      className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2 text-xs sm:text-sm text-ivory-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ivory-300 mb-1">
                      {bi('المسمى الوظيفي للمسؤول:', 'Job Title / Role:')}
                    </label>
                    <input
                      type="text"
                      required
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder={bi('مثال: الرئيس التنفيذي، مدير عام، مدير العمليات...', 'e.g., CEO, General Manager, Operations Director...')}
                      className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2 text-xs sm:text-sm text-ivory-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ivory-300 mb-1">
                      {bi('قطاع الأعمال المستهدف (يحدد أسئلة الفحص المعتمدة):', 'Target Business Sector (determines diagnostic questions):')}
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
                            <span className="text-xs font-bold block">
                              {lang === 'en' ? (sec.nameEn || sec.nameAr) : sec.nameAr}
                            </span>
                            <span className="text-[10px] text-ivory-400 block font-mono">
                              {lang === 'en' ? sec.nameAr : sec.nameEn}
                            </span>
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
                      {bi('السابق', 'Back')}
                    </button>
                    <button
                      type="button"
                      onClick={handleNextStep2}
                      className="btn-primary-gold flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
                    >
                      <span>{bi('المتابعة إلى اختيار الدولة والباقة', 'Continue to Country & Plan')}</span>
                      <ForwardArrow className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: Country, Currency & Plan */}
              {step === 3 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-ivory-300 mb-1">
                      {bi('الدولة والعملة الرسمية:', 'Country & Official Currency:')}
                    </label>
                    <select
                      value={selectedCountryId}
                      onChange={(e) => setSelectedCountryId(e.target.value)}
                      className="w-full bg-[#101010] border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none rounded-xl px-4 py-2.5 text-xs sm:text-sm text-ivory-100"
                    >
                      {countries.map((c) => (
                        <option key={c.id} value={c.id} className="bg-[#101010]">
                          {lang === 'en' ? (c.nameEn || c.nameAr) : c.nameAr} ({c.currencyCode}) - {c.callingCode}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ivory-300 mb-1">
                      {bi('باقات F.B.C المتاحة في دولتك:', 'Available F.B.C Plans in Your Country:')}
                    </label>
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
                              <span className="text-xs font-bold text-ivory-100">
                                {lang === 'en' ? (p.nameEn || p.nameAr) : p.nameAr}
                              </span>
                              <span className="text-sm font-extrabold text-gold-gradient font-mono">
                                {formatNumber(price)} {symbol}
                              </span>
                            </div>
                            <span className="text-[11px] text-ivory-400 block mt-1 line-clamp-1">
                              {lang === 'en' ? (p.descriptionEn || p.descriptionAr) : p.descriptionAr}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Summary Card */}
                  {selectedPlan && selectedCountry && (
                    <div className="p-3.5 rounded-xl bg-[#101010] border border-[#dfba73]/30 text-xs flex items-center justify-between">
                      <div>
                        <span className="text-ivory-400 block font-mono">
                          {bi('الإجمالي المستحق:', 'Total Due:')}
                        </span>
                        <span className="text-base font-extrabold text-[#dfba73] font-mono">
                          {formatNumber(selectedPlan.pricing?.price || 0)} {selectedPlan.pricing?.currencySymbol}
                        </span>
                      </div>
                      <span className="text-[11px] text-emerald-400 font-semibold font-mono">
                        {bi('الدفع بالعملة المحلية المعتمدة', 'Billed in local currency')}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#101010] border border-[var(--border-subtle)] text-ivory-300"
                    >
                      {bi('السابق', 'Back')}
                    </button>
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={handleRegisterSubmit}
                      className="btn-primary-gold flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
                    >
                      <span>
                        {isLoading
                          ? bi('جاري إنشاء الحساب...', 'Creating account...')
                          : bi('تأكيد التسجيل والمتابعة', 'Confirm & Continue')}
                      </span>
                      <ForwardArrow className="w-4 h-4" />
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
                      {bi('تم إنشاء حساب شركتك بنجاح!', 'Your company account has been created!')}
                    </h3>
                    <p className="text-xs text-ivory-300 mt-1 max-w-sm mx-auto leading-relaxed">
                      {bi('باقة', 'Plan')}{' '}
                      <strong className="text-[#dfba73]">
                        {lang === 'en' ? (selectedPlan?.nameEn || selectedPlan?.nameAr) : selectedPlan?.nameAr}
                      </strong>{' '}
                      {bi(
                        'جاهزة للتفعيل للدخول فوراً إلى نموذج الفحص الميداني.',
                        'is ready to activate for immediate access to the diagnostic assessment.'
                      )}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#101010] border border-[var(--border-subtle)] text-start space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-ivory-400">{bi('الشركة:', 'Company:')}</span>
                      <span className="font-bold text-ivory-100">{companyName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ivory-400">{bi('قطاع النشاط:', 'Sector:')}</span>
                      <span className="font-bold text-[#dfba73]">
                        {lang === 'en' ? (selectedSector?.nameEn || selectedSector?.nameAr) : selectedSector?.nameAr}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2">
                      <span className="text-ivory-400 font-semibold">{bi('المبلغ النهائي:', 'Final Amount:')}</span>
                      <span className="font-extrabold text-gold-gradient font-mono text-sm">
                        {formatNumber(selectedPlan?.pricing?.price || 0)} {selectedPlan?.pricing?.currencySymbol}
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
                    <span>
                      {isLoading
                        ? bi('جاري تفعيل الباقة...', 'Activating plan...')
                        : bi('تأكيد السداد وبدء الفحص الآن', 'Confirm Payment & Start Audit')}
                    </span>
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
