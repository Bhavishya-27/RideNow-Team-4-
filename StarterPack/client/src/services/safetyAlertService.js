import api from './api';

const safetyAlertService = {
  getAlerts: async (params) => (await api.get('/safety-alerts', { params })).data,
  createAlert: async (payload) => (await api.post('/safety-alerts', payload)).data,
  updateAlert: async (id, payload) => (await api.patch(`/safety-alerts/${id}`, payload)).data
};

export default safetyAlertService;
