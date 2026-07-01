const express = require('express');
const { body } = require('express-validator');

const dept = require('../controllers/departmentController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const { ROLES } = require('../utils/constants');

const router = express.Router();
const ADMINS = [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN];

router.use(authenticate);

const nameRule = [body('name').trim().notEmpty().withMessage('Department name is required')];

router.get('/', dept.list); // any authenticated user (scoped)
router.post('/', authorize(...ADMINS), nameRule, validate, dept.create);
router.put('/:id', authorize(...ADMINS), nameRule, validate, dept.update);
router.delete('/:id', authorize(...ADMINS), dept.remove);

module.exports = router;
