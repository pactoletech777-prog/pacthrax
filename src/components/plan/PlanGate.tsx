import { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Lock, Crown, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMyPlan } from '@/hooks/usePlan';
import { FEATURE_LABELS, FeatureKey, PLANS, formatAmount, minPlanFor } from '@/lib/plans';

interface Props {
  feature: FeatureKey;
  children: ReactNode;
}

/** Bloque une page complète si la formule active ne couvre pas la fonctionnalité. */
export function PlanGate({ feature, children }: Props) {
  const navigate = useNavigate();
  const { can, isLoading } = useMyPlan();

  if (isLoading) return null;
  if (can(feature)) return <>{children}</>;

  const needed = PLANS[minPlanFor(feature)];

  return (
    <div className="min-h-screen bg-background p-6">
      <button onClick={() => navigate('/dashboard')} className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mb-6">
        <ArrowLeft className="w-5 h-5 text-foreground" />
      </button>
      <Card className="border-accent/40">
        <CardContent className="p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-accent/15 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7 text-accent" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-foreground">{FEATURE_LABELS[feature]}</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Cette fonctionnalité est incluse à partir de la formule {needed.label} ({formatAmount(needed.amount)} / {needed.days} jours).
            </p>
          </div>
          <Button className="w-full h-12 rounded-xl gap-2" onClick={() => navigate('/paiement')}>
            <Crown className="w-4 h-4" /> Passer en {needed.label}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

/** Petit verrou en ligne pour un bouton/carte dans une page. */
export function LockedHint({ feature }: { feature: FeatureKey }) {
  const needed = PLANS[minPlanFor(feature)];
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
      <Lock className="w-3 h-3" /> {needed.label}
    </span>
  );
}
