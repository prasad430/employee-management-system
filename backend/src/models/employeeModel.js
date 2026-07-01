const { pool } = require('../config/db');

const EMP_SELECT = `
  SELECT e.id, e.organization_id, e.department_id, e.user_id, e.employee_code,
         e.full_name, e.email, e.mobile_number, e.designation, e.salary,
         e.joining_date, e.profile_picture, e.status, e.created_at, e.updated_at,
         d.name AS department_name,
         o.name AS organization_name
    FROM employees e
    LEFT JOIN departments d ON d.id = e.department_id
    LEFT JOIN organizations o ON o.id = e.organization_id
`;

const EmployeeModel = {
  /**
   * List employees with search, filters and pagination.
   * `organizationId` is enforced for org admins; null means all orgs (super admin).
   */
  async findAll({ organizationId = null, page = 1, limit = 10, search = '', departmentId = '', status = '' }) {
    const offset = (page - 1) * limit;
    const where = [];
    const params = [];

    if (organizationId) {
      where.push('e.organization_id = ?');
      params.push(organizationId);
    }
    if (search) {
      where.push('(e.full_name LIKE ? OR e.email LIKE ? OR d.name LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (departmentId) {
      where.push('e.department_id = ?');
      params.push(departmentId);
    }
    if (status) {
      where.push('e.status = ?');
      params.push(status);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [rows] = await pool.query(
      `${EMP_SELECT} ${whereSql} ORDER BY e.created_at DESC LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM employees e
         LEFT JOIN departments d ON d.id = e.department_id ${whereSql}`,
      params
    );

    return { rows, total };
  },

  async findById(id) {
    const [rows] = await pool.query(`${EMP_SELECT} WHERE e.id = ? LIMIT 1`, [id]);
    return rows[0] || null;
  },

  async findByUserId(userId) {
    const [rows] = await pool.query(`${EMP_SELECT} WHERE e.user_id = ? LIMIT 1`, [userId]);
    return rows[0] || null;
  },

  async existsByEmailInOrg(organizationId, email, excludeId = null) {
    let sql = 'SELECT id FROM employees WHERE organization_id = ? AND email = ?';
    const params = [organizationId, email];
    if (excludeId) {
      sql += ' AND id <> ?';
      params.push(excludeId);
    }
    const [rows] = await pool.query(`${sql} LIMIT 1`, params);
    return rows.length > 0;
  },

  /** Next sequential employee_code per organization e.g. EMP-0004. */
  async nextEmployeeCode(organizationId, conn = pool) {
    const [[{ cnt }]] = await conn.query(
      'SELECT COUNT(*) AS cnt FROM employees WHERE organization_id = ?',
      [organizationId]
    );
    return `EMP-${String(cnt + 1).padStart(4, '0')}`;
  },

  async create(data, conn = pool) {
    const {
      organizationId, departmentId = null, userId = null, employeeCode,
      fullName, email, mobileNumber = null, designation = null,
      salary = null, joiningDate = null, profilePicture = null, status = 'active',
    } = data;

    const [result] = await conn.query(
      `INSERT INTO employees
        (organization_id, department_id, user_id, employee_code, full_name, email,
         mobile_number, designation, salary, joining_date, profile_picture, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [organizationId, departmentId, userId, employeeCode, fullName, email,
       mobileNumber, designation, salary, joiningDate, profilePicture, status]
    );
    return result.insertId;
  },

  async update(id, data) {
    const {
      departmentId = null, fullName, email, mobileNumber = null,
      designation = null, salary = null, joiningDate = null, status = 'active',
    } = data;

    await pool.query(
      `UPDATE employees
          SET department_id = ?, full_name = ?, email = ?, mobile_number = ?,
              designation = ?, salary = ?, joining_date = ?, status = ?
        WHERE id = ?`,
      [departmentId, fullName, email, mobileNumber, designation, salary, joiningDate, status, id]
    );
  },

  async updateProfilePicture(id, filename) {
    await pool.query('UPDATE employees SET profile_picture = ? WHERE id = ?', [filename, id]);
  },

  /** Limited self-update fields for the Employee role. */
  async updateSelf(id, { fullName, mobileNumber }) {
    await pool.query('UPDATE employees SET full_name = ?, mobile_number = ? WHERE id = ?', [
      fullName,
      mobileNumber,
      id,
    ]);
  },

  async remove(id) {
    await pool.query('DELETE FROM employees WHERE id = ?', [id]);
  },
};

module.exports = EmployeeModel;
