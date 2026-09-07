import { useState, useEffect, useCallback } from 'react';
import { useBanners } from '@/hooks/useBanners';
import { trackPromoClick } from '@/lib/promo-clicks';
import { ExternalLink } from 'lucide-react';

export default function BannerCarousel() {
  const { data: banners } = useBanners();
  const [current, setCurrent] = useState(0);

  const count = banners?.length ?? 0;

  const next = useCallback(() => {
    setCurrent((c) => (c + 1) % count);
  }, [count]);

  useEffect(() => {
    if (count <= 1) return;
    const id = setInterval(next, 4000);
    return () => clearInterval(id);
  }, [count, next]);

  if (!banners?.length) return null;

  return (
    <div className="w-full px-6 py-2">
      <div className="relative overflow-hidden rounded-2xl shadow-lg">
        {/* Slides */}
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {banners.map((b: any, index: number) => {
            const Slide = b.link_url ? 'a' : 'div';
            return (
            <Slide
              key={b.id}
              {...(b.link_url
                ? {
                    href: b.link_url,
                    target: '_blank',
                    rel: 'noopener noreferrer',
                    onClick: () => { void trackPromoClick('banner', b.id); },
                  }
                : {})}
              className="relative w-full flex-shrink-0"
            >
              <img
                src={b.image_url}
                alt={b.title ? '' : 'Publicité'}
                className="w-full h-40 object-cover"
                loading={index === 0 ? 'eager' : 'lazy'}
                fetchPriority={index === 0 ? 'high' : 'auto'}
                decoding="async"
              />
              {/* Gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              {/* Title + link indicator */}
              <div className="absolute bottom-0 left-0 right-0 p-3 flex items-end justify-between">
                {b.title && (
                  <p className="text-sm font-semibold text-white drop-shadow-md leading-tight">
                    {b.title}
                  </p>
                )}
                {b.link_url && (
                  <ExternalLink className="w-4 h-4 text-white/80 flex-shrink-0 ml-2" />
                )}
              </div>
            </Slide>
            );
          })}
        </div>

        {/* Dots indicator */}
        {count > 1 && (
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex">
            {banners.map((_: any, i: number) => (
              <button
                key={i}
                aria-label={`Aller à la bannière ${i + 1}`}
                aria-current={i === current}
                onClick={() => setCurrent(i)}
                className="p-3 flex items-center justify-center"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all duration-300 ${
                    i === current ? 'w-5 bg-white' : 'w-1.5 bg-white/50'
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
