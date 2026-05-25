import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useOfflineSync } from "@/hooks/useOfflineSync";
import Index from "./pages/Index";
import Login from "./pages/Login";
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
import DriverDashboard from "./pages/DriverDashboard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

const AppRoutes = () => {
  useOfflineSync();
  return (
  <Routes>
    <Route path="/" element={<Index />} />
    <Route path="/login" element={<Login />} />
    <Route path="/join" element={<Join />} />
    <Route path="/shop/:slug" element={<Shop />} />
    <Route path="/setup" element={<ProtectedRoute><Setup /></ProtectedRoute>} />
    <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
    <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
    <Route path="/products" element={<ProtectedRoute><ProductList /></ProtectedRoute>} />
    <Route path="/products/new" element={<ProtectedRoute><ProductForm /></ProtectedRoute>} />
    <Route path="/products/edit/:id" element={<ProtectedRoute><ProductForm /></ProtectedRoute>} />
    <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
    <Route path="/drivers" element={<ProtectedRoute><Drivers /></ProtectedRoute>} />
    <Route path="/stats" element={<ProtectedRoute><Stats /></ProtectedRoute>} />
    <Route path="/admin" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
    <Route path="/driver/:token" element={<DriverDashboard />} />
    <Route path="*" element={<NotFound />} />
  </Routes>
  </Routes>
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
