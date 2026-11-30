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
  AlertCircle
} from 'lucide-react';
import { aiApi } from '../../services/api';
import { Language } from '../../types';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

interface MustasharakAIProps {
  lang?: Language;
}

export const MustasharakAI: React.FC<MustasharakAIProps> = ({ lang = 'ar' }) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 200);
    }
  }, [isOpen]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isLoading) return;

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
      const res = await aiApi.chat(text, historyPayload);

      const assistantMsg: Message = {
        id: `msg_a_${Date.now()}`,
        role: 'assistant',
        content: res.message,
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, assistantMsg]);
    } catch (err: any) {
      setError(err.message || 'فشل الاتصال بالمستشار الذكي، يرجى المحاولة لاحقاً');
    } finally {
      setIsLoading(false);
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
  };

  const suggestedQuestions = [
    "هو التقرير بتاعي خلص؟",
    "إزاي أبدأ الفحص التشغيلي؟",
    "اشتراكي هينتهي إمتى؟",
    "عايز أكلم خدمة العملاء أو الدعم الفني.",
    "إيه الفرق بين باقات F.B.C؟"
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
            dir="rtl"
            onClick={() => setIsOpen(true)}
            className="hidden sm:flex items-center gap-2 bg-[#0c0c10]/95 text-ivory-100 px-4 py-2 rounded-full border border-[var(--border-subtle)] shadow-gold-sm backdrop-blur-md animate-fadeIn cursor-pointer hover:border-[#dfba73]/40 transition-colors"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-sm font-semibold text-[#dfba73]">
              مستشارك الذكي
            </span>
          </div>
        )}
      </div>

      {/* Chat Window Modal */}
      {isOpen && (
        <div
          dir="rtl"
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
                  المستشار التجاري والذكي لـ F.B.C CONSULTING
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handleResetChat}
                className="p-2 rounded-lg text-ivory-400 hover:text-[#dfba73] hover:bg-[#121216]"
                title="محادثة جديدة"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="hidden sm:flex p-2 rounded-lg text-ivory-400 hover:text-[#dfba73] hover:bg-[#121216]"
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>

              <button
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-lg text-ivory-400 hover:text-white hover:bg-[#121216]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {/* Welcome Bubble if no messages */}
            {messages.length === 0 && (
              <div className="space-y-4 animate-fadeIn">
                <div className="p-4 rounded-2xl bg-[#0c0c10] border border-[var(--border-subtle)] text-xs text-ivory-200 leading-relaxed space-y-2">
                  <div className="flex items-center gap-2 text-accent-gold font-bold">
                    <Sparkles className="w-4 h-4" />
                    <span>أهلاً بك! أنا مستشارك الذكي من F.B.C</span>
                  </div>
                  <p>
                    أقدر أساعدك في متابعة فحص شركتك، الاستفسار عن باقتك الحالية، موعد صدور التقرير، أو الإجابة على أي سؤال يخص وقف تسرب الإيرادات.
                  </p>
                </div>

                <div className="space-y-2">
                  <span className="text-[11px] font-mono text-ivory-400 block px-1">
                    أسئلة مقترحة للبدء:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestedQuestions.map((q, idx) => (
                      <button
                        key={idx}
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

            {/* Render Messages */}
            {messages.map((m) => {
              const isUser = m.role === 'user';
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                      isUser
                        ? 'bg-gold-metallic text-[#070709] font-medium rounded-br-none'
                        : 'bg-[#0c0c10] border border-[var(--border-subtle)] text-ivory-100 rounded-bl-none'
                    }`}
                  >
                    {m.content}
                  </div>

                  {!isUser && (
                    <button
                      onClick={() => handleCopy(m.content, m.id)}
                      className="text-[10px] text-ivory-500 hover:text-accent-gold flex items-center gap-1 px-1"
                    >
                      {copiedId === m.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>تم النسخ!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>نسخ الإجابة</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}

            {/* Loading Indicator */}
            {isLoading && (
              <div className="flex items-center gap-2 p-3 rounded-2xl bg-[#0c0c10] border border-[var(--border-subtle)] w-fit text-accent-gold text-xs">
                <span className="w-2 h-2 rounded-full bg-[#dfba73] animate-ping" />
                <span>مستشارك يحلل استفسارك ويراجع البيانات...</span>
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
                placeholder="اكتب استفسارك هنا (مثال: هو التقرير بتاعي خلص؟)..."
                rows={1}
                disabled={isLoading}
                className="flex-1 bg-[#070709] text-ivory-100 text-xs sm:text-sm rounded-xl px-4 py-3 border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none resize-none placeholder:text-ivory-500"
              />

              <button
                type="submit"
                disabled={!inputMessage.trim() || isLoading}
                className="w-11 h-11 rounded-xl bg-gold-metallic text-[#070709] flex items-center justify-center font-bold hover:brightness-105 disabled:opacity-40 transition-all shrink-0"
                title="إرسال"
              >
                <Send className="w-4 h-4 rtl:rotate-180" />
              </button>
            </form>

            <p className="text-[10px] text-center text-ivory-500 mt-2 font-mono">
              مستشارك مرتبط بقاعدة بيانات F.B.C الرسمية ويقدم ردوداً موجهة بحسب باقة واشتراك شركتك.
            </p>
          </div>
        </div>
      )}
    </>
  );
};
