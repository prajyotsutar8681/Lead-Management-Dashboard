const express = require('express');
const {
  getMasterTemplates,
  createMasterTemplate,
  updateMasterTemplate,
  deleteMasterTemplate,
} = require('../controllers/masterController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .get(getMasterTemplates)
  .post(authorizeRoles('Owner', 'Manager'), createMasterTemplate);

router
  .route('/:id')
  .put(authorizeRoles('Owner', 'Manager'), updateMasterTemplate)
  .delete(authorizeRoles('Owner'), deleteMasterTemplate);

module.exports = router;
