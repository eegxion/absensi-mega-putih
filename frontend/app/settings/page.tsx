'use client';
import { useState, useEffect, useCallback } from 'react';
import {
  User, Shield, ClipboardList, Building2,
  Eye, EyeOff, Lock, Save, Plus, Trash2, Pencil, X, Check
} from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '../components/Toast';

const inputCls =
  'w-full px-3.5 py-2.5 border border-border rounded-xl text-sm bg-page focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition';
const readonlyCls =
  'w-full px-3.5 py-2.5 border border-border rounded-xl text-sm bg-page text-slate-600 select-none';

type Tab = 'profile' | 'security' | 'rules' | 'org';

/* ── Toggle ─────────────────────────────────────────────────────────────────── */
function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className={`relative w-11 h-6 rounded-full transition-colors shrink-0 focus:outline-none ${value ? 'bg-brand' : 'bg-slate-300'}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${value ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );
}

function addMinute(t: string) {
  const [h, m] = t.split(':').map(Number);
  const tot = h * 60 + m + 1;
  return `${String(Math.floor(tot / 60)).padStart(2, '0')}:${String(tot % 60).padStart(2, '0')}`;
}

/* ── List item with inline rename ────────────────────────────────────────────── */
function ListItem({ name, onDelete, onRename }: {
  name: string; onDelete: () => void; onRename: (n: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(name);
  const commit = () => { if (val.trim() && val.trim() !== name) onRename(val.trim()); setEditing(false); };
  const cancel = () => { setVal(name); setEditing(false); };

  if (editing) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 bg-brand-dim border border-brand-muted rounded-xl">
        <input
          autoFocus value={val}
          onChange={e => setVal(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') cancel(); }}
          className="flex-1 text-sm bg-transparent outline-none text-navy-dark min-w-0"
        />
        <button onClick={commit} className="text-green-600 hover:text-green-700 shrink-0"><Check size={15} /></button>
        <button onClick={cancel} className="text-slate-400 hover:text-slate-600 shrink-0"><X size={15} /></button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-border bg-card hover:bg-page transition group">
      <span className="text-sm text-navy-dark truncate">{name}</span>
      <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition shrink-0">
        <button onClick={() => { setVal(name); setEditing(true); }} className="p-1.5 text-slate-400 hover:text-brand hover:bg-brand-dim rounded-lg transition">
          <Pencil size={13} />
        </button>
        <button onClick={onDelete} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition">
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

/* ── Add input ───────────────────────────────────────────────────────────────── */
function AddInput({ placeholder, onAdd }: { placeholder: string; onAdd: (name: string) => void }) {
  const [val, setVal] = useState('');
  const submit = () => { if (val.trim()) { onAdd(val.trim()); setVal(''); } };
  return (
    <div className="flex gap-2">
      <input
        value={val}
        onChange={e => setVal(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && submit()}
        placeholder={placeholder}
        className="flex-1 min-w-0 px-3.5 py-2 border border-border rounded-xl text-sm bg-page focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand transition"
      />
      <button
        onClick={submit}
        disabled={!val.trim()}
        className="flex items-center gap-1.5 px-3.5 py-2 bg-brand text-white rounded-xl text-sm font-medium hover:bg-brand-dark transition disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
      >
        <Plus size={14} /> Tambah
      </button>
    </div>
  );
}

/* ── Section card for dept/jabatan ──────────────────────────────────────────── */
function OrgSection({ title, count, items, placeholder, onAdd, onDelete, onRename, hint }: {
  title: string; count: number; items: { id: string; name: string }[];
  placeholder: string; onAdd: (n: string) => void;
  onDelete: (id: string) => void; onRename: (id: string, n: string) => void;
  hint?: string;
}) {
  return (
    <div className="bg-page rounded-2xl border border-border p-5 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-navy-dark text-sm">{title}</h3>
        <span className="text-xs text-slate-500 bg-card border border-border px-2 py-0.5 rounded-full">
          {count} item
        </span>
      </div>

      {/* List */}
      <div className="space-y-1.5">
        {items.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-5">Belum ada {title.toLowerCase()}.</p>
        ) : (
          items.map(item => (
            <ListItem
              key={item.id}
              name={item.name}
              onDelete={() => onDelete(item.id)}
              onRename={name => onRename(item.id, name)}
            />
          ))
        )}
      </div>

      {/* Add input */}
      <AddInput placeholder={placeholder} onAdd={onAdd} />

      {hint && <p className="text-xs text-slate-400 leading-relaxed">{hint}</p>}
    </div>
  );
}

/* ── Main Page ───────────────────────────────────────────────────────────────── */
export default function SettingsPage() {
  const { showToast } = useToast();
  const [user, setUser] = useState<any>({});
  const [tab, setTab] = useState<Tab>('profile');

  // Security state
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  // Rules state
  const [rules, setRules] = useState({ statusEnabled: true, onTimeUntil: '09:00', lateUntil: '12:00' });
  const [savingRules, setSavingRules] = useState(false);
  const [loadingRules, setLoadingRules] = useState(false);

  // Org state
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [positions, setPositions] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    try { const s = localStorage.getItem('user'); if (s) setUser(JSON.parse(s)); } catch {}
  }, []);

  const fetchRules = useCallback(async () => {
    setLoadingRules(true);
    try { const r = await api.get('/settings'); setRules(r.data.data); }
    catch { showToast('Gagal memuat aturan kehadiran.', 'error'); }
    finally { setLoadingRules(false); }
  }, []);

  const fetchOrg = useCallback(async () => {
    try {
      const [d, p] = await Promise.all([api.get('/departments'), api.get('/positions')]);
      setDepartments(d.data.data);
      setPositions(p.data.data);
    } catch { showToast('Gagal memuat data organisasi.', 'error'); }
  }, []);

  useEffect(() => {
    if (user?.role === 'ADMIN') { fetchRules(); fetchOrg(); }
  }, [user?.role, fetchRules, fetchOrg]);

  /* Dept actions */
  const addDept = async (name: string) => {
    try { await api.post('/departments', { name }); showToast('Departemen ditambahkan.', 'success'); fetchOrg(); }
    catch (e: any) { showToast(e.response?.data?.message || 'Gagal menambah.', 'error'); }
  };
  const renameDept = async (id: string, name: string) => {
    try { await api.put(`/departments/${id}`, { name }); showToast('Departemen diperbarui.', 'success'); fetchOrg(); }
    catch (e: any) { showToast(e.response?.data?.message || 'Gagal memperbarui.', 'error'); }
  };
  const deleteDept = async (id: string) => {
    try { await api.delete(`/departments/${id}`); showToast('Departemen dihapus.', 'success'); fetchOrg(); }
    catch (e: any) { showToast(e.response?.data?.message || 'Gagal menghapus.', 'error'); }
  };

  /* Position actions */
  const addPos = async (name: string) => {
    try { await api.post('/positions', { name }); showToast('Jabatan ditambahkan.', 'success'); fetchOrg(); }
    catch (e: any) { showToast(e.response?.data?.message || 'Gagal menambah.', 'error'); }
  };
  const renamePos = async (id: string, name: string) => {
    try { await api.put(`/positions/${id}`, { name }); showToast('Jabatan diperbarui.', 'success'); fetchOrg(); }
    catch (e: any) { showToast(e.response?.data?.message || 'Gagal memperbarui.', 'error'); }
  };
  const deletePos = async (id: string) => {
    try { await api.delete(`/positions/${id}`); showToast('Jabatan dihapus.', 'success'); fetchOrg(); }
    catch (e: any) { showToast(e.response?.data?.message || 'Gagal menghapus.', 'error'); }
  };

  /* Password change */
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPw || !newPw || !confirmPw) { showToast('Semua field wajib diisi.', 'error'); return; }
    if (newPw.length < 8) { showToast('Password baru minimal 8 karakter.', 'error'); return; }
    if (newPw !== confirmPw) { showToast('Konfirmasi password tidak cocok.', 'error'); return; }
    if (currentPw === newPw) { showToast('Password baru tidak boleh sama dengan yang lama.', 'error'); return; }
    setSavingPw(true);
    try {
      await api.put('/auth/change-password', { currentPassword: currentPw, newPassword: newPw });
      showToast('Password berhasil diperbarui.', 'success');
      setCurrentPw(''); setNewPw(''); setConfirmPw('');
    } catch (e: any) { showToast(e.response?.data?.message || 'Gagal mengubah password.', 'error'); }
    finally { setSavingPw(false); }
  };

  /* Save rules */
  const handleSaveRules = async () => {
    if (rules.statusEnabled && rules.onTimeUntil >= rules.lateUntil) {
      showToast('Batas terlambat harus lebih akhir dari batas tepat waktu.', 'error'); return;
    }
    setSavingRules(true);
    try { await api.put('/settings', rules); showToast('Pengaturan kehadiran disimpan.', 'success'); }
    catch (e: any) { showToast(e.response?.data?.message || 'Gagal menyimpan.', 'error'); }
    finally { setSavingRules(false); }
  };

  const TABS = [
    { id: 'profile' as Tab, label: 'Profil Saya', icon: User },
    { id: 'security' as Tab, label: 'Keamanan', icon: Shield },
    ...(user?.role === 'ADMIN' ? [
      { id: 'rules' as Tab, label: 'Aturan Kehadiran', icon: ClipboardList },
      { id: 'org' as Tab, label: 'Dept & Jabatan', icon: Building2 },
    ] : []),
  ];

  return (
    <div className="space-y-6 w-full">
      <div>
        <h1 className="text-2xl font-bold text-navy-dark">Pengaturan</h1>
        <p className="text-slate-500 text-sm mt-0.5">Kelola profil, keamanan, dan konfigurasi sistem.</p>
      </div>

      <div className="bg-card border border-border rounded-2xl shadow-sm w-full overflow-hidden">
        <div className="flex flex-col md:flex-row w-full">

          {/* ── Tab Sidebar ─────────────────────────────────────────── */}
          <div className="md:w-52 shrink-0 border-b md:border-b-0 md:border-r border-border bg-page p-3">
            {/* Mobile: horizontal scroll */}
            <div className="flex md:flex-col gap-1 overflow-x-auto md:overflow-x-visible pb-1 md:pb-0 no-scrollbar">
              {TABS.map(t => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition shrink-0 w-full text-left
                    ${tab === t.id ? 'bg-brand-dim text-brand' : 'text-slate-500 hover:bg-slate-100 hover:text-navy'}`}
                >
                  <t.icon size={15} className="shrink-0" />
                  <span className="whitespace-nowrap">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* ── Content ─────────────────────────────────────────────── */}
          <div className="flex-1 min-w-0 p-5 md:p-8">

            {/* PROFIL */}
            {tab === 'profile' && (
              <div className="space-y-5 max-w-md">
                <h2 className="font-semibold text-navy-dark">Informasi Akun</h2>
                <div className="space-y-4">
                  {[
                    { label: 'Nama Lengkap', value: user?.name || '—', mono: false },
                    { label: 'ID / NIM', value: user?.nim || '—', mono: true },
                    { label: 'Departemen', value: user?.department || '—', mono: false },
                    { label: 'Role', value: user?.role || '—', mono: false },
                  ].map(f => (
                    <div key={f.label}>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5">{f.label}</label>
                      <div className={`${readonlyCls} ${f.mono ? 'font-mono' : ''}`}>{f.value}</div>
                    </div>
                  ))}
                </div>
                <div className="p-3.5 bg-page rounded-xl border border-border">
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Data profil dikelola oleh Admin. Hubungi Admin untuk perubahan nama atau departemen.
                  </p>
                </div>
              </div>
            )}

            {/* KEAMANAN */}
            {tab === 'security' && (
              <form onSubmit={handleChangePassword} className="space-y-5 max-w-md">
                <h2 className="font-semibold text-navy-dark">Ganti Password</h2>
                {[
                  { label: 'Password Saat Ini', val: currentPw, set: setCurrentPw, show: showCurrent, toggle: () => setShowCurrent(v => !v), ph: '••••••••' },
                  { label: 'Password Baru', val: newPw, set: setNewPw, show: showNew, toggle: () => setShowNew(v => !v), ph: 'Min. 8 karakter' },
                ].map(f => (
                  <div key={f.label}>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5">{f.label}</label>
                    <div className="relative">
                      <input type={f.show ? 'text' : 'password'} value={f.val} onChange={e => f.set(e.target.value)}
                        placeholder={f.ph} className={`${inputCls} pr-11`} />
                      <button type="button" tabIndex={-1} onClick={f.toggle}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition">
                        {f.show ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                ))}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5">Konfirmasi Password Baru</label>
                  <input type="password" value={confirmPw} onChange={e => setConfirmPw(e.target.value)}
                    placeholder="Ulangi password baru" className={inputCls} />
                  {confirmPw && newPw && confirmPw !== newPw && (
                    <p className="text-xs text-brand mt-1.5">Password tidak cocok.</p>
                  )}
                </div>
                {newPw && (
                  <div className="flex items-center gap-1.5">
                    {[1, 6, 8, 12].map((len, i) => (
                      <div key={i} className={`h-1 flex-1 rounded-full transition-colors
                        ${newPw.length >= len ? ['bg-red-400','bg-amber-400','bg-blue-400','bg-green-500'][i] : 'bg-border'}`} />
                    ))}
                    <span className="text-xs text-slate-400 ml-1 shrink-0">
                      {newPw.length < 6 ? 'Lemah' : newPw.length < 8 ? 'Cukup' : newPw.length < 12 ? 'Kuat' : 'Sangat Kuat'}
                    </span>
                  </div>
                )}
                <button type="submit" disabled={savingPw}
                  className="flex items-center gap-2 px-5 py-2.5 bg-navy text-white rounded-xl text-sm font-semibold hover:bg-navy-dark transition disabled:opacity-60">
                  {savingPw ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Lock size={15} />}
                  {savingPw ? 'Menyimpan...' : 'Perbarui Password'}
                </button>
              </form>
            )}

            {/* ATURAN KEHADIRAN */}
            {tab === 'rules' && (
              <div className="space-y-5 max-w-md">
                <h2 className="font-semibold text-navy-dark">Aturan Kehadiran</h2>
                {loadingRules ? (
                  <div className="flex items-center gap-2 text-slate-500 text-sm py-6">
                    <div className="w-4 h-4 border-2 border-brand border-t-transparent rounded-full animate-spin" /> Memuat...
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between p-4 bg-page rounded-xl border border-border">
                      <div className="flex-1 pr-4 min-w-0">
                        <p className="font-medium text-sm text-navy-dark">Perhitungan Status Otomatis</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {rules.statusEnabled ? 'Aktif — ditentukan otomatis berdasarkan jam check-in.' : 'Nonaktif — semua check-in dicatat sebagai HADIR.'}
                        </p>
                      </div>
                      <Toggle value={rules.statusEnabled} onChange={v => setRules(r => ({ ...r, statusEnabled: v }))} />
                    </div>

                    {rules.statusEnabled && (
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5">Batas Tepat Waktu</label>
                            <input type="time" value={rules.onTimeUntil}
                              onChange={e => setRules(r => ({ ...r, onTimeUntil: e.target.value }))} className={inputCls} />
                            <p className="text-xs text-slate-400 mt-1">Sebelum jam ini = <strong>HADIR</strong></p>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5">Batas Terlambat</label>
                            <input type="time" value={rules.lateUntil}
                              onChange={e => setRules(r => ({ ...r, lateUntil: e.target.value }))} className={inputCls} />
                            <p className="text-xs text-slate-400 mt-1">Setelah batas = <strong>TERLAMBAT</strong></p>
                          </div>
                        </div>

                        {rules.onTimeUntil >= rules.lateUntil && (
                          <p className="text-xs text-brand bg-brand-dim px-3 py-2 rounded-lg border border-brand-muted">
                            ⚠ Batas terlambat harus lebih akhir dari batas tepat waktu.
                          </p>
                        )}

                        <div className="p-4 bg-page rounded-xl border border-border space-y-2.5">
                          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Preview Aturan</p>
                          {[
                            { dot: 'bg-green-500', text: `Sebelum / tepat ${rules.onTimeUntil}`, badge: 'HADIR', cls: 'text-green-700' },
                            { dot: 'bg-amber-500', text: `${addMinute(rules.onTimeUntil)} — ${rules.lateUntil}`, badge: 'TERLAMBAT', cls: 'text-amber-700' },
                            { dot: 'bg-red-500', text: `Setelah ${rules.lateUntil}`, badge: 'TERLAMBAT', cls: 'text-red-700', note: '(sangat terlambat)' },
                          ].map((row, i) => (
                            <div key={i} className="flex items-center gap-2 text-sm flex-wrap">
                              <span className={`w-2 h-2 rounded-full shrink-0 ${row.dot}`} />
                              <span className="text-slate-600">{row.text}</span>
                              <span className="text-slate-300">→</span>
                              <span className={`font-semibold ${row.cls}`}>{row.badge}</span>
                              {row.note && <span className="text-slate-400 text-xs">{row.note}</span>}
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {!rules.statusEnabled && (
                      <div className="p-4 bg-green-50 rounded-xl border border-green-200">
                        <p className="text-sm text-green-700">✓ Semua check-in akan dicatat sebagai <strong>HADIR</strong>.</p>
                      </div>
                    )}

                    <button
                      onClick={handleSaveRules}
                      disabled={savingRules || (rules.statusEnabled && rules.onTimeUntil >= rules.lateUntil)}
                      className="flex items-center gap-2 px-5 py-2.5 bg-brand text-white rounded-xl text-sm font-semibold hover:bg-brand-dark transition disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {savingRules ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={15} />}
                      {savingRules ? 'Menyimpan...' : 'Simpan Pengaturan'}
                    </button>
                  </>
                )}
              </div>
            )}

            {/* DEPARTEMEN & JABATAN */}
            {tab === 'org' && (
              <div className="space-y-4 w-full">
                <div>
                  <h2 className="font-semibold text-navy-dark">Departemen &amp; Jabatan</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Kelola opsi departemen dan jabatan yang tersedia untuk anggota.
                  </p>
                </div>

                {/* Two sections stacked — no horizontal overflow */}
                <OrgSection
                  title="Departemen"
                  count={departments.length}
                  items={departments}
                  placeholder="Nama departemen baru..."
                  onAdd={addDept}
                  onDelete={deleteDept}
                  onRename={renameDept}
                  hint="Hover item untuk rename atau hapus. Anggota yang sudah ada tidak terpengaruh jika departemen dihapus dari daftar ini."
                />

                <OrgSection
                  title="Jabatan"
                  count={positions.length}
                  items={positions}
                  placeholder="Nama jabatan baru..."
                  onAdd={addPos}
                  onDelete={deletePos}
                  onRename={renamePos}
                  hint="Contoh: Ketua, Wakil Ketua, Sekretaris, Bendahara, Koordinator, Anggota."
                />
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}