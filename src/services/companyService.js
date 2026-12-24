import api from './api.js';

export async function getCompanies(params = {}) {
  const response = await api.get('/companies', { params });
  return response.data;
}

export async function getCompanyById(id) {
  const response = await api.get(`/companies/${id}`);
  return response.data;
}

export async function createCompany(data) {
  const response = await api.post('/companies', data);
  return response.data;
}

export async function updateCompany(id, data) {
  const response = await api.put(`/companies/${id}`, data);
  return response.data;
}

export async function getBranches(params = {}) {
  const response = await api.get('/branches', { params });
  return response.data;
}

export async function createBranch(data) {
  const response = await api.post('/branches', data);
  return response.data;
}

export async function updateBranch(id, data) {
  const response = await api.put(`/branches/${id}`, data);
  return response.data;
}
