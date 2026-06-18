import { Star } from 'lucide-react';
import { useProductReviews } from '@/hooks/useReviews';
import { Skeleton } from '@/components/ui/skeleton';

interface Props {
  productId: string;
}

export function ReviewList({ productId }: Props) {
  const { data, isLoading } = useProductReviews(productId);
  if (isLoading) return <Skeleton className="h-20 w-full rounded-xl" />;
  if (!data || data.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-3">
        Aucun avis pour le moment. Soyez le premier ✨
      </p>
    );
  }
  return (
    <ul className="space-y-2">
      {data.map((r) => (
        <li key={r.id} className="rounded-xl border border-border bg-card/50 p-3 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-foreground">{r.author_name}</span>
            <span className="inline-flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className={`w-3.5 h-3.5 ${n <= r.rating ? 'fill-accent text-accent' : 'text-muted-foreground/40'}`}
                />
              ))}
            </span>
          </div>
          {r.comment && <p className="text-sm text-muted-foreground leading-snug">{r.comment}</p>}
          <p className="text-[10px] text-muted-foreground">
            {new Date(r.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
          </p>
        </li>
      ))}
    </ul>
  );
}
