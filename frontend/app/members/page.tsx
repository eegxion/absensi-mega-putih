'use client';
import { useState, useEffect, useCallback } from 'react';
import { Plus, Key, Edit, Trash2, X, Search, RefreshCw } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '../components/Toast';

interface Member { id: string; nim: string; name: string; department: string; jabatan: string | null; role: 'USER' | 'ADMIN'; }

const emptyForm = { nim: '', name: '', department: '', jabatan: '', password: '', role: 'USER' };
const inputCls = 'w-full px-3.5 py-2 border border-border rounded-xl text-sm bg-page focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent transition';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-navy-dark/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border sticky top-0 bg-card">
          <h2 className="font-semibold text-navy-dark text-sm">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition p-1 rounded-lg hover:bg-page"><X size={17} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ModalActions({ onCancel, onConfirm, confirmLabel, danger }: { onCancel: () => void; onConfirm: () => void; confirmLabel: string; danger?: boolean; }) {
  return (
    <div className="flex gap-2 px-6 pb-6 pt-2 sticky bottom-0 bg-card border-t border-border">
      <button onClick={onCancel} className="flex-1 py-2.5 border border-border text-slate-700 rounded-xl text-sm font-medium hover:bg-page transition">Batal</button>
      <button onClick={onConfirm} className={`flex-1 py-2.5 text-white rounded-xl text-sm font-semibold transition ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-brand hover:bg-brand-dark'}`}>{confirmLabel}</button>
    </div>
  );
}

export default function ManageMembers() {
  const { showToast } = useToast();
  const [currentUser] = useState<any>(() => { try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; } });

  const [members, setMembers] = useState<Member[]>([]);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [positions, setPositions] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [selected, setSelected] = useState<Member | null>(null);

  const [addForm, setAddForm] = useState(emptyForm);
  const [editForm, setEditForm] = useState({ name: '', department: '', jabatan: '', role: '' });
  const [newPw, setNewPw] = useState('');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, dRes, pRes] = await Promise.all([
        api.get('/members'),
        api.get('/departments'),
        api.get('/positions'),
      ]);
      setMembers(mRes.data.data);
      setDepartments(dRes.data.data);
      setPositions(pRes.data.data);
    } catch { showToast('Gagal memuat data.', 'error'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (currentUser.role === 'ADMIN') fetchAll(); }, [fetchAll, currentUser.role]);

  // Set default department/position once loaded
  useEffect(() => {
    if (departments.length && !addForm.department) setAddForm(f => ({ ...f, department: departments[0].name }));
  }, [departments]);

  const filtered = members.filter(m =>
    m.name.toLowerCase().includes(search.toLowerCase()) ||
    m.nim.includes(search) ||
    m.department.toLowerCase().includes(search.toLowerCase()) ||
    (m.jabatan || '').toLowerCase().includes(search.toLowerCase())
  );

  const handleAdd = async () => {
    if (!addForm.nim || !addForm.name || !addForm.password || !addForm.department) {
      showToast('NIM, nama, departemen, dan password wajib diisi.', 'error'); return;
    }
    try {
      await api.post('/members', addForm);
      showToast('Anggota berhasil ditambahkan.', 'success');
      setAddOpen(false);
      setAddForm({ ...emptyForm, department: departments[0]?.name || '' });
      fetchAll();
    } catch (err: any) { showToast(err.response?.data?.message || 'Gagal menambah anggota.', 'error'); }
  };

  const handleEdit = async () => {
    if (!selected) return;
    try {
      await api.put(`/members/${selected.id}`, editForm);
      showToast('Data berhasil diperbarui.', 'success');
      setEditOpen(false); fetchAll();
    } catch (err: any) { showToast(err.response?.data?.message || 'Gagal memperbarui.', 'error'); }
  };

  const handleResetPw = async () => {
    if (!selected) return;
    if (newPw.length < 8) { showToast('Password minimal 8 karakter.', 'error'); return; }
    try {
      await api.put(`/members/${selected.id}/reset-password`, { newPassword: newPw });
      showToast('Password berhasil direset.', 'success');
      setPwOpen(false); setNewPw('');
    } catch (err: any) { showToast(err.response?.data?.message || 'Gagal reset password.', 'error'); }
  };

  const handleDelete = async () => {
    if (!selected) return;
    try {
      await api.delete(`/members/${selected.id}`);
      showToast('Anggota berhasil dihapus.', 'success');
      setDelOpen(false); fetchAll();
    } catch (err: any) { showToast(err.response?.data?.message || 'Gagal menghapus.', 'error'); }
  };

  if (currentUser.role !== 'ADMIN') {
    return <div className="flex items-center justify-center min-h-64"><div className="text-center"><p className="font-semibold text-navy">Akses Terbatas</p><p className="text-sm text-slate-500 mt-1">Halaman ini hanya untuk Admin.</p></div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-dark">Kelola Anggota</h1>
          <p className="text-slate-500 text-sm mt-0.5">Manajemen data anggota, departemen, dan jabatan.</p>
        </div>
        <button onClick={() => { setAddForm({ ...emptyForm, department: departments[0]?.name || '' }); setAddOpen(true); }}
          className="flex items-center gap-2 px-3.5 py-2 bg-brand text-white rounded-xl text-sm font-semibold hover:bg-brand-dark transition shadow-sm">
          <Plus size={15} /> Tambah Anggota
        </button>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input type="text" placeholder="Cari nama, NIM, jabatan..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-border rounded-xl text-sm bg-card focus:outline-none focus:ring-2 focus:ring-brand" />
        </div>
        <button onClick={fetchAll} title="Refresh" className="p-2 border border-border rounded-xl text-slate-500 hover:bg-page transition"><RefreshCw size={16} /></button>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-page border-b border-border text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-5 py-3 font-medium">Anggota</th>
                <th className="px-5 py-3 font-medium hidden sm:table-cell">Departemen</th>
                <th className="px-5 py-3 font-medium hidden md:table-cell">Jabatan</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr><td colSpan={5} className="py-12 text-center">
                  <div className="flex items-center justify-center gap-2 text-slate-500 text-sm">
                    <div className="w-4 h-4 border-2 border-brand border-t-transparent rounded-full animate-spin" /> Memuat...
                  </div>
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} className="py-12 text-center text-slate-500 text-sm">
                  {search ? `Tidak ada hasil untuk "${search}".` : 'Belum ada anggota.'}
                </td></tr>
              ) : (
                filtered.map(m => (
                  <tr key={m.id} className="hover:bg-page transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-navy-dark">{m.name}</p>
                      <p className="text-xs text-slate-400 font-mono">{m.nim}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 hidden sm:table-cell">{m.department}</td>
                    <td className="px-5 py-3.5 hidden md:table-cell">
                      {m.jabatan
                        ? <span className="px-2.5 py-1 bg-accent-dim text-amber-700 rounded-full text-xs font-medium">{m.jabatan}</span>
                        : <span className="text-slate-300 text-xs">—</span>}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${m.role === 'ADMIN' ? 'bg-brand-dim text-brand' : 'bg-page text-slate-600 border border-border'}`}>{m.role}</span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-0.5">
                        <button onClick={() => { setSelected(m); setNewPw(''); setPwOpen(true); }} title="Reset Password" className="p-2 text-slate-400 hover:text-brand hover:bg-brand-dim rounded-lg transition"><Key size={15} /></button>
                        <button onClick={() => { setSelected(m); setEditForm({ name: m.name, department: m.department, jabatan: m.jabatan || '', role: m.role }); setEditOpen(true); }} title="Edit" className="p-2 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition"><Edit size={15} /></button>
                        <button onClick={() => { setSelected(m); setDelOpen(true); }} title="Hapus" className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > 0 && <div className="px-5 py-3 border-t border-border text-xs text-slate-500">{filtered.length} anggota</div>}
      </div>

      {/* Add Modal */}
      {addOpen && (
        <Modal title="Tambah Anggota Baru" onClose={() => setAddOpen(false)}>
          <div className="px-6 py-4 space-y-3">
            <Field label="Nama Lengkap"><input type="text" value={addForm.name} onChange={e => setAddForm({...addForm, name: e.target.value})} placeholder="Contoh: John Doe" className={inputCls} /></Field>
            <Field label="ID / NIM"><input type="text" value={addForm.nim} onChange={e => setAddForm({...addForm, nim: e.target.value})} placeholder="Min. 5 karakter" className={inputCls} /></Field>
            <Field label="Departemen">
              <select value={addForm.department} onChange={e => setAddForm({...addForm, department: e.target.value})} className={inputCls}>
                <option value="">-- Pilih Departemen --</option>
                {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
              </select>
            </Field>
            <Field label="Jabatan (opsional)">
              <select value={addForm.jabatan} onChange={e => setAddForm({...addForm, jabatan: e.target.value})} className={inputCls}>
                <option value="">-- Pilih Jabatan --</option>
                {positions.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
              </select>
            </Field>
            <Field label="Role">
              <select value={addForm.role} onChange={e => setAddForm({...addForm, role: e.target.value})} className={inputCls}>
                <option value="USER">User</option>
                <option value="ADMIN">Admin</option>
              </select>
            </Field>
            <Field label="Password"><input type="password" value={addForm.password} onChange={e => setAddForm({...addForm, password: e.target.value})} placeholder="Min. 8 karakter" className={inputCls} /></Field>
          </div>
          <ModalActions onCancel={() => setAddOpen(false)} onConfirm={handleAdd} confirmLabel="Simpan Anggota" />
        </Modal>
      )}

      {/* Edit Modal */}
      {editOpen && selected && (
        <Modal title={`Edit — ${selected.name}`} onClose={() => setEditOpen(false)}>
          <div className="px-6 py-4 space-y-3">
            <Field label="Nama Lengkap"><input type="text" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} className={inputCls} /></Field>
            <Field label="Departemen">
              <select value={editForm.department} onChange={e => setEditForm({...editForm, department: e.target.value})} className={inputCls}>
                <option value="">-- Pilih Departemen --</option>
                {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
              </select>
            </Field>
            <Field label="Jabatan (opsional)">
              <select value={editForm.jabatan} onChange={e => setEditForm({...editForm, jabatan: e.target.value})} className={inputCls}>
                <option value="">-- Tanpa Jabatan --</option>
                {positions.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
              </select>
            </Field>
            <Field label="Role">
              <select value={editForm.role} onChange={e => setEditForm({...editForm, role: e.target.value})} className={inputCls}>
                <option value="USER">User</option>
                <option value="ADMIN">Admin</option>
              </select>
            </Field>
          </div>
          <ModalActions onCancel={() => setEditOpen(false)} onConfirm={handleEdit} confirmLabel="Simpan Perubahan" />
        </Modal>
      )}

      {/* Reset Password */}
      {pwOpen && selected && (
        <Modal title={`Reset Password — ${selected.name}`} onClose={() => setPwOpen(false)}>
          <div className="px-6 py-4 space-y-3">
            <Field label="Password Baru"><input type="password" value={newPw} onChange={e => setNewPw(e.target.value)} placeholder="Min. 8 karakter" className={inputCls} /></Field>
            <p className="text-xs text-slate-400">Anggota perlu login ulang setelah password direset.</p>
          </div>
          <ModalActions onCancel={() => setPwOpen(false)} onConfirm={handleResetPw} confirmLabel="Reset Password" />
        </Modal>
      )}

      {/* Delete Confirm */}
      {delOpen && selected && (
        <Modal title="Konfirmasi Hapus" onClose={() => setDelOpen(false)}>
          <div className="px-6 py-4">
            <p className="text-sm text-slate-600">Yakin ingin menghapus <span className="font-semibold text-navy-dark">{selected.name}</span> (<span className="font-mono text-xs">{selected.nim}</span>)?</p>
            <p className="text-xs text-slate-400 mt-2">Seluruh data kehadiran anggota ini akan ikut terhapus.</p>
          </div>
          <ModalActions onCancel={() => setDelOpen(false)} onConfirm={handleDelete} confirmLabel="Ya, Hapus" danger />
        </Modal>
      )}
    </div>
  );
}
