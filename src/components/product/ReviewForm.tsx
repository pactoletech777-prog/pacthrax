import { brandedStorage } from '@/lib/branded-storage';
import { useState } from 'react';
import { Star } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { useAddReview } from '@/hooks/useReviews';
import { toast } from 'sonner';

interface Props {
  productId: string;
  shopId: string;
  onPosted?: () => void;
}

const REVIEW_LOCK_KEY = (id: string) => `pacthrax-review-${id}`;

export function ReviewForm({ productId, shopId, onPosted }: Props) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [comment, setComment] = useState('');
  const mut = useAddReview();

  const submit = async () => {
    if (rating < 1) {
      toast.error('Choisissez une note');
      return;
    }
    if (!name.trim()) {
      toast.error('Votre prénom est requis');
      return;
    }
    if (brandedStorage.getItem(REVIEW_LOCK_KEY(productId))) {
      toast.info('Vous avez déjà laissé un avis sur ce produit.');
      onPosted?.();
      return;
    }
    try {
      await mut.mutateAsync({
        productId,
        shopId,
        authorName: name.trim(),
        authorPhone: phone.trim() || undefined,
        rating,
        comment: comment.trim() || undefined,
      });
      brandedStorage.setItem(REVIEW_LOCK_KEY(productId), '1');
      toast.success('Merci pour votre avis ✨');
      setRating(0); setName(''); setPhone(''); setComment('');
      onPosted?.();
    } catch {
      toast.error("Impossible d'envoyer l'avis");
    }
  };

  return (
    <div className="space-y-3 p-4 rounded-2xl border border-border bg-card">
      <p className="text-sm font-semibold text-foreground">Laisser un avis</p>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => {
          const active = n <= (hover || rating);
          return (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              onMouseLeave={() => setHover(0)}
              aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
              className="transition-transform hover:scale-110"
            >
              <Star className={`w-7 h-7 ${active ? 'fill-accent text-accent' : 'text-muted-foreground'}`} />
            </button>
          );
        })}
      </div>
      <Input
        placeholder="Votre prénom"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="rounded-xl"
      />
      <Input
        placeholder="Téléphone (optionnel)"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        className="rounded-xl"
      />
      <Textarea
        placeholder="Votre commentaire (optionnel)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={500}
        rows={3}
        className="rounded-xl"
      />
      <Button onClick={submit} disabled={mut.isPending} className="w-full">
        {mut.isPending ? 'Envoi…' : 'Publier mon avis'}
      </Button>
    </div>
  );
}
