import React, { useEffect, useState } from 'react';
import { 
  MessageCircle, 
  Mail, 
  Clock, 
  ShieldCheck, 
  ExternalLink, 
  AlertCircle,
  HelpCircle,
  PhoneCall
} from 'lucide-react';
import { supportApi } from '../../services/api';
import { SupportInfo } from '../../types';

export const SupportPage: React.FC = () => {
  const [supportInfo, setSupportInfo] = useState<SupportInfo | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSupport = async () => {
      try {
        setIsLoading(true);
        const data = await supportApi.getSupportInfo();
        setSupportInfo(data);
      } catch (err: any) {
        setError(err.message || 'فشل تحميل بيانات الدعم الفني');
      } finally {
        setIsLoading(false);
      }
    };

    fetchSupport();
  }, []);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-2 border-[#dfba73] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-mono text-[#dfba73]">جاري تحميل قنوات التواصل والدعم الفني...</p>
      </div>
    );
  }

  const defaultWhatsapp = supportInfo?.whatsappLink || 'https://wa.me/201015494200';
  const defaultNumber = supportInfo?.whatsappNumber || '+20 1015494200';
  const defaultEmail = supportInfo?.supportEmail || 'executive@fairbest.com';

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      {/* Header */}
      <div className="rounded-2xl p-6 sm:p-8 bg-[#191919] border border-[var(--border-subtle)]">
        <span className="text-xs font-mono text-[#dfba73] tracking-widest uppercase">
          الدعم الاستشاري والتقني المباشر
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ivory-100 font-heading mt-1">
          الدعم الفني وخدمة العملاء
        </h1>
        <p className="text-xs sm:text-sm text-ivory-300 mt-2 max-w-2xl leading-relaxed">
          فريق F.B.C الاستشاري جاهز لمساعدتك في تعبئة الفحص، استفسارات مؤشرات CGI-OS™، ومتابعة تسليم التقارير التنفيذية.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          <span>{error}</span>
        </div>
      )}

      {/* Primary Contact Channels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Channel 1: WhatsApp Support */}
        <div className="rounded-2xl p-6 sm:p-8 bg-gradient-to-br from-[#191919] to-[#121915] border border-emerald-500/30 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <MessageCircle className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-ivory-100 font-heading">
                الدعم المباشر عبر واتساب
              </h3>
              <p className="text-xs text-ivory-300 mt-1 leading-relaxed">
                تواصل فوري مع المستشارين ومسؤولي خدمة العملاء للرد على الاستفسارات في أقل من 15 دقيقة خلال ساعات العمل.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#101010] border border-[var(--border-subtle)] text-xs font-mono text-emerald-300 text-start" dir="ltr">
              {defaultNumber}
            </div>
          </div>

          <a
            href={defaultWhatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-[#070709] text-xs font-extrabold flex items-center justify-center gap-2 shadow-md hover:brightness-110 transition-all"
          >
            <span>بدء المحادثة على واتساب الآن</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>

        {/* Channel 2: Official Executive Email */}
        <div className="rounded-2xl p-6 sm:p-8 bg-[#191919] border border-[var(--border-subtle)] flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#dfba73]/15 text-accent-gold flex items-center justify-center">
              <Mail className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-ivory-100 font-heading">
                البريد الإلكتروني التنفيذي
              </h3>
              <p className="text-xs text-ivory-300 mt-1 leading-relaxed">
                لمراسلات الإدارة التنفيذية، إرسال ملفات التدقيق الكبرى، أو طلب شراكات العمل المؤسسية.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#101010] border border-[var(--border-subtle)] text-xs font-mono text-[#dfba73] text-start" dir="ltr">
              {defaultEmail}
            </div>
          </div>

          <a
            href={`mailto:${defaultEmail}`}
            className="btn-secondary-gold w-full py-3.5 px-6 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
          >
            <Mail className="w-4 h-4" />
            <span>إرسال بريد إلكتروني رسمي</span>
          </a>
        </div>
      </div>

      {/* Service Level Agreement & Instructions */}
      <div className="rounded-2xl p-6 sm:p-8 bg-[#191919] border border-[var(--border-subtle)] space-y-4">
        <h3 className="text-base font-bold text-ivory-100 font-heading flex items-center gap-2">
          <Clock className="w-5 h-5 text-accent-gold" />
          <span>التزام مستوى الخدمة (SLA Guarantees)</span>
        </h3>

        <div className="space-y-3">
          {supportInfo?.instructionsAr?.map((ins, i) => (
            <div key={i} className="p-3.5 rounded-xl bg-[#101010] border border-[var(--border-subtle)] text-xs text-ivory-200 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-accent-gold shrink-0 mt-0.5" />
              <span>{ins}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
