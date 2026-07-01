const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/apiResponse');
const { ROLES } = require('../utils/constants');

const DepartmentModel = require('../models/departmentModel');

/** Resolve which org's departments the caller may see/manage. */
function resolveOrg(req) {
  if (req.user.role === ROLES.ORG_ADMIN || req.user.role === ROLES.EMPLOYEE) {
    return req.user.organizationId;
  }
  // super admin
  const q = req.query.organizationId || req.body.organizationId;
  return q ? Number(q) : null;
}

/** GET /api/departments?organizationId= */
const list = asyncHandler(async (req, res) => {
  const orgId = resolveOrg(req);
  if (!orgId) throw ApiError.badRequest('organizationId is required');
  const rows = await DepartmentModel.findAllByOrg(orgId);
  return sendSuccess(res, { message: 'Departments fetched', data: rows });
});

/** POST /api/departments  { name, organizationId? } */
const create = asyncHandler(async (req, res) => {
  const orgId = resolveOrg(req);
  if (!orgId) throw ApiError.badRequest('organizationId is required');
  const { name } = req.body;

  const id = await DepartmentModel.findOrCreate(orgId, name);
  const dept = await DepartmentModel.findById(id);
  return sendSuccess(res, { statusCode: 201, message: 'Department ready', data: dept });
});

/** PUT /api/departments/:id */
const update = asyncHandler(async (req, res) => {
  const dept = await DepartmentModel.findById(req.params.id);
  if (!dept) throw ApiError.notFound('Department not found');
  if (req.user.role === ROLES.ORG_ADMIN && dept.organization_id !== req.user.organizationId) {
    throw ApiError.forbidden('You cannot modify this department');
  }
  await DepartmentModel.update(req.params.id, req.body.name);
  return sendSuccess(res, { message: 'Department updated', data: await DepartmentModel.findById(req.params.id) });
});

/** DELETE /api/departments/:id */
const remove = asyncHandler(async (req, res) => {
  const dept = await DepartmentModel.findById(req.params.id);
  if (!dept) throw ApiError.notFound('Department not found');
  if (req.user.role === ROLES.ORG_ADMIN && dept.organization_id !== req.user.organizationId) {
    throw ApiError.forbidden('You cannot delete this department');
  }
  await DepartmentModel.remove(req.params.id);
  return sendSuccess(res, { message: 'Department deleted' });
});

module.exports = { list, create, update, remove };
