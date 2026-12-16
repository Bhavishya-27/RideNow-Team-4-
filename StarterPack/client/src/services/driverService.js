import api from './api';

const driverService = {
  getMyProfile: async () => (await api.get('/drivers/me')).data,
  saveProfile: async (formData) =>
    (
      await api.post('/drivers/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
    ).data,
  toggleAvailability: async (isAvailable, address) =>
    (await api.patch('/drivers/availability', { isAvailable, address })).data,
  getDrivers: async (params) => (await api.get('/drivers', { params })).data,
  updateApproval: async (id, approvalStatus, rejectionReason = '') =>
    (await api.patch(`/drivers/${id}/approval`, { approvalStatus, rejectionReason })).data
};

export default driverService;
