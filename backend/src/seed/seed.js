/**
 * Seed script — populates the database with demo data.
 * Run AFTER importing database/schema.sql:   npm run seed
 *
 * Creates:
 *   - 3 roles
 *   - 1 Super Admin
 *   - 2 organizations, each with an Org Admin
 *   - departments + ~15 employees per org (one employee per org gets a login)
 *
 * All demo passwords default to env SEED_DEFAULT_PASSWORD (Password@123).
 */
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const env = require('../config/env');
const { ROLES } = require('../utils/constants');

const DEPARTMENTS = ['Engineering', 'Human Resources', 'Sales', 'Finance', 'Marketing'];
const DESIGNATIONS = ['Executive', 'Associate', 'Manager', 'Senior Engineer', 'Analyst', 'Lead'];

function randomOf(arr, i) {
  return arr[i % arr.length];
}

async function seed() {
  const conn = await pool.getConnection();
  try {
    console.log('🌱 Seeding database...');
    await conn.beginTransaction();

    // Clean existing data (respect FK order).
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const t of ['activity_logs', 'employees', 'departments', 'users', 'organizations', 'roles']) {
      await conn.query(`TRUNCATE TABLE ${t}`);
    }
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    // --- Roles ---
    const [roleRes] = await conn.query(
      `INSERT INTO roles (name, description) VALUES
        (?, 'Platform owner. Manages all organizations.'),
        (?, 'Manages employees within a single organization.'),
        (?, 'Standard employee. Manages own profile only.')`,
      [ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN, ROLES.EMPLOYEE]
    );
    const superRoleId = roleRes.insertId;
    const orgAdminRoleId = superRoleId + 1;
    const employeeRoleId = superRoleId + 2;

    const password = await bcrypt.hash(env.seedPassword, 10);

    // --- Super Admin ---
    await conn.query(
      `INSERT INTO users (organization_id, role_id, name, email, password, status)
       VALUES (NULL, ?, 'Super Admin', 'superadmin@ems.com', ?, 'active')`,
      [superRoleId, password]
    );

    // --- Organizations ---
    const orgs = [
      { name: 'Acme Corporation', email: 'contact@acme.com', contact: '9876543210', address: '100 Industrial Ave, New York', adminEmail: 'admin@acme.com', adminName: 'Alice Admin' },
      { name: 'Globex Solutions', email: 'contact@globex.com', contact: '9812345678', address: '55 Tech Park, San Francisco', adminEmail: 'admin@globex.com', adminName: 'Bob Admin' },
    ];

    let empCounter = 0;
    for (const org of orgs) {
      const [orgRes] = await conn.query(
        `INSERT INTO organizations (name, email, contact_number, address, status)
         VALUES (?, ?, ?, ?, 'active')`,
        [org.name, org.email, org.contact, org.address]
      );
      const orgId = orgRes.insertId;

      // Org Admin
      await conn.query(
        `INSERT INTO users (organization_id, role_id, name, email, password, status)
         VALUES (?, ?, ?, ?, ?, 'active')`,
        [orgId, orgAdminRoleId, org.adminName, org.adminEmail, password]
      );

      // Departments
      const deptIds = {};
      for (const d of DEPARTMENTS) {
        const [dRes] = await conn.query(
          'INSERT INTO departments (organization_id, name) VALUES (?, ?)',
          [orgId, d]
        );
        deptIds[d] = dRes.insertId;
      }

      // Employees
      const EMP_PER_ORG = 15;
      for (let i = 1; i <= EMP_PER_ORG; i++) {
        empCounter += 1;
        const dept = randomOf(DEPARTMENTS, i);
        const status = i % 5 === 0 ? 'inactive' : 'active';
        const fullName = `${org.name.split(' ')[0]} Employee ${i}`;
        const email = `employee${i}@${org.name.split(' ')[0].toLowerCase()}.com`;
        const code = `EMP-${String(i).padStart(4, '0')}`;
        const salary = 40000 + i * 1500;
        const joining = `2023-${String((i % 12) + 1).padStart(2, '0')}-15`;

        // Give the first employee of each org a real login account.
        let userId = null;
        if (i === 1) {
          const [uRes] = await conn.query(
            `INSERT INTO users (organization_id, role_id, name, email, password, status)
             VALUES (?, ?, ?, ?, ?, 'active')`,
            [orgId, employeeRoleId, fullName, email, password]
          );
          userId = uRes.insertId;
        }

        await conn.query(
          `INSERT INTO employees
             (organization_id, department_id, user_id, employee_code, full_name, email,
              mobile_number, designation, salary, joining_date, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            orgId, deptIds[dept], userId, code, fullName, email,
            `98${String(1000000 + empCounter).slice(-8)}`,
            randomOf(DESIGNATIONS, i), salary, joining, status,
          ]
        );
      }
    }

    await conn.commit();

    console.log('✅ Seed complete!\n');
    console.log('Login credentials (password for all: %s):', env.seedPassword);
    console.log('  Super Admin : superadmin@ems.com');
    console.log('  Acme Admin  : admin@acme.com');
    console.log('  Globex Admin: admin@globex.com');
    console.log('  Employee    : employee1@acme.com   (Acme)');
    console.log('  Employee    : employee1@globex.com (Globex)');
  } catch (err) {
    await conn.rollback();
    console.error('❌ Seed failed:', err);
    process.exitCode = 1;
  } finally {
    conn.release();
    await pool.end();
  }
}

seed();
