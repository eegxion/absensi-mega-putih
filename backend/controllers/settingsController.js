const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const SINGLETON_ID = 'singleton';

const DEFAULT_SETTINGS = {
  id: SINGLETON_ID,
  statusEnabled: true,
  onTimeUntil: '09:00',
  lateUntil: '12:00',
};

// ── GET settings (semua user bisa baca) ───────────────────────────────────────
const getSettings = async (req, res) => {
  try {
    let settings = await prisma.appSettings.findUnique({ where: { id: SINGLETON_ID } });

    // Auto-seed default jika belum ada
    if (!settings) {
      settings = await prisma.appSettings.create({ data: DEFAULT_SETTINGS });
    }

    res.json({ data: settings });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

// ── UPDATE settings (Admin only) ──────────────────────────────────────────────
const updateSettings = async (req, res) => {
  try {
    const { statusEnabled, onTimeUntil, lateUntil } = req.body;

    // Validasi format waktu HH:MM
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    if (onTimeUntil && !timeRegex.test(onTimeUntil)) {
      return res.status(400).json({ message: 'Format batas tepat waktu tidak valid (HH:MM).' });
    }
    if (lateUntil && !timeRegex.test(lateUntil)) {
      return res.status(400).json({ message: 'Format batas terlambat tidak valid (HH:MM).' });
    }
    if (onTimeUntil && lateUntil && onTimeUntil >= lateUntil) {
      return res.status(400).json({ message: 'Batas terlambat harus lebih akhir dari batas tepat waktu.' });
    }

    const settings = await prisma.appSettings.upsert({
      where: { id: SINGLETON_ID },
      update: {
        ...(statusEnabled !== undefined && { statusEnabled: Boolean(statusEnabled) }),
        ...(onTimeUntil && { onTimeUntil }),
        ...(lateUntil && { lateUntil }),
        updatedAt: new Date(),
      },
      create: {
        ...DEFAULT_SETTINGS,
        ...(statusEnabled !== undefined && { statusEnabled: Boolean(statusEnabled) }),
        ...(onTimeUntil && { onTimeUntil }),
        ...(lateUntil && { lateUntil }),
      },
    });

    res.json({ message: 'Pengaturan kehadiran berhasil disimpan.', data: settings });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  }
};

module.exports = { getSettings, updateSettings };
