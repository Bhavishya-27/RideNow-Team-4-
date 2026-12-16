import api from './api';

const messageService = {
  getRideMessages: async (rideId) => (await api.get(`/messages/ride/${rideId}`)).data,
  sendRideMessage: async (rideId, text) =>
    (await api.post(`/messages/ride/${rideId}`, { text })).data
};

export default messageService;
