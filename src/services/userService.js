import api from './api.js';

export async function getUsers(params = {}) {
  const response = await api.get('/users', { params });
  return response.data;
}

export const listUsers = getUsers;

export async function getUserById(id) {
  const response = await api.get(`/users/${id}`);
  return response.data;
}

export async function createUser(data) {
  const response = await api.post('/users', data);
  return response.data;
}

export async function updateUser(id, data) {
  const response = await api.put(`/users/${id}`, data);
  return response.data;
}

export async function updateUserRole(id, role) {
  const response = await api.patch(`/users/${id}/role`, { role });
  return response.data;
}

export async function updateUserStatus(id, status) {
  const response = await api.patch(`/users/${id}/status`, { status });
  return response.data;
}

export async function getRoles() {
  const response = await api.get('/roles');
  return response.data;
}
