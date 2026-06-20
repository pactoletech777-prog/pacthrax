import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Crown, Rocket, Sparkles } from 'lucide-react';
import { useClaimReward, type RewardKind } from '@/hooks/useReferral';
import { toast } from 'sonner';

interface Props {
  kind: RewardKind;
  points: number;
}

const META = {
  premium_days: {
    title: '7 jours Premium',
    desc: 'Boutique mise en avant, badge doré, fonctionnalités exclusives.',
    cost: 50,
    icon: Crown,
    accent: 'from-amber-500/20 to-amber-500/5 border-amber-500/40',
    iconBg: 'bg-amber-500/20 text-amber-500',
  },
  visibility_boost: {
    title: 'Boost visibilité 3 jours',
    desc: 'Ta boutique remonte en tête des résultats pendant 72 h.',
    cost: 30,
    icon: Rocket,
    accent: 'from-primary/20 to-primary/5 border-primary/40',
    iconBg: 'bg-primary/20 text-primary',
  },
} as const;

export function RewardClaimCard({ kind, points }: Props) {
  const meta = META[kind];
  const Icon = meta.icon;
  const claim = useClaimReward();
  const canClaim = points >= meta.cost && !claim.isPending;

  const onClaim = async () => {
    try {
      await claim.mutateAsync(kind);
      toast.success('Récompense activée ! 🎉', {
        description: meta.title,
        icon: <Sparkles className="w-4 h-4" />,
      });
    } catch (e: any) {
      toast.error(e?.message ?? 'Impossible de réclamer');
    }
  };

  return (
    <Card className={`bg-gradient-to-br border ${meta.accent}`}>
      <CardContent className="p-4 flex items-start gap-3">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${meta.iconBg}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-foreground text-sm">{meta.title}</p>
          <p className="text-xs text-muted-foreground mb-2">{meta.desc}</p>
          <Button onClick={onClaim} disabled={!canClaim} size="sm" className="rounded-lg w-full">
            {points >= meta.cost ? `Réclamer (${meta.cost} pts)` : `${meta.cost - points} pts restants`}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
