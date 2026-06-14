'use client';
import { useState, useEffect, useCallback } from 'react';
import { Search, X, RefreshCw, Filter, CalendarDays } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '../components/Toast';

const STATUS_STYLE: Record<string, string> = {
  HADIR: 'bg-green-100 text-green-700',
  TERLAMBAT: 'bg-amber-100 text-amber-700',
  IZIN: 'bg-blue-100 text-blue-700',
  SAKIT: 'bg-orange-100 text-orange-700',
  ALPA: 'bg-red-100 text-red-700',
};

interface Filters {
  search: string;
  department: string;
  dateFrom: string;
  dateTo: string;
}

const emptyFilters: Filters = { search: '', department: '', dateFrom: '', dateTo: '' };

export default function AttendanceLog() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [showFilters, setShowFilters] = useState(false);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (filters.dateFrom) params.dateFrom = filters.dateFrom;
      if (filters.dateTo) params.dateTo = filters.dateTo;
      if (filters.department) params.department = filters.department;

      const res = await api.get('/attendance', { params });
      setLogs(res.data.data);
    } catch { showToast('Gagal memuat data log.', 'error'); }
    finally { setLoading(false); }
  }, [filters.dateFrom, filters.dateTo, filters.department]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  useEffect(() => {
    api.get('/departments').then(r => setDepartments(r.data.data)).catch(() => {});
  }, []);

  // Client-side search filter (on top of server filters)
  const filtered = logs.filter(r =>
    r.member.name.toLowerCase().includes(filters.search.toLowerCase()) ||
    r.member.nim.includes(filters.search) ||
    (r.member.jabatan || '').toLowerCase().includes(filters.search.toLowerCase())
  );

  const hasActiveFilter = filters.department || filters.dateFrom || filters.dateTo;
  const activeFilterCount = [filters.department, filters.dateFrom, filters.dateTo].filter(Boolean).length;

  const resetFilters = () => {
    setFilters(emptyFilters);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-dark">Log Kehadiran</h1>
          <p className="text-slate-500 text-sm mt-0.5">Riwayat check-in dan check-out seluruh anggota.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-3.5 py-2 border rounded-xl text-sm font-medium transition relative
              ${showFilters || hasActiveFilter ? 'bg-brand-dim border-brand-muted text-brand' : 'bg-card border-border text-slate-600 hover:bg-page'}`}>
            <Filter size={15} />
            Filter
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-brand text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>
          <button onClick={fetchLogs} title="Refresh" className="p-2 border border-border rounded-xl text-slate-500 hover:bg-page transition bg-card">
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Search + Filter Panel */}
      <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
        {/* Search bar (always visible) */}
        <div className="p-3 flex gap-2 items-center border-b border-border">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" placeholder="Cari nama, NIM, jabatan..." value={filters.search}
              onChange={e => setFilters(f => ({...f, search: e.target.value}))}
              className="w-full pl-9 pr-4 py-2 border border-border rounded-xl text-sm bg-page focus:outline-none focus:ring-2 focus:ring-brand" />
          </div>
          {(filters.search || hasActiveFilter) && (
            <button onClick={resetFilters} className="flex items-center gap-1.5 px-3 py-2 text-xs text-slate-500 hover:text-brand transition">
              <X size={13} /> Reset
            </button>
          )}
        </div>

        {/* Expanded filters */}
        {showFilters && (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-page border-b border-border">
            {/* Department */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5">Departemen</label>
              <select value={filters.department} onChange={e => setFilters(f => ({...f, department: e.target.value}))}
                className="w-full px-3 py-2 border border-border rounded-xl text-sm bg-card focus:outline-none focus:ring-2 focus:ring-brand">
                <option value="">Semua Departemen</option>
                {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
              </select>
            </div>

            {/* Date From */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5">
                <CalendarDays size={11} className="inline mr-1" />Dari Tanggal
              </label>
              <input type="date" value={filters.dateFrom}
                onChange={e => setFilters(f => ({...f, dateFrom: e.target.value}))}
                className="w-full px-3 py-2 border border-border rounded-xl text-sm bg-card focus:outline-none focus:ring-2 focus:ring-brand" />
            </div>

            {/* Date To */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5">
                <CalendarDays size={11} className="inline mr-1" />Sampai Tanggal
              </label>
              <input type="date" value={filters.dateTo}
                onChange={e => setFilters(f => ({...f, dateTo: e.target.value}))}
                min={filters.dateFrom || undefined}
                className="w-full px-3 py-2 border border-border rounded-xl text-sm bg-card focus:outline-none focus:ring-2 focus:ring-brand" />
            </div>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-page border-b border-border text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-5 py-3 font-medium">Foto</th>
                <th className="px-5 py-3 font-medium">Nama</th>
                <th className="px-5 py-3 font-medium hidden sm:table-cell">Departemen</th>
                <th className="px-5 py-3 font-medium hidden lg:table-cell">Jabatan</th>
                <th className="px-5 py-3 font-medium">Masuk</th>
                <th className="px-5 py-3 font-medium hidden md:table-cell">Keluar</th>
                <th className="px-5 py-3 font-medium hidden xl:table-cell">Durasi</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr><td colSpan={8} className="py-12 text-center">
                  <div className="flex items-center justify-center gap-2 text-slate-500 text-sm">
                    <div className="w-4 h-4 border-2 border-brand border-t-transparent rounded-full animate-spin" /> Memuat data...
                  </div>
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="py-12 text-center">
                  <p className="text-slate-500 text-sm">
                    {hasActiveFilter || filters.search ? 'Tidak ada data yang cocok dengan filter.' : 'Belum ada data kehadiran.'}
                  </p>
                  {(hasActiveFilter || filters.search) && (
                    <button onClick={resetFilters} className="mt-2 text-xs text-brand hover:underline">Reset filter</button>
                  )}
                </td></tr>
              ) : (
                filtered.map(row => (
                  <tr key={row.id} className="hover:bg-page transition-colors">
                    {/* Foto */}
                    <td className="px-5 py-3">
                      <div className="flex gap-1.5">
                        {[row.photoInUrl, row.photoOutUrl].map((src, i) =>
                          src ? (
                            <button key={i} onClick={() => setZoomedImage(src)} title={i === 0 ? 'Foto masuk' : 'Foto keluar'}>
                              <img src={src} alt="" className="w-9 h-9 rounded-lg object-cover border border-border hover:opacity-80 transition hover:scale-105" />
                            </button>
                          ) : (
                            <div key={i} className="w-9 h-9 rounded-lg bg-page border border-border flex items-center justify-center">
                              <span className="text-slate-300 text-[10px]">—</span>
                            </div>
                          )
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-3">
                      <p className="font-medium text-navy-dark truncate max-w-[120px]">{row.member.name}</p>
                      <p className="text-xs text-slate-400 font-mono">{row.member.nim}</p>
                    </td>

                    <td className="px-5 py-3 text-slate-500 hidden sm:table-cell text-xs">{row.member.department}</td>

                    <td className="px-5 py-3 hidden lg:table-cell">
                      {row.member.jabatan
                        ? <span className="px-2 py-0.5 bg-accent-dim text-amber-700 rounded-full text-xs font-medium">{row.member.jabatan}</span>
                        : <span className="text-slate-300 text-xs">—</span>}
                    </td>

                    <td className="px-5 py-3 text-navy text-xs font-medium tabular-nums">
                      {new Date(row.checkIn).toLocaleString('id-ID', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })}
                    </td>

                    <td className="px-5 py-3 text-navy font-medium tabular-nums text-xs hidden md:table-cell">
                      {row.checkOut
                        ? new Date(row.checkOut).toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit' })
                        : <span className="text-slate-400">Belum</span>}
                    </td>

                    <td className="px-5 py-3 text-slate-600 hidden xl:table-cell tabular-nums text-xs">
                      {row.duration != null ? `${row.duration} jam` : <span className="text-slate-400">—</span>}
                    </td>

                    <td className="px-5 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_STYLE[row.status] ?? 'bg-page text-slate-600'}`}>{row.status}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {filtered.length > 0 && (
          <div className="px-5 py-3 border-t border-border text-xs text-slate-500 flex items-center justify-between">
            <span>Menampilkan <strong>{filtered.length}</strong> dari <strong>{logs.length}</strong> record</span>
            {hasActiveFilter && <span className="text-brand">{activeFilterCount} filter aktif</span>}
          </div>
        )}
      </div>

      {/* Zoom Modal */}
      {zoomedImage && (
        <div className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setZoomedImage(null)}>
          <button onClick={() => setZoomedImage(null)} className="absolute top-5 right-5 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition">
            <X size={20} />
          </button>
          <img src={zoomedImage} alt="Preview" className="max-w-full max-h-[88vh] object-contain rounded-2xl shadow-2xl" onClick={e => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
