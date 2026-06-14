const express = require('express');
const { register, login, getProfile, changePassword } = require('../controllers/authController');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/login', login);

// Register hanya bisa dilakukan oleh Admin (lewat halaman Kelola Anggota)
router.post('/register', verifyToken, isAdmin, register);

router.get('/profile', verifyToken, getProfile);
router.put('/change-password', verifyToken, changePassword);

module.exports = router;
