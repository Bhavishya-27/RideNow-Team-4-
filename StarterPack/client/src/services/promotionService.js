import api from './api';

const promotionService = {
  getPromotions: async (params) => (await api.get('/promotions', { params })).data,
  validatePromotion: async (payload) => (await api.post('/promotions/validate', payload)).data,
  createPromotion: async (payload) => (await api.post('/promotions', payload)).data,
  updatePromotion: async (id, payload) => (await api.put(`/promotions/${id}`, payload)).data,
  deletePromotion: async (id) => (await api.delete(`/promotions/${id}`)).data
};

export default promotionService;
