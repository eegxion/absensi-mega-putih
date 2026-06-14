const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();
const SALT_ROUNDS = 12;
const VALID_ROLES = ['USER', 'ADMIN'];

const MEMBER_SELECT = { id: true, nim: true, name: true, department: true, jabatan: true, role: true, createdAt: true };

const getAllMembers = async (req, res) => {
  try {
    const members = await prisma.member.findMany({ select: MEMBER_SELECT, orderBy: { createdAt: 'desc' } });
    res.json({ data: members });
  } catch (error) {
    console.error('Get members error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

const createMember = async (req, res) => {
  try {
    const { nim, name, password, department, jabatan, role } = req.body;
    if (!nim || !name || !password || !department) return res.status(400).json({ message: 'NIM, nama, password, dan departemen wajib diisi.' });
    if (nim.trim().length < 5) return res.status(400).json({ message: 'NIM minimal 5 karakter.' });
    if (password.length < 8) return res.status(400).json({ message: 'Password minimal 8 karakter.' });

    const existing = await prisma.member.findUnique({ where: { nim: nim.trim() } });
    if (existing) return res.status(400).json({ message: 'NIM sudah terdaftar.' });

    const validRole = VALID_ROLES.includes(role) ? role : 'USER';
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const member = await prisma.member.create({
      data: { nim: nim.trim(), name: name.trim(), password: hashedPassword, department: department.trim(), jabatan: jabatan?.trim() || null, role: validRole },
      select: MEMBER_SELECT,
    });
    res.status(201).json({ message: 'Anggota berhasil ditambahkan.', data: member });
  } catch (error) {
    console.error('Create member error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

const updateMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, department, jabatan, role } = req.body;

    const member = await prisma.member.findUnique({ where: { id } });
    if (!member) return res.status(404).json({ message: 'Anggota tidak ditemukan.' });

    const validRole = VALID_ROLES.includes(role) ? role : member.role;
    const updated = await prisma.member.update({
      where: { id },
      data: {
        name: name?.trim() || member.name,
        department: department?.trim() || member.department,
        jabatan: jabatan?.trim() || null,
        role: validRole,
      },
      select: MEMBER_SELECT,
    });
    res.json({ message: 'Data anggota berhasil diperbarui.', data: updated });
  } catch (error) {
    console.error('Update member error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

const resetMemberPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 8) return res.status(400).json({ message: 'Password baru minimal 8 karakter.' });

    const member = await prisma.member.findUnique({ where: { id } });
    if (!member) return res.status(404).json({ message: 'Anggota tidak ditemukan.' });

    const hashed = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await prisma.member.update({ where: { id }, data: { password: hashed } });
    res.json({ message: 'Password berhasil direset.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

const deleteMember = async (req, res) => {
  try {
    const { id } = req.params;
    if (id === req.user.id) return res.status(400).json({ message: 'Tidak bisa menghapus akun sendiri.' });

    const member = await prisma.member.findUnique({ where: { id } });
    if (!member) return res.status(404).json({ message: 'Anggota tidak ditemukan.' });

    await prisma.member.delete({ where: { id } });
    res.json({ message: 'Anggota berhasil dihapus.' });
  } catch (error) {
    console.error('Delete member error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

module.exports = { getAllMembers, createMember, updateMember, resetMemberPassword, deleteMember };
