import api from './api';

const busBookingService = {
  getBookings: async (params) => (await api.get('/bus-bookings', { params })).data,
  createBooking: async (payload) => (await api.post('/bus-bookings', payload)).data,
  cancelBooking: async (id) => (await api.patch(`/bus-bookings/${id}/cancel`)).data
};

export default busBookingService;
