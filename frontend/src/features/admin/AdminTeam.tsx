import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  UserPlus,
  UserCheck,
  UserX,
  Mail,
  Phone,
  X,
  Lock
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

export const AdminTeam: React.FC = () => {
  const { user: currentStaff } = useAuth();
  const [team, setTeam] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);

  // Form
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [role, setRole] = useState<string>('analyst');
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchTeam = async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.getTeam();
      setTeam(res.team || []);
    } catch (err) {
      console.error('Failed to load team', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTeam();
  }, []);

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.createTeamMember({
        fullName,
        email,
        phone,
        password,
        role
      });
      setMessage({ text: `تم إضافة العضو ${fullName} بصلاحية ${role} بنجاح`, type: 'success' });
      setIsCreateOpen(false);
      setFullName('');
      setEmail('');
      setPassword('');
      fetchTeam();
    } catch (err: any) {
      setMessage({ text: err.message || 'فشل إضافة عضو الفريق', type: 'error' });
    }
  };

  const handleChangeRole = async (memberId: string, newRole: string) => {
    try {
      await adminApi.updateTeamRole(memberId, { role: newRole });
      setMessage({ text: `تم تعديل الصلاحية إلى ${newRole}`, type: 'success' });
      fetchTeam();
    } catch (err: any) {
      setMessage({ text: err.message || 'فشل تعديل الصلاحية', type: 'error' });
    }
  };

  const handleToggleStatus = async (memberId: string) => {
    try {
      await adminApi.toggleTeamStatus(memberId);
      fetchTeam();
    } catch (err: any) {
      setMessage({ text: err.message || 'فشل تحديث الحالة', type: 'error' });
    }
  };

  const getRoleName = (r: string) => {
    switch (r) {
      case 'super_admin': return 'المدير التنفيذي (Super Admin)';
      case 'manager': return 'مدير الاستشارات (Consulting Manager)';
      case 'analyst': return 'محلل نماذج ربحية (Business Analyst)';
      case 'support': return 'مسؤول نجاح العملاء (Support)';
      default: return r;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#181818] p-6 rounded-2xl border border-[#262626]">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#C6A15B]" />
            <span>فريق العمل والصلاحيات الإدارية (RBAC Team)</span>
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            إدارة صلاحيات المستشارين • التحقق من هويات الفريق • إسناد أدوار التحليل والاعتماد.
          </p>
        </div>
        {currentStaff?.role === 'super_admin' && (
          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#C6A15B] hover:bg-[#dfba73] text-black font-bold rounded-xl text-xs transition-colors self-start sm:self-auto"
          >
            <UserPlus className="w-4 h-4" />
            <span>إضافة عضو جديد</span>
          </button>
        )}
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

      {/* Team Roster Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {isLoading ? (
          <div className="col-span-full py-12 text-center text-neutral-500 text-xs">جاري تحميل أعضاء الفريق...</div>
        ) : (
          team.map(m => (
            <div
              key={m.id}
              className="p-5 rounded-2xl bg-[#181818] border border-[#262626] hover:border-[#C6A15B]/30 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#9B7D3B] to-[#E6C687] text-black font-black text-sm flex items-center justify-center">
                    {m.fullName[0]}
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    m.status === 'active' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                  }`}>
                    {m.status === 'active' ? 'نشط' : 'موقوف'}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-white">{m.fullName}</h3>
                <span className="text-xs text-[#C6A15B] font-medium block mt-0.5">
                  {getRoleName(m.role)}
                </span>

                <div className="mt-3 space-y-1 text-xs text-neutral-400 pt-3 border-t border-[#222]">
                  <div className="flex items-center gap-1.5 truncate">
                    <Mail className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                    <span>{m.email}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                    <span>{m.phone}</span>
                  </div>
                </div>
              </div>

              {currentStaff?.role === 'super_admin' && (
                <div className="mt-4 pt-3 border-t border-[#222] flex items-center justify-between text-xs">
                  <select
                    value={m.role}
                    onChange={(e) => handleChangeRole(m.id, e.target.value)}
                    className="bg-[#121212] border border-[#333] text-neutral-300 rounded-lg px-2 py-1 text-[11px]"
                  >
                    <option value="super_admin">Super Admin</option>
                    <option value="manager">Manager</option>
                    <option value="analyst">Analyst</option>
                    <option value="support">Support</option>
                  </select>

                  <button
                    onClick={() => handleToggleStatus(m.id)}
                    className={`text-[11px] font-semibold ${
                      m.status === 'active' ? 'text-red-400 hover:text-red-300' : 'text-emerald-400 hover:text-emerald-300'
                    }`}
                  >
                    {m.status === 'active' ? 'إيقاف' : 'تفعيل'}
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Create Team Member Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#181818] border border-[#2E2E2E] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#252525] pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#C6A15B]" />
                <span>إضافة عضو جديد للفريق الإداري</span>
              </h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-neutral-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateMember} className="space-y-4 text-xs">
              <div>
                <label className="text-neutral-400 block mb-1">الاسم الكامل</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="مثال: د. ماجد السبيعي"
                  className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                />
              </div>

              <div>
                <label className="text-neutral-400 block mb-1">البريد الإلكتروني المهني</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@fbc-consulting.com"
                  className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                />
              </div>

              <div>
                <label className="text-neutral-400 block mb-1">رقم الهاتف</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+966500000000"
                  className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                />
              </div>

              <div>
                <label className="text-neutral-400 block mb-1">كلمة المرور المؤقتة</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                />
              </div>

              <div>
                <label className="text-neutral-400 block mb-1">الصلاحية الوظيفية (Role)</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-[#121212] border border-[#333] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#C6A15B]"
                >
                  <option value="analyst">محلل نماذج ربحية (Business Analyst)</option>
                  <option value="manager">مدير الاستشارات (Consulting Manager)</option>
                  <option value="support">مسؤول نجاح العملاء (Support Agent)</option>
                  <option value="super_admin">المدير التنفيذي (Super Administrator)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#252525]">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[#222] text-neutral-300 hover:bg-[#2A2A2A]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#C6A15B] hover:bg-[#dfba73] text-black font-bold"
                >
                  إضافة العضو
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
