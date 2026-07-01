const express = require('express');

const emp = require('../controllers/employeeController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const { upload } = require('../middleware/upload');
const { ROLES } = require('../utils/constants');
const { createEmployeeRules, updateEmployeeRules } = require('../validators/employeeValidators');

const router = express.Router();
const ADMINS = [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN];

router.use(authenticate);

// Specific routes first so they aren't captured by "/:id".
router.get('/me', authorize(ROLES.EMPLOYEE), emp.getMyProfile);
router.get('/export', authorize(...ADMINS), emp.exportCsv);

router.get('/', authorize(...ADMINS), emp.list);
router.get('/:id', emp.getOne); // scoped inside the controller

router.post(
  '/',
  authorize(...ADMINS),
  upload.single('profilePicture'),
  createEmployeeRules,
  validate,
  emp.create
);

router.put('/:id', updateEmployeeRules, validate, emp.update); // employees limited to own record
router.post('/:id/avatar', upload.single('profilePicture'), emp.uploadAvatar);
router.delete('/:id', authorize(...ADMINS), emp.remove);

module.exports = router;
