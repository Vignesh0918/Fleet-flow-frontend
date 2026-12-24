import api from './api.js';

export async function getTrips(params = {}) {
  const response = await api.get('/trips', { params });
  return response.data;
}

export async function getTripById(id) {
  const response = await api.get(`/trips/${id}`);
  return response.data;
}

export async function createTrip(data) {
  const response = await api.post('/trips', data);
  return response.data;
}

export async function updateTripStatus(id, data) {
  const response = await api.patch(`/trips/${id}/status`, data);
  return response.data;
}
