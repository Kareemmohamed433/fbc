import React, { useState, useEffect } from 'react';
import {
  CheckSquare,
  Plus,
  X,
  CheckCircle,
  Calendar,
  UserCheck
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { useLanguage } from '../../contexts/LanguageContext';

export const AdminTasks: React.FC = () => {
  const { dir, bi, formatDate } = useLanguage();
  const [tasks, setTasks] = useState<any[]>([]);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);

  // Form State
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [assignedTo, setAssignedTo] = useState<string>('');
  const [priority, setPriority] = useState<string>('normal');
  const [dueDate, setDueDate] = useState<string>('');
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchTasks = async () => {
    setIsLoading(true);
    try {
      const [tRes, teamRes] = await Promise.all([
        adminApi.getTasks(),
        adminApi.getTeam()
      ]);
      setTasks(tRes.tasks || []);
      setTeamMembers(teamRes.team || []);
    } catch (err) {
      console.error('Failed to load tasks', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.createTask({
        title,
        description,
        assignedToUserId: assignedTo || null,
        priority,
        dueDate: dueDate || null
      });
      setMessage({ text: bi('تم إنشاء المهمة التشغيلية بنجاح', 'Operational task created successfully'), type: 'success' });
      setIsCreateOpen(false);
      setTitle('');
      setDescription('');
      fetchTasks();
    } catch (err: any) {
      setMessage({ text: err.message || bi('فشل إنشاء المهمة', 'Failed to create task'), type: 'error' });
    }
  };

  const handleToggleStatus = async (taskId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    try {
      await adminApi.updateTask(taskId, { status: nextStatus });
      fetchTasks();
    } catch (err: any) {
      setMessage({ text: err.message || bi('فشل تحديث المهمة', 'Failed to update task'), type: 'error' });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#181818] p-6 rounded-2xl border border-[#262626]">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-[#C6A15B]" />
            <span>{bi('مهام الفريق والتشغيل الاستشاري', 'Team Tasks & Advisory Operations')}</span>
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            {bi(
              'إسناد المهام • متابعة مواعيد التسليم المجدولة • أتمتة الإجراءات الداخلية للفريق.',
              'Assign tasks • Track scheduled deadlines • Streamline internal consulting workflows.'
            )}
          </p>
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#C6A15B] hover:bg-[#dfba73] text-black font-bold rounded-xl text-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{bi('إضافة مهمة جديدة', 'Add New Task')}</span>
        </button>
      </div>

      {message && (
        <div className={`p-4 rounded-xl text-xs font-semibold flex items-center justify-between ${message.type === 'success' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-red-500/10 text-red-400 border border-red-500/30'
          }`}>
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} className="text-neutral-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Task List */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="py-12 text-center text-neutral-500 text-xs">
            {bi('جاري تحميل المهام...', 'Loading tasks...')}
          </div>
        ) : tasks.length === 0 ? (
          <div className="py-12 text-center text-neutral-500 text-xs bg-[#181818] rounded-2xl border border-[#262626]">
            {bi('لا توجد مهام تشغيلية مسجلة حالياً', 'No operational tasks found')}
          </div>
        ) : (
          tasks.map(t => (
            <div
              key={t.id}
              className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-4 ${t.status === 'completed'
                ? 'bg-[#141414] border-[#222] opacity-60'
                : 'bg-[#181818] border-[#262626] hover:border-[#C6A15B]/40'
                }`}
            >
              <div className="flex items-start gap-3">
                <button
                  onClick={() => handleToggleStatus(t.id, t.status)}
                  className={`mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center transition-colors ${t.status === 'completed'
                    ? 'bg-emerald-500 border-emerald-500 text-black'
                    : 'border-[#444] hover:border-[#C6A15B]'
                    }`}
                >
                  {t.status === 'completed' && <CheckCircle className="w-4 h-4" />}
                </button>
                <div>
                  <h3 className={`text-xs font-bold ${t.status === 'completed' ? 'line-through text-neutral-500' : 'text-white'}`}>
                    {t.title}
                  </h3>
                  {t.description && (
                    <p className="text-[11px] text-neutral-400 mt-1">{t.description}</p>
                  )}
                  <div className="flex items-center gap-3 mt-2 text-[10px] text-neutral-500">
                    {t.assignedToName && (
                      <span className="flex items-center gap-1 text-neutral-300">
                        <UserCheck className="w-3 h-3 text-[#C6A15B]" />
                        <span>{bi('المسؤول:', 'Assignee:')} {t.assignedToName}</span>
                      </span>
                    )}
                    {t.dueDate && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>{bi('الموعد:', 'Due:')} {formatDate(t.dueDate)}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-end shrink-0">
                <span className={`inline-block text-[10px] px-2 py-0.5 rounded font-bold ${t.priority === 'urgent' || t.priority === 'high'
                  ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                  : 'bg-neutral-800 text-neutral-400'
                  }`}>
                  {t.priority === 'urgent'
                    ? bi('عاجل جداً', 'Urgent')
                    : t.priority === 'high'
                      ? bi('أولوية مرتفعة', 'High Priority')
                      : bi('عادي', 'Normal')}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Task Modal */}
      {isCreateOpen && (
        <div dir={dir} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#181818] border border-[#2E2E2E] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#252525] pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-[#C6A15B]" />
                <span>{bi('إضافة مهمة تشغيلية', 'Add Operational Task')}</span>
              </h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-neutral-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4 text-xs">
              <div>
                <label className="text-neutral-400 block mb-1">{bi('عنوان المهمة', 'Task Title')}</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={bi('مثال: مراجعة نموذج التسعير لشركة التقنية السحابية...', 'e.g., Review pricing model for CloudTech...')}
                  className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                />
              </div>

              <div>
                <label className="text-neutral-400 block mb-1">{bi('تفاصيل المهمة', 'Task Details')}</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={bi('تفاصيل التوجيهات أو الملاحظات...', 'Instructions or notes...')}
                  className="w-full bg-[#121212] border border-[#333] rounded-xl p-3 text-white focus:outline-none focus:border-[#C6A15B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-neutral-400 block mb-1">{bi('المستشار المسؤول', 'Assigned Consultant')}</label>
                  <select
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                    className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                  >
                    <option value="">{bi('بدون تعيين', 'Unassigned')}</option>
                    {teamMembers.map(m => (
                      <option key={m.id} value={m.id}>{m.fullName}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-neutral-400 block mb-1">{bi('مستوى الأولوية', 'Priority Level')}</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                  >
                    <option value="normal">{bi('عادي (Normal)', 'Normal')}</option>
                    <option value="high">{bi('مرتفع (High)', 'High')}</option>
                    <option value="urgent">{bi('عاجل جداً (Urgent)', 'Urgent')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-neutral-400 block mb-1">{bi('تاريخ الاستحقاق', 'Due Date')}</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#252525]">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[#222] text-neutral-300 hover:bg-[#2A2A2A]"
                >
                  {bi('إلغاء', 'Cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#C6A15B] hover:bg-[#dfba73] text-black font-bold"
                >
                  {bi('حفظ المهمة', 'Save Task')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
