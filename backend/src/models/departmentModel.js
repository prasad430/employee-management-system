const { pool } = require('../config/db');

const DepartmentModel = {
  async findAllByOrg(organizationId) {
    const [rows] = await pool.query(
      `SELECT d.id, d.name,
              (SELECT COUNT(*) FROM employees e WHERE e.department_id = d.id) AS employee_count
         FROM departments d
        WHERE d.organization_id = ?
        ORDER BY d.name`,
      [organizationId]
    );
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM departments WHERE id = ? LIMIT 1', [id]);
    return rows[0] || null;
  },

  async create({ organizationId, name }, conn = pool) {
    const [result] = await conn.query(
      'INSERT INTO departments (organization_id, name) VALUES (?, ?)',
      [organizationId, name]
    );
    return result.insertId;
  },

  /** Return the department id for a name within an org, creating it if missing. */
  async findOrCreate(organizationId, name, conn = pool) {
    const [rows] = await conn.query(
      'SELECT id FROM departments WHERE organization_id = ? AND name = ? LIMIT 1',
      [organizationId, name]
    );
    if (rows.length) return rows[0].id;
    const [result] = await conn.query(
      'INSERT INTO departments (organization_id, name) VALUES (?, ?)',
      [organizationId, name]
    );
    return result.insertId;
  },

  async update(id, name) {
    await pool.query('UPDATE departments SET name = ? WHERE id = ?', [name, id]);
  },

  async remove(id) {
    await pool.query('DELETE FROM departments WHERE id = ?', [id]);
  },
};

module.exports = DepartmentModel;
