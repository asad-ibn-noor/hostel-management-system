const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/auth');
const {
  registerStudent,
  getAllStudents,
  searchStudents,
  getStudentById,
  updateStudent,
  checkoutStudent
} = require('../controllers/StudentController');

// Public endpoint (Registration)
router.post('/', registerStudent);

// Protected endpoints
router.use(verifyToken);
router.use(requireRole('admin', 'warden'));

// Read operations (Admin, Warden)
router.get('/', getAllStudents);
router.get('/search', searchStudents);
router.get('/:id', getStudentById);

// Update and Action operations (Admin, Warden)
router.put('/:id', updateStudent);
router.put('/:id/checkout', checkoutStudent);

module.exports = router;