import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api',
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' },
});

export const getAssetUrl = (path) => {
    if (!path || /^https?:\/\//i.test(path)) return path;
    const apiUrl = import.meta.env.VITE_API_URL || '/api';
    const origin = apiUrl.startsWith('http') ? new URL(apiUrl).origin : window.location.origin;
    return new URL(path, origin).toString();
};

// Attach JWT on every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('frn_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
}, (error) => Promise.reject(error));

api.interceptors.response.use((response) => response, (error) => {
    const isAuthRequest = /\/auth\/(login|register)$/.test(error.config?.url || '');
    if (error.response?.status === 401 && !isAuthRequest) {
        localStorage.removeItem('frn_token');
        localStorage.removeItem('frn_user');
        window.dispatchEvent(new Event('frn:unauthorized'));
    }
    return Promise.reject(error);
});

export default api;
