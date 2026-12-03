import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Category, DeliveryArea, Product } from '@/context/CartContext';
import {
  FALLBACK_DELIVERY,
  FALLBACK_SETTINGS,
  type DeliverySettings,
  type RestaurantSettings,
} from '@/lib/data';

export function useMenu() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = () => {
    setLoading(true);
    setError(false);
    Promise.all([
      supabase.from('categories').select('*').order('sort_order'),
      supabase.from('products').select('*').order('sort_order'),
    ])
      .then(([cats, prods]) => {
        if (cats.error || prods.error) {
          setError(true);
        } else {
          setCategories((cats.data || []) as Category[]);
          setProducts((prods.data || []) as Product[]);
        }
      })
      .catch(() => setError(true))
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
  const [settings, setSettings] = useState<RestaurantSettings>(FALLBACK_SETTINGS);
  const [deliverySettings, setDeliverySettings] = useState<DeliverySettings>(FALLBACK_DELIVERY);
  useEffect(() => {
    supabase
      .from('settings')
      .select('*')
      .then(({ data }) => {
        for (const row of data || []) {
          if (row.key === 'restaurant') setSettings({ ...FALLBACK_SETTINGS, ...row.value });
          if (row.key === 'delivery') setDeliverySettings({ ...FALLBACK_DELIVERY, ...row.value });
        }
      });
  }, []);
  return { settings, deliverySettings };
}
