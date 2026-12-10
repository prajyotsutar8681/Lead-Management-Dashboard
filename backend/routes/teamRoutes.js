const express = require('express');
const {
  getTeamMembers,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember,
} = require('../controllers/teamController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(authorizeRoles('Owner', 'Manager'), getTeamMembers)
  .post(authorizeRoles('Owner', 'Manager'), createTeamMember);

router
  .route('/:id')
  .put(authorizeRoles('Owner', 'Manager'), updateTeamMember)
  .delete(authorizeRoles('Owner'), deleteTeamMember);

module.exports = router;
