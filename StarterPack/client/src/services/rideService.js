import api from './api';

const rideService = {
  estimateFare: async (payload) => (await api.post('/rides/estimate', payload)).data,
  createRide: async (payload) => (await api.post('/rides', payload)).data,
  getRides: async (params) => (await api.get('/rides', { params })).data,
  getAvailableRides: async (params) => (await api.get('/rides/available', { params })).data,
  getRideById: async (id) => (await api.get(`/rides/${id}`)).data,
  acceptRide: async (id) => (await api.patch(`/rides/${id}/accept`)).data,
  rejectRide: async (id) => (await api.patch(`/rides/${id}/reject`)).data,
  updateStatus: async (id, status, cancellationReason = '') =>
    (await api.patch(`/rides/${id}/status`, { status, cancellationReason })).data,
  rateRide: async (id, rating, feedback) =>
    (await api.patch(`/rides/${id}/rate`, { rating, feedback })).data
};

export default rideService;
