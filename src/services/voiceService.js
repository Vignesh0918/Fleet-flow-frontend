import api from './api.js';

export async function getVoiceConfig() {
  const response = await api.get('/voice/config');
  return response.data;
}

export async function createVoiceSession(payload = {}) {
  const response = await api.post('/voice/session', payload);
  return response.data;
}

export async function endVoiceSession(sessionId) {
  const response = await api.post('/voice/session/end', { sessionId });
  return response.data;
}
