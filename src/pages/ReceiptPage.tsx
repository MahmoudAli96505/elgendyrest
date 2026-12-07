import { useEffect, useState } from 'react';
import { callEdgeFunction } from '@/lib/supabase';

interface ReceiptItem {
  name_ar: string;
  quantity: number;
  unit_price: number;
  size_label_ar?: string;
  customization_ar?: string;
  item_note?: string;
}

interface Receipt {
  order_number: string;
  status: string;
  order_type: 'pickup' | 'delivery';
  customer_name: string;
  customer_phone: string;
  emirate: string | null;
  area: string | null;
  address: string | null;
  building: string | null;
  apartment: string | null;
  payment_method: 'cash' | 'card';
  subtotal: number;
  delivery_fee: number;
  total: number;
  general_notes: string;
  items: ReceiptItem[];
  created_at: string;
}

function money(n: number) {
  return `${Number(n).toFixed(2)} د.إ`;
}

export default function ReceiptPage() {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderNumber = params.get('order') || '';
    if (!orderNumber) {
      setError('رابط غير صالح: لا يوجد رقم طلب.');
      return;
    }
    callEdgeFunction<{ data: Receipt }>('get-receipt', { order_number: orderNumber })
      .then((res) => setReceipt(res.data))
      .catch(() => setError('تعذر العثور على هذا الطلب.'));
  }, []);

  if (error) {
    return (
      <div style={{ padding: 24, fontFamily: 'Tahoma, Arial, sans-serif', color: '#000', textAlign: 'center' }}>
        {error}
      </div>
    );
  }

  if (!receipt) {
    return (
      <div style={{ padding: 24, fontFamily: 'Tahoma, Arial, sans-serif', color: '#000', textAlign: 'center' }}>
        جاري التحميل...
      </div>
    );
  }

  const addressLine = [
    receipt.area,
    receipt.address,
    receipt.building ? `بناية ${receipt.building}` : '',
    receipt.apartment ? `شقة ${receipt.apartment}` : '',
  ]
    .filter(Boolean)
    .join(' - ');

  return (
    <div
      dir="rtl"
      className="print-area"
      style={{
        maxWidth: 420,
        margin: '0 auto',
        padding: 20,
        fontFamily: 'Tahoma, Arial, sans-serif',
        color: '#000',
        background: '#fff',
        fontSize: 15,
        lineHeight: 1.8,
      }}
    >
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: #fff !important; }
        }
      `}</style>

      <div className="no-print" style={{ textAlign: 'center', marginBottom: 16 }}>
        <button
          onClick={() => window.print()}
          style={{
            background: '#000',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            padding: '10px 24px',
            fontWeight: 'bold',
            fontSize: 15,
            cursor: 'pointer',
          }}
        >
          🖨️ اطبع الفاتورة
        </button>
      </div>

      <div style={{ textAlign: 'center', fontWeight: 'bold', fontSize: 18, marginBottom: 4 }}>
        مطعم الجندي | El Gendy Restaurant
      </div>
      <div style={{ textAlign: 'center', marginBottom: 12 }}>
        <strong>{receipt.order_number}</strong>
      </div>
      <hr style={{ border: 'none', borderTop: '1px dashed #000', margin: '8px 0' }} />

      {receipt.items.map((item, i) => (
        <div key={i} style={{ marginBottom: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>
              {item.name_ar}
              {item.size_label_ar ? ` (${item.size_label_ar})` : ''} × {item.quantity}
            </span>
            <span>{money(item.unit_price * item.quantity)}</span>
          </div>
          {item.customization_ar && <div style={{ fontSize: 13 }}>- {item.customization_ar}</div>}
          {item.item_note && (
            <div style={{ fontSize: 13 }}>
              - <strong>ملحوظة</strong>: {item.item_note}
            </div>
          )}
        </div>
      ))}

      <hr style={{ border: 'none', borderTop: '1px dashed #000', margin: '8px 0' }} />

      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span>المجموع الفرعي</span>
        <span>{money(receipt.subtotal)}</span>
      </div>
      {receipt.order_type === 'delivery' && (
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>رسوم التوصيل</span>
          <span>{money(receipt.delivery_fee)}</span>
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: 17 }}>
        <span>الإجمالي</span>
        <span>{money(receipt.total)}</span>
      </div>

      <hr style={{ border: 'none', borderTop: '1px dashed #000', margin: '8px 0' }} />

      <div>اسم العميل: {receipt.customer_name}</div>
      <div>رقم العميل: {receipt.customer_phone}</div>
      <div>{receipt.order_type === 'delivery' ? `عنوان العميل: ${addressLine}` : 'استلام من الفرع'}</div>
      {receipt.general_notes && (
        <div>
          <strong>ملحوظات الطلب</strong>: {receipt.general_notes}
        </div>
      )}
      <div style={{ marginTop: 6 }}>
        طريقة الدفع: <strong>{receipt.payment_method === 'cash' ? 'كاش' : 'كارد'}</strong>
      </div>
    </div>
  );
}
