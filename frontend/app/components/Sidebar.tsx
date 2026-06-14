'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Home, Users, ClipboardList, Settings, LogOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import Image from 'next/image';

const navItems = [
  { name: 'Dashboard', path: '/', icon: Home },
  { name: 'Log Kehadiran', path: '/attendance', icon: ClipboardList },
  { name: 'Anggota', path: '/members', icon: Users },
  { name: 'Pengaturan', path: '/settings', icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; nim: string; role: string; department: string } | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('user');
      if (stored) setUser(JSON.parse(stored));
    } catch {}
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/login');
  };

  return (
    <>
      {/* ── Desktop Sidebar ─────────────────────────────────── */}
      <aside className="w-64 bg-navy-dark text-slate-300 min-h-screen hidden md:flex flex-col fixed left-0 top-0 bottom-0 z-40">
        {/* Logo */}
        <div className="h-16 flex items-center gap-3 px-5 border-b border-white/5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center shrink-0 p-1">
            <Image src="/favicon.ico" alt="Logo" width={24} height={24} className="object-contain" />
          </div>
          <div className="leading-tight">
            <p className="text-white font-bold text-sm tracking-wide">MEGA PUTIH</p>
            <p className="text-slate-500 text-[10px]">Attendance Portal</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const active = pathname === item.path;
            return (
              <Link key={item.path} href={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                  ${active ? 'bg-brand text-white' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
                <item.icon size={17} strokeWidth={active ? 2.5 : 2} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* User info + Logout */}
        <div className="p-3 border-t border-white/5 shrink-0">
          {user && (
            <div className="px-3 py-2.5 mb-1 rounded-lg bg-white/5">
              <p className="text-slate-100 text-sm font-medium truncate leading-tight">{user.name}</p>
              <p className="text-slate-500 text-xs mt-0.5 truncate">{user.department} · {user.role}</p>
            </div>
          )}
          <button onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 w-full text-left rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-400 text-sm transition-colors">
            <LogOut size={17} /> Keluar
          </button>
        </div>
      </aside>

      {/* ── Mobile Bottom Nav ────────────────────────────────── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-border z-50 shadow-[0_-1px_12px_rgba(0,0,0,0.07)]">
        <div className="flex items-stretch h-16">
          {navItems.map((item) => {
            const active = pathname === item.path;
            return (
              <Link key={item.path} href={item.path}
                className={`flex flex-col items-center justify-center flex-1 gap-1 transition-colors
                  ${active ? 'text-brand' : 'text-slate-400'}`}>
                <item.icon size={20} strokeWidth={active ? 2.5 : 1.8} />
                <span className="text-[10px] font-medium leading-none">{item.name}</span>
              </Link>
            );
          })}
          <button onClick={handleLogout}
            className="flex flex-col items-center justify-center flex-1 gap-1 text-slate-400 hover:text-red-500 transition-colors">
            <LogOut size={20} strokeWidth={1.8} />
            <span className="text-[10px] font-medium leading-none">Keluar</span>
          </button>
        </div>
      </nav>
    </>
  );
}
