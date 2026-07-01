const express = require('express');

const dashboard = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { ROLES } = require('../utils/constants');

const router = express.Router();

// Employees have their own profile view, not the admin dashboard.
router.get(
  '/stats',
  authenticate,
  authorize(ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN),
  dashboard.stats
);

module.exports = router;
