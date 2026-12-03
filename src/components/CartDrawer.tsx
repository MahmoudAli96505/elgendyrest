import { useState } from 'react';
import { Minus, Plus, ShoppingBag, StickyNote, Trash2, X } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useCart, unitPriceOf } from '@/context/CartContext';
import { formatPrice } from '@/lib/data';

interface Props {
  navigate: (p: string) => void;
}

export default function CartDrawer({ navigate }: Props) {
  const { lang, t } = useLang();
  const { items, updateItem, removeItem, clear, subtotal, count } = useCart();
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* sticky mobile bar */}
      {count > 0 && !open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-4 left-1/2 z-[70] flex w-[min(92vw,420px)] -translate-x-1/2 items-center justify-between rounded-2xl bg-brand-600 px-5 py-3.5 text-white shadow-2xl transition-transform hover:scale-[1.02] rtl:translate-x-1/2 sm:hidden"
        >
          <span className="flex items-center gap-2 text-sm font-bold">
            <ShoppingBag className="h-5 w-5" /> {count} {t('items')}
          </span>
          <span className="text-sm font-extrabold">{formatPrice(subtotal, lang)}</span>
        </button>
      )}

      {/* drawer */}
      {open && (
        <div className="fixed inset-0 z-[80]" >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside
            className={`absolute top-0 ${lang === 'ar' ? 'left-0' : 'right-0'} flex h-full w-full max-w-md flex-col bg-white shadow-2xl animate-fade-in`}
            dir={lang === 'ar' ? 'rtl' : 'ltr'}
          >
            <div className="flex items-center justify-between border-b border-coal-100 px-5 py-4">
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-coal-900">
                <ShoppingBag className="h-5 w-5 text-brand-600" /> {t('yourCart')}
              </h2>
              <button onClick={() => setOpen(false)} className="rounded-lg p-2 text-coal-500 hover:bg-coal-50" aria-label={t('close')}>
                <X className="h-5 w-5" />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
                <ShoppingBag className="h-14 w-14 text-coal-200" />
                <p className="text-lg font-bold text-coal-800">{t('emptyCart')}</p>
                <p className="text-sm text-coal-400">{t('emptyCartHint')}</p>
                <button
                  onClick={() => {
                    setOpen(false);
                    navigate('/menu');
                  }}
                  className="btn-primary mt-2"
                >
                  {t('viewMenu')}
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-3 overflow-y-auto p-4 thin-scroll">
                  {items.map((item) => {
                    const name = lang === 'ar' ? item.product.name_ar : item.product.name_en;
                    const unit = unitPriceOf(item.product, item.size_index);
                    const sizeLabel =
                      item.size_index != null && item.product.size_options?.[item.size_index]
                        ? lang === 'ar'
                          ? item.product.size_options[item.size_index].label_ar
                          : item.product.size_options[item.size_index].label_en
                        : '';
                    return (
                      <div key={item.key} className="rounded-2xl border border-coal-100 bg-white p-3.5 shadow-sm">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-extrabold text-coal-900">{name}</p>
                            {sizeLabel && <p className="text-xs font-semibold text-brand-600">{sizeLabel}</p>}
                            {item.customization_en && (
                              <p className="text-xs text-coal-500">{lang === 'ar' ? item.customization_ar : item.customization_en}</p>
                            )}
                            {item.item_note && (
                              <p className="mt-1 flex items-center gap-1 text-xs italic text-coal-400">
                                <StickyNote className="h-3 w-3 shrink-0" /> {item.item_note}
                              </p>
                            )}
                          </div>
                          <button
                            onClick={() => removeItem(item.key)}
                            className="rounded-lg p-1.5 text-coal-300 hover:bg-red-50 hover:text-red-500"
                            aria-label={t('removeItem')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="flex items-center rounded-lg border border-coal-200">
                            <button
                              onClick={() =>
                                item.quantity <= 1
                                  ? removeItem(item.key)
                                  : updateItem(item.key, { quantity: item.quantity - 1 })
                              }
                              className="p-2 text-coal-600 hover:text-brand-600"
                              aria-label="minus"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center text-sm font-extrabold">{item.quantity}</span>
                            <button
                              onClick={() => updateItem(item.key, { quantity: Math.min(99, item.quantity + 1) })}
                              className="p-2 text-coal-600 hover:text-brand-600"
                              aria-label="plus"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-extrabold text-coal-900">{formatPrice(unit * item.quantity, lang)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-coal-100 p-4">
                  <div className="mb-3 flex items-center justify-between text-sm">
                    <span className="font-semibold text-coal-500">{t('subtotal')}</span>
                    <span className="font-extrabold text-coal-900">{formatPrice(subtotal, lang)}</span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={clear} className="btn-secondary flex-1 text-red-600 hover:bg-red-50">
                      {t('clearCart')}
                    </button>
                    <button
                      onClick={() => {
                        setOpen(false);
                        navigate('/checkout');
                      }}
                      className="btn-primary flex-[2]"
                    >
                      {t('checkout')}
                    </button>
                  </div>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
