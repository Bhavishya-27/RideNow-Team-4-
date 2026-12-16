import api from './api';

const fareRuleService = {
  getFareRules: async () => (await api.get('/fare-rules')).data,
  upsertFareRule: async (vehicleType, payload) =>
    (await api.put(`/fare-rules/${vehicleType}`, payload)).data
};

export default fareRuleService;
