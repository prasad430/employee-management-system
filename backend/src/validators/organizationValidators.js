const { body } = require('express-validator');

const createOrgRules = [
  body('name').trim().notEmpty().withMessage('Organization name is required')
    .isLength({ max: 150 }).withMessage('Name is too long'),
  body('email').isEmail().withMessage('A valid organization email is required').normalizeEmail(),
  body('contactNumber').optional({ values: 'falsy' })
    .matches(/^\d{10}$/).withMessage('Contact number must be 10 digits'),
  body('address').optional({ values: 'falsy' }).isLength({ max: 500 }),
  body('status').optional().isIn(['active', 'inactive']).withMessage('Invalid status'),

  // Optional bootstrap admin
  body('adminEmail').optional({ values: 'falsy' }).isEmail().withMessage('Admin email must be valid'),
  body('adminName').optional({ values: 'falsy' }).isLength({ min: 2 }).withMessage('Admin name too short'),
  body('adminPassword').optional({ values: 'falsy' })
    .isLength({ min: 6 }).withMessage('Admin password must be at least 6 characters'),
];

const updateOrgRules = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('email').optional().isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('contactNumber').optional({ values: 'falsy' })
    .matches(/^\d{10}$/).withMessage('Contact number must be 10 digits'),
  body('status').optional().isIn(['active', 'inactive']).withMessage('Invalid status'),
];

module.exports = { createOrgRules, updateOrgRules };
