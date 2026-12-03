import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export interface SizeOption {
  label_ar: string;
  label_en: string;
  price: number;
}

export interface CustomOption {
  id: string;
  label_ar: string;
  label_en: string;
  is_default?: boolean;
}

export interface Product {
  id: string;
  category_id: string;
  name_ar: string;
  name_en: string;
  description_ar: string;
  description_en: string;
  base_price: number | null;
  size_options: SizeOption[];
  customization_options: CustomOption[];
  image_url: string;
  images: string[];
  is_available: boolean;
  is_featured: boolean;
  is_note: boolean;
  sort_order: number;
}

export interface Category {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  description_ar: string;
  description_en: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
}

export interface DeliveryArea {
  id: string;
  emirate: 'ajman' | 'sharjah';
  name_ar: string;
  name_en: string;
  fee: number;
  sort_order: number;
  is_active: boolean;
}

export interface CartItem {
  key: string;
  product: Product;
  quantity: number;
  size_index: number | null;
  customization_ar: string;
  customization_en: string;
  item_note: string;
}

export interface OrderItemSnapshot {
  product_id: string;
  name_ar: string;
  name_en: string;
  quantity: number;
  unit_price: number;
  size_label_ar: string;
  size_label_en: string;
  customization_ar: string;
  customization_en: string;
  item_note: string;
}

export interface Order {
  id: string;
  order_number: string;
  order_type: 'pickup' | 'delivery';
  status: string;
  customer_name: string;
  customer_phone: string;
  emirate: string | null;
  area: string | null;
  address: string | null;
  building: string | null;
  apartment: string | null;
  location_instructions: string | null;
  latitude: number | null;
  longitude: number | null;
  location_address: string | null;
  payment_method: 'cash' | 'card';
  delivery_fee: number;
  subtotal: number;
  total: number;
  general_notes: string;
  items: OrderItemSnapshot[];
  created_at: string;
}

export function unitPriceOf(p: Product, sizeIndex: number | null): number {
  if (p.size_options && p.size_options.length > 0) {
    const opt = p.size_options[sizeIndex ?? 0];
    return Number(opt?.price ?? p.base_price ?? 0);
  }
  return Number(p.base_price ?? 0);
}

export function itemName(p: Product, lang: 'ar' | 'en'): string {
  return lang === 'ar' ? p.name_ar : p.name_en;
}

const CART_KEY = 'eg-cart-v1';

interface CartContextValue {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  updateItem: (key: string, patch: Partial<CartItem>) => void;
  removeItem: (key: string) => void;
  clear: () => void;
  count: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadCart(): CartItem[] {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadCart);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = (item: CartItem) => setItems((prev) => [...prev, item]);
  const updateItem = (key: string, patch: Partial<CartItem>) =>
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  const removeItem = (key: string) => setItems((prev) => prev.filter((i) => i.key !== key));
  const clear = () => setItems([]);

  const count = items.reduce((s, i) => s + i.quantity, 0);
  const subtotal = items.reduce((s, i) => s + unitPriceOf(i.product, i.size_index) * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, addItem, updateItem, removeItem, clear, count, subtotal }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
