/** Canonical role names — must match the `roles` table seed. */
const ROLES = Object.freeze({
  SUPER_ADMIN: 'super_admin',
  ORG_ADMIN: 'org_admin',
  EMPLOYEE: 'employee',
});

const STATUS = Object.freeze({
  ACTIVE: 'active',
  INACTIVE: 'inactive',
});

module.exports = { ROLES, STATUS };
