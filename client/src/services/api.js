import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token from localStorage on every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for automatic 401 handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Don't auto-redirect on login failure itself
      if (!error.config.url.includes('/auth/login')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (details) => api.post('/auth/register', details),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
};

export const departmentsApi = {
  getAll: (params) => api.get('/departments', { params }),
  getById: (id) => api.get(`/departments/${id}`),
  create: (data) => api.post('/departments', data),
  update: (id, data) => api.put(`/departments/${id}`, data),
  delete: (id) => api.delete(`/departments/${id}`),
};

export const facultyApi = {
  getAll: (params) => api.get('/faculty', { params }),
  getById: (id) => api.get(`/faculty/${id}`),
  create: (data) => api.post('/faculty', data),
  update: (id, data) => api.put(`/faculty/${id}`, data),
  delete: (id) => api.delete(`/faculty/${id}`),
};

export const studentsApi = {
  getAll: (params) => api.get('/students', { params }),
  getById: (id) => api.get(`/students/${id}`),
  create: (data) => api.post('/students', data),
  update: (id, data) => api.put(`/students/${id}`, data),
  delete: (id) => api.delete(`/students/${id}`),
};

export const coursesApi = {
  getAll: (params) => api.get('/courses', { params }),
  getById: (id) => api.get(`/courses/${id}`),
  create: (data) => api.post('/courses', data),
  update: (id, data) => api.put(`/courses/${id}`, data),
  delete: (id) => api.delete(`/courses/${id}`),
};

export const semestersApi = {
  getAll: (params) => api.get('/semesters', { params }),
  getById: (id) => api.get(`/semesters/${id}`),
  create: (data) => api.post('/semesters', data),
  update: (id, data) => api.put(`/semesters/${id}`, data),
  delete: (id) => api.delete(`/semesters/${id}`),
};

export const offeringsApi = {
  getAll: (params) => api.get('/offerings', { params }),
  getById: (id) => api.get(`/offerings/${id}`),
  create: (data) => api.post('/offerings', data),
  update: (id, data) => api.put(`/offerings/${id}`, data),
  delete: (id) => api.delete(`/offerings/${id}`),
};

export const registrationsApi = {
  getAll: (params) => api.get('/registrations', { params }),
  getByStudent: (studentId) => api.get(`/registrations/student/${studentId}`),
  getByOffering: (offeringId) => api.get(`/registrations/offering/${offeringId}`),
  create: (data) => api.post('/registrations', data),
  updateStatus: (id, data) => api.patch(`/registrations/${id}/status`, data),
  updateMarks: (id, data) => api.patch(`/registrations/${id}/marks`, data),
  delete: (id) => api.delete(`/registrations/${id}`),
};

export const dashboardApi = {
  getStats: () => api.get('/dashboard/stats'),
  getCharts: () => api.get('/dashboard/charts'),
};

export const demoApi = {
  getSummary: () => api.get('/database-demo/summary'),
  getIndexes: () => api.get('/database-demo/indexes'),
  getAggregations: () => api.get('/database-demo/aggregations'),
};

export default api;
