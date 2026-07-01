const { pool } = require('../config/db');

const ActivityLogModel = {
  /** Fire-and-forget audit entry. Never throws into the request path. */
  async record({ userId = null, organizationId = null, action, entity = null, entityId = null, detail = null }) {
    try {
      await pool.query(
        `INSERT INTO activity_logs (user_id, organization_id, action, entity, entity_id, detail)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, organizationId, action, entity, entityId, detail]
      );
    } catch (err) {
      // Logging must never break the main flow.
      console.error('activity log failed:', err.message);
    }
  },

  async findRecent({ organizationId = null, limit = 20 }) {
    const where = organizationId ? 'WHERE al.organization_id = ?' : '';
    const params = organizationId ? [organizationId, Number(limit)] : [Number(limit)];
    const [rows] = await pool.query(
      `SELECT al.*, u.name AS user_name
         FROM activity_logs al
         LEFT JOIN users u ON u.id = al.user_id
         ${where}
         ORDER BY al.created_at DESC
         LIMIT ?`,
      params
    );
    return rows;
  },
};

module.exports = ActivityLogModel;
