import api from './api';

const userService = {
  getUsers: async (params) => (await api.get('/users', { params })).data,
  toggleUserStatus: async (id, isActive) =>
    (await api.patch(`/users/${id}/status`, { isActive })).data,
  getAdminOverview: async () => (await api.get('/admin/overview')).data
};

export default userService;
