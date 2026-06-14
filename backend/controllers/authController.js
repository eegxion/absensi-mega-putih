const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const prisma = new PrismaClient();

// ── Helpers ───────────────────────────────────────────────────────────────────
const SALT_ROUNDS = 12;

function validateRequired(fields) {
  for (const [key, val] of Object.entries(fields)) {
    if (!val || (typeof val === 'string' && !val.trim())) {
      return `Field '${key}' wajib diisi.`;
    }
  }
  return null;
}

// ── Register (hanya via Admin) ────────────────────────────────────────────────
const register = async (req, res) => {
  try {
    const { nim, name, password, department } = req.body;

    const missing = validateRequired({ nim, name, password, department });
    if (missing) return res.status(400).json({ message: missing });

    if (nim.trim().length < 5 || nim.trim().length > 20) {
      return res.status(400).json({ message: 'NIM harus antara 5–20 karakter.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password minimal 8 karakter.' });
    }

    const existing = await prisma.member.findUnique({ where: { nim: nim.trim() } });
    if (existing) return res.status(400).json({ message: 'NIM sudah terdaftar.' });

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const newMember = await prisma.member.create({
      data: { nim: nim.trim(), name: name.trim(), password: hashedPassword, department: department.trim(), role: 'USER' },
    });

    res.status(201).json({
      message: 'Anggota berhasil didaftarkan.',
      data: { id: newMember.id, nim: newMember.nim },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

// ── Login ─────────────────────────────────────────────────────────────────────
const login = async (req, res) => {
  try {
    const { nim, password } = req.body;

    if (!nim || !password) {
      return res.status(400).json({ message: 'NIM dan password wajib diisi.' });
    }

    const member = await prisma.member.findUnique({ where: { nim: nim.trim() } });

    // Generic error — hindari user enumeration
    if (!member) {
      // Lakukan bcrypt dummy agar waktu respons sama (timing-safe)
      await bcrypt.compare(password, '$2b$12$invalidhashpaddingtomatchtime0000000000000000000000000');
      return res.status(401).json({ message: 'NIM atau password salah.' });
    }

    const isPasswordValid = await bcrypt.compare(password, member.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'NIM atau password salah.' });
    }

    const token = jwt.sign(
      { id: member.id, nim: member.nim, role: member.role },
      process.env.JWT_SECRET,
      { expiresIn: '8h', issuer: 'mega-putih' }
    );

    res.json({
      message: 'Login berhasil.',
      token,
      user: {
        nim: member.nim,
        name: member.name,
        role: member.role,
        department: member.department,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

// ── Get Profile ───────────────────────────────────────────────────────────────
const getProfile = async (req, res) => {
  try {
    const member = await prisma.member.findUnique({
      where: { id: req.user.id },
      select: { id: true, nim: true, name: true, department: true, role: true, createdAt: true },
    });
    if (!member) return res.status(404).json({ message: 'User tidak ditemukan.' });
    res.json({ data: member });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

// ── Change Password ───────────────────────────────────────────────────────────
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Password lama dan baru wajib diisi.' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'Password baru minimal 8 karakter.' });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ message: 'Password baru tidak boleh sama dengan password lama.' });
    }

    const member = await prisma.member.findUnique({ where: { id: req.user.id } });
    if (!member) return res.status(404).json({ message: 'User tidak ditemukan.' });

    const isValid = await bcrypt.compare(currentPassword, member.password);
    if (!isValid) return res.status(401).json({ message: 'Password saat ini tidak sesuai.' });

    const hashed = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await prisma.member.update({ where: { id: req.user.id }, data: { password: hashed } });

    res.json({ message: 'Password berhasil diperbarui.' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

module.exports = { register, login, getProfile, changePassword };
