import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useMyPaymentStatus } from '@/hooks/useShopPayment';
import { useIsAdmin } from '@/hooks/useAdmin';

/**
 * Bloque l'accès aux routes vendeur tant que le paiement d'ouverture
 * de boutique n'a pas été validé (statut 'paid' ou 'offered').
 * Les admins passent toujours. La page /paiement est autorisée.
 */
export function PaymentGuard({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { data: status, isLoading } = useMyPaymentStatus();
  const { data: isAdmin } = useIsAdmin();

  if (isLoading) return null;
  if (isAdmin) return <>{children}</>;

  const s = status?.payment_status;
  const ok = s === 'paid' || s === 'offered';
  if (!ok && location.pathname !== '/paiement') {
    return <Navigate to="/paiement" replace />;
  }
  return <>{children}</>;
}
