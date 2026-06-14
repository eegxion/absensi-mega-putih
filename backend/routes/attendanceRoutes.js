const express = require('express');
const { checkIn, checkOut, exportExcel, getAllAttendance } = require('../controllers/attendanceController');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', verifyToken, getAllAttendance);
router.post('/checkin', verifyToken, checkIn);
router.post('/checkout', verifyToken, checkOut);
router.get('/export', verifyToken, isAdmin, exportExcel);

module.exports = router;
