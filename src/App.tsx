import { useEffect, useState } from 'react';
import { LanguageProvider, useLang } from '@/context/LanguageContext';
import { CartProvider } from '@/context/CartContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { Toaster } from '@/components/Toast';
import ReceiptPage from '@/pages/ReceiptPage';

function Router() {
  const [route, setRoute] = useState(window.location.pathname);

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    setRoute(path);
    window.scrollTo(0, 0);
  };

  // expose navigate for programmatic nav
  (window as unknown as { __navigate?: (p: string) => void }).__navigate = navigate;

  if (route.startsWith('/admin')) {
    return <LazyAdmin route={route} navigate={navigate} />;
  }

  // Standalone printable page: no header/footer/cart chrome.
  if (route.startsWith('/receipt')) {
    return <ReceiptPage />;
  }

  return <StoreApp route={route} navigate={navigate} />;
}

const LazyAdmin = ({ route, navigate }: { route: string; navigate: (p: string) => void }) => {
  const [AdminApp, setAdminApp] = useState<{ default: React.ComponentType<{ route: string; navigate: (p: string) => void }> } | null>(null);
  useEffect(() => {
    import('@/admin/AdminApp').then(setAdminApp);
  }, []);
  if (!AdminApp) return null;
  const Admin = AdminApp.default;
  return <Admin route={route} navigate={navigate} />;
};

import { useMenu } from '@/lib/hooks';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import HomePage from '@/pages/HomePage';
import MenuPage from '@/pages/MenuPage';
import CheckoutPage from '@/pages/CheckoutPage';
import TrackOrderPage from '@/pages/TrackOrderPage';
import CartDrawer from '@/components/CartDrawer';
import { MenuDataProvider } from '@/context/MenuDataContext';

function StoreApp({ route, navigate }: { route: string; navigate: (p: string) => void }) {
  const { lang } = useLang();
  const menu = useMenu();

  useEffect(() => {
    const pages: Record<string, { ar: [string, string]; en: [string, string] }> = {
      '/': {
        ar: ['مطعم الجندي | أكل مصري أصيل في عجمان والشارقة', 'مشاوي وشاورما ومحاشي وفتة وحلويات مصرية. اطلب أونلاين توصيل أو استلام في عجمان والشارقة.'],
        en: ['El Gendy Restaurant | Authentic Egyptian Food in Ajman & Sharjah', 'Grills, shawarma, mahshi, fatta and Egyptian desserts. Order online for delivery or pickup.'],
      },
      '/menu': {
        ar: ['المنيو | مطعم الجندي - الأسعار والأطباق', 'تصفح منيو مطعم الجندي كاملًا بالأسعار: مشاوي، شاورما، بيتزا، محاشي وحلويات، واضغط على أي طبق للطلب.'],
        en: ['Menu & Prices | El Gendy Restaurant', 'Browse the full El Gendy menu with prices: grills, shawarma, pizza, mahshi and desserts. Tap any dish to order.'],
      },
      '/checkout': {
        ar: ['إتمام الطلب | مطعم الجندي', 'أكد طلبك من مطعم الجندي في خطوات بسيطة.'],
        en: ['Checkout | El Gendy Restaurant', 'Confirm your El Gendy order in a few simple steps.'],
      },
      '/track': {
        ar: ['تتبع الطلب | مطعم الجندي', 'اعرف حالة طلبك من مطعم الجندي برقم الطلب ورقم التليفون.'],
        en: ['Track Your Order | El Gendy Restaurant', 'Check your El Gendy order status with your order number and phone.'],
      },
    };
    const key = route.startsWith('/menu') ? '/menu' : route.startsWith('/checkout') ? '/checkout' : route.startsWith('/track') ? '/track' : '/';
    const [title, desc] = pages[key][lang];
    document.title = title;
    const setMeta = (sel: string, attr: string, val: string) => document.querySelector(sel)?.setAttribute(attr, val);
    setMeta('meta[name="description"]', 'content', desc);
    setMeta('meta[property="og:title"]', 'content', title);
    setMeta('meta[property="og:description"]', 'content', desc);
    const url = `https://elgendyrest.vercel.app${key === '/' ? '/' : key}`;
    setMeta('link[rel="canonical"]', 'href', url);
    setMeta('meta[property="og:url"]', 'content', url);
    setMeta('meta[name="robots"]', 'content', key === '/' || key === '/menu' ? 'index, follow, max-image-preview:large, max-snippet:-1' : 'noindex, follow');
  }, [lang, route]);

  const menuData = (
    <MenuDataProvider value={menu}>
      <Header navigate={navigate} route={route} />
      {route === '/' || route === '' ? (
        <HomePage navigate={navigate} />
      ) : route.startsWith('/menu') ? (
        <MenuPage navigate={navigate} />
      ) : route.startsWith('/checkout') ? (
        <CheckoutPage navigate={navigate} />
      ) : route.startsWith('/track') ? (
        <TrackOrderPage />
      ) : (
        <HomePage navigate={navigate} />
      )}
      <Footer navigate={navigate} />
      <CartDrawer navigate={navigate} />
    </MenuDataProvider>
  );
  return menuData;
}

export default function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <CartProvider>
        <Toaster>
          <Router />
        </Toaster>
        </CartProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}
