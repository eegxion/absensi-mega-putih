'use client';
import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { Download, LogIn, LogOut, Users, Clock, CheckCircle2, BarChart2, X } from 'lucide-react';
import CameraModal from './components/CameraModal';
import { useToast } from './components/Toast';

interface AttendanceRecord {
  id: string; memberId: string; checkIn: string; checkOut: string | null;
  duration: number | null; status: string; notes: string | null;
  member: { name: string; nim: string; department: string };
}

const STATUS_STYLE: Record<string, string> = {
  HADIR: 'bg-green-100 text-green-700',
  TERLAMBAT: 'bg-amber-100 text-amber-700',
  IZIN: 'bg-blue-100 text-blue-700',
  SAKIT: 'bg-orange-100 text-orange-700',
  ALPA: 'bg-red-100 text-red-700',
};

const CARD_COLOR: Record<string, string> = {
  brand:  'bg-brand-dim text-brand',
  green:  'bg-green-50 text-green-600',
  yellow: 'bg-amber-50 text-amber-600',
  purple: 'bg-purple-50 text-purple-600',
};

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

export default function Dashboard() {
  const { showToast } = useToast();
  const [user, setUser] = useState<any>(null);
  const [attendances, setAttendances] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [actionType, setActionType] = useState<'checkin' | 'checkout' | null>(null);
  const [notesModal, setNotesModal] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<string | null>(null);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    try { const s = localStorage.getItem('user'); if (s) setUser(JSON.parse(s)); } catch {}
  }, []);

  const fetchAttendances = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/attendance');
      setAttendances(res.data.data);
    } catch { showToast('Gagal memuat data kehadiran.', 'error'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAttendances(); }, [fetchAttendances]);

  const today = new Date();
  const todayRecords = attendances.filter(a => {
    const d = new Date(a.checkIn);
    return d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
  });

  const hadir = todayRecords.filter(a => a.status === 'HADIR').length;
  const terlambat = todayRecords.filter(a => a.status === 'TERLAMBAT').length;
  const durList = todayRecords.filter(a => a.duration != null);
  const avgDur = durList.length ? durList.reduce((s, a) => s + (a.duration ?? 0), 0) / durList.length : 0;

  const stats = [
    { label: 'Total Hadir', value: todayRecords.length, icon: Users, color: 'brand' },
    { label: 'Tepat Waktu', value: hadir, icon: CheckCircle2, color: 'green' },
    { label: 'Terlambat', value: terlambat, icon: Clock, color: 'yellow' },
    { label: 'Rata-rata Durasi', value: avgDur > 0 ? `${avgDur.toFixed(1)}j` : '—', icon: BarChart2, color: 'purple' },
  ];

  const handleExport = async () => {
    try {
      const res = await api.get('/attendance/export', { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url; a.download = `Absensi_MegaPutih_${today.toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      showToast('Laporan berhasil diunduh.', 'success');
    } catch { showToast('Gagal mengunduh laporan.', 'error'); }
  };

  const handlePhotoCapture = async (base64: string) => {
    setCameraOpen(false);
    if (actionType === 'checkin') {
      try {
        await api.post('/attendance/checkin', { photo: base64 });
        showToast('Check-In berhasil! Selamat bekerja.', 'success');
        fetchAttendances();
      } catch (err: any) { showToast(err.response?.data?.message || 'Gagal Check-In.', 'error'); }
    } else {
      setPendingPhoto(base64); setNotes(''); setNotesModal(true);
    }
  };

  const confirmCheckout = async () => {
    if (!pendingPhoto) return;
    try {
      await api.post('/attendance/checkout', { photo: pendingPhoto, notes: notes.trim() || undefined });
      showToast('Check-Out berhasil! Terima kasih.', 'success');
      fetchAttendances();
    } catch (err: any) { showToast(err.response?.data?.message || 'Gagal Check-Out.', 'error'); }
    finally { setNotesModal(false); setPendingPhoto(null); setNotes(''); }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-dark">Dashboard</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Selamat datang, <span className="font-medium text-navy">{user?.name ?? '—'}</span>
            {' · '}{today.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {user?.role === 'ADMIN' && (
            <button onClick={handleExport}
              className="flex items-center gap-2 px-3.5 py-2 bg-white border border-border rounded-xl text-sm font-medium text-navy hover:bg-page transition shadow-sm">
              <Download size={15} /> Ekspor Excel
            </button>
          )}
          <button onClick={() => { setActionType('checkin'); setCameraOpen(true); }}
            className="flex items-center gap-2 px-3.5 py-2 bg-brand text-white rounded-xl text-sm font-semibold hover:bg-brand-dark transition shadow-sm">
            <LogIn size={15} /> Check In
          </button>
          <button onClick={() => { setActionType('checkout'); setCameraOpen(true); }}
            className="flex items-center gap-2 px-3.5 py-2 bg-navy text-white rounded-xl text-sm font-semibold hover:bg-navy-dark transition shadow-sm">
            <LogOut size={15} /> Check Out
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {stats.map(s => (
          <div key={s.label} className="bg-card rounded-xl border border-border p-4 shadow-sm flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${CARD_COLOR[s.color]}`}><s.icon size={18} /></div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">{s.label}</p>
              <p className="text-2xl font-bold text-navy-dark leading-tight">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <h2 className="font-semibold text-navy-dark text-sm">Kehadiran Hari Ini</h2>
          <span className="text-xs text-slate-500 bg-page px-2.5 py-1 rounded-full border border-border">
            {todayRecords.length} orang
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-page border-b border-border text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-5 py-3 font-medium">Nama</th>
                <th className="px-5 py-3 font-medium hidden sm:table-cell">Departemen</th>
                <th className="px-5 py-3 font-medium">Masuk</th>
                <th className="px-5 py-3 font-medium hidden md:table-cell">Keluar</th>
                <th className="px-5 py-3 font-medium hidden lg:table-cell">Durasi</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr><td colSpan={6} className="py-12 text-center">
                  <div className="flex items-center justify-center gap-2 text-slate-500 text-sm">
                    <div className="w-4 h-4 border-2 border-brand border-t-transparent rounded-full animate-spin" /> Memuat...
                  </div>
                </td></tr>
              ) : todayRecords.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-slate-500 text-sm">Belum ada kehadiran hari ini.</td></tr>
              ) : (
                todayRecords.map(row => (
                  <tr key={row.id} className="hover:bg-page transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-navy-dark truncate max-w-[140px]">{row.member.name}</p>
                      <p className="text-xs text-slate-400 font-mono">{row.member.nim}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 hidden sm:table-cell">{row.member.department}</td>
                    <td className="px-5 py-3.5 text-navy font-medium tabular-nums">{fmtTime(row.checkIn)}</td>
                    <td className="px-5 py-3.5 text-navy font-medium tabular-nums hidden md:table-cell">
                      {row.checkOut ? fmtTime(row.checkOut) : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 tabular-nums hidden lg:table-cell">
                      {row.duration != null ? `${row.duration} jam` : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_STYLE[row.status] ?? 'bg-page text-slate-600'}`}>
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CameraModal isOpen={cameraOpen} onClose={() => setCameraOpen(false)} onCapture={handlePhotoCapture}
        title={actionType === 'checkin' ? 'Verifikasi Check In' : 'Verifikasi Check Out'} />

      {notesModal && (
        <div className="fixed inset-0 bg-navy-dark/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-card rounded-2xl shadow-xl w-full max-w-sm">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h2 className="font-semibold text-navy-dark text-sm">Catatan Check Out</h2>
              <button onClick={() => { setNotesModal(false); setPendingPhoto(null); }} className="text-slate-400 hover:text-slate-600 transition"><X size={18} /></button>
            </div>
            <div className="p-5">
              <textarea value={notes} onChange={e => setNotes(e.target.value)}
                placeholder="Ada catatan sebelum pulang? (opsional)" rows={3}
                className="w-full px-3.5 py-2.5 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand resize-none bg-page focus:bg-white transition" />
              <div className="flex gap-2 mt-4">
                <button onClick={() => { setNotesModal(false); setPendingPhoto(null); }}
                  className="flex-1 py-2.5 border border-border text-slate-700 rounded-xl text-sm font-medium hover:bg-page transition">Batal</button>
                <button onClick={confirmCheckout}
                  className="flex-1 py-2.5 bg-navy text-white rounded-xl text-sm font-semibold hover:bg-navy-dark transition">Konfirmasi</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
