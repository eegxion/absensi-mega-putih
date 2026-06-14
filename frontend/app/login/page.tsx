'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { Eye, EyeOff } from 'lucide-react';
import Image from 'next/image';

export default function LoginPage() {
  const [nim, setNim] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!nim.trim() || !password) { setError('NIM dan password wajib diisi.'); return; }
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { nim: nim.trim(), password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      router.replace('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Terjadi kesalahan. Periksa koneksi kamu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-dark via-navy to-[#2d1f1f] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">

          {/* Brand Header */}
          <div className="bg-navy-dark px-8 pt-8 pb-6 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/5 border border-white/10 mb-4 p-2">
              <Image src="/favicon.ico" alt="Logo LSO Mega Putih" width={48} height={48} className="object-contain" />
            </div>
            <h1 className="text-white font-bold text-xl tracking-tight">LSO MEGA PUTIH</h1>
            <p className="text-slate-400 text-sm mt-1">Portal Sistem Absensi</p>
          </div>

          {/* Form */}
          <div className="p-8 space-y-5">
            {error && (
              <div className="flex items-center gap-2 p-3 bg-brand-dim border border-brand-muted text-brand-dark rounded-lg text-sm">
                <span className="shrink-0">⚠</span><span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">ID / NIM</label>
                <input type="text" autoFocus required value={nim} onChange={e => setNim(e.target.value)}
                  placeholder="Masukkan NIM"
                  className="w-full px-4 py-2.5 border border-border rounded-xl text-sm bg-page focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2">Password</label>
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'} required value={password}
                    onChange={e => setPassword(e.target.value)} placeholder="••••••••"
                    className="w-full px-4 py-2.5 pr-11 border border-border rounded-xl text-sm bg-page focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition" />
                  <button type="button" tabIndex={-1} onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition">
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading}
                className="w-full py-3 bg-brand text-white rounded-xl text-sm font-semibold hover:bg-brand-dark active:scale-[0.98] transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed mt-1">
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Mengautentikasi...
                  </span>
                ) : 'Masuk ke Sistem'}
              </button>
            </form>
          </div>
        </div>

        <p className="text-center text-slate-400 text-xs mt-5">
          © {new Date().getFullYear()} LSO Mega Putih — Sistem Absensi Internal
        </p>
      </div>
    </div>
  );
}
