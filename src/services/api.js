import axios from 'axios';
import { auth } from './firebase';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use(
  async (config) => {
    try {
      const currentUser = auth?.currentUser;
      if (currentUser) {
        const idToken = await currentUser.getIdToken();
        if (idToken) {
          config.headers.Authorization = `Bearer ${idToken}`;
        }
      }
    } catch (error) {
      console.warn('[API] Could not attach Firebase ID token:', error);
    }

    const method = (config.method || 'GET').toUpperCase();
    const fullUrl = `${config.baseURL || ''}${config.url || ''}`;
    console.log(`[API ->] ${method} ${fullUrl}`, {
      params: config.params || undefined,
      hasAuthToken: Boolean(config.headers?.Authorization),
    });

    return config;
  },
  (error) => {
    console.error('[API -> ERROR]', error);
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    const method = (response.config?.method || 'GET').toUpperCase();
    const fullUrl = `${response.config?.baseURL || ''}${response.config?.url || ''}`;
    console.log(`[API <-] ${response.status} ${method} ${fullUrl}`, response.data);
    return response;
  },
  (error) => {
    const method = (error?.config?.method || 'GET').toUpperCase();
    const fullUrl = `${error?.config?.baseURL || ''}${error?.config?.url || ''}`;
    const status = error?.response?.status || 'NETWORK_ERROR';
    console.error(`[API <- ERROR] ${status} ${method} ${fullUrl}`, {
      message: error?.message,
      responseData: error?.response?.data || null,
    });

    const serverMessage =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      error?.message ||
      'An unexpected error occurred.';

    const normalizedError = new Error(serverMessage);
    normalizedError.status = error?.response?.status || null;
    normalizedError.errors = error?.response?.data?.errors || null;
    normalizedError.originalError = error;

    return Promise.reject(normalizedError);
  }
);

export default api;
