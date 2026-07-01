const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { ROLES } = require('../utils/constants');
const { pool } = require('../config/db');
const ActivityLogModel = require('../models/activityLogModel');

/**
 * GET /api/dashboard/stats
 * Super Admin  -> global stats + per-organization breakdown.
 * Org Admin    -> stats scoped to their own organization only.
 */
const stats = asyncHandler(async (req, res) => {
  const isSuper = req.user.role === ROLES.SUPER_ADMIN;
  const orgId = req.user.organizationId;

  const empWhere = isSuper ? '' : 'WHERE organization_id = ?';
  const empParams = isSuper ? [] : [orgId];

  const [[counts]] = await pool.query(
    `SELECT
        COUNT(*) AS totalEmployees,
        SUM(status = 'active')   AS activeEmployees,
        SUM(status = 'inactive') AS inactiveEmployees
       FROM employees ${empWhere}`,
    empParams
  );

  let totalOrganizations = null;
  let activeOrganizations = null;
  if (isSuper) {
    const [[orgCounts]] = await pool.query(
      `SELECT COUNT(*) AS totalOrganizations,
              SUM(status = 'active') AS activeOrganizations
         FROM organizations`
    );
    totalOrganizations = Number(orgCounts.totalOrganizations);
    activeOrganizations = Number(orgCounts.activeOrganizations);
  }

  // Employees grouped by department (for charts).
  const [byDepartment] = await pool.query(
    `SELECT COALESCE(d.name, 'Unassigned') AS department, COUNT(e.id) AS count
       FROM employees e
       LEFT JOIN departments d ON d.id = e.department_id
       ${isSuper ? '' : 'WHERE e.organization_id = ?'}
       GROUP BY d.name
       ORDER BY count DESC`,
    empParams
  );

  // For super admin: employees per organization (for charts).
  let byOrganization = [];
  if (isSuper) {
    const [rows] = await pool.query(
      `SELECT o.name AS organization, COUNT(e.id) AS count
         FROM organizations o
         LEFT JOIN employees e ON e.organization_id = o.id
         GROUP BY o.id
         ORDER BY count DESC`
    );
    byOrganization = rows;
  }

  const recentActivity = await ActivityLogModel.findRecent({
    organizationId: isSuper ? null : orgId,
    limit: 8,
  });

  return sendSuccess(res, {
    message: 'Dashboard statistics',
    data: {
      totalOrganizations,
      activeOrganizations,
      totalEmployees: Number(counts.totalEmployees),
      activeEmployees: Number(counts.activeEmployees || 0),
      inactiveEmployees: Number(counts.inactiveEmployees || 0),
      byDepartment,
      byOrganization,
      recentActivity,
    },
  });
});

module.exports = { stats };
