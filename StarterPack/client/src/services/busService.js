import api from './api';

const busService = {
  getBuses: async (params) => (await api.get('/buses', { params })).data,
  createBus: async (payload) => (await api.post('/buses', payload)).data,
  updateBus: async (id, payload) => (await api.put(`/buses/${id}`, payload)).data,
  deleteBus: async (id) => (await api.delete(`/buses/${id}`)).data,

  getRoutes: async (params) => (await api.get('/bus-routes', { params })).data,
  createRoute: async (payload) => (await api.post('/bus-routes', payload)).data,
  updateRoute: async (id, payload) => (await api.put(`/bus-routes/${id}`, payload)).data,
  deleteRoute: async (id) => (await api.delete(`/bus-routes/${id}`)).data,

  getSchedules: async (params) => (await api.get('/bus-schedules', { params })).data,
  getScheduleById: async (id) => (await api.get(`/bus-schedules/${id}`)).data,
  createSchedule: async (payload) => (await api.post('/bus-schedules', payload)).data,
  updateSchedule: async (id, payload) => (await api.put(`/bus-schedules/${id}`, payload)).data,
  deleteSchedule: async (id) => (await api.delete(`/bus-schedules/${id}`)).data
};

export default busService;
