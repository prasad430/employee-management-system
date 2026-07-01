const bcrypt = require('bcryptjs');

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { ROLES } = require('../utils/constants');
const { pool } = require('../config/db');

const EmployeeModel = require('../models/employeeModel');
const DepartmentModel = require('../models/departmentModel');
const UserModel = require('../models/userModel');
const RoleModel = require('../models/roleModel');
const OrganizationModel = require('../models/organizationModel');
const ActivityLogModel = require('../models/activityLogModel');

/**
 * Resolve the organization scope for the current request.
 *  - org_admin  -> always their own org (query param ignored).
 *  - super_admin -> optional ?organizationId filter, else all orgs (null).
 */
function resolveOrgScope(req) {
  if (req.user.role === ROLES.ORG_ADMIN) return req.user.organizationId;
  const q = req.query.organizationId;
  return q ? Number(q) : null;
}

/** Ensure the current user is allowed to touch a specific employee record. */
function assertCanAccessEmployee(req, employee) {
  if (!employee) throw ApiError.notFound('Employee not found');
  if (req.user.role === ROLES.SUPER_ADMIN) return;
  if (req.user.role === ROLES.ORG_ADMIN && employee.organization_id === req.user.organizationId) return;
  if (req.user.role === ROLES.EMPLOYEE && employee.user_id === req.user.id) return;
  throw ApiError.forbidden('You cannot access this employee record');
}

/** GET /api/employees */
const list = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
  const { search = '', departmentId = '', status = '' } = req.query;
  const organizationId = resolveOrgScope(req);

  const { rows, total } = await EmployeeModel.findAll({
    organizationId, page, limit, search, departmentId, status,
  });

  return sendSuccess(res, {
    message: 'Employees fetched',
    data: rows,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

/** GET /api/employees/:id */
const getOne = asyncHandler(async (req, res) => {
  const employee = await EmployeeModel.findById(req.params.id);
  assertCanAccessEmployee(req, employee);
  return sendSuccess(res, { message: 'Employee fetched', data: employee });
});

/** POST /api/employees  (org_admin for own org; super_admin must pass organizationId) */
const create = asyncHandler(async (req, res) => {
  const {
    fullName, email, mobileNumber, designation, salary, joiningDate, status,
    departmentId, department, password,
  } = req.body;
  // Multipart form fields arrive as strings, so normalize the boolean flag.
  const wantsLogin = req.body.createLogin === true || req.body.createLogin === 'true';

  // Determine target organization.
  let organizationId;
  if (req.user.role === ROLES.ORG_ADMIN) {
    organizationId = req.user.organizationId;
  } else {
    organizationId = Number(req.body.organizationId);
    if (!organizationId) throw ApiError.badRequest('organizationId is required for Super Admin');
    if (!(await OrganizationModel.findById(organizationId))) {
      throw ApiError.notFound('Target organization not found');
    }
  }

  if (await EmployeeModel.existsByEmailInOrg(organizationId, email)) {
    throw ApiError.conflict('An employee with this email already exists in the organization');
  }
  if (wantsLogin && (await UserModel.existsByEmail(email))) {
    throw ApiError.conflict('A login account with this email already exists');
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Resolve department (by id or by name).
    let deptId = null;
    if (departmentId) {
      deptId = Number(departmentId);
    } else if (department) {
      deptId = await DepartmentModel.findOrCreate(organizationId, department, conn);
    }

    // Optionally create a login account for the employee.
    let userId = null;
    if (wantsLogin) {
      if (!password || password.length < 6) {
        throw ApiError.badRequest('A password of at least 6 characters is required to create a login');
      }
      const role = await RoleModel.findByName(ROLES.EMPLOYEE);
      const hashed = await bcrypt.hash(password, 10);
      userId = await UserModel.create(
        { organizationId, roleId: role.id, name: fullName, email, password: hashed },
        conn
      );
    }

    const employeeCode = await EmployeeModel.nextEmployeeCode(organizationId, conn);

    const empId = await EmployeeModel.create(
      {
        organizationId, departmentId: deptId, userId, employeeCode,
        fullName, email, mobileNumber, designation,
        salary: salary === '' ? null : salary,
        joiningDate: joiningDate || null,
        profilePicture: req.file ? req.file.filename : null,
        status: status || 'active',
      },
      conn
    );

    await conn.commit();

    await ActivityLogModel.record({
      userId: req.user.id,
      organizationId,
      action: 'CREATE_EMPLOYEE',
      entity: 'employee',
      entityId: empId,
      detail: `Created employee "${fullName}"`,
    });

    const employee = await EmployeeModel.findById(empId);
    return sendSuccess(res, { statusCode: 201, message: 'Employee created', data: employee });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

/** PUT /api/employees/:id */
const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const employee = await EmployeeModel.findById(id);
  assertCanAccessEmployee(req, employee);

  // Employees may only edit a limited set of their own fields.
  if (req.user.role === ROLES.EMPLOYEE) {
    const { fullName, mobileNumber } = req.body;
    await EmployeeModel.updateSelf(id, {
      fullName: fullName ?? employee.full_name,
      mobileNumber: mobileNumber ?? employee.mobile_number,
    });
    const updatedSelf = await EmployeeModel.findById(id);
    return sendSuccess(res, { message: 'Profile updated', data: updatedSelf });
  }

  const {
    fullName, email, mobileNumber, designation, salary, joiningDate, status, departmentId, department,
  } = req.body;

  if (email && email !== employee.email &&
      (await EmployeeModel.existsByEmailInOrg(employee.organization_id, email, id))) {
    throw ApiError.conflict('Another employee already uses this email');
  }

  let deptId = employee.department_id;
  if (departmentId !== undefined) {
    deptId = departmentId ? Number(departmentId) : null;
  } else if (department) {
    deptId = await DepartmentModel.findOrCreate(employee.organization_id, department);
  }

  await EmployeeModel.update(id, {
    departmentId: deptId,
    fullName: fullName ?? employee.full_name,
    email: email ?? employee.email,
    mobileNumber: mobileNumber ?? employee.mobile_number,
    designation: designation ?? employee.designation,
    salary: salary === '' ? null : (salary ?? employee.salary),
    joiningDate: joiningDate ?? employee.joining_date,
    status: status ?? employee.status,
  });

  await ActivityLogModel.record({
    userId: req.user.id,
    organizationId: employee.organization_id,
    action: 'UPDATE_EMPLOYEE',
    entity: 'employee',
    entityId: Number(id),
    detail: `Updated employee "${fullName ?? employee.full_name}"`,
  });

  const updated = await EmployeeModel.findById(id);
  return sendSuccess(res, { message: 'Employee updated', data: updated });
});

/** DELETE /api/employees/:id */
const remove = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const employee = await EmployeeModel.findById(id);
  if (!employee) throw ApiError.notFound('Employee not found');
  if (req.user.role === ROLES.ORG_ADMIN && employee.organization_id !== req.user.organizationId) {
    throw ApiError.forbidden('You cannot delete this employee');
  }

  await EmployeeModel.remove(id);

  await ActivityLogModel.record({
    userId: req.user.id,
    organizationId: employee.organization_id,
    action: 'DELETE_EMPLOYEE',
    entity: 'employee',
    entityId: Number(id),
    detail: `Deleted employee "${employee.full_name}"`,
  });

  return sendSuccess(res, { message: 'Employee deleted' });
});

/** POST /api/employees/:id/avatar  (multipart) */
const uploadAvatar = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const employee = await EmployeeModel.findById(id);
  assertCanAccessEmployee(req, employee);
  if (!req.file) throw ApiError.badRequest('No image file provided');

  await EmployeeModel.updateProfilePicture(id, req.file.filename);
  const updated = await EmployeeModel.findById(id);
  return sendSuccess(res, { message: 'Profile picture updated', data: updated });
});

/** GET /api/employees/me  (employee's own record) */
const getMyProfile = asyncHandler(async (req, res) => {
  const employee = await EmployeeModel.findByUserId(req.user.id);
  if (!employee) throw ApiError.notFound('No employee profile linked to this account');
  return sendSuccess(res, { message: 'My profile', data: employee });
});

/** GET /api/employees/export  -> CSV download (bonus) */
const exportCsv = asyncHandler(async (req, res) => {
  const organizationId = resolveOrgScope(req);
  const { rows } = await EmployeeModel.findAll({ organizationId, page: 1, limit: 100000 });

  const headers = [
    'Employee Code', 'Full Name', 'Email', 'Mobile', 'Department',
    'Designation', 'Salary', 'Joining Date', 'Status', 'Organization',
  ];
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.join(',')];
  for (const e of rows) {
    lines.push([
      e.employee_code, e.full_name, e.email, e.mobile_number, e.department_name,
      e.designation, e.salary, e.joining_date, e.status, e.organization_name,
    ].map(escape).join(','));
  }

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="employees.csv"');
  return res.send(lines.join('\r\n'));
});

module.exports = {
  list, getOne, create, update, remove, uploadAvatar, getMyProfile, exportCsv,
};
