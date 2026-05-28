import axios from 'axios';

const api = axios.create({
  baseURL:         '/api',
  withCredentials: true,
  headers:         { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  res => res,
  err => {
    // Do not redirect on 401 from /auth/me — that just means "not logged in",
    // and AuthContext handles it via .catch(). Redirecting here would break
    // public pages like /reset-password that legitimately load without a session.
    const isSessionCheck = err.config?.url?.includes('/auth/me');
    if (err.response?.status === 401 && !isSessionCheck && window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authAPI = {
  login:               (data) => api.post('/auth/login', data),
  logout:              ()     => api.post('/auth/logout'),
  me:                  ()     => api.get('/auth/me'),
  register:            (data) => api.post('/auth/register', data),
  resendVerification:  (data) => api.post('/auth/resend-verification', data),
  forgotPassword:      (data) => api.post('/auth/forgot-password', data),
  resetPassword:       (data) => api.post('/auth/reset-password', data),
};

// ── Engineers ─────────────────────────────────────────────────────────────────
export const engineersAPI = {
  getAll:     (params)   => api.get('/engineers',              { params }),
  getFilters: ()         => api.get('/engineers/filters'),
  create:     (data)     => api.post('/engineers',              data),
  update:     (id, data) => api.put(`/engineers/${id}`,        data),
  remove:     (id)       => api.delete(`/engineers/${id}`),
  removeAll:  ()         => api.delete('/engineers/all'),
  export:     ()         => api.get('/engineers/export',       { responseType: 'blob' }),
  // Bin
  getBin:        (params) => api.get('/engineers/bin',          { params }),
  restore:       (id)     => api.post(`/engineers/bin/${id}/restore`),
  permanentDelete: (id)   => api.delete(`/engineers/bin/${id}`),
  emptyBin:      ()       => api.delete('/engineers/bin'),
};

// ── Vendors ───────────────────────────────────────────────────────────────────
export const vendorsAPI = {
  getAll:  ()          => api.get('/vendors'),
  create:  (data)      => api.post('/vendors', data),
  update:  (id, data)  => api.put(`/vendors/${id}`, data),
  remove:  (id)        => api.delete(`/vendors/${id}`),
};

// ── Technologies ──────────────────────────────────────────────────────────────
export const techAPI = {
  // Flat list — supports ?vendor=X, ?parent=Y, ?topLevel=true
  getAll:       (params)  => api.get('/technologies', { params }),

  // Full vendor → technology → sub-technology tree (for admin page + filter init)
  getHierarchy: ()        => api.get('/technologies/hierarchy'),

  // Cascade helpers
  getByVendor:  (vendorId) => api.get('/technologies', { params: { vendor: vendorId, topLevel: 'true' } }),
  getByParent:  (parentId) => api.get('/technologies', { params: { parent: parentId } }),

  create:  (data)      => api.post('/technologies', data),
  update:  (id, data)  => api.put(`/technologies/${id}`, data),
  remove:  (id)        => api.delete(`/technologies/${id}`),
};

// ── Upload ────────────────────────────────────────────────────────────────────
export const uploadAPI = {
  upload: (file, opts = {}) => {
    const form = new FormData();
    form.append('file', file);
    const params = new URLSearchParams(opts).toString();
    return api.post(`/upload/csv?${params}`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  history:  () => api.get('/upload/history'),
  template: () => api.get('/upload/template', { responseType: 'blob' }),
};

// ── Analytics ─────────────────────────────────────────────────────────────────
export const analyticsAPI = {
  dashboard: (params) => api.get('/analytics/dashboard', { params }),
};

// ── Users ─────────────────────────────────────────────────────────────────────
export const usersAPI = {
  getAll:     ()               => api.get('/users'),
  create:     (data)           => api.post('/users', data),
  updateRole: (id, role)       => api.patch(`/users/${id}/role`, { role }),
  remove:     (id)             => api.delete(`/users/${id}`),
};

export default api;
