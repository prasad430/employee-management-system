const { pool } = require('../config/db');

const UserModel = {
  /** Find a user by email, including its role name (used for login). */
  async findByEmailWithRole(email) {
    const [rows] = await pool.query(
      `SELECT u.*, r.name AS role_name
         FROM users u
         JOIN roles r ON r.id = u.role_id
        WHERE u.email = ?
        LIMIT 1`,
      [email]
    );
    return rows[0] || null;
  },

  async findByIdWithRole(id) {
    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, u.status, u.organization_id, r.name AS role_name
         FROM users u
         JOIN roles r ON r.id = u.role_id
        WHERE u.id = ?
        LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
    return rows[0] || null;
  },

  async existsByEmail(email) {
    const [rows] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    return rows.length > 0;
  },

  /** Create a user. Accepts an optional transaction connection. */
  async create({ organizationId = null, roleId, name, email, password, status = 'active' }, conn = pool) {
    const [result] = await conn.query(
      `INSERT INTO users (organization_id, role_id, name, email, password, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [organizationId, roleId, name, email, password, status]
    );
    return result.insertId;
  },

  async updatePassword(id, hashedPassword) {
    await pool.query(
      'UPDATE users SET password = ?, reset_token = NULL, reset_expires = NULL WHERE id = ?',
      [hashedPassword, id]
    );
  },

  async setResetToken(id, token, expires) {
    await pool.query('UPDATE users SET reset_token = ?, reset_expires = ? WHERE id = ?', [
      token,
      expires,
      id,
    ]);
  },

  async findByResetToken(token) {
    const [rows] = await pool.query(
      'SELECT * FROM users WHERE reset_token = ? AND reset_expires > NOW() LIMIT 1',
      [token]
    );
    return rows[0] || null;
  },
};

module.exports = UserModel;
