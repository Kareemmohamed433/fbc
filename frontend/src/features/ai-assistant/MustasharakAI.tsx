import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  X,
  Send,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  Maximize2,
  Minimize2,
  AlertCircle,
  MessageCircle
} from 'lucide-react';
import { aiApi } from '../../services/api';
import { Language } from '../../types';
import { SafeMarkdownText } from '../../components/common/SafeMarkdownText';

interface WhatsappAction {
  label: string;
  url: string;
  phone?: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  whatsappAction?: WhatsappAction;
}

interface MustasharakAIProps {
  lang?: Language;
}

function getOrCreateSessionId(): string {
  const key = 'fbc_public_ai_session';
  try {
    let existing = sessionStorage.getItem(key);
    if (!existing) {
      existing = `pub_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return `pub_${Date.now()}`;
  }
}

export const MustasharakAI: React.FC<MustasharakAIProps> = ({ lang = 'ar' }) => {
  const isEn = lang === 'en';
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sessionIdRef = useRef<string>(getOrCreateSessionId());
  const isSubmittingRef = useRef<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 200);
    }
  }, [isOpen]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isLoading || isSubmittingRef.current) return;

    isSubmittingRef.current = true;
    setError(null);
    setInputMessage('');

    const userMsg: Message = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: Date.now()
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setIsLoading(true);

    try {
      const historyPayload = newHistory.map(m => ({ role: m.role, content: m.content }));
      const res = await aiApi.chat(text, historyPayload, sessionIdRef.current);

      const assistantMsg: Message = {
        id: `msg_a_${Date.now()}`,
        role: 'assistant',
        content: res.message,
        timestamp: Date.now(),
        whatsappAction: res.whatsappAction
      };

      setMessages(prev => [...prev, assistantMsg]);
    } catch (err: any) {
      setError(
        err.message ||
          (isEn
            ? 'Public AI assistant is temporarily unavailable. Please try again.'
            : 'تعذر الاتصال بالمساعد العام حالياً، يرجى المحاولة بعد لحظات.')
      );
    } finally {
      setIsLoading(false);
      isSubmittingRef.current = false;
    }
  };

  const handleCopy = (content: string, id: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleResetChat = () => {
    setMessages([]);
    setError(null);
    const nextId = `pub_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    sessionIdRef.current = nextId;
    try {
      sessionStorage.setItem('fbc_public_ai_session', nextId);
    } catch {}
  };

  const suggestedQuestions = isEn
    ? [
        'What services does F.B.C CONSULTING provide?',
        'Which business sectors do you support?',
        'What are the subscription plans and pricing?',
        'How does the diagnostic assessment work?',
        'How can I book a consultation via WhatsApp?'
      ]
    : [
        'إيه الخدمات اللي بتقدموها؟',
        'إيه القطاعات اللي بتشتغلوا فيها؟',
        'أسعار الاشتراكات كام وإيه الفرق بين الباقات؟',
        'يعني إيه الفحص التشخيصي وإزاي أشترك؟',
        'عايز أتواصل مع فريق F.B.C عبر واتساب.'
      ];

  return (
    <>
      {/* Floating Trigger Button - Pinned Bottom-Left */}
      <div className="fixed bottom-6 left-6 z-40 flex items-center gap-3" dir="ltr">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`w-14 h-14 rounded-full flex items-center justify-center bg-gold-metallic text-[#070709] shadow-gold-md hover:shadow-gold-lg hover:scale-105 active:scale-95 transition-all duration-300 relative group ai-breathing-glow ${
            isOpen ? 'rotate-90' : ''
          }`}
          aria-label="مستشارك الذكي"
        >
          {isOpen ? (
            <X className="w-6 h-6" />
          ) : (
            <>
              <Bot className="w-7 h-7" />
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-[#070709]" />
            </>
          )}
        </button>

        {!isOpen && (
          <div
            dir={isEn ? 'ltr' : 'rtl'}
            onClick={() => setIsOpen(true)}
            className="hidden sm:flex items-center gap-2 bg-[#0c0c10]/95 text-ivory-100 px-4 py-2 rounded-full border border-[var(--border-subtle)] shadow-gold-sm backdrop-blur-md animate-fadeIn cursor-pointer hover:border-[#dfba73]/40 transition-colors"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-sm font-semibold text-[#dfba73]">
              {isEn ? 'MUSTASHARAK AI' : 'مستشارك الذكي'}
            </span>
          </div>
        )}
      </div>

      {/* Chat Window Modal */}
      {isOpen && (
        <div
          dir={isEn ? 'ltr' : 'rtl'}
          className={`fixed z-50 transition-all duration-300 flex flex-col bg-[#070709] border border-[var(--border-subtle)] shadow-dark-card overflow-hidden ${
            isExpanded
              ? 'inset-2 sm:inset-6 rounded-2xl'
              : 'bottom-24 left-4 sm:left-6 w-[94vw] sm:w-[460px] h-[620px] max-h-[85vh] rounded-2xl'
          }`}
        >
          {/* Header */}
          <div className="bg-[#0c0c10] border-b border-[var(--border-subtle)] px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#dfba73]/10 border border-[#dfba73]/30 flex items-center justify-center text-accent-gold">
                <Bot className="w-6 h-6" />
              </div>
              <div className="text-start">
                <h3 className="text-sm sm:text-base font-bold text-ivory-100 flex items-center gap-2 font-heading">
                  <span>مستشارك | MUSTASHARAK AI</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                </h3>
                <p className="text-xs text-[#dfba73]/90 truncate max-w-[240px]">
                  {isEn
                    ? 'F.B.C CONSULTING Public Advisor'
                    : 'المستشار العام لـ F.B.C CONSULTING'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleResetChat}
                className="p-2 rounded-lg text-ivory-400 hover:text-[#dfba73] hover:bg-[#121216]"
                title={isEn ? 'New Conversation' : 'محادثة جديدة'}
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="hidden sm:flex p-2 rounded-lg text-ivory-400 hover:text-[#dfba73] hover:bg-[#121216]"
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-lg text-ivory-400 hover:text-white hover:bg-[#121216]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {messages.length === 0 && (
              <div className="space-y-4 animate-fadeIn">
                <div className="p-4 rounded-2xl bg-[#0c0c10] border border-[var(--border-subtle)] text-xs text-ivory-200 leading-relaxed space-y-2">
                  <div className="flex items-center gap-2 text-accent-gold font-bold">
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {isEn
                        ? 'Welcome! I am Mustasharak AI from F.B.C'
                        : 'أهلاً بك! أنا مستشارك الذكي من F.B.C'}
                    </span>
                  </div>
                  <p>
                    {isEn
                      ? 'Ask me about F.B.C CONSULTING services, supported industries, CGI-OS™ diagnostic assessment, current plans & pricing, or how to contact our team.'
                      : 'أقدر أساعدك في التعرف على خدمات F.B.C CONSULTING، القطاعات المخدومة، آلية الفحص التشخيصي CGI-OS™، باقات الاشتراك والأسعار، وكيفية البدء أو التواصل معنا.'}
                  </p>
                </div>

                <div className="space-y-2">
                  <span className="text-[11px] font-mono text-ivory-400 block px-1">
                    {isEn ? 'Suggested questions:' : 'أسئلة مقترحة للبدء:'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestedQuestions.map((q, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSendMessage(q)}
                        className="text-xs bg-[#0c0c10] border border-[var(--border-subtle)] hover:border-[#dfba73] text-ivory-300 hover:text-white px-3 py-1.5 rounded-full transition-colors text-start"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {messages.map((m) => {
              const isUser = m.role === 'user';
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1.5`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                      isUser
                        ? 'bg-gold-metallic text-[#070709] font-medium rounded-br-none whitespace-pre-line'
                        : 'bg-[#0c0c10] border border-[var(--border-subtle)] text-ivory-100 rounded-bl-none'
                    }`}
                  >
                    {isUser ? m.content : <SafeMarkdownText text={m.content} />}
                  </div>

                  {!isUser && m.whatsappAction?.url && (
                    <a
                      href={m.whatsappAction.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/70 border border-emerald-500/40 text-emerald-300 text-xs font-semibold transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{m.whatsappAction.label || 'تواصل مع فريق F.B.C عبر واتساب'}</span>
                    </a>
                  )}

                  {!isUser && (
                    <button
                      type="button"
                      onClick={() => handleCopy(m.content, m.id)}
                      className="text-[10px] text-ivory-500 hover:text-accent-gold flex items-center gap-1 px-1"
                    >
                      {copiedId === m.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>{isEn ? 'Copied!' : 'تم النسخ!'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>{isEn ? 'Copy response' : 'نسخ الإجابة'}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-center gap-2 p-3 rounded-2xl bg-[#0c0c10] border border-[var(--border-subtle)] w-fit text-accent-gold text-xs">
                <span className="w-2 h-2 rounded-full bg-[#dfba73] animate-ping" />
                <span>{isEn ? 'Mustasharak is thinking...' : 'مستشارك يراجع المعلومات ويجهز الرد...'}</span>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <div className="p-4 bg-[#0c0c10] border-t border-[var(--border-subtle)]">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-end gap-2"
            >
              <textarea
                ref={inputRef}
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={
                  isEn
                    ? 'Ask about services, pricing, or sectors...'
                    : 'اكتب استفسارك هنا (مثال: أسعار الاشتراكات كام؟)...'
                }
                rows={1}
                disabled={isLoading}
                className="flex-1 bg-[#070709] text-ivory-100 text-xs sm:text-sm rounded-xl px-4 py-3 border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none resize-none placeholder:text-ivory-500"
              />

              <button
                type="submit"
                disabled={!inputMessage.trim() || isLoading}
                className="w-11 h-11 rounded-xl bg-gold-metallic text-[#070709] flex items-center justify-center font-bold hover:brightness-105 disabled:opacity-40 transition-all shrink-0"
                title={isEn ? 'Send' : 'إرسال'}
              >
                <Send className={`w-4 h-4 ${isEn ? '' : 'rtl:rotate-180'}`} />
              </button>
            </form>

            <p className="text-[10px] text-center text-ivory-500 mt-2 font-mono">
              {isEn
                ? 'Public advisor grounded in verified F.B.C data. Log in for your Private Client AI.'
                : 'مستشارك العام يعتمد على المعرفة الرسمية لـ F.B.C CONSULTING. لمناقشة تقريرك الخاص، استخدم «مستشارك الذكي» داخل البوابة.'}
            </p>
          </div>
        </div>
      )}
    </>
  );
};
