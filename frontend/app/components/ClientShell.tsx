'use client';
import { usePathname } from 'next/navigation';
import Sidebar from './Sidebar';

export default function ClientShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname === '/login') {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 md:ml-64 pb-20 md:pb-0 min-w-0 flex flex-col min-h-screen">
        {/* Mobile top bar */}
        <header className="h-14 bg-white border-b border-slate-200 flex items-center px-4 md:hidden sticky top-0 z-30 shadow-sm">
          <span className="font-bold text-slate-800 tracking-tight text-sm">MEGA PUTIH</span>
        </header>
        <div className="p-4 md:p-8 flex-1 w-full max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
