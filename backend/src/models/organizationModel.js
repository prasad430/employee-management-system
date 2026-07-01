const { pool } = require('../config/db');

const OrganizationModel = {
  /** Paginated list with optional search (name/email) and status filter. */
  async findAll({ page = 1, limit = 10, search = '', status = '' }) {
    const offset = (page - 1) * limit;
    const where = [];
    const params = [];

    if (search) {
      where.push('(o.name LIKE ? OR o.email LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (status) {
      where.push('o.status = ?');
      params.push(status);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `SELECT o.*,
              (SELECT COUNT(*) FROM employees e WHERE e.organization_id = o.id) AS employee_count
         FROM organizations o
         ${whereSql}
         ORDER BY o.created_at DESC
         LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM organizations o ${whereSql}`,
      params
    );

    return { rows, total };
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM organizations WHERE id = ? LIMIT 1', [id]);
    return rows[0] || null;
  },

  async existsByEmail(email, excludeId = null) {
    let sql = 'SELECT id FROM organizations WHERE email = ?';
    const params = [email];
    if (excludeId) {
      sql += ' AND id <> ?';
      params.push(excludeId);
    }
    const [rows] = await pool.query(`${sql} LIMIT 1`, params);
    return rows.length > 0;
  },

  async create({ name, email, contactNumber, address, status = 'active' }) {
    const [result] = await pool.query(
      `INSERT INTO organizations (name, email, contact_number, address, status)
       VALUES (?, ?, ?, ?, ?)`,
      [name, email, contactNumber, address, status]
    );
    return result.insertId;
  },

  async update(id, { name, email, contactNumber, address, status }) {
    await pool.query(
      `UPDATE organizations
          SET name = ?, email = ?, contact_number = ?, address = ?, status = ?
        WHERE id = ?`,
      [name, email, contactNumber, address, status, id]
    );
  },

  async remove(id) {
    await pool.query('DELETE FROM organizations WHERE id = ?', [id]);
  },
};

module.exports = OrganizationModel;
