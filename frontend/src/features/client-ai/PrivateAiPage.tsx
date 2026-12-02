import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Send,
  Plus,
  Trash2,
  Clock,
  ShieldCheck,
  AlertCircle,
  RotateCcw,
  BookOpen,
  Lock,
} from 'lucide-react';
import { clientAiApi } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { SafeMarkdownText } from '../../components/common/SafeMarkdownText';

interface PrivateAiPageProps {
  onNavigate?: (page: string) => void;
  selectedReportId?: string;
}

const STARTER_PROMPTS_AR = [
  'ما أهم المشكلات التي اكتشفها التقرير؟',
  'ما أهم فرص النمو لشركتي؟',
  'ما أولويات التحسين التي تنصحني بها؟',
  'اشرح لي هذه التوصية بالتفصيل.',
  'ما المؤشرات المالية والتشغيلية التي يجب أن أتابعها؟',
  'كيف أبدأ في تنفيذ خطة التحسين في أول 30 يوماً؟'
];

const STARTER_PROMPTS_EN = [
  'What are the key issues identified in the report?',
  'What are the biggest growth opportunities for my company?',
  'Which improvement priorities do you recommend first?',
  'Explain this recommendation in detail.',
  'Which financial and operational KPIs should I track?',
  'How do I start executing the improvement plan in the first 30 days?'
];

export const PrivateAiPage: React.FC<PrivateAiPageProps> = ({ onNavigate, selectedReportId }) => {
  const { user } = useAuth();
  const { lang, dir, bi, formatDate, formatNumber } = useLanguage();
  const [statusData, setStatusData] = useState<any>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState<boolean>(true);

  // Conversations & Chat
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [activeConv, setActiveConv] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [selectedReportFilter, setSelectedReportFilter] = useState<string>(selectedReportId || '');

  // Source Preview Modal
  const [activeSource, setActiveSource] = useState<any>(null);

  const isSendingRef = useRef<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    try {
      setIsLoadingStatus(true);
      const res = await clientAiApi.getStatus();
      setStatusData(res);
      if (res.available) {
        fetchConversations();
      }
    } catch (err) {
      console.error('Failed to fetch private AI status', err);
    } finally {
      setIsLoadingStatus(false);
    }
  };

  const fetchConversations = async () => {
    try {
      const res = await clientAiApi.getConversations();
      const list = res.conversations || [];
      setConversations(list);
      if (list.length > 0) {
        loadConversation(list[0].id);
      } else {
        handleNewConversation();
      }
    } catch (err) {
      console.error('Failed to load conversations', err);
    }
  };

  const loadConversation = async (convId: string) => {
    try {
      setActiveConvId(convId);
      const res = await clientAiApi.getConversation(convId);
      setActiveConv(res.conversation);
      setMessages(res.conversation?.messages || []);
      if (res.conversation?.reportId) {
        setSelectedReportFilter(res.conversation.reportId);
      }
    } catch (err) {
      console.error('Failed to load conversation details', err);
    }
  };

  const handleNewConversation = async () => {
    try {
      const title = `${bi('جلسة استشارية', 'Advisory Session')} (${formatDate(new Date().toISOString())})`;
      const res = await clientAiApi.createConversation({
        title,
        reportId: selectedReportFilter || undefined
      });
      const newConv = res.conversation;
      setConversations(prev => [newConv, ...prev]);
      setActiveConvId(newConv.id);
      setActiveConv(newConv);
      setMessages([]);
    } catch (err) {
      console.error('Failed to create new conversation', err);
    }
  };

  const handleDeleteConversation = async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(bi('هل أنت متأكد من حذف هذه الجلسة الاستشارية؟', 'Are you sure you want to delete this advisory session?'))) return;
    try {
      await clientAiApi.deleteConversation(convId);
      const remaining = conversations.filter(c => c.id !== convId);
      setConversations(remaining);
      if (activeConvId === convId) {
        if (remaining.length > 0) {
          loadConversation(remaining[0].id);
        } else {
          setActiveConvId(null);
          setActiveConv(null);
          setMessages([]);
        }
      }
    } catch (err) {
      alert(bi('فشل حذف المحادثة', 'Failed to delete conversation'));
    }
  };

  const handleClearMessages = async () => {
    if (!activeConvId || !window.confirm(bi('هل ترغب في مسح رسائل هذه الجلسة والبدء من جديد؟', 'Clear messages in this session and start fresh?'))) return;
    try {
      await clientAiApi.clearConversation(activeConvId);
      setMessages([]);
    } catch (err) {
      alert(bi('فشل مسح المحادثة', 'Failed to clear conversation'));
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isSending || isSendingRef.current) return;

    isSendingRef.current = true;
    setSendError(null);
    const tempId = `temp_${Date.now()}`;

    try {
      let convId = activeConvId;
      if (!convId) {
        const res = await clientAiApi.createConversation({
          title: text.slice(0, 30),
          reportId: selectedReportFilter || undefined
        });
        convId = res.conversation.id;
        setActiveConvId(convId);
        setActiveConv(res.conversation);
        setConversations(prev => [res.conversation, ...prev]);
      }

      const optimisticUserMsg = {
        id: tempId,
        role: 'user',
        content: text,
        createdAt: new Date().toISOString()
      };
      setMessages(prev => [...prev, optimisticUserMsg]);
      setIsSending(true);

      const res = await clientAiApi.sendMessage(convId, text);
      setInputMessage('');
      setMessages(prev => [...prev, res.message]);
      fetchConversations();
    } catch (err: any) {
      // Remove optimistic unsent turn and preserve user's input text
      setMessages(prev => prev.filter(m => m.id !== tempId));
      if (!textToSend) {
        setInputMessage(text);
      }

      if (err?.status === 429) {
        const waitSec = err?.data?.retryAfter;
        const rateMsg = waitSec
          ? bi(
              `تم تجاوز حد الطلبات المؤقت لخدمة الذكاء الاصطناعي. يرجى الانتظار ${Math.ceil(waitSec)} ثانية ثم إعادة المحاولة (تم الاحتفاظ برسالتك).`,
              `AI service rate limit reached. Please wait ${Math.ceil(waitSec)} seconds and try again (your message has been preserved).`
            )
          : bi(
              'تم تجاوز حد الطلبات المؤقت لخدمة الذكاء الاصطناعي. يرجى الانتظار لحظات ثم إعادة المحاولة (تم الاحتفاظ برسالتك).',
              'AI service rate limit reached. Please wait a moment and try again (your message has been preserved).'
            );
        setSendError(rateMsg);
      } else {
        setSendError(
          err.message ||
            bi(
              'فشل إرسال السؤال للمستشار الذكي. يرجى المحاولة مرة أخرى.',
              'Failed to send message to Private AI Advisor. Please try again.'
            )
        );
      }
    } finally {
      setIsSending(false);
      isSendingRef.current = false;
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  if (isLoadingStatus) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[450px]">
        <div className="w-10 h-10 border-2 border-[#C6A15B] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-mono text-[#C6A15B]">
          {bi('جاري تهيئة بيئة المستشار الخاص والتحقق من التراخيص المشفرة...', 'Initializing Private AI Advisor & verifying encrypted access...')}
        </p>
      </div>
    );
  }

  // Locked State if no approved reports
  if (!statusData?.available) {
    return (
      <div className="rounded-3xl p-8 sm:p-12 bg-[#141414] border border-[#252525] text-center max-w-2xl mx-auto my-8 space-y-6 animate-fade-in shadow-2xl">
        <div className="w-20 h-20 rounded-3xl bg-[#C6A15B]/10 border border-[#C6A15B]/20 text-[#C6A15B] flex items-center justify-center mx-auto shadow-inner">
          <Lock className="w-10 h-10 text-[#C6A15B]" />
        </div>

        <div className="space-y-2">
          <span className="text-xs font-mono uppercase tracking-widest text-[#C6A15B]">
            PRIVATE BUSINESS CONSULTANT • MULTI-TENANT ISOLATED
          </span>
          <h2 className="text-2xl font-extrabold text-white font-heading">
            {bi('مستشارك الذكي بانتظار اعتماد التقرير التشخيصي', 'Your Private AI Advisor Awaits Report Approval')}
          </h2>
          <p className="text-sm text-neutral-400 leading-relaxed max-w-lg mx-auto">
            {bi(
              'حرصاً على أعلى درجات الدقة والخصوصية، يتم ربط المستشار الذكي الخاص بشركتك حصرياً بالبيانات المعتمدة الواردة في تقرير الفحص التشخيصي المعتمد من قبل خبراء F.B.C.',
              'For maximum precision and confidentiality, your Private AI Advisor is connected exclusively to your certified F.B.C diagnostic report data.'
            )}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#0D0D0D] border border-[#222] text-xs text-neutral-300 text-start space-y-2">
          <div className="flex items-center gap-2 font-bold text-[#C6A15B]">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>{bi('معايير أمان بيانات شركتك:', 'Your Company Data Security Standards:')}</span>
          </div>
          <p className="text-[11px] text-neutral-400 leading-relaxed">
            {lang === 'en' ? (
              <>
                • Scoped RAG retrieval prevents any other client from accessing your reports.<br />
                • Public models are never trained on your company secrets or financial data.<br />
                • Your advisor activates automatically once the lead consultant approves your report.
              </>
            ) : (
              <>
                • نموذج استرجاع مشفر (Scoped RAG) يمنع وصول أي عميل آخر لتقاريرك.<br />
                • لا يتم تدريب النماذج العامة على أسرار شركتك أو بياناتك المالية.<br />
                • يتم تفعيل المستشار فوراً وبشكل تلقائي بمجرد اعتماد المستشار المسؤول للتقرير.
              </>
            )}
          </p>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          {onNavigate && (
            <button
              onClick={() => onNavigate('tracking')}
              className="px-6 py-3 rounded-xl bg-[#C6A15B] hover:bg-[#dfba73] text-black font-bold text-xs transition-all shadow-md"
            >
              {bi('متابعة حالة الفحص التشخيصي', 'Track Diagnostic Audit')}
            </button>
          )}
          {onNavigate && (
            <button
              onClick={() => onNavigate('reports')}
              className="px-6 py-3 rounded-xl bg-[#202020] hover:bg-[#282828] text-white font-semibold text-xs transition-all border border-[#333]"
            >
              {bi('الانتقال إلى تقاريري', 'Go to My Reports')}
            </button>
          )}
        </div>
      </div>
    );
  }

  const starterPrompts = lang === 'en' ? STARTER_PROMPTS_EN : STARTER_PROMPTS_AR;

  return (
    <div className="h-[calc(100vh-140px)] min-h-[580px] flex flex-col md:flex-row rounded-3xl bg-[#121212] border border-[#242424] overflow-hidden shadow-2xl animate-fade-in text-xs">
      {/* 1. Sidebar: Sessions & Report Scoping */}
      <div className="w-full md:w-80 bg-[#161616] border-b md:border-b-0 md:border-e border-[#242424] flex flex-col shrink-0">
        {/* Header */}
        <div className="p-4 border-b border-[#242424] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#C6A15B]/15 text-[#C6A15B] flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <span className="font-bold text-white text-sm font-heading">
                {bi('مستشارك الذكي', 'Private AI Advisor')}
              </span>
            </div>
            <button
              type="button"
              onClick={handleNewConversation}
              className="px-3 py-1.5 rounded-xl bg-[#C6A15B] hover:bg-[#dfba73] text-black font-bold flex items-center gap-1 shadow-sm transition-all"
              title={bi('بدء جلسة استشارية جديدة', 'Start new advisory session')}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{bi('جلسة جديدة', 'New Session')}</span>
            </button>
          </div>

          {/* Report Scope Selector */}
          <div>
            <label className="text-[11px] text-neutral-400 block mb-1 font-mono">
              {bi('نطاق التقرير المعتمد:', 'Approved Report Scope:')}
            </label>
            <select
              value={selectedReportFilter}
              onChange={(e) => setSelectedReportFilter(e.target.value)}
              className="w-full bg-[#101010] border border-[#2D2D2D] text-white px-2.5 py-1.5 rounded-xl focus:outline-none focus:border-[#C6A15B] text-xs font-mono"
            >
              <option value="">
                {bi(
                  `كافة التقارير المعتمدة لشركتك (${formatNumber(statusData.approvedReportsCount)})`,
                  `All Approved Company Reports (${formatNumber(statusData.approvedReportsCount)})`
                )}
              </option>
              {statusData.reports?.map((r: any) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.reportNumber})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          <span className="text-[10px] font-mono uppercase text-neutral-500 px-2 block mb-1">
            {bi('سجل الجلسات الاستشارية', 'Advisory Sessions')}
          </span>
          {conversations.length === 0 ? (
            <div className="p-4 text-center text-neutral-500 italic">
              {bi('لا توجد جلسات سابقة. انقر على «جلسة جديدة» للبدء.', 'No previous sessions. Click "New Session" to start.')}
            </div>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                onClick={() => loadConversation(conv.id)}
                className={`p-2.5 rounded-xl cursor-pointer flex items-center justify-between group transition-all border ${activeConvId === conv.id
                    ? 'bg-[#201D16] border-[#C6A15B]/50 text-white font-semibold'
                    : 'bg-[#121212]/50 border-transparent hover:bg-[#1A1A1A] text-neutral-300'
                  }`}
              >
                <div className="min-w-0 flex-1 pe-2">
                  <div className="truncate text-xs">{conv.title}</div>
                  <div className="text-[10px] text-neutral-500 font-mono flex items-center gap-1.5 mt-0.5">
                    <Clock className="w-2.5 h-2.5 text-[#C6A15B]" />
                    <span>{conv.createdAt ? formatDate(conv.createdAt) : bi('اليوم', 'Today')}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => handleDeleteConversation(conv.id, e)}
                  className="opacity-0 group-hover:opacity-100 p-1 text-neutral-500 hover:text-red-400 transition-opacity rounded"
                  title={bi('حذف الجلسة', 'Delete session')}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Security badge at bottom */}
        <div className="p-3 border-t border-[#242424] bg-[#121212] flex items-center gap-2 text-[10px] text-neutral-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="truncate">
            {bi('محادثة معزولة ومحمية بالكامل لشركتك فقط', 'Isolated & encrypted chat for your company only')}
          </span>
        </div>
      </div>

      {/* 2. Main Chat Area */}
      <div className="flex-1 flex flex-col bg-[#0F0F0F] relative">
        {/* Chat Header */}
        <div className="px-5 py-3.5 border-b border-[#242424] bg-[#141414] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-bold text-white text-sm truncate font-heading flex items-center gap-2">
              <span>{activeConv?.title || bi('جلسة استشارية خاصة', 'Private Advisory Session')}</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#C6A15B]/15 text-[#C6A15B] border border-[#C6A15B]/30 shrink-0">
                PRIVATE AI
              </span>
            </h3>
            <p className="text-[11px] text-neutral-400 truncate">
              {bi(
                `مستشار الأعمال الاستراتيجي المرتبط بتقارير فحص شركة ${user?.company?.companyName || user?.fullName}`,
                `Strategic business advisor connected to reports for ${user?.company?.companyName || user?.fullName}`
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClearMessages}
              disabled={messages.length === 0}
              className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-[#222] transition-colors disabled:opacity-30"
              title={bi('مسح رسائل هذه الجلسة', 'Clear session messages')}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Message Feed */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center max-w-lg mx-auto text-center space-y-5 my-auto">
              <div className="w-14 h-14 rounded-2xl bg-[#C6A15B]/10 border border-[#C6A15B]/20 text-[#C6A15B] flex items-center justify-center shadow-inner">
                <Sparkles className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-base font-bold text-white font-heading">
                  {bi('مرحباً بك! أنا مستشارك الذكي الخاص', 'Welcome! I am your Private AI Advisor')}
                </h4>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  {bi(
                    'يمكنك سؤالي عن نتائج تقريرك، مواضع تسرب الإيراد، التوصيات ذات الأولوية، أو كيفية البدء في خطة التنفيذ.',
                    'Ask me about your report results, revenue leakage points, priority recommendations, or how to start your execution plan.'
                  )}
                </p>
              </div>

              {/* Starter Prompt Chips */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full pt-2">
                {starterPrompts.map((prompt, i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={isSending}
                    onClick={() => handleSendMessage(prompt)}
                    className="p-2.5 rounded-xl bg-[#161616] border border-[#262626] hover:border-[#C6A15B]/60 text-neutral-300 hover:text-white text-xs text-start transition-all leading-normal disabled:opacity-50"
                  >
                    «{prompt}»
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={msg.id || idx}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role !== 'user' && (
                  <div className="w-8 h-8 rounded-xl bg-[#C6A15B]/20 text-[#C6A15B] border border-[#C6A15B]/30 flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-2xl rounded-2xl p-4 space-y-2.5 text-xs leading-relaxed ${msg.role === 'user'
                      ? 'bg-[#24211A] border border-[#C6A15B]/40 text-white'
                      : 'bg-[#181818] border border-[#282828] text-neutral-200'
                    }`}
                >
                  {msg.role === 'user' ? (
                    <div className="whitespace-pre-line">{msg.content}</div>
                  ) : (
                    <SafeMarkdownText text={msg.content} />
                  )}

                  {/* Verified Sources Citations */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="pt-2 border-t border-[#262626] space-y-1.5">
                      <span className="text-[10px] text-[#C6A15B] font-mono block">
                        {bi('المصادر المعتمدة من التقرير:', 'Verified Report Sources:')}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.sources.map((src: any, sIdx: number) => (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() => setActiveSource(src)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#101010] border border-[#303030] text-[10px] text-neutral-300 hover:text-[#C6A15B] hover:border-[#C6A15B]/50 transition-colors"
                          >
                            <BookOpen className="w-3 h-3 text-[#C6A15B]" />
                            <span>{bi('صفحة', 'Page')} {formatNumber(src.pageNumber)}</span>
                            {src.sectionTitle && <span className="opacity-60 truncate max-w-[100px]">({src.sectionTitle})</span>}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {isSending && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-xl bg-[#C6A15B]/20 text-[#C6A15B] border border-[#C6A15B]/30 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 animate-spin" />
              </div>
              <div className="p-3.5 rounded-2xl bg-[#181818] border border-[#282828] flex items-center gap-2 text-xs text-neutral-400">
                <div className="w-2 h-2 rounded-full bg-[#C6A15B] animate-pulse" />
                <span>
                  {bi('جاري استرجاع فقرات التقرير وتوليد الإجابة الاستشارية المؤصلة...', 'Retrieving report context and generating grounded advisory response...')}
                </span>
              </div>
            </div>
          )}

          {sendError && (
            <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{sendError}</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-3 sm:p-4 bg-[#141414] border-t border-[#242424]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              disabled={isSending}
              placeholder={bi('اطرح استفسارك الاستشاري حول التقرير وتوصيات التحسين...', 'Ask your advisory question about the report and recommendations...')}
              className="flex-1 bg-[#0A0A0A] border border-[#2E2E2E] rounded-xl px-4 py-3 text-white text-xs placeholder:text-neutral-500 focus:outline-none focus:border-[#C6A15B] transition-colors"
            />
            <button
              type="submit"
              disabled={isSending || !inputMessage.trim()}
              className="p-3 rounded-xl bg-[#C6A15B] hover:bg-[#dfba73] text-black font-bold disabled:opacity-40 transition-all shrink-0"
              title={bi('إرسال', 'Send')}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Source Excerpt Modal */}
      {activeSource && (
        <div dir={dir} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in text-xs">
          <div className="bg-[#181818] border border-[#333] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#262626] pb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#C6A15B]" />
                <h4 className="font-bold text-white text-sm">
                  {bi(`المصدر المعتمد من التقرير (صفحة ${formatNumber(activeSource.pageNumber)})`, `Verified Report Source (Page ${formatNumber(activeSource.pageNumber)})`)}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveSource(null)}
                className="text-neutral-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] text-neutral-400 font-mono">
                {bi('التقرير:', 'Report:')} <strong className="text-white">{activeSource.reportTitle}</strong>
                {activeSource.sectionTitle && <span> • {bi('المحور:', 'Section:')} {activeSource.sectionTitle}</span>}
              </div>
              <div className="p-3.5 bg-[#101010] border border-[#222] rounded-xl text-neutral-300 leading-relaxed font-mono text-[11px] whitespace-pre-line">
                {activeSource.excerpt}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setActiveSource(null)}
                className="px-4 py-2 rounded-xl bg-[#222] hover:bg-[#333] text-neutral-200"
              >
                {bi('إغلاق', 'Close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
