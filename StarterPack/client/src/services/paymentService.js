import api from './api';

const paymentService = {
  getPayments: async (params) => (await api.get('/payments', { params })).data,
  createPayment: async (payload) => (await api.post('/payments', payload)).data,
  getInvoice: async (id) => (await api.get(`/payments/${id}/invoice`)).data
};

export default paymentService;
