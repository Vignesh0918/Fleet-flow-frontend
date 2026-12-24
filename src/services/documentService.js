import api from './api.js';

export async function getDocuments(params = {}) {
  const response = await api.get('/documents', { params });
  return response.data;
}

export async function uploadDocument(formData) {
  const response = await api.post('/documents', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
}

export async function downloadDocument(id, fileName = 'document') {
  const response = await api.get(`/documents/${id}/download`, {
    responseType: 'blob',
  });

  const blob = response.data instanceof Blob ? response.data : new Blob([response.data]);
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName || 'document');
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);

  return response.data;
}

export async function deleteDocument(id) {
  const response = await api.delete(`/documents/${id}`);
  return response.data;
}
