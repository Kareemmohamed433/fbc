import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Send,
  RefreshCw,
  Mail,
  CreditCard,
  Bot,
  Activity,
  ShieldCheck,
  X
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';

export const AdminIntegrations: React.FC = () => {
  const { bi, formatDateTime } = useLanguage();
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<string | null>(null);

  const fetchIntegrations = async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.getIntegrations();
      setIntegrations(res.integrations || []);
      setRecentLogs(res.recentLogs || []);
    } catch (err) {
      console.error('Failed to load integrations', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchIntegrations();
  }, []);

  const handleTestPing = async (id: string) => {
    setTestingId(id);
    setTestResult(null);
    try {
      const res = await adminApi.testIntegrationPing({ integrationId: id });
      setTestResult(res.message);
    } catch (err: any) {
      setTestResult(err.message || bi('فشل إرسال إشارة الاختبار', 'Failed to send test ping'));
    } finally {
      setTestingId(null);
    }
  };

  const getChannelIcon = (ch: string) => {
    switch (ch) {
      case 'auth': return <ShieldCheck className="w-5 h-5 text-amber-400" />;
      case 'whatsapp': return <Activity className="w-5 h-5 text-emerald-400" />;
      case 'email': return <Mail className="w-5 h-5 text-blue-400" />;
      case 'payment': return <CreditCard className="w-5 h-5 text-[#C6A15B]" />;
      case 'ai': return <Bot className="w-5 h-5 text-purple-400" />;
      default: return <Cpu className="w-5 h-5 text-neutral-400" />;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#181818] p-6 rounded-2xl border border-[#262626]">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Cpu className="w-5 h-5 text-[#C6A15B]" />
            <span>{bi('حالة الربط والأنظمة الخارجية (Integrations & APIs)', 'Integrations & External APIs Status')}</span>
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            {bi(
              'مراقبة صحة الاتصال مع واتساب كلاود، خادم البريد، بوابات الدفع الإلكتروني، ونموذج الذكاء الاصطناعي.',
              'Monitor connectivity with WhatsApp Cloud, Mail Server, Payment Gateways, and AI Providers.'
            )}
          </p>
        </div>
        <button
          onClick={fetchIntegrations}
          className="flex items-center gap-2 px-4 py-2 bg-[#222] hover:bg-[#2A2A2A] text-neutral-300 rounded-xl text-xs font-semibold border border-[#333] transition-all self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#C6A15B]" />
          <span>{bi('فحص الاتصال', 'Check Connectivity')}</span>
        </button>
      </div>

      {testResult && (
        <div className="p-4 rounded-xl text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center justify-between">
          <span>{testResult}</span>
          <button onClick={() => setTestResult(null)} className="text-neutral-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Integrations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {isLoading ? (
          <div className="col-span-full py-12 text-center text-neutral-500 text-xs">
            {bi('جاري فحص الأنظمة...', 'Checking integrations...')}
          </div>
        ) : (
          integrations.map(integ => (
            <div
              key={integ.id}
              className="p-6 rounded-2xl bg-[#181818] border border-[#262626] flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-[#222] border border-[#2D2D2D]">
                      {getChannelIcon(integ.channel)}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">{integ.name}</h3>
                      <span className="text-[11px] text-neutral-400 block mt-0.5">{integ.description}</span>
                    </div>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                    integ.status === 'online'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  }`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                    <span>{integ.status === 'online' ? bi('متصل وجاهز', 'Online & Ready') : bi('بيئة تجريبية جاهزة', 'Sandbox Ready')}</span>
                  </span>
                </div>

                <div className="mt-4 p-3 rounded-xl bg-[#131313] border border-[#202020] space-y-1.5 text-xs text-neutral-400 font-mono">
                  {Object.entries(integ.details || {}).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-neutral-500">{k}:</span>
                      <span className="text-neutral-300 truncate max-w-xs">{String(v)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#222] flex items-center justify-between">
                <span className="text-[11px] text-neutral-500">
                  {bi('حالة المراقبة: نشطة', 'Monitoring: Active')}
                </span>
                <button
                  onClick={() => handleTestPing(integ.id)}
                  disabled={testingId === integ.id}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#222] hover:bg-[#333] text-[#C6A15B] text-xs font-semibold transition-colors"
                >
                  <Send className="w-3 h-3" />
                  <span>{testingId === integ.id ? bi('جاري الفحص...', 'Pinging...') : bi('إرسال إشارة فحص Ping', 'Send Test Ping')}</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Recent Dispatches Log */}
      <div className="bg-[#181818] rounded-2xl border border-[#262626] p-6">
        <h2 className="text-base font-bold text-white mb-4">
          {bi('سجل الإشعارات الخارجية الصادرة (Dispatch Log)', 'External Notification Dispatch Log')}
        </h2>
        <div className="divide-y divide-[#222]">
          {recentLogs.length === 0 ? (
            <div className="py-6 text-center text-neutral-500 text-xs">
              {bi('لا توجد إشعارات سابقة', 'No previous dispatches')}
            </div>
          ) : (
            recentLogs.map((log: any) => (
              <div key={log.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-white capitalize">{log.channel} Notification</span>
                  <span className="text-neutral-500 block text-[11px]">
                    {bi('الوجهة:', 'To:')} {log.recipient} • {bi('الحدث:', 'Event:')} {log.event}
                  </span>
                </div>
                <div className="text-end">
                  <span className="inline-block text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono">
                    {log.status}
                  </span>
                  <span className="text-neutral-500 block text-[10px] mt-0.5">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
