import api from './api.js';

export async function getVehicles(params = {}) {
  const response = await api.get('/vehicles', { params });
  return response.data;
}

export async function getVehicleById(id) {
  const response = await api.get(`/vehicles/${id}`);
  return response.data;
}

export async function createVehicle(data) {
  const response = await api.post('/vehicles', data);
  return response.data;
}

export async function updateVehicle(id, data) {
  const response = await api.put(`/vehicles/${id}`, data);
  return response.data;
}

export async function deactivateVehicle(id) {
  const response = await api.delete(`/vehicles/${id}`);
  return response.data;
}
