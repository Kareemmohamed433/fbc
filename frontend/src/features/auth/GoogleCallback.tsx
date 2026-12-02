import React, { useEffect, useState } from 'react';
import { ShieldCheck, AlertCircle, RefreshCw, ArrowLeft, ArrowRight } from 'lucide-react';
import { authApi } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';

export const GoogleCallback: React.FC = () => {
  const { login } = useAuth();
  const { bi, dir, isRtl } = useLanguage();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    handleCallback();
  }, []);

  const handleCallback = async () => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const code = urlParams.get('code');
      const error = urlParams.get('error');

      if (error) {
        setStatus('error');
        setErrorMessage(bi(`رفض تسجيل الدخول عبر Google: ${error}`, `Google Sign-In was declined: ${error}`));
        return;
      }

      if (!code) {
        setStatus('error');
        setErrorMessage(bi('رمز المصادقة غير موجود في الرابط', 'Authorization code is missing from URL'));
        return;
      }

      const res = await authApi.googleCallback(code);
      login(res.token, res.user);
      setStatus('success');

      setTimeout(() => {
        window.location.href = '/#portal';
      }, 1000);
    } catch (err: any) {
      setStatus('error');
      setErrorMessage(err.message || bi('فشلت المصادقة عبر Google. يرجى المحاولة لاحقاً.', 'Google authentication failed. Please try again.'));
    }
  };

  return (
    <div className="min-h-screen bg-[#070709] flex items-center justify-center p-4" dir={dir}>
      <div className="w-full max-w-md p-8 rounded-2xl bg-[#141416] border border-[#2A2A2A] text-center space-y-6 shadow-2xl">
        <div className="h-1 bg-gradient-to-r from-[#96702e] via-[#DFBA73] to-[#C6A15B] rounded-full w-24 mx-auto" />

        <div className="flex items-center justify-center gap-3">
          <img src="/logo.jpeg" alt="F.B.C" className="w-10 h-10 object-contain rounded-xl border border-[#DFBA73]/40" />
          <div className="text-start">
            <h2 className="text-base font-bold text-[#EDE8D0]">F.B.C CONSULTING</h2>
            <p className="text-[10px] text-[#C6A15B] font-mono tracking-wider">BUILD BETTER TOMORROW</p>
          </div>
        </div>

        {status === 'loading' && (
          <div className="space-y-4 py-6">
            <RefreshCw className="w-10 h-10 text-[#C6A15B] animate-spin mx-auto" />
            <h3 className="text-sm font-bold text-[#EDE8D0]">
              {bi('جاري التحقق من حساب Google...', 'Verifying your Google account...')}
            </h3>
            <p className="text-xs text-[#9E9E9E]">
              {bi('يرجى الانتظار بينما نقوم بمطابقة هويتك وتأمين تسجيل الدخول', 'Please wait while we verify your identity and secure your session')}
            </p>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-4 py-6">
            <ShieldCheck className="w-12 h-12 text-emerald-400 mx-auto" />
            <h3 className="text-sm font-bold text-emerald-400">
              {bi('تم تسجيل الدخول بنجاح!', 'Signed in successfully!')}
            </h3>
            <p className="text-xs text-[#EDE8D0]">
              {bi('جاري توجيهك إلى بوابة العملاء...', 'Redirecting you to the Client Portal...')}
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-4 py-4">
            <AlertCircle className="w-12 h-12 text-red-400 mx-auto" />
            <h3 className="text-sm font-bold text-red-400">
              {bi('تعذر استكمال تسجيل الدخول', 'Unable to complete sign-in')}
            </h3>
            <p className="text-xs text-[#9E9E9E] leading-relaxed">{errorMessage}</p>

            <button
              type="button"
              onClick={() => {
                window.location.href = '/';
              }}
              className="mt-4 px-6 py-2.5 rounded-xl bg-[#C6A15B] text-[#070709] text-xs font-bold hover:bg-[#C6A15B]/90 transition-all flex items-center justify-center gap-2 mx-auto"
            >
              {isRtl ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              <span>{bi('العودة إلى الصفحة الرئيسية', 'Back to Homepage')}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
