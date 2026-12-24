import api from './api';

export async function registerProfile(data) {
  const response = await api.post('/auth/register', data);
  return response.data;
}

export async function verifySession() {
  const response = await api.post('/auth/verify');
  return response.data;
}

export async function getCurrentUser() {
  const response = await api.get('/auth/me');
  return response.data;
}
