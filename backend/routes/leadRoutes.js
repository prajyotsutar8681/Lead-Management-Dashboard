const express = require('express');
const {
  getLeads,
  getLeadById,
  createLead,
  updateLead,
  deleteLead,
} = require('../controllers/leadController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/').get(getLeads).post(createLead);
router
  .route('/:id')
  .get(getLeadById)
  .put(updateLead)
  .delete(authorizeRoles('Owner'), deleteLead);

module.exports = router;
