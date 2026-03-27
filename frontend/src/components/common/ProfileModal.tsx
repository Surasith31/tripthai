import { useState } from 'react';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';

interface Props {
  onClose: () => void;
}

export default function ProfileModal({ onClose }: Props) {
  const { user, setAuth, token } = useAuthStore();
  const [tab, setTab] = useState<'info' | 'password'>('info');

  const [name, setName] = useState(user?.name ?? '');
  const [nameMsg, setNameMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [savingName, setSavingName] = useState(false);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwMsg, setPwMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSavingName(true);
    setNameMsg(null);
    try {
      const res = await api.put('/user/profile', { name });
      setNameMsg({ text: 'อัปเดตชื่อสำเร็จ', ok: true });
      if (user && token) setAuth({ ...user, name: res.data.name }, token);
    } catch (err: any) {
      setNameMsg({ text: err.response?.data?.message ?? 'เกิดข้อผิดพลาด', ok: false });
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw !== confirmPw) { setPwMsg({ text: 'รหัสผ่านใหม่ไม่ตรงกัน', ok: false }); return; }
    if (newPw.length < 6) { setPwMsg({ text: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร', ok: false }); return; }
    setSavingPw(true);
    setPwMsg(null);
    try {
      await api.put('/user/password', { currentPassword: currentPw, newPassword: newPw });
      setPwMsg({ text: 'เปลี่ยนรหัสผ่านสำเร็จ', ok: true });
      setCurrentPw(''); setNewPw(''); setConfirmPw('');
    } catch (err: any) {
      setPwMsg({ text: err.response?.data?.message ?? 'เกิดข้อผิดพลาด', ok: false });
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl animate-slide-up overflow-hidden">
        {/* Header */}
        <div className="bg-linear-to-r from-teal-700 to-emerald-600 p-6 text-white">
          <button onClick={onClose} className="absolute top-4 right-4 text-white/70 hover:text-white text-xl">✕</button>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center text-2xl font-bold">
              {user?.name?.[0]?.toUpperCase() ?? '?'}
            </div>
            <div>
              <p className="font-bold text-lg">{user?.name}</p>
              <p className="text-teal-200 text-sm">{user?.email}</p>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full mt-1 inline-block ${
                user?.role === 'admin' ? 'bg-amber-400 text-amber-900' : 'bg-white/20 text-white'
              }`}>
                {user?.role === 'admin' ? '⚙️ Admin' : '👤 User'}
              </span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-stone-100">
          {(['info', 'password'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 py-3 text-sm font-semibold transition-colors cursor-pointer ${
                tab === t ? 'text-teal-700 border-b-2 border-teal-700' : 'text-stone-400 hover:text-stone-600'
              }`}>
              {t === 'info' ? '✏️ แก้ไขข้อมูล' : '🔑 เปลี่ยนรหัสผ่าน'}
            </button>
          ))}
        </div>

        <div className="p-6">
          {tab === 'info' ? (
            <form onSubmit={handleSaveName} className="space-y-4">
              <div>
                <label className="text-sm font-medium text-stone-600 block mb-1">ชื่อ</label>
                <input value={name} onChange={e => setName(e.target.value)}
                  className="w-full border border-stone-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              <div>
                <label className="text-sm font-medium text-stone-600 block mb-1">อีเมล</label>
                <input value={user?.email ?? ''} disabled
                  className="w-full border border-stone-100 bg-stone-50 rounded-xl px-4 py-2.5 text-sm text-stone-400 cursor-not-allowed" />
              </div>
              {nameMsg && (
                <p className={`text-sm font-medium ${nameMsg.ok ? 'text-emerald-600' : 'text-red-500'}`}>{nameMsg.text}</p>
              )}
              <button type="submit" disabled={savingName || !name.trim()}
                className="w-full bg-teal-700 text-white py-2.5 rounded-xl font-semibold hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer">
                {savingName ? 'กำลังบันทึก...' : 'บันทึก'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-4">
              {[
                { label: 'รหัสผ่านปัจจุบัน', value: currentPw, set: setCurrentPw },
                { label: 'รหัสผ่านใหม่', value: newPw, set: setNewPw },
                { label: 'ยืนยันรหัสผ่านใหม่', value: confirmPw, set: setConfirmPw },
              ].map(field => (
                <div key={field.label}>
                  <label className="text-sm font-medium text-stone-600 block mb-1">{field.label}</label>
                  <input type="password" value={field.value} onChange={e => field.set(e.target.value)}
                    className="w-full border border-stone-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
                </div>
              ))}
              {pwMsg && (
                <p className={`text-sm font-medium ${pwMsg.ok ? 'text-emerald-600' : 'text-red-500'}`}>{pwMsg.text}</p>
              )}
              <button type="submit" disabled={savingPw}
                className="w-full bg-teal-700 text-white py-2.5 rounded-xl font-semibold hover:bg-teal-800 disabled:opacity-60 transition-colors cursor-pointer">
                {savingPw ? 'กำลังเปลี่ยน...' : 'เปลี่ยนรหัสผ่าน'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
