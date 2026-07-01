import api from './axios';

// --- Auth ---
export const authApi = {
  login: (payload) => api.post('/auth/login', payload),
  me: () => api.get('/auth/me'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }),
  changePassword: (payload) => api.post('/auth/change-password', payload),
};

// --- Dashboard ---
export const dashboardApi = {
  stats: () => api.get('/dashboard/stats'),
};

// --- Organizations ---
export const organizationApi = {
  list: (params) => api.get('/organizations', { params }),
  get: (id) => api.get(`/organizations/${id}`),
  create: (payload) => api.post('/organizations', payload),
  update: (id, payload) => api.put(`/organizations/${id}`, payload),
  remove: (id) => api.delete(`/organizations/${id}`),
};

// --- Employees ---
export const employeeApi = {
  list: (params) => api.get('/employees', { params }),
  get: (id) => api.get(`/employees/${id}`),
  me: () => api.get('/employees/me'),
  // multipart FormData for optional profile picture.
  create: (formData) =>
    api.post('/employees', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, payload) => api.put(`/employees/${id}`, payload),
  uploadAvatar: (id, formData) =>
    api.post(`/employees/${id}/avatar`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  remove: (id) => api.delete(`/employees/${id}`),
  exportCsv: (params) => api.get('/employees/export', { params, responseType: 'blob' }),
};

// --- Departments ---
export const departmentApi = {
  list: (params) => api.get('/departments', { params }),
  create: (payload) => api.post('/departments', payload),
  update: (id, payload) => api.put(`/departments/${id}`, payload),
  remove: (id) => api.delete(`/departments/${id}`),
};
