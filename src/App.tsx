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
    document.title =
      lang === 'ar'
        ? 'مطعم الجندي | El Gendy Restaurant - المأكولات المصرية الأصيلة'
        : 'El Gendy Restaurant | مطعم الجندي - Authentic Egyptian Cuisine';
  }, [lang]);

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
