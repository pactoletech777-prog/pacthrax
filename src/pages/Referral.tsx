import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Gift, Sparkles, Users } from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';
import { useMyReferrals, useMyRewards } from '@/hooks/useReferral';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { ReferralCard } from '@/components/referral/ReferralCard';
import { QrCodeCard } from '@/components/referral/QrCodeCard';
import { RewardClaimCard } from '@/components/referral/RewardClaimCard';
import { ReferralLeaderboard } from '@/components/referral/ReferralLeaderboard';

function fmtDate(d?: string | null) {
  if (!d) return null;
  return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

export default function Referral() {
  const navigate = useNavigate();
  const { data: profile, isLoading } = useProfile();
  const { data: referrals } = useMyReferrals();
  const { data: rewards } = useMyRewards();

  if (isLoading || !profile) {
    return (
      <div className="min-h-screen bg-background p-6 space-y-4">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  const code = profile.referral_code ?? '';
  const url = `${window.location.origin}/?ref=${code}`;
  const points = profile.referral_points ?? 0;
  const signedUp = (referrals ?? []).filter((r) => r.status === 'signed_up' || r.status === 'rewarded').length;
  const totalClicks = (referrals ?? []).reduce((s, r) => s + (r.clicks ?? 0), 0);
  const premiumUntil = profile.premium_until;
  const boostUntil = profile.visibility_boost_until;

  return (
    <div className="min-h-screen bg-background pb-12">
      {/* Header neon */}
      <div className="relative bg-gradient-to-br from-primary via-primary to-accent/70 px-6 pt-8 pb-14 rounded-b-3xl overflow-hidden">
        <div className="absolute inset-0 opacity-30 pointer-events-none" style={{ background: 'radial-gradient(circle at 80% 0%, hsl(var(--accent) / 0.5), transparent 50%), radial-gradient(circle at 0% 100%, hsl(var(--primary) / 0.6), transparent 50%)' }} />
        <div className="relative">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-primary-foreground/90 text-sm mb-4">
            <ArrowLeft className="w-4 h-4" /> Retour
          </button>
          <div className="flex items-center gap-2 mb-1">
            <Gift className="w-5 h-5 text-primary-foreground" />
            <h1 className="text-xl font-bold text-primary-foreground">Parrainage</h1>
          </div>
          <p className="text-primary-foreground/80 text-sm">Invite un ami, gagne du Premium et de la visibilité.</p>

          <div className="grid grid-cols-3 gap-2 mt-5">
            <div className="rounded-xl bg-primary-foreground/15 backdrop-blur-sm p-3 text-center">
              <p className="text-2xl font-bold text-primary-foreground flex items-center justify-center gap-1">
                <Sparkles className="w-4 h-4 text-accent" /> {points}
              </p>
              <p className="text-[10px] text-primary-foreground/70 uppercase tracking-wide">Points</p>
            </div>
            <div className="rounded-xl bg-primary-foreground/15 backdrop-blur-sm p-3 text-center">
              <p className="text-2xl font-bold text-primary-foreground">{signedUp}</p>
              <p className="text-[10px] text-primary-foreground/70 uppercase tracking-wide">Filleuls</p>
            </div>
            <div className="rounded-xl bg-primary-foreground/15 backdrop-blur-sm p-3 text-center">
              <p className="text-2xl font-bold text-primary-foreground">{totalClicks}</p>
              <p className="text-[10px] text-primary-foreground/70 uppercase tracking-wide">Clics</p>
            </div>
          </div>

          {(premiumUntil || boostUntil) && (
            <div className="flex flex-wrap gap-2 mt-4">
              {premiumUntil && new Date(premiumUntil) > new Date() && (
                <Badge className="bg-amber-500 text-amber-950 hover:bg-amber-500">👑 Premium jusqu'au {fmtDate(premiumUntil)}</Badge>
              )}
              {boostUntil && new Date(boostUntil) > new Date() && (
                <Badge className="bg-accent text-accent-foreground hover:bg-accent">🚀 Boost jusqu'au {fmtDate(boostUntil)}</Badge>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="px-6 -mt-6 space-y-4">
        <ReferralCard url={url} code={code} />
        <QrCodeCard url={url} />

        <div>
          <h2 className="text-sm font-semibold text-foreground mb-2 px-1">Récompenses</h2>
          <div className="space-y-3">
            <RewardClaimCard kind="premium_days" points={points} />
            <RewardClaimCard kind="visibility_boost" points={points} />
          </div>
        </div>

        <ReferralLeaderboard />

        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Users className="w-4 h-4 text-primary" /> Mes filleuls
            </div>
            {!referrals?.length ? (
              <p className="text-xs text-muted-foreground">Personne pour le moment. Partage ton lien 🚀</p>
            ) : (
              <ul className="space-y-1.5">
                {referrals.slice(0, 10).map((r) => (
                  <li key={r.id} className="flex items-center justify-between text-sm">
                    <span className="text-foreground">
                      {r.status === 'pending' ? '👀 Clic capté' : '✅ Inscrit'}
                      {r.signed_up_at ? ` · ${fmtDate(r.signed_up_at)}` : ''}
                    </span>
                    <span className="text-xs text-muted-foreground">{r.clicks} clic{r.clicks > 1 ? 's' : ''}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {rewards && rewards.length > 0 && (
          <Card>
            <CardContent className="p-4 space-y-2">
              <div className="text-sm font-semibold text-foreground mb-1">Historique récompenses</div>
              <ul className="space-y-1 text-xs text-muted-foreground">
                {rewards.map((r) => (
                  <li key={r.id} className="flex justify-between">
                    <span>
                      {r.kind === 'premium_days' ? '👑 ' : '🚀 '}
                      {r.amount} {r.kind === 'premium_days' ? 'jours Premium' : 'jours boost'}
                    </span>
                    <span>−{r.points_spent} pts · {fmtDate(r.created_at)}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        <p className="text-center text-[11px] text-muted-foreground">
          1 inscription = 10 points. 50 pts = 7 j Premium · 30 pts = 3 j boost.
        </p>
      </div>
    </div>
  );
}
