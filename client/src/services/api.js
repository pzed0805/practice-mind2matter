import axios from 'axios';

const api = axios.create({ baseURL: 'https://practice-mind2matter.onrender.com/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('p365_staff_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('p365_staff_token');
      localStorage.removeItem('p365_staff_user');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export default api;
