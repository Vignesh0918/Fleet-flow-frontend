import api from './api.js';

export async function getMaintenanceRecords(params = {}) {
  const response = await api.get('/maintenance', { params });
  return response.data;
}

export async function getMaintenanceById(id) {
  const response = await api.get(`/maintenance/${id}`);
  return response.data;
}

export async function createMaintenance(data) {
  const response = await api.post('/maintenance', data);
  return response.data;
}

export async function updateMaintenance(id, data) {
  const response = await api.put(`/maintenance/${id}`, data);
  return response.data;
}
