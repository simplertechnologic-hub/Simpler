import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const api = axios.create({ baseURL: API });

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hauscrm_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('hauscrm_token');
      localStorage.removeItem('hauscrm_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (data) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
};

export const leadsAPI = {
  getAll: () => api.get('/leads'),
  get: (id) => api.get(`/leads/${id}`),
  create: (data) => api.post('/leads', data),
  update: (id, data) => api.put(`/leads/${id}`, data),
  delete: (id) => api.delete(`/leads/${id}`),
  follow: (id) => api.post(`/leads/${id}/follow`),
  unfollow: (id) => api.post(`/leads/${id}/unfollow`),
  changeOwner: (id, newOwnerId) => api.put(`/leads/${id}/change-owner`, { new_owner_id: newOwnerId }),
};

export const activitiesAPI = {
  getByLead: (leadId) => api.get(`/activities/${leadId}`),
  getRecent: (limit = 15) => api.get(`/activities?limit=${limit}`),
  create: (data) => api.post('/activities', data),
};

export const salesAPI = {
  getAll: () => api.get('/sales'),
  create: (data) => api.post('/sales', data),
};

export const statsAPI = {
  get: () => api.get('/stats'),
};

export const rankingAPI = {
  get: (month, year) => {
    const params = new URLSearchParams();
    if (month) params.append('month', month);
    if (year) params.append('year', year);
    return api.get(`/ranking?${params.toString()}`);
  },
  history: () => api.get('/admin/ranking-history'),
  reset: () => api.post('/admin/reset-ranking'),
};

export const commissionsAPI = {
  get: (month, year) => {
    const params = new URLSearchParams();
    if (month) params.append('month', month);
    if (year) params.append('year', year);
    const qs = params.toString();
    return api.get(`/commissions${qs ? '?' + qs : ''}`);
  },
};

export const coachAPI = {
  analyze: (role) => api.post('/coach/analyze', { role }),
};

export const imoveisAPI = {
  getAll: () => api.get('/imoveis'),
  create: (data) => api.post('/imoveis', data),
  delete: (id) => api.delete(`/imoveis/${id}`),
};

export const reportsAPI = {
  performance: () => api.get('/reports/performance'),
  topIncorporadoras: () => api.get('/reports/top-incorporadoras'),
  topRegioes: (month, year) => {
    const p = new URLSearchParams();
    if (month) p.append('month', month);
    if (year) p.append('year', year);
    const qs = p.toString();
    return api.get(`/reports/top-regioes${qs ? '?' + qs : ''}`);
  },
  vgvMonthlyAverage: (month, year) => {
    const p = new URLSearchParams();
    if (month) p.append('month', month);
    if (year) p.append('year', year);
    const qs = p.toString();
    return api.get(`/reports/vgv-monthly-average${qs ? '?' + qs : ''}`);
  },
  dashboard: (month, year, brokerId) => {
    const p = new URLSearchParams();
    if (month) p.append('month', month);
    if (year) p.append('year', year);
    if (brokerId) p.append('broker_id', brokerId);
    const qs = p.toString();
    return api.get(`/reports/dashboard${qs ? '?' + qs : ''}`);
  },
};

export const dashboardAPI = {
  funnel: () => api.get('/dashboard/funnel'),
  weekly: () => api.get('/dashboard/weekly'),
  leadsByStage: () => api.get('/dashboard/leads-by-stage'),
};

export const tasksAPI = {
  list: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') qs.append(k, v); });
    const s = qs.toString();
    return api.get(`/tasks${s ? '?' + s : ''}`);
  },
  calendar: (month, year) => api.get(`/tasks/calendar?month=${month}&year=${year}`),
  reminders: () => api.get('/tasks/reminders'),
  get: (id) => api.get(`/tasks/${id}`),
  create: (data) => api.post('/tasks', data),
  update: (id, data) => api.put(`/tasks/${id}`, data),
  remove: (id) => api.delete(`/tasks/${id}`),
  complete: (id) => api.post(`/tasks/${id}/complete`),
  scheduleVisit: (leadId, data) => api.post(`/leads/${leadId}/schedule-visit`, data),
  cancelPipelineVisit: (leadId) => api.delete(`/leads/${leadId}/visit-task`),
};

export const notificationsAPI = {
  get: () => api.get('/notifications'),
  feed: () => api.get('/notifications-feed'),
  markRead: (id) => api.post(`/notifications-feed/${id}/read`),
};

export const documentsAPI = {
  list: (leadId) => api.get(leadId ? `/documents?lead_id=${leadId}` : '/documents'),
  upload: (leadId, docType, file) => {
    const fd = new FormData();
    fd.append('file', file);
    return api.post(`/documents?lead_id=${leadId}&doc_type=${encodeURIComponent(docType)}`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  downloadUrl: (docId) => {
    const base = (api.defaults.baseURL || '').replace(/\/$/, '');
    return `${base}/documents/${docId}/download`;
  },
  delete: (docId) => api.delete(`/documents/${docId}`),
};

export const usersAPI = {
  getAll: () => api.get('/users'),
  create: (data) => api.post('/users/create', data),
  approve: (id) => api.put(`/users/${id}/approve`),
  reject: (id) => api.put(`/users/${id}/reject`),
  edit: (id, data) => api.put(`/users/${id}/edit`, data),
  resetPassword: (id, newPassword) => api.put(`/users/${id}/reset-password`, { new_password: newPassword }),
  delete: (id) => api.delete(`/users/${id}`),
  getGerentes: () => api.get('/users/gerentes'),
};

export default api;
