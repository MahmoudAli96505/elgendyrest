import { useMemo, useRef, useState } from 'react';
import { Minus, Plus, StickyNote, X } from 'lucide-react';
import { useLang } from '@/context/LanguageContext';
import { useCart, unitPriceOf, type Product } from '@/context/CartContext';
import { useToast } from '@/components/Toast';
import { defaultCustomization, formatPrice, placeholderDataUri } from '@/lib/data';

interface Props {
  product: Product;
  onClose: () => void;
}

export default function ProductModal({ product, onClose }: Props) {
  const { lang, t } = useLang();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const [sizeIndex, setSizeIndex] = useState(product.size_options?.length ? 0 : null);
  const [customIdx, setCustomIdx] = useState(() => {
    const defIdx = product.customization_options?.findIndex((o) => o.is_default) ?? -1;
    return defIdx; // -1 = required choice not made yet
  });
  const [customError, setCustomError] = useState(false);
  const needsCustom = (product.customization_options?.length ?? 0) > 0 && customIdx < 0;
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);
  const noteRef = useRef<HTMLInputElement>(null);

  const price = useMemo(() => unitPriceOf(product, sizeIndex), [product, sizeIndex]);
  const name = lang === 'ar' ? product.name_ar : product.name_en;
  const desc = lang === 'ar' ? product.description_ar : product.description_en;
  const img = product.image_url || placeholderDataUri(product.name_en || name);

  const submit = () => {
    if (needsCustom) {
      setCustomError(true);
      showToast(t('chooseRequired'), 'error');
      return;
    }
    const custom = product.customization_options?.[customIdx];
    addItem({
      key: `${product.id}-${sizeIndex ?? 's'}-${custom?.id ?? ''}-${customIdx}-${note}-${Date.now()}`,
      product,
      quantity: qty,
      size_index: sizeIndex,
      customization_ar: custom ? custom.label_ar : '',
      customization_en: custom ? custom.label_en : '',
      item_note: note.trim(),
    });
    showToast(t('addedToCart'), 'success');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white shadow-2xl animate-slide-up sm:rounded-3xl thin-scroll"
        onClick={(e) => e.stopPropagation()}
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
      >
        <div className="relative">
          <img src={img} alt={name} className="h-52 w-full object-cover sm:h-60" />
          <button
            onClick={onClose}
            className="absolute top-3 end-3 rounded-full bg-black/50 p-2 text-white backdrop-blur hover:bg-black/70"
            aria-label={t('close')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          <div className="mb-1 flex items-start justify-between gap-3">
            <h2 className="font-display text-2xl font-bold text-coal-900">{name}</h2>
            <span className="whitespace-nowrap rounded-lg bg-brand-50 px-3 py-1.5 text-lg font-extrabold text-brand-700">
              {formatPrice(price, lang)}
            </span>
          </div>
          {desc && <p className="mb-4 text-sm leading-relaxed text-coal-500">{desc}</p>}

          {/* size options */}
          {product.size_options?.length > 0 && (
            <div className="mb-4">
              <p className="label-text">{t('chooseSize')}</p>
              <div className="flex flex-wrap gap-2">
                {product.size_options.map((opt, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSizeIndex(idx)}
                    className={`rounded-xl border-2 px-4 py-2.5 text-sm font-bold transition-all ${
                      sizeIndex === idx
                        ? 'border-brand-600 bg-brand-50 text-brand-700'
                        : 'border-coal-200 text-coal-600 hover:border-coal-300'
                    }`}
                  >
                    <span className="block">{lang === 'ar' ? opt.label_ar : opt.label_en}</span>
                    <span className="block text-xs font-semibold text-coal-400">{formatPrice(Number(opt.price), lang)}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* customization (meat type) */}
          {product.customization_options?.length > 0 && (
            <div className="mb-4">
              <p className="label-text">{product.customization_options[0]?.id === 'vegetable' ? t('chooseVegetable') : t('chooseOption')} <span className="text-red-500">*</span></p>
              {customError && <p className="mb-2 text-xs font-bold text-red-500">{t('chooseRequired')}</p>}
              <div className="flex flex-wrap gap-2">
                {product.customization_options.map((opt, idx) => (
                  <button
                    key={idx}
                    onClick={() => { setCustomIdx(idx); setCustomError(false); }}
                    className={`rounded-xl border-2 px-4 py-2.5 text-sm font-bold transition-all ${
                      customIdx === idx
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                        : 'border-coal-200 text-coal-600 hover:border-coal-300'
                    }`}
                  >
                    {lang === 'ar' ? opt.label_ar : opt.label_en}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* item note */}
          <div className="mb-5">
            <label className="label-text flex items-center gap-1.5">
              <StickyNote className="h-3.5 w-3.5" /> {t('itemNote')}
            </label>
            <input
              ref={noteRef}
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('itemNotePlaceholder')}
              className="input-field"
              maxLength={300}
            />
          </div>

          {/* quantity + add */}
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-xl border border-coal-200">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-3 text-coal-600 hover:text-brand-600" aria-label="minus">
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-extrabold">{qty}</span>
              <button onClick={() => setQty((q) => Math.min(99, q + 1))} className="p-3 text-coal-600 hover:text-brand-600" aria-label="plus">
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <button onClick={submit} className="btn-primary flex-1 py-3.5">
              {t('addToCart')} · {formatPrice(price * qty, lang)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
