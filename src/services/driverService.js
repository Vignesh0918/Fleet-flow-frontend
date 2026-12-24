import api from './api.js';

export async function getDrivers(params = {}) {
  const response = await api.get('/drivers', { params });
  return response.data;
}

export async function getDriverById(id) {
  const response = await api.get(`/drivers/${id}`);
  return response.data;
}

export async function createDriver(data) {
  const response = await api.post('/drivers', data);
  return response.data;
}

export async function updateDriver(id, data) {
  const response = await api.put(`/drivers/${id}`, data);
  return response.data;
}
