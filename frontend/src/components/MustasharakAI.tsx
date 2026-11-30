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
import { Language, translations } from '../i18n/translations';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

interface MustasharakAIProps {
  lang: Language;
}

export const MustasharakAI: React.FC<MustasharakAIProps> = ({ lang }) => {
  const t = translations[lang];

  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [streamingContent, setStreamingContent] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string>('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Initialize or restore session ID
  useEffect(() => {
    let storedSession = sessionStorage.getItem('fbc_ai_session');
    if (!storedSession) {
      storedSession = `fbc_sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      sessionStorage.setItem('fbc_ai_session', storedSession);
    }
    setSessionId(storedSession);
  }, []);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingContent]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 200);
    }
  }, [isOpen]);

  // Send message handler with real SSE streaming
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isStreaming) return;

    setError(null);
    setInputMessage('');

    const userMessage: Message = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: Date.now()
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsStreaming(true);
    setStreamingContent('');

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          message: text,
          stream: true
        })
      });

      if (!response.ok) {
        let errData;
        try {
          errData = await response.json();
        } catch {
          errData = { error: `Server error HTTP ${response.status}` };
        }
        throw new Error(errData?.error || 'Failed to connect to Mustasharak AI');
      }

      if (!response.body) {
        throw new Error('ReadableStream not supported by response');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data:')) continue;
          if (trimmed === 'data: [DONE]') continue;

          try {
            const data = JSON.parse(trimmed.replace(/^data:\s*/, ''));
            if (data.type === 'delta' && data.content) {
              fullText += data.content;
              setStreamingContent(fullText);
            } else if (data.type === 'session' && data.sessionId) {
              setSessionId(data.sessionId);
              sessionStorage.setItem('fbc_ai_session', data.sessionId);
            } else if (data.type === 'error') {
              throw new Error(data.message || 'Stream error occurred');
            }
          } catch {
            // Ignore parse errors on heartbeat
          }
        }
      }

      // Finalize assistant message
      if (fullText) {
        const assistantMsg: Message = {
          id: `msg_a_${Date.now()}`,
          role: 'assistant',
          content: fullText,
          timestamp: Date.now()
        };
        setMessages((prev) => [...prev, assistantMsg]);
      }
    } catch (err: any) {
      console.error('Chat error:', err);
      setError(err?.message || 'Connection error. Please try again.');
    } finally {
      setIsStreaming(false);
      setStreamingContent('');
    }
  };

  // Copy to clipboard
  const handleCopy = (content: string, id: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // New conversation
  const handleNewConversation = () => {
    const newSession = `fbc_sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    setSessionId(newSession);
    sessionStorage.setItem('fbc_ai_session', newSession);
    setMessages([]);
    setStreamingContent('');
    setError(null);
  };

  // Simple Markdown renderer for clean bold, bullets, linebreaks
  const formatMarkdown = (content: string) => {
    const lines = content.split('\n');
    return lines.map((line, idx) => {
      // Bold text formatting: **text**
      const formattedLine = line.replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-ivory-50">$1</strong>');

      // Bullet points
      if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
        return (
          <li
            key={idx}
            className="ms-5 list-disc marker:text-[#dfba73] my-1 text-sm leading-relaxed"
            dangerouslySetInnerHTML={{ __html: formattedLine.replace(/^[-*]\s*/, '') }}
          />
        );
      }

      // Numbered items: 1. text
      if (/^\d+\.\s/.test(line.trim())) {
        return (
          <div
            key={idx}
            className="my-1.5 text-sm leading-relaxed text-ivory-100"
            dangerouslySetInnerHTML={{ __html: formattedLine }}
          />
        );
      }

      // Empty line spacer
      if (!line.trim()) {
        return <div key={idx} className="h-2" />;
      }

      return (
        <p
          key={idx}
          className="my-1 text-sm leading-relaxed text-ivory-100"
          dangerouslySetInnerHTML={{ __html: formattedLine }}
        />
      );
    });
  };

  return (
    <>
      {/* Floating Trigger Button - Pinned Bottom-Left */}
      <div className="fixed bottom-6 left-6 z-40 flex items-center gap-3" dir="ltr">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`w-14 h-14 rounded-full flex items-center justify-center bg-gold-metallic text-[#070709] shadow-gold-md hover:shadow-gold-lg hover:scale-105 active:scale-95 transition-all duration-300 relative group ai-breathing-glow ${
            isOpen ? 'rotate-90' : ''
          }`}
          aria-label={t.mustasharak.triggerTitle}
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
              {t.mustasharak.triggerTitle}
            </span>
          </div>
        )}
      </div>

      {/* Chat Window Modal */}
      {isOpen && (
        <div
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
                <h3 className="title-card font-bold text-ivory-100 flex items-center gap-2 font-heading text-sm sm:text-base">
                  <span>{t.mustasharak.chatHeader}</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                </h3>
                <p className="text-xs text-[#dfba73]/90 truncate max-w-[240px]">
                  {t.mustasharak.chatSubtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {/* New Conversation Button */}
              <button
                onClick={handleNewConversation}
                className="p-2 rounded-xl text-ivory-300 hover:text-[#dfba73] hover:bg-[#dfba73]/10 transition-colors"
                title={t.mustasharak.newChat}
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              {/* Expand Toggle (Desktop only) */}
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="hidden sm:block p-2 rounded-xl text-ivory-300 hover:text-[#dfba73] hover:bg-[#dfba73]/10 transition-colors"
                title={isExpanded ? 'Minimize' : 'Expand'}
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>

              {/* Close Button */}
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-xl text-ivory-300 hover:text-[#dfba73] hover:bg-[#dfba73]/10 transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Conversation History Area */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#070709]">
            {/* Welcome greeting banner */}
            <div className="p-5 rounded-2xl bg-[#0c0c10] border border-[var(--border-subtle)] text-sm text-ivory-200 text-start">
              <div className="flex items-center gap-2 text-accent-gold font-bold mb-2 font-heading text-base">
                <Sparkles className="w-4 h-4" />
                <span>{t.mustasharak.welcomeGreeting}</span>
              </div>
              <p className="text-paragraph text-sm leading-relaxed mb-4">
                {t.mustasharak.welcomeBody}
              </p>

              {/* Suggested conversation starters */}
              {messages.length === 0 && (
                <div className="mt-4 pt-4 border-t border-[var(--border-subtle)]">
                  <p className="text-xs font-semibold text-[#dfba73] mb-3 font-mono">
                    {t.mustasharak.suggestedTitle}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {t.mustasharak.prompts.map((prompt, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSendMessage(prompt)}
                        className="text-xs text-ivory-200 hover:text-[#dfba73] bg-[#121218] hover:bg-[#dfba73]/15 border border-[var(--border-subtle)] px-3 py-1.5 rounded-full transition-colors text-start"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Rendered Messages */}
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} group`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                      isUser
                        ? 'bg-gold-metallic text-[#070709] font-medium rounded-br-none'
                        : 'bg-[#0c0c10] border border-[var(--border-subtle)] text-ivory-100 rounded-bl-none'
                    }`}
                  >
                    {isUser ? msg.content : formatMarkdown(msg.content)}
                  </div>

                  {!isUser && (
                    <div className="flex items-center gap-2 mt-1 px-1">
                      <button
                        onClick={() => handleCopy(msg.content, msg.id)}
                        className="text-xs text-paragraph hover:text-[#dfba73] flex items-center gap-1 transition-colors"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>{t.mustasharak.copied}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{t.mustasharak.copy}</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Real-time Streaming Response Bubble */}
            {isStreaming && (
              <div className="flex flex-col items-start">
                <div className="max-w-[88%] rounded-2xl px-4 py-3 text-sm bg-[#0c0c10] border border-[var(--border-subtle)] text-ivory-100 rounded-bl-none">
                  {streamingContent ? (
                    formatMarkdown(streamingContent)
                  ) : (
                    <div className="flex items-center gap-2 text-accent-gold text-sm py-1">
                      <span className="w-2 h-2 rounded-full bg-[#dfba73] animate-ping" />
                      <span>{t.mustasharak.thinking}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-red-300 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{error}</span>
                </div>
                <button
                  onClick={() => handleSendMessage()}
                  className="px-2.5 py-1 bg-red-900/50 hover:bg-red-800/60 rounded text-xs font-mono text-red-200"
                >
                  Retry
                </button>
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
                placeholder={t.mustasharak.inputPlaceholder}
                rows={1}
                disabled={isStreaming}
                className="flex-1 bg-[#070709] text-ivory-100 text-sm rounded-xl px-4 py-3 border border-[var(--border-subtle)] focus:border-[#dfba73] focus:outline-none resize-none placeholder:text-ivory-400/50 disabled:opacity-50"
              />

              <button
                type="submit"
                disabled={!inputMessage.trim() || isStreaming}
                className="w-11 h-11 rounded-xl bg-gold-metallic text-[#070709] flex items-center justify-center font-bold hover:brightness-105 disabled:opacity-40 disabled:hover:brightness-100 transition-all shrink-0"
                title={t.mustasharak.send}
              >
                <Send className="w-4 h-4 rtl:rotate-180" />
              </button>
            </form>

            <p className="text-xs text-center text-paragraph mt-2 font-mono">
              {t.mustasharak.disclaimer}
            </p>
          </div>
        </div>
      )}
    </>
  );
};
