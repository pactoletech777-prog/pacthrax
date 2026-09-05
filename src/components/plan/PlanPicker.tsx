import { Check, Crown, Megaphone, Rocket, Sparkles } from 'lucide-react';
import { PLAN_ORDER, PLANS, PlanId, formatAmount } from '@/lib/plans';
import type { ShopPlansSetting } from '@/hooks/useShopPayment';

const ICONS: Record<PlanId, typeof Rocket> = {
  basic: Sparkles,
  pro: Rocket,
  business: Megaphone,
};

interface Props {
  value: PlanId;
  onChange: (p: PlanId) => void;
  pricing?: ShopPlansSetting;
  currentPlan?: PlanId | null;
}

export function PlanPicker({ value, onChange, pricing, currentPlan }: Props) {
  return (
    <div className="space-y-3">
      {PLAN_ORDER.map((id) => {
        const def = PLANS[id];
        const price = pricing?.[id]?.amount ?? def.amount;
        const days = pricing?.[id]?.days ?? def.days;
        const Icon = ICONS[id];
        const selected = value === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            aria-pressed={selected}
            className={`w-full text-left rounded-2xl border p-4 transition active:scale-[.99] ${
              selected ? 'border-primary bg-primary/5 ring-2 ring-primary/30' : 'border-border bg-card'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-foreground">{def.label}</p>
                  {id === 'pro' && (
                    <span className="text-[10px] font-semibold uppercase tracking-wide rounded-full bg-accent/20 text-accent px-2 py-0.5">
                      Le plus choisi
                    </span>
                  )}
                  {currentPlan === id && (
                    <span className="text-[10px] font-semibold uppercase tracking-wide rounded-full bg-primary/15 text-primary px-2 py-0.5 inline-flex items-center gap-1">
                      <Crown className="w-3 h-3" /> Ta formule
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{def.tagline}</p>
                <p className="mt-1 text-lg font-bold text-primary">
                  {formatAmount(price)}
                  <span className="text-xs font-medium text-muted-foreground"> / {days} jours</span>
                </p>
                <ul className="mt-2 space-y-1">
                  {def.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-1.5 text-xs text-foreground">
                      <Check className="w-3.5 h-3.5 text-primary flex-shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
                {def.limits.length > 0 && (
                  <p className="mt-2 text-[11px] text-muted-foreground">{def.limits.join(' · ')}</p>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
