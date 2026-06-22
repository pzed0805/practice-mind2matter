import axios from 'axios';

const portalApi = axios.create({ baseURL: '/api/portal' });

portalApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('p365_portal_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

portalApi.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('p365_portal_token');
      if (!window.location.pathname.startsWith('/portal/login')) {
        window.location.href = '/portal/login';
      }
    }
    return Promise.reject(err);
  }
);

export default portalApi;
