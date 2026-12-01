import { apiClient } from './base';

/** App screens a banner can be placed on. */
export const BANNER_SCREENS = ['home', 'instant', 'booking'] as const;
export type BannerScreen = (typeof BANNER_SCREENS)[number];
export const BANNER_SCREEN_LABELS: Record<BannerScreen, string> = {
  home: 'Home',
  instant: 'Instant',
  booking: 'Booking',
};

/** A StarPower app custom banner (admin view). */
export type AppBanner = {
  id: string;
  name: string;
  /** Which app screen shows it. */
  screen: BannerScreen;
  imageUrl: string;
  /** Last day shown (YYYY-MM-DD, through 23:59 IST); null = never expires. */
  expiryDate: string | null;
  /** False once the expiry date has passed (the app stops showing it). */
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AppBannerInput = {
  name?: string;
  screen?: BannerScreen;
  expiryDate?: string | null;
  /** New image as a data URL (jpg/png/webp, up to 2 MB); required when adding. */
  image?: string;
};

type ListResponse = { success: boolean; data: { banners: AppBanner[] } };
type OneResponse = { success: boolean; data: { banner: AppBanner } };

export const BANNER_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const BANNER_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const appBannersAPI = {
  list: async (): Promise<AppBanner[]> => {
    const res = (await apiClient.get<ListResponse['data']>('/astro/app-banners')) as unknown as ListResponse;
    return res.data?.banners ?? [];
  },
  create: async (input: AppBannerInput & { name: string; screen: BannerScreen; image: string }): Promise<AppBanner> => {
    const res = (await apiClient.post<OneResponse['data']>('/astro/app-banners', input)) as unknown as OneResponse;
    return res.data.banner;
  },
  update: async (id: string, input: AppBannerInput): Promise<AppBanner> => {
    const res = (await apiClient.patch<OneResponse['data']>(
      `/astro/app-banners/${encodeURIComponent(id)}`,
      input
    )) as unknown as OneResponse;
    return res.data.banner;
  },
  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`/astro/app-banners/${encodeURIComponent(id)}`);
  },
};
