import { brandedStorage } from '@/lib/branded-storage';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useOfflineSync } from "@/hooks/useOfflineSync";
import { useRealtimeAdsBanners } from "@/hooks/useRealtimeAdsBanners";
import { useLocalAccount } from "@/hooks/useLocalAccount";
import { SyncStatusIndicator } from "@/components/SyncStatusIndicator";
import { InstallAppBanner } from "@/components/InstallAppBanner";
import Index from "./pages/Index";
import Login from "./pages/Login";
import ResetPassword from "./pages/ResetPassword";
import Setup from "./pages/Setup";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import ProductForm from "./pages/ProductForm";
import ProductList from "./pages/ProductList";
import Shop from "./pages/Shop";
import Join from "./pages/Join";
import Orders from "./pages/Orders";
import Drivers from "./pages/Drivers";
import Stats from "./pages/Stats";
import Admin from "./pages/Admin";
import AdminAds from "./pages/AdminAds";
import DriverDashboard from "./pages/DriverDashboard";
import Cart from "./pages/Cart";
import Referral from "./pages/Referral";
import Payment from "./pages/Payment";
import PaymentSuccess from "./pages/PaymentSuccess";
import Legal from "./pages/Legal";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";
import Hologram from "./pages/Hologram";

import { PaymentGuard } from "./components/PaymentGuard";
import { PlanGate } from "./components/plan/PlanGate";
import SellerAds from "./pages/SellerAds";
import { useEffect } from "react";
import { trackReferralClick } from "./hooks/useReferral";
import { PrivateRouteSeo } from "./components/PrivateRouteSeo";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const localAccount = useLocalAccount();
  if (loading) return null;
  // Compte local : on accorde l'accès même sans auth backend
  if (!user && !localAccount) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

const AppRoutes = () => {
  useOfflineSync();
  useRealtimeAdsBanners();
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get('ref');
      if (ref) {
        brandedStorage.setItem('pacthrax_ref', ref);
        trackReferralClick(ref);
      }
    } catch { /* ignore */ }
  }, []);
  return (
  <>
    <PrivateRouteSeo />
    <SyncStatusIndicator />
    <InstallAppBanner />
    <Routes>
    <Route path="/" element={<Index />} />
    <Route path="/hologramme" element={<Hologram />} />
    <Route path="/login" element={<Login />} />
    <Route path="/reset-password" element={<ResetPassword />} />
    <Route path="/join" element={<Join />} />
    <Route path="/shop/:slug" element={<Shop />} />
    <Route path="/setup" element={<Setup />} />
    <Route path="/paiement" element={<ProtectedRoute><Payment /></ProtectedRoute>} />
    <Route path="/paiement/succes" element={<ProtectedRoute><PaymentSuccess /></ProtectedRoute>} />
    <Route path="/dashboard" element={<ProtectedRoute><PaymentGuard><Dashboard /></PaymentGuard></ProtectedRoute>} />
    <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
    <Route path="/products" element={<ProtectedRoute><PaymentGuard><ProductList /></PaymentGuard></ProtectedRoute>} />
    <Route path="/products/new" element={<PaymentGuard><ProductForm /></PaymentGuard>} />
    <Route path="/products/edit/:id" element={<ProtectedRoute><PaymentGuard><ProductForm /></PaymentGuard></ProtectedRoute>} />
    <Route path="/orders" element={<ProtectedRoute><PaymentGuard><Orders /></PaymentGuard></ProtectedRoute>} />
    <Route path="/drivers" element={<ProtectedRoute><PaymentGuard><PlanGate feature="drivers"><Drivers /></PlanGate></PaymentGuard></ProtectedRoute>} />
    <Route path="/stats" element={<ProtectedRoute><PaymentGuard><PlanGate feature="stats"><Stats /></PlanGate></PaymentGuard></ProtectedRoute>} />
    <Route path="/mes-publicites" element={<ProtectedRoute><PaymentGuard><PlanGate feature="own_ads"><SellerAds /></PlanGate></PaymentGuard></ProtectedRoute>} />
    <Route path="/admin" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
    <Route path="/admin/ads" element={<ProtectedRoute><AdminAds /></ProtectedRoute>} />
    <Route path="/driver/:token" element={<DriverDashboard />} />
    <Route path="/cart" element={<Cart />} />
    <Route path="/parrainage" element={<ProtectedRoute><PaymentGuard><PlanGate feature="referral"><Referral /></PlanGate></PaymentGuard></ProtectedRoute>} />
    <Route path="/mentions-legales" element={<Legal />} />
    <Route path="/contact" element={<Contact />} />
    <Route path="/cgu" element={<Legal />} />
    <Route path="/confidentialite" element={<Legal />} />
    <Route path="/cgv" element={<Legal />} />
    <Route path="*" element={<NotFound />} />

  </Routes>
  </>
  );
};

const App = () => {
  useDarkMode();
  return (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  );
};

export default App;
