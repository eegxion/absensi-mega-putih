const express = require('express');
const {
  getAllMembers,
  createMember,
  updateMember,
  resetMemberPassword,
  deleteMember,
} = require('../controllers/memberController');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

// Semua route anggota hanya untuk Admin
router.get('/', verifyToken, isAdmin, getAllMembers);
router.post('/', verifyToken, isAdmin, createMember);
router.put('/:id', verifyToken, isAdmin, updateMember);
router.put('/:id/reset-password', verifyToken, isAdmin, resetMemberPassword);
router.delete('/:id', verifyToken, isAdmin, deleteMember);

module.exports = router;
