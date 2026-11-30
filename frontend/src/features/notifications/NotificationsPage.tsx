import React, { useEffect, useState } from 'react';
import { 
  Bell, 
  Check, 
  CheckCheck, 
  ShieldCheck, 
  FileText, 
  CreditCard, 
  Activity, 
  AlertCircle 
} from 'lucide-react';
import { notificationApi } from '../../services/api';
import { NotificationItem } from '../../types';

export const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setIsLoading(true);
      const res = await notificationApi.getNotifications();
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch (err: any) {
      setError(err.message || 'فشل تحميل الإشعارات');
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationApi.markRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'subscription': return <ShieldCheck className="w-4 h-4 text-accent-gold" />;
      case 'payment': return <CreditCard className="w-4 h-4 text-emerald-400" />;
      case 'assessment': return <Activity className="w-4 h-4 text-blue-400" />;
      case 'report': return <FileText className="w-4 h-4 text-purple-400" />;
      default: return <Bell className="w-4 h-4 text-[#dfba73]" />;
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-2 border-[#dfba73] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-mono text-[#dfba73]">جاري تحميل سجل الإشعارات والتنبيهات...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header */}
      <div className="rounded-2xl p-6 sm:p-8 bg-[#191919] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono text-[#dfba73] tracking-widest uppercase">
            سجل التنبيهات المؤسسية
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ivory-100 font-heading mt-1">
            مركز الإشعارات والتحديثات
          </h1>
          <p className="text-xs sm:text-sm text-ivory-300 mt-1">
            تنبيهات فورية بحالة الفحص، صدور التقارير، وتحديثات الاشتراك.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#101010] border border-[var(--border-subtle)] hover:border-[#dfba73] text-ivory-200 hover:text-[#dfba73] transition-colors flex items-center gap-2 self-start sm:self-auto shrink-0"
          >
            <CheckCheck className="w-4 h-4 text-accent-gold" />
            <span>تحديد الكل كمقروء ({unreadCount})</span>
          </button>
        )}
      </div>

      {/* Notifications List */}
      {notifications.length === 0 ? (
        <div className="rounded-2xl p-12 bg-[#191919] border border-[var(--border-subtle)] text-center space-y-3">
          <Bell className="w-12 h-12 text-ivory-500 mx-auto" />
          <h3 className="text-base font-bold text-ivory-200 font-heading">
            لا توجد إشعارات جديدة حالياً
          </h3>
          <p className="text-xs text-ivory-400">
            ستظهر هنا كافة الإشعارات المتعلقة بتسليم الفحص وصدور التقارير فور حدوثها.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              className={`p-5 rounded-2xl border transition-all flex items-start justify-between gap-4 ${
                notif.isRead 
                  ? 'bg-[#191919] border-[var(--border-subtle)] opacity-80' 
                  : 'bg-[#1c1c24] border-[#dfba73]/40 shadow-sm'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#101010] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 mt-0.5">
                  {getCategoryIcon(notif.category)}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-ivory-100">
                      {notif.title}
                    </h3>
                    {!notif.isRead && (
                      <span className="w-2 h-2 rounded-full bg-accent-gold shrink-0" />
                    )}
                  </div>

                  <p className="text-xs text-ivory-300 leading-relaxed">
                    {notif.message}
                  </p>

                  <span className="text-[10px] font-mono text-ivory-400 block pt-1">
                    {notif.createdAt ? notif.createdAt.replace('T', ' ').slice(0, 16) : ''}
                  </span>
                </div>
              </div>

              {!notif.isRead && (
                <button
                  type="button"
                  onClick={() => handleMarkAsRead(notif.id)}
                  className="p-2 rounded-xl text-ivory-400 hover:text-accent-gold hover:bg-[#101010] shrink-0"
                  title="تحديد كمقروء"
                >
                  <Check className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
