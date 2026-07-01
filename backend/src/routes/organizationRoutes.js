const express = require('express');

const org = require('../controllers/organizationController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { validate } = require('../middleware/validate');
const { ROLES } = require('../utils/constants');
const { createOrgRules, updateOrgRules } = require('../validators/organizationValidators');

const router = express.Router();

// Every organization route requires an authenticated Super Admin.
router.use(authenticate, authorize(ROLES.SUPER_ADMIN));

router.get('/', org.list);
router.get('/:id', org.getOne);
router.post('/', createOrgRules, validate, org.create);
router.put('/:id', updateOrgRules, validate, org.update);
router.delete('/:id', org.remove);

module.exports = router;
