import { createContext, useContext, type ReactNode } from 'react';
import { useMenu } from '@/lib/hooks';

const MenuDataContext = createContext<ReturnType<typeof useMenu> | null>(null);

export function MenuDataProvider({ value, children }: { value: ReturnType<typeof useMenu>; children: ReactNode }) {
  return <MenuDataContext.Provider value={value}>{children}</MenuDataContext.Provider>;
}

export function useMenuData() {
  const ctx = useContext(MenuDataContext);
  if (!ctx) throw new Error('useMenuData must be used within MenuDataProvider');
  return ctx;
}
