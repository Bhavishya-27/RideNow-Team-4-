import api from './api';

const notificationService = {
  getNotifications: async (params) => (await api.get('/notifications', { params })).data,
  markRead: async (id) => (await api.patch(`/notifications/${id}/read`)).data,
  markAllRead: async () => (await api.patch('/notifications/read-all')).data
};

export default notificationService;
