import { ShoppingCart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCartCount } from '@/hooks/useCart';

export function CartButton({ floating = false }: { floating?: boolean }) {
  const count = useCartCount();
  const navigate = useNavigate();
  if (count === 0) return null;
  const base = 'flex items-center justify-center rounded-full bg-gradient-primary text-primary-foreground shadow-glow-primary transition-transform hover:scale-105 active:scale-95';
  if (floating) {
    return (
      <button
        onClick={() => navigate('/cart')}
        aria-label={`Panier (${count})`}
        className={`${base} fixed bottom-5 right-5 z-40 w-14 h-14 animate-fade-in`}
      >
        <ShoppingCart className="w-6 h-6" />
        <span className="absolute -top-1 -right-1 bg-secondary text-secondary-foreground text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center">
          {count}
        </span>
      </button>
    );
  }
  return (
    <button
      onClick={() => navigate('/cart')}
      aria-label={`Panier (${count})`}
      className={`${base} relative w-10 h-10`}
    >
      <ShoppingCart className="w-5 h-5" />
      <span className="absolute -top-1 -right-1 bg-secondary text-secondary-foreground text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center">
        {count}
      </span>
    </button>
  );
}
