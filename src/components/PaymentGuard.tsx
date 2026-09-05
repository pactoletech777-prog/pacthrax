import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useMyPlan } from '@/hooks/usePlan';

/**
 * Bloque l'accès aux routes vendeur tant qu'aucune formule active
 * (Basique, Pro ou Business) n'est validée — ou si elle a expiré.
 * Les admins passent toujours. La page /paiement est autorisée.
 */
export function PaymentGuard({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { active, isAdmin, isLoading } = useMyPlan();

  if (isLoading) return null;
  if (isAdmin) return <>{children}</>;

  if (!active && location.pathname !== '/paiement') {
    return <Navigate to="/paiement" replace />;
  }
  return <>{children}</>;
}
