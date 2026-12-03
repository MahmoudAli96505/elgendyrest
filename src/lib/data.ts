import type { Product, SizeOption, CustomOption } from '@/context/CartContext';

export interface RestaurantSettings {
  name_ar: string;
  name_en: string;
  logo_url: string;
  description_ar: string;
  description_en: string;
  phone: string;
  whatsapp: string;
  email: string;
  address_ar: string;
  address_en: string;
  hours_ar: string;
  hours_en: string;
  announcement_ar: string;
  announcement_en: string;
  announcement_active: boolean;
  currency: string;
  whatsapp_notify_apikey: string;
}

export interface DeliverySettings {
  min_order: number;
  free_delivery_threshold: number;
  delivery_enabled: boolean;
  pickup_enabled: boolean;
}

export const FALLBACK_SETTINGS: RestaurantSettings = {
  name_ar: 'مطعم الجندي',
  name_en: 'El Gendy Restaurant',
  logo_url: '',
  description_ar: '',
  description_en: '',
  phone: '',
  whatsapp: '',
  email: '',
  address_ar: '',
  address_en: '',
  hours_ar: '',
  hours_en: '',
  announcement_ar: '',
  announcement_en: '',
  announcement_active: false,
  currency: 'AED',
  whatsapp_notify_apikey: '',
};

export const FALLBACK_DELIVERY: DeliverySettings = {
  min_order: 0,
  free_delivery_threshold: 0,
  delivery_enabled: true,
  pickup_enabled: true,
};

export function formatPrice(value: number, lang: 'ar' | 'en'): string {
  const formatted = Number(value).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-AE', {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return lang === 'ar' ? `${formatted} درهم` : `${formatted} AED`;
}

export function defaultSizeIndex(p: Product): number | null {
  return p.size_options && p.size_options.length > 0 ? 0 : null;
}

export function defaultCustomization(options: CustomOption[], lang: 'ar' | 'en'): string {
  const def = options.find((o) => o.is_default) || options[0];
  return def ? (lang === 'ar' ? def.label_ar : def.label_en) : '';
}

export function optionsPriceTotal(p: Product, sizeIndex: number | null): number {
  if (p.size_options && p.size_options.length > 0) {
    const opt: SizeOption | undefined = p.size_options[sizeIndex ?? 0];
    return Number(opt?.price ?? p.base_price ?? 0);
  }
  return Number(p.base_price ?? 0);
}

export function placeholderDataUri(name: string): string {
  const letter = (name || '?').trim().charAt(0);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a312e"/><stop offset="1" stop-color="#6b2a15"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><text x="200" y="185" font-family="Arial" font-size="120" font-weight="bold" fill="#e68a35" text-anchor="middle" opacity="0.9">${letter}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
