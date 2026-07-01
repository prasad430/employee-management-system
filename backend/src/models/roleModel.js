const { pool } = require('../config/db');

const RoleModel = {
  async findByName(name) {
    const [rows] = await pool.query('SELECT * FROM roles WHERE name = ? LIMIT 1', [name]);
    return rows[0] || null;
  },

  async findAll() {
    const [rows] = await pool.query('SELECT id, name, description FROM roles ORDER BY id');
    return rows;
  },
};

module.exports = RoleModel;
