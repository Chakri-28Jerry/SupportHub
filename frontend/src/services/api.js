import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const TOKEN_KEY = 'supporthub_token';

const api = axios.create({ baseURL: API_URL, timeout: 15000 });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Expired / invalid token on a protected call -> tell the app to log out.
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error.config?.url || '';
    const isAuthForm = url.includes('/auth/login') || url.includes('/auth/register');
    if (error.response?.status === 401 && !isAuthForm) {
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (err) => {
  const data = err?.response?.data;
  if (data?.errors?.length) return data.errors.join('. ');
  if (data?.message) return data.message;
  if (err?.code === 'ERR_NETWORK') return 'Cannot reach the server. Please check your connection.';
  return err?.message || 'Something went wrong';
};

const unwrap = (p) => p.then((r) => r.data.data);

export const authApi = {
  register: (body) => unwrap(api.post('/auth/register', body)),
  login: (body) => unwrap(api.post('/auth/login', body)),
  me: () => unwrap(api.get('/auth/me')),
  logout: () => api.post('/auth/logout'),
};

export const ticketApi = {
  list: (params) => unwrap(api.get('/tickets', { params })),
  stats: () => unwrap(api.get('/tickets/stats')),
  get: (id) => unwrap(api.get(`/tickets/${id}`)),
  create: (body) => unwrap(api.post('/tickets', body)),
  update: (id, body) => unwrap(api.put(`/tickets/${id}`, body)),
  remove: (id) => api.delete(`/tickets/${id}`),
};

export const commentApi = {
  list: (ticketId) => unwrap(api.get(`/comments/${ticketId}`)),
  add: (ticketId, text) => unwrap(api.post(`/comments/${ticketId}`, { text })),
};

export const adminApi = {
  dashboard: () => unwrap(api.get('/admin/dashboard')),
  tickets: (params) => unwrap(api.get('/admin/tickets', { params })),
  users: (params) => unwrap(api.get('/admin/users', { params })),
  setStatus: (id, status) => unwrap(api.patch(`/admin/tickets/${id}/status`, { status })),
  setPriority: (id, priority) => unwrap(api.patch(`/admin/tickets/${id}/priority`, { priority })),
  assign: (id, assignedTo) => unwrap(api.patch(`/admin/tickets/${id}/assign`, { assignedTo })),
};

export default api;
