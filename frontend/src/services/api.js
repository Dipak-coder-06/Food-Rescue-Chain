import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api',
    headers: { 'Content-Type': 'application/json' },
});

// Resolve API-hosted uploads when the frontend and API use different origins.
export const getAssetUrl = (url) => {
    if (!url || /^(https?:)?\/\//i.test(url) || url.startsWith('data:')) return url;
    const apiUrl = import.meta.env.VITE_API_URL;
    if (!apiUrl) return url;
    const apiOrigin = apiUrl.replace(/\/api\/?$/, '');
    return `${apiOrigin}${url.startsWith('/') ? '' : '/'}${url}`;
};

// Attach JWT on every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('frn_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
}, (error) => Promise.reject(error));

export default api;
