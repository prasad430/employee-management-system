const bcrypt = require('bcryptjs');

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { ROLES } = require('../utils/constants');
const { pool } = require('../config/db');

const OrganizationModel = require('../models/organizationModel');
const UserModel = require('../models/userModel');
const RoleModel = require('../models/roleModel');
const ActivityLogModel = require('../models/activityLogModel');

/** GET /api/organizations */
const list = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
  const { search = '', status = '' } = req.query;

  const { rows, total } = await OrganizationModel.findAll({ page, limit, search, status });

  return sendSuccess(res, {
    message: 'Organizations fetched',
    data: rows,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

/** GET /api/organizations/:id */
const getOne = asyncHandler(async (req, res) => {
  const org = await OrganizationModel.findById(req.params.id);
  if (!org) throw ApiError.notFound('Organization not found');
  return sendSuccess(res, { message: 'Organization fetched', data: org });
});

/**
 * POST /api/organizations
 * Optionally creates the organization's first Admin user in the same transaction
 * when adminName / adminEmail / adminPassword are supplied.
 */
const create = asyncHandler(async (req, res) => {
  const { name, email, contactNumber, address, status, adminName, adminEmail, adminPassword } = req.body;

  if (await OrganizationModel.existsByEmail(email)) {
    throw ApiError.conflict('An organization with this email already exists');
  }
  if (adminEmail && (await UserModel.existsByEmail(adminEmail))) {
    throw ApiError.conflict('A user with the admin email already exists');
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [orgResult] = await conn.query(
      `INSERT INTO organizations (name, email, contact_number, address, status)
       VALUES (?, ?, ?, ?, ?)`,
      [name, email, contactNumber || null, address || null, status || 'active']
    );
    const orgId = orgResult.insertId;

    let adminUserId = null;
    if (adminName && adminEmail && adminPassword) {
      const role = await RoleModel.findByName(ROLES.ORG_ADMIN);
      const hashed = await bcrypt.hash(adminPassword, 10);
      adminUserId = await UserModel.create(
        { organizationId: orgId, roleId: role.id, name: adminName, email: adminEmail, password: hashed },
        conn
      );
    }

    await conn.commit();

    await ActivityLogModel.record({
      userId: req.user.id,
      organizationId: orgId,
      action: 'CREATE_ORGANIZATION',
      entity: 'organization',
      entityId: orgId,
      detail: `Created organization "${name}"`,
    });

    const org = await OrganizationModel.findById(orgId);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Organization created',
      data: { organization: org, adminUserId },
    });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

/** PUT /api/organizations/:id */
const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const org = await OrganizationModel.findById(id);
  if (!org) throw ApiError.notFound('Organization not found');

  const { name, email, contactNumber, address, status } = req.body;
  if (email && email !== org.email && (await OrganizationModel.existsByEmail(email, id))) {
    throw ApiError.conflict('Another organization already uses this email');
  }

  await OrganizationModel.update(id, {
    name: name ?? org.name,
    email: email ?? org.email,
    contactNumber: contactNumber ?? org.contact_number,
    address: address ?? org.address,
    status: status ?? org.status,
  });

  await ActivityLogModel.record({
    userId: req.user.id,
    organizationId: id,
    action: 'UPDATE_ORGANIZATION',
    entity: 'organization',
    entityId: Number(id),
    detail: `Updated organization "${name ?? org.name}"`,
  });

  const updated = await OrganizationModel.findById(id);
  return sendSuccess(res, { message: 'Organization updated', data: updated });
});

/** DELETE /api/organizations/:id */
const remove = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const org = await OrganizationModel.findById(id);
  if (!org) throw ApiError.notFound('Organization not found');

  await OrganizationModel.remove(id); // cascades to users/employees/departments

  await ActivityLogModel.record({
    userId: req.user.id,
    action: 'DELETE_ORGANIZATION',
    entity: 'organization',
    entityId: Number(id),
    detail: `Deleted organization "${org.name}"`,
  });

  return sendSuccess(res, { message: 'Organization deleted' });
});

module.exports = { list, getOne, create, update, remove };
