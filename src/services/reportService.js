import api from './api.js';

export async function getDashboardReport(params = {}) {
  const response = await api.get('/reports/dashboard', { params });
  return response.data;
}

export async function getVehicleReport(params = {}) {
  const response = await api.get('/reports/vehicles', { params });
  return response.data;
}

export async function getTripReport(params = {}) {
  const response = await api.get('/reports/trips', { params });
  return response.data;
}

export async function getExpenseReport(params = {}) {
  const response = await api.get('/reports/expenses', { params });
  return response.data;
}

export async function getFuelReport(params = {}) {
  const response = await api.get('/reports/fuel', { params });
  return response.data;
}

export async function getMaintenanceReport(params = {}) {
  const response = await api.get('/reports/maintenance', { params });
  return response.data;
}
