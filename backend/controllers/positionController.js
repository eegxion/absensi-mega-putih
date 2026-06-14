const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getAll = async (req, res) => {
  try {
    const positions = await prisma.position.findMany({ orderBy: { name: 'asc' } });
    res.json({ data: positions });
  } catch (error) {
    console.error('Get positions error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

const create = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'Nama jabatan wajib diisi.' });

    const existing = await prisma.position.findUnique({ where: { name: name.trim() } });
    if (existing) return res.status(400).json({ message: 'Jabatan sudah ada.' });

    const pos = await prisma.position.create({ data: { name: name.trim() } });
    res.status(201).json({ message: 'Jabatan berhasil ditambahkan.', data: pos });
  } catch (error) {
    console.error('Create position error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

const remove = async (req, res) => {
  try {
    const { id } = req.params;
    const pos = await prisma.position.findUnique({ where: { id } });
    if (!pos) return res.status(404).json({ message: 'Jabatan tidak ditemukan.' });

    await prisma.position.delete({ where: { id } });
    res.json({ message: `Jabatan "${pos.name}" berhasil dihapus.` });
  } catch (error) {
    console.error('Delete position error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

const update = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'Nama jabatan wajib diisi.' });

    const pos = await prisma.position.findUnique({ where: { id } });
    if (!pos) return res.status(404).json({ message: 'Jabatan tidak ditemukan.' });

    const updated = await prisma.position.update({ where: { id }, data: { name: name.trim() } });
    res.json({ message: 'Jabatan berhasil diperbarui.', data: updated });
  } catch (error) {
    if (error.code === 'P2002') return res.status(400).json({ message: 'Nama jabatan sudah digunakan.' });
    console.error('Update position error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

module.exports = { getAll, create, update, remove };
