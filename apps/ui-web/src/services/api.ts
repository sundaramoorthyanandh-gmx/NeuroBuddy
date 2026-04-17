import axios from 'axios';

const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
});

// Inject Clerk session token on every request
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('nb_clerk_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Redirect to sign-in on 401
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      window.location.href = '/sign-in';
    }
    return Promise.reject(error);
  }
);

// ── Upload ────────────────────────────────────────────────────────────────────
export const uploadAPI = {
  uploadFile: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post('/upload', form);
  },
  listDocuments: () => api.get('/upload'),
  getDocument:   (id: string) => api.get(`/upload/${id}`),
  deleteDocument: (id: string) => api.delete(`/upload/${id}`),
};

// ── Chat ──────────────────────────────────────────────────────────────────────
export const chatAPI = {
  query: (question: string, documentIds?: string[]) =>
    api.post('/chat/query', { question, documentIds }),
  getHistory: () => api.get('/chat/history'),
};

// ── User ──────────────────────────────────────────────────────────────────────
export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfession: (profession: string) =>
    api.put('/users/profession', { profession }),
  updateProfile: (data: Record<string, unknown>) =>
    api.put('/users/profile', data),
  getReminders: () => api.get('/users/reminders'),
  dismissReminder: (id: string) => api.put(`/users/reminders/${id}/dismiss`),
};

export default api;
