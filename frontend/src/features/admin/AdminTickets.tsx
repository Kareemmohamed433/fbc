import React, { useState, useEffect } from 'react';
import {
  LifeBuoy,
  Search,
  MessageSquare,
  Send,
  CheckCircle2,
  Clock,
  User,
  X,
  AlertTriangle
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

export const AdminTickets: React.FC = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [replyText, setReplyText] = useState<string>('');
  const [replyStatus, setReplyStatus] = useState<string>('waiting_client');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchTickets = async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.getTickets({ status: statusFilter });
      setTickets(res.tickets || []);
    } catch (err) {
      console.error('Failed to load tickets', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [statusFilter]);

  const handleOpenTicket = async (id: string) => {
    try {
      const res = await adminApi.getTicketDetail(id);
      setSelectedTicket(res.ticket);
    } catch (err) {
      alert('فشل في جلب تفاصيل التذكرة');
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;
    setIsSending(true);
    try {
      await adminApi.replyTicket(selectedTicket.id, {
        message: replyText,
        status: replyStatus
      });
      setMessage({ text: 'تم إرسال الرد للعميل وإشعاره بنجاح', type: 'success' });
      setReplyText('');
      handleOpenTicket(selectedTicket.id);
      fetchTickets();
    } catch (err: any) {
      setMessage({ text: err.message || 'فشل إرسال الرد', type: 'error' });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#181818] p-6 rounded-2xl border border-[#262626]">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-[#C6A15B]" />
            <span>مركز تذاكر الدعم الفني والاستشارات</span>
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            الرد المباشر على استفسارات العملاء • التنسيق الاستشاري • أرشفة المراسلات والإشعارات.
          </p>
        </div>
        <div className="text-xs text-[#C6A15B] bg-[#141414] px-3 py-2 rounded-xl border border-[#2E2E2E]">
          التذاكر: {tickets.length}
        </div>
      </div>

      {message && (
        <div className={`p-4 rounded-xl text-xs font-semibold flex items-center justify-between ${
          message.type === 'success' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-red-500/10 text-red-400 border border-red-500/30'
        }`}>
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} className="text-neutral-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Grid: Tickets List & Active Ticket Conversation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Tickets List */}
        <div className="lg:col-span-1 bg-[#181818] rounded-2xl border border-[#262626] p-4 flex flex-col space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-[#242424]">
            <span className="text-xs font-bold text-white">قائمة التذاكر</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-[#121212] border border-[#2D2D2D] text-xs text-neutral-300 rounded-lg px-2 py-1"
            >
              <option value="">جميع الحالات</option>
              <option value="open">مفتوحة</option>
              <option value="in_progress">قيد المعالجة</option>
              <option value="resolved">تم الحل</option>
            </select>
          </div>

          <div className="space-y-2 overflow-y-auto max-h-[600px] flex-1">
            {isLoading ? (
              <div className="text-center py-8 text-neutral-500 text-xs">جاري التحميل...</div>
            ) : tickets.length === 0 ? (
              <div className="text-center py-8 text-neutral-500 text-xs">لا توجد تذاكر دعم</div>
            ) : (
              tickets.map(t => {
                const isSelected = selectedTicket?.id === t.id;
                return (
                  <div
                    key={t.id}
                    onClick={() => handleOpenTicket(t.id)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#222] border-[#C6A15B] text-white'
                        : 'bg-[#141414] border-[#222] hover:border-[#333] text-neutral-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-[10px] text-[#C6A15B] font-bold">{t.ticketNumber}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded font-medium ${
                        t.status === 'open' ? 'bg-amber-500/10 text-amber-400' : 'bg-neutral-800 text-neutral-400'
                      }`}>
                        {t.status}
                      </span>
                    </div>
                    <div className="font-bold text-xs truncate">{t.subject}</div>
                    <div className="text-[11px] text-neutral-400 mt-1 flex justify-between">
                      <span>{t.customerName}</span>
                      <span>{t.createdAt ? new Date(t.createdAt).toLocaleDateString('ar-EG') : ''}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Ticket Detail & Reply Thread */}
        <div className="lg:col-span-2 bg-[#181818] rounded-2xl border border-[#262626] p-6 flex flex-col justify-between min-h-[500px]">
          {selectedTicket ? (
            <div className="flex flex-col h-full space-y-4">
              {/* Header */}
              <div className="pb-4 border-b border-[#242424] flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs bg-[#C6A15B]/10 text-[#C6A15B] px-2 py-0.5 rounded font-bold">
                      {selectedTicket.ticketNumber}
                    </span>
                    <h2 className="text-base font-bold text-white">{selectedTicket.subject}</h2>
                  </div>
                  <div className="text-xs text-neutral-400 mt-1">
                    العميل: {selectedTicket.customerName} ({selectedTicket.customerEmail}) • الشركة: {selectedTicket.companyName}
                  </div>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700">
                  {selectedTicket.status}
                </span>
              </div>

              {/* Messages Thread */}
              <div className="flex-1 overflow-y-auto space-y-3 p-3 bg-[#131313] rounded-2xl border border-[#202020] max-h-[380px]">
                {selectedTicket.messages?.map((msg: any) => (
                  <div
                    key={msg.id}
                    className={`p-3 rounded-xl max-w-lg text-xs ${
                      msg.isStaff
                        ? 'ms-auto bg-[#242424] text-neutral-200 border border-[#333]'
                        : 'me-auto bg-[#181818] text-white border border-[#282828]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-[10px] text-neutral-400 mb-1 border-b border-white/5 pb-1">
                      <span className="font-semibold text-[#C6A15B]">
                        {msg.isStaff ? `${msg.senderName || 'مستشار F.B.C'}` : selectedTicket.customerName}
                      </span>
                      <span>{new Date(msg.createdAt).toLocaleTimeString('ar-EG')}</span>
                    </div>
                    <p className="whitespace-pre-wrap leading-relaxed mt-1">{msg.message}</p>
                  </div>
                ))}
              </div>

              {/* Reply Form */}
              <form onSubmit={handleSendReply} className="space-y-3 pt-2">
                <textarea
                  rows={3}
                  required
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="اكتب ردك الاستشاري هنا..."
                  className="w-full bg-[#121212] border border-[#333] rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#C6A15B]"
                />
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-neutral-400">تحديث الحالة إلى:</span>
                    <select
                      value={replyStatus}
                      onChange={(e) => setReplyStatus(e.target.value)}
                      className="bg-[#121212] border border-[#333] text-white rounded-lg px-2.5 py-1.5"
                    >
                      <option value="waiting_client">بانتظار رد العميل</option>
                      <option value="resolved">تم الحل والإغلاق</option>
                      <option value="in_progress">قيد المتابعة الفنية</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={isSending}
                    className="flex items-center gap-2 px-5 py-2 bg-[#C6A15B] hover:bg-[#dfba73] text-black font-bold text-xs rounded-xl"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSending ? 'جاري الإرسال...' : 'إرسال الرد'}</span>
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center flex-1 text-center py-20 text-neutral-500">
              <MessageSquare className="w-12 h-12 text-[#2D2D2D] mb-3" />
              <div className="text-sm font-semibold">اختر تذكرة من القائمة لبدء الرد المباشر</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
