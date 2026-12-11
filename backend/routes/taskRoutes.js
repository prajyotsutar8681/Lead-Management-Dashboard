const express = require('express');
const {
  getTasks,
  getAssignableEmployees,
  createTask,
  submitTaskProgress,
  deleteTask,
} = require('../controllers/taskController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/employees', authorizeRoles('Owner'), getAssignableEmployees);
router
  .route('/')
  .get(getTasks)
  .post(authorizeRoles('Owner'), createTask);

router.put('/:id/progress', submitTaskProgress);
router.delete('/:id', authorizeRoles('Owner'), deleteTask);

module.exports = router;
