const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getAll = async (req, res) => {
  try {
    const departments = await prisma.department.findMany({ orderBy: { name: 'asc' } });
    res.json({ data: departments });
  } catch (error) {
    console.error('Get departments error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

const create = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'Nama departemen wajib diisi.' });

    const existing = await prisma.department.findUnique({ where: { name: name.trim() } });
    if (existing) return res.status(400).json({ message: 'Departemen sudah ada.' });

    const dept = await prisma.department.create({ data: { name: name.trim() } });
    res.status(201).json({ message: 'Departemen berhasil ditambahkan.', data: dept });
  } catch (error) {
    console.error('Create department error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

const remove = async (req, res) => {
  try {
    const { id } = req.params;
    const dept = await prisma.department.findUnique({ where: { id } });
    if (!dept) return res.status(404).json({ message: 'Departemen tidak ditemukan.' });

    await prisma.department.delete({ where: { id } });
    res.json({ message: `Departemen "${dept.name}" berhasil dihapus.` });
  } catch (error) {
    console.error('Delete department error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

const update = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'Nama departemen wajib diisi.' });

    const dept = await prisma.department.findUnique({ where: { id } });
    if (!dept) return res.status(404).json({ message: 'Departemen tidak ditemukan.' });

    const updated = await prisma.department.update({ where: { id }, data: { name: name.trim() } });
    res.json({ message: 'Departemen berhasil diperbarui.', data: updated });
  } catch (error) {
    if (error.code === 'P2002') return res.status(400).json({ message: 'Nama departemen sudah digunakan.' });
    console.error('Update department error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

module.exports = { getAll, create, update, remove };
