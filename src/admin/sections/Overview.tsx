import { useState } from 'react';
import { AlertCircle, Banknote, CheckCircle, CalendarDays, ClipboardList, Loader2, TrendingUp, XCircle } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useAdminData } from '@/admin/useAdminData';
import { formatPrice } from '@/lib/data';
import type { Order } from '@/context/CartContext';

interface Props {
  token: string;
  navigate: (p: string) => void;
}

interface Stats {
  total: number;
  new: number;
  completed: number;
  cancelled: number;
  today: number;
  sales: number;
  salesToday: number;
}

export default function Overview({ token, navigate }: Props) {
  const { lang, t } = useLang();
  const { data: stats, loading, error } = useAdminData<Stats>('/stats', token);
  const { data: recentOrders } = useAdminData<Order[]>('/orders', token);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    );
  }
  if (error || !stats) {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm font-bold text-red-600">
        <AlertCircle className="h-4 w-4" /> {t('error')}
      </div>
    );
  }

  const accepted = (recentOrders || []).filter((o) => o.status === 'accepted').length;
  const cards = [
    { label: t('totalOrders'), value: String(stats.total), icon: ClipboardList, color: 'bg-coal-900' },
    { label: t('newOrders'), value: String(stats.new), icon: AlertCircle, color: 'bg-amber-500' },
    { label: t('acceptedOrders'), value: String(accepted), icon: ClipboardList, color: 'bg-sky-600' },
    { label: t('completedOrders'), value: String(stats.completed), icon: CheckCircle, color: 'bg-emerald-600' },
    { label: t('cancelledOrders'), value: String(stats.cancelled), icon: XCircle, color: 'bg-red-500' },
    { label: t('todayOrders'), value: String(stats.today), icon: CalendarDays, color: 'bg-brand-600' },
    { label: t('completedSales'), value: formatPrice(stats.sales, lang), icon: TrendingUp, color: 'bg-emerald-800' },
    { label: t('salesToday'), value: formatPrice(stats.salesToday, lang), icon: Banknote, color: 'bg-brand-800' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="card flex items-center gap-3 p-4">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${c.color}`}>
              <c.icon className="h-5 w-5 text-white" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-coal-400">{c.label}</p>
              <p className="truncate text-lg font-extrabold text-coal-900">{c.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-coal-100 px-5 py-4">
          <h2 className="text-sm font-extrabold text-coal-900">{t('recentOrders')}</h2>
          <button onClick={() => navigate('/admin/orders')} className="text-xs font-bold text-brand-700 hover:underline">
            {t('orders')}
          </button>
        </div>
        {(recentOrders || []).slice(0, 8).length === 0 ? (
          <p className="p-8 text-center text-sm text-coal-400">{t('noOrders')}</p>
        ) : (
          <div className="divide-y divide-coal-50">
            {(recentOrders || []).slice(0, 8).map((o) => (
              <button
                key={o.id}
                onClick={() => navigate('/admin/orders')}
                className="flex w-full items-center justify-between gap-3 px-5 py-3 text-start hover:bg-coal-50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-coal-900" dir="ltr">
                    {o.order_number}
                  </p>
                  <p className="truncate text-xs text-coal-400">{o.customer_name}</p>
                </div>
                <div className="text-end">
                  <p className="text-sm font-extrabold text-brand-700">{formatPrice(Number(o.total), lang)}</p>
                  <p className="text-xs text-coal-400">{t(`status_${o.status}` as never)}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
