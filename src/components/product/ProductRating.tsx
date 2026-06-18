import { Star } from 'lucide-react';

interface Props {
  avg: number;
  count: number;
  size?: 'sm' | 'md';
  showCount?: boolean;
}

export function ProductRating({ avg, count, size = 'sm', showCount = true }: Props) {
  if (count === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
        <Star className="w-3 h-3" />
        Nouveau
      </span>
    );
  }
  const px = size === 'sm' ? 'w-3 h-3' : 'w-4 h-4';
  return (
    <span className="inline-flex items-center gap-1">
      <Star className={`${px} fill-accent text-accent`} />
      <span className={`font-semibold text-foreground ${size === 'sm' ? 'text-xs' : 'text-sm'}`}>
        {avg.toFixed(1)}
      </span>
      {showCount && (
        <span className="text-[10px] text-muted-foreground">({count})</span>
      )}
    </span>
  );
}
