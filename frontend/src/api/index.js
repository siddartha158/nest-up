import axios from 'axios';

// Create axios instance
const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add Authorization header
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('nestup_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid - clear storage and redirect
      localStorage.removeItem('nestup_token');
      localStorage.removeItem('nestup_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  login: (username, password) =>
    api.post('/auth/login', { username, password }).then(r => r.data),
};

// Users API
export const usersApi = {
  getAll: () =>
    api.get('/users').then(r => r.data),
  create: (userData) =>
    api.post('/users', userData).then(r => r.data),
  update: (id, userData) =>
    api.put(`/users/${id}`, userData).then(r => r.data),
  remove: (id) =>
    api.delete(`/users/${id}`).then(r => r.data),
};

// Work Items API
export const workItemsApi = {
  getAll: () =>
    api.get('/work-items').then(r => r.data),
  getById: (id) =>
    api.get(`/work-items/${id}`).then(r => r.data),
  create: (data) =>
    api.post('/work-items', data).then(r => r.data),
  update: (id, data) =>
    api.put(`/work-items/${id}`, data).then(r => r.data),
  remove: (id) =>
    api.delete(`/work-items/${id}`).then(r => r.data),
  getByMember: (userId) =>
    api.get(`/work-items/member/${userId}`).then(r => r.data),
};

// Dependencies API
export const dependenciesApi = {
  getAll: () =>
    api.get('/dependencies').then(r => r.data),
  create: (data) =>
    api.post('/dependencies', data).then(r => r.data),
  remove: (id) =>
    api.delete(`/dependencies/${id}`).then(r => r.data),
};

export default api;
