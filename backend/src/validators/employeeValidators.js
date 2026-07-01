const { body } = require('express-validator');

const createEmployeeRules = [
  body('fullName').trim().notEmpty().withMessage('Full name is required')
    .isLength({ max: 150 }).withMessage('Name is too long'),
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('mobileNumber').optional({ values: 'falsy' })
    .matches(/^\d{10}$/).withMessage('Mobile number must be exactly 10 digits'),
  body('salary').optional({ values: 'falsy' })
    .isFloat({ min: 0 }).withMessage('Salary must be a positive number'),
  body('joiningDate').optional({ values: 'falsy' })
    .isISO8601().withMessage('Joining date must be a valid date (YYYY-MM-DD)'),
  body('status').optional().isIn(['active', 'inactive']).withMessage('Invalid status'),
  body('createLogin').optional().isBoolean().withMessage('createLogin must be boolean'),
  body('password').optional({ values: 'falsy' })
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
];

const updateEmployeeRules = [
  body('fullName').optional().trim().notEmpty().withMessage('Full name cannot be empty'),
  body('email').optional().isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('mobileNumber').optional({ values: 'falsy' })
    .matches(/^\d{10}$/).withMessage('Mobile number must be exactly 10 digits'),
  body('salary').optional({ values: 'falsy' })
    .isFloat({ min: 0 }).withMessage('Salary must be a positive number'),
  body('joiningDate').optional({ values: 'falsy' })
    .isISO8601().withMessage('Joining date must be a valid date'),
  body('status').optional().isIn(['active', 'inactive']).withMessage('Invalid status'),
];

module.exports = { createEmployeeRules, updateEmployeeRules };
