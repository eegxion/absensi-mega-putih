'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';

function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return typeof payload.exp === 'number' && payload.exp * 1000 > Date.now() + 30_000;
  } catch { return false; }
}

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const valid = isTokenValid(token);
    if (!valid && pathname !== '/login') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      router.replace('/login');
    } else if (valid && pathname === '/login') {
      router.replace('/');
    } else {
      setReady(true);
    }
  }, [pathname, router]);

  if (!ready) {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center">
        <div className="w-7 h-7 border-[3px] border-brand border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  return <>{children}</>;
}
