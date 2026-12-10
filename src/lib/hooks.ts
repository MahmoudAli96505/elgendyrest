import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Category, DeliveryArea, Product } from '@/context/CartContext';
import {
  FALLBACK_DELIVERY,
  FALLBACK_SETTINGS,
  type DeliverySettings,
  type RestaurantSettings,
} from '@/lib/data';

const MENU_CACHE_KEY = 'eg-menu-cache-v1';
const SETTINGS_CACHE_KEY = 'eg-settings-cache-v1';

function readCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function writeCache(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full/blocked */ }
}

export function useMenu() {
  const cached = readCache<{ categories: Category[]; products: Product[] }>(MENU_CACHE_KEY);
  const [categories, setCategories] = useState<Category[]>(cached?.categories || []);
  const [products, setProducts] = useState<Product[]>(cached?.products || []);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState(false);

  const load = () => {
    if (!readCache(MENU_CACHE_KEY)) setLoading(true);
    setError(false);
    const attempt = (tries: number): Promise<void> =>
      Promise.all([
        supabase.from('categories').select('*').order('sort_order'),
        supabase.from('products').select('*').order('sort_order'),
      ]).then(([cats, prods]) => {
        if (cats.error || prods.error) throw cats.error || prods.error;
        const next = {
          categories: (cats.data || []) as Category[],
          products: (prods.data || []) as Product[],
        };
        setCategories(next.categories);
        setProducts(next.products);
        writeCache(MENU_CACHE_KEY, next);
      }).catch((err) => {
        if (tries > 0) return new Promise<void>((r) => setTimeout(r, 1500)).then(() => attempt(tries - 1));
        throw err;
      });
    attempt(2)
      .catch(() => { if (!readCache(MENU_CACHE_KEY)) setError(true); })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  return { categories, products, loading, error, reload: load };
}

export function useDeliveryAreas() {
  const [areas, setAreas] = useState<DeliveryArea[]>([]);
  useEffect(() => {
    supabase
      .from('delivery_areas')
      .select('*')
      .order('sort_order')
      .then(({ data }) => setAreas((data || []) as DeliveryArea[]));
  }, []);
  return areas;
}

export function useSettings() {
  const cached = readCache<{ settings: RestaurantSettings; deliverySettings: DeliverySettings }>(SETTINGS_CACHE_KEY);
  const [settings, setSettings] = useState<RestaurantSettings>(cached?.settings || FALLBACK_SETTINGS);
  const [deliverySettings, setDeliverySettings] = useState<DeliverySettings>(cached?.deliverySettings || FALLBACK_DELIVERY);
  useEffect(() => {
    supabase
      .from('settings')
      .select('*')
      .then(({ data }) => {
        let nextSettings = FALLBACK_SETTINGS;
        let nextDelivery = FALLBACK_DELIVERY;
        for (const row of data || []) {
          if (row.key === 'restaurant') nextSettings = { ...FALLBACK_SETTINGS, ...row.value };
          if (row.key === 'delivery') nextDelivery = { ...FALLBACK_DELIVERY, ...row.value };
        }
        if (data?.length) {
          setSettings(nextSettings);
          setDeliverySettings(nextDelivery);
          writeCache(SETTINGS_CACHE_KEY, { settings: nextSettings, deliverySettings: nextDelivery });
        }
      });
  }, []);
  return { settings, deliverySettings };
}
