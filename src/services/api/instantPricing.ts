import { apiClient } from './base';

/** StarPower Instant per-minute rate, one for every astrologer (applies to new calls). */
export type InstantPricingConfig = {
  ratePerMinuteInr: number;
};

export type InstantPricingResponse = {
  success: boolean;
  data: { config: InstantPricingConfig; defaults?: InstantPricingConfig };
  message?: string;
  errors?: string[];
};

export const instantPricingAPI = {
  get: async (): Promise<InstantPricingResponse> => {
    const res = await apiClient.get<InstantPricingResponse['data']>('/astro/instant-pricing');
    return res as unknown as InstantPricingResponse;
  },

  update: async (input: InstantPricingConfig): Promise<InstantPricingResponse> => {
    const res = await apiClient.put<InstantPricingResponse['data']>('/astro/instant-pricing', input);
    return res as unknown as InstantPricingResponse;
  },
};
