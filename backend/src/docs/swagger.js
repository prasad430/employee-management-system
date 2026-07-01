/**
 * Minimal but complete OpenAPI 3 spec served at /api/docs.
 * Kept hand-written (no build step) so the docs live next to the code.
 */
const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'Employee Management System API',
    version: '1.0.0',
    description:
      'Multi-organization EMS with role-based access (Super Admin, Org Admin, Employee).',
  },
  servers: [{ url: '/api', description: 'API base path' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', example: 'superadmin@ems.com' },
          password: { type: 'string', example: 'Password@123' },
        },
      },
      Organization: {
        type: 'object',
        properties: {
          name: { type: 'string', example: 'Acme Corp' },
          email: { type: 'string', example: 'contact@acme.com' },
          contactNumber: { type: 'string', example: '9876543210' },
          address: { type: 'string', example: '123 Main St' },
          status: { type: 'string', enum: ['active', 'inactive'] },
          adminName: { type: 'string', example: 'Acme Admin' },
          adminEmail: { type: 'string', example: 'admin@acme.com' },
          adminPassword: { type: 'string', example: 'Password@123' },
        },
      },
      Employee: {
        type: 'object',
        properties: {
          fullName: { type: 'string', example: 'John Doe' },
          email: { type: 'string', example: 'john@acme.com' },
          mobileNumber: { type: 'string', example: '9876543210' },
          department: { type: 'string', example: 'Engineering' },
          designation: { type: 'string', example: 'Software Engineer' },
          salary: { type: 'number', example: 75000 },
          joiningDate: { type: 'string', example: '2024-01-15' },
          status: { type: 'string', enum: ['active', 'inactive'] },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/auth/login': {
      post: {
        tags: ['Auth'], summary: 'Login and receive access + refresh tokens',
        security: [],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } },
        },
        responses: { 200: { description: 'Login successful' }, 401: { description: 'Invalid credentials' } },
      },
    },
    '/auth/refresh': {
      post: { tags: ['Auth'], summary: 'Exchange a refresh token for new tokens', security: [], responses: { 200: { description: 'OK' } } },
    },
    '/auth/me': { get: { tags: ['Auth'], summary: 'Get the current user', responses: { 200: { description: 'OK' } } } },
    '/auth/forgot-password': { post: { tags: ['Auth'], summary: 'Request a password reset token', security: [], responses: { 200: { description: 'OK' } } } },
    '/auth/reset-password': { post: { tags: ['Auth'], summary: 'Reset password using a token', security: [], responses: { 200: { description: 'OK' } } } },
    '/auth/change-password': { post: { tags: ['Auth'], summary: 'Change password (authenticated)', responses: { 200: { description: 'OK' } } } },

    '/dashboard/stats': { get: { tags: ['Dashboard'], summary: 'Role-scoped dashboard statistics', responses: { 200: { description: 'OK' } } } },

    '/organizations': {
      get: { tags: ['Organizations'], summary: 'List organizations (Super Admin)', responses: { 200: { description: 'OK' } } },
      post: {
        tags: ['Organizations'], summary: 'Create organization (+ optional admin)',
        requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/Organization' } } } },
        responses: { 201: { description: 'Created' } },
      },
    },
    '/organizations/{id}': {
      get: { tags: ['Organizations'], summary: 'Get organization', responses: { 200: { description: 'OK' } } },
      put: { tags: ['Organizations'], summary: 'Update organization', responses: { 200: { description: 'OK' } } },
      delete: { tags: ['Organizations'], summary: 'Delete organization', responses: { 200: { description: 'OK' } } },
    },

    '/employees': {
      get: {
        tags: ['Employees'], summary: 'List employees (search / filter / paginate)',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer' } },
          { name: 'limit', in: 'query', schema: { type: 'integer' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'departmentId', in: 'query', schema: { type: 'integer' } },
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'organizationId', in: 'query', schema: { type: 'integer' }, description: 'Super Admin only' },
        ],
        responses: { 200: { description: 'OK' } },
      },
      post: {
        tags: ['Employees'], summary: 'Create employee (multipart supports profilePicture)',
        requestBody: { content: { 'multipart/form-data': { schema: { $ref: '#/components/schemas/Employee' } } } },
        responses: { 201: { description: 'Created' } },
      },
    },
    '/employees/me': { get: { tags: ['Employees'], summary: 'Get my own profile (Employee)', responses: { 200: { description: 'OK' } } } },
    '/employees/export': { get: { tags: ['Employees'], summary: 'Export employees as CSV', responses: { 200: { description: 'CSV file' } } } },
    '/employees/{id}': {
      get: { tags: ['Employees'], summary: 'Get employee', responses: { 200: { description: 'OK' } } },
      put: { tags: ['Employees'], summary: 'Update employee', responses: { 200: { description: 'OK' } } },
      delete: { tags: ['Employees'], summary: 'Delete employee', responses: { 200: { description: 'OK' } } },
    },
    '/employees/{id}/avatar': { post: { tags: ['Employees'], summary: 'Upload employee profile picture', responses: { 200: { description: 'OK' } } } },

    '/departments': {
      get: { tags: ['Departments'], summary: 'List departments for an organization', responses: { 200: { description: 'OK' } } },
      post: { tags: ['Departments'], summary: 'Create department', responses: { 201: { description: 'Created' } } },
    },
  },
};

module.exports = swaggerSpec;
