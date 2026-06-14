const { PrismaClient } = require('@prisma/client');
const ExcelJS = require('exceljs');

const prisma = new PrismaClient();

function getTodayStart() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
}

function resolveStatus(settings) {
  if (!settings || settings.statusEnabled === false) return 'HADIR';
  const now = new Date();
  const timeNow = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
  return timeNow <= (settings.onTimeUntil || '09:00') ? 'HADIR' : 'TERLAMBAT';
}

const checkIn = async (req, res) => {
  try {
    const memberId = req.user.id;
    const { photo } = req.body;
    if (!photo) return res.status(400).json({ message: 'Foto wajib diambil saat Check-In.' });

    const existing = await prisma.attendance.findFirst({
      where: { memberId, checkIn: { gte: getTodayStart() } },
    });
    if (existing) return res.status(400).json({ message: 'Kamu sudah melakukan Check-In hari ini.' });

    let settings = null;
    try { settings = await prisma.appSettings.findUnique({ where: { id: 'singleton' } }); } catch {}

    const status = resolveStatus(settings);
    const attendance = await prisma.attendance.create({ data: { memberId, photoInUrl: photo, status } });

    const msg = status === 'HADIR' ? 'Tepat waktu 👍' : 'Terlambat ⚠️';
    res.status(201).json({ message: `Check-In berhasil! ${msg}`, data: attendance });
  } catch (error) {
    console.error('Check-In error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat Check-In.' });
  }
};

const checkOut = async (req, res) => {
  try {
    const memberId = req.user.id;
    const { notes, photo } = req.body;
    if (!photo) return res.status(400).json({ message: 'Foto wajib diambil saat Check-Out.' });

    const attendance = await prisma.attendance.findFirst({
      where: { memberId, checkIn: { gte: getTodayStart() }, checkOut: null },
    });
    if (!attendance) return res.status(404).json({ message: 'Data Check-In tidak ditemukan atau kamu sudah Check-Out.' });

    const checkOutTime = new Date();
    const durationHours = parseFloat(((checkOutTime - new Date(attendance.checkIn)) / 3600000).toFixed(2));

    const updated = await prisma.attendance.update({
      where: { id: attendance.id },
      data: { checkOut: checkOutTime, duration: durationHours, notes: notes?.trim() || null, photoOutUrl: photo },
    });

    res.json({ message: `Check-Out berhasil! Durasi kerja: ${durationHours} jam.`, data: updated });
  } catch (error) {
    console.error('Check-Out error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat Check-Out.' });
  }
};

const getAllAttendance = async (req, res) => {
  try {
    const { dateFrom, dateTo, department } = req.query;
    const where = {};

    if (dateFrom || dateTo) {
      where.checkIn = {};
      if (dateFrom) where.checkIn.gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        where.checkIn.lte = end;
      }
    }
    if (department) where.member = { department };

    const attendances = await prisma.attendance.findMany({
      where, include: { member: { select: { name: true, nim: true, department: true, jabatan: true } } },
      orderBy: { checkIn: 'desc' },
    });
    res.json({ data: attendances });
  } catch (error) {
    console.error('Get attendance error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat mengambil data.' });
  }
};

const exportExcel = async (req, res) => {
  try {
    const attendances = await prisma.attendance.findMany({
      include: { member: true }, orderBy: { checkIn: 'desc' },
    });
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Sistem Absensi LSO Mega Putih';
    const worksheet = workbook.addWorksheet('Laporan Absensi');
    worksheet.columns = [
      { header: 'No', key: 'no', width: 6 },
      { header: 'NIM', key: 'nim', width: 18 },
      { header: 'Nama', key: 'name', width: 25 },
      { header: 'Departemen', key: 'department', width: 20 },
      { header: 'Check In', key: 'checkIn', width: 22 },
      { header: 'Check Out', key: 'checkOut', width: 22 },
      { header: 'Durasi (Jam)', key: 'duration', width: 14 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Catatan', key: 'notes', width: 30 },
    ];
    const hRow = worksheet.getRow(1);
    hRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    hRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD62828' } };
    hRow.alignment = { vertical: 'middle', horizontal: 'center' };
    hRow.height = 22;

    attendances.forEach((r, i) => {
      const row = worksheet.addRow({
        no: i + 1, nim: r.member.nim, name: r.member.name, department: r.member.department,
        checkIn: r.checkIn.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
        checkOut: r.checkOut ? r.checkOut.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) : 'Belum Check-Out',
        duration: r.duration ?? '-', status: r.status, notes: r.notes || '-',
      });
      if (i % 2 === 1) row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF5F5' } };
    });
    worksheet.columns.forEach(c => {
      c.border = { top:{style:'thin',color:{argb:'FFE5E7EB'}}, left:{style:'thin',color:{argb:'FFE5E7EB'}}, bottom:{style:'thin',color:{argb:'FFE5E7EB'}}, right:{style:'thin',color:{argb:'FFE5E7EB'}} };
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="Laporan_Absensi_${new Date().toISOString().slice(0,10)}.xlsx"`);
    await workbook.xlsx.write(res);
    res.status(200).end();
  } catch (error) {
    console.error('Export Excel error:', error);
    res.status(500).json({ message: 'Gagal membuat file Excel.' });
  }
};

module.exports = { checkIn, checkOut, getAllAttendance, exportExcel };
