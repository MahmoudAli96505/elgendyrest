import { useState } from 'react';
import {
  LayoutDashboard, Tags, UtensilsCrossed, Truck, ClipboardList, Settings as SettingsIcon,
} from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import Overview from '@/admin/sections/Overview';
import CategoriesSection from '@/admin/sections/CategoriesSection';
import ProductsSection from '@/admin/sections/ProductsSection';
import DeliverySection from '@/admin/sections/DeliverySection';
import OrdersSection from '@/admin/sections/OrdersSection';
import SettingsSection from '@/admin/sections/SettingsSection';

interface Props {
  route: string;
  navigate: (p: string) => void;
  token: string;
  onLogout: () => void;
}

export default function Dashboard({ route, navigate, token, onLogout }: Props) {
  const { lang, t } = useLang();
  const sub = route.replace(/^\/admin\/?/, '') || 'overview';

  const sections = [
    { id: 'overview', label: t('dashboard'), icon: LayoutDashboard },
    { id: 'orders', label: t('orders'), icon: ClipboardList },
    { id: 'categories', label: t('categories'), icon: Tags },
    { id: 'products', label: t('products'), icon: UtensilsCrossed },
    { id: 'delivery', label: t('deliverySetup'), icon: Truck },
    { id: 'settings', label: t('settings'), icon: SettingsIcon },
  ];

  const active = sections.some((s) => s.id === sub) ? sub : 'overview';

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 md:flex-row">
      {/* side nav */}
      <nav className="flex gap-2 overflow-x-auto md:w-56 md:flex-col md:overflow-visible thin-scroll">
        {sections.map((s) => (
          <button
            key={s.id}
            onClick={() => navigate(`/admin/${s.id}`)}
            className={`flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-bold transition-colors ${
              active === s.id ? 'bg-coal-900 text-white' : 'bg-white text-coal-600 shadow-sm hover:bg-coal-100'
            }`}
          >
            <s.icon className="h-4 w-4" />
            {s.label}
          </button>
        ))}
      </nav>

      <main className="min-w-0 flex-1">
        {active === 'overview' && <Overview token={token} navigate={navigate} />}
        {active === 'orders' && <OrdersSection token={token} />}
        {active === 'categories' && <CategoriesSection token={token} />}
        {active === 'products' && <ProductsSection token={token} />}
        {active === 'delivery' && <DeliverySection token={token} />}
        {active === 'settings' && <SettingsSection token={token} onLogout={onLogout} />}
        {lang === 'ar' ? null : null}
      </main>
    </div>
  );
}
