import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import ProtectedRoute from './components/ProtectedRoute';
import ClientShell from './components/ClientShell';
import { ToastProvider } from './components/Toast';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: 'Portal Absensi — LSO Mega Putih',
  description: 'Sistem Absensi Internal LSO Mega Putih',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className="h-full">
      <body className={`${inter.className} bg-page text-text antialiased h-full`}>
        <ToastProvider>
          <ProtectedRoute>
            <ClientShell>
              {children}
            </ClientShell>
          </ProtectedRoute>
        </ToastProvider>
      </body>
    </html>
  );
}
