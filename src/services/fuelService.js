import api from './api.js';

export async function getFuelRecords(params = {}) {
  const response = await api.get('/fuel', { params });
  return response.data;
}

export async function getFuelRecordById(id) {
  const response = await api.get(`/fuel/${id}`);
  return response.data;
}

export async function createFuelRecord(data) {
  const response = await api.post('/fuel', data);
  return response.data;
}
