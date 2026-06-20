import { Card, CardContent } from '@/components/ui/card';
import { Trophy } from 'lucide-react';
import { useReferralLeaderboard } from '@/hooks/useReferral';

export function ReferralLeaderboard() {
  const { data, isLoading } = useReferralLeaderboard();
  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Trophy className="w-4 h-4 text-accent" /> Top parrains (30 derniers jours)
        </div>
        {isLoading ? (
          <p className="text-xs text-muted-foreground">Chargement…</p>
        ) : !data?.length ? (
          <p className="text-xs text-muted-foreground">Sois le premier à parrainer 🚀</p>
        ) : (
          <ol className="space-y-1.5">
            {data.slice(0, 5).map((row, i) => (
              <li key={(row.slug ?? row.business_name) + i} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 truncate">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${i === 0 ? 'bg-amber-500/20 text-amber-500' : 'bg-muted text-muted-foreground'}`}>
                    {i + 1}
                  </span>
                  <span className="truncate text-foreground">{row.business_name || 'Boutique'}</span>
                </span>
                <span className="font-semibold text-primary text-sm">{row.referrals_count}</span>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
