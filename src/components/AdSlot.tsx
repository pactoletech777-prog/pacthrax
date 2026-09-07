import { useEffect, useState } from 'react';
import { useAds, type Ad } from '@/hooks/useAds';
import { parseVideoEmbed } from '@/lib/video-embed';
import { trackPromoClick } from '@/lib/promo-clicks';
import { ExternalLink, Play } from 'lucide-react';

interface AdSlotProps {
  placement: 'home' | 'shop';
  className?: string;
}

export default function AdSlot({ placement, className }: AdSlotProps) {
  const { data: ads } = useAds(placement);
  const [current, setCurrent] = useState(0);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);

  const list: Ad[] = ads ?? [];
  const count = list.length;

  useEffect(() => {
    if (count <= 1 || activeVideoId) return;
    const id = setInterval(() => setCurrent((c) => (c + 1) % count), 5000);
    return () => clearInterval(id);
  }, [count, activeVideoId]);

  useEffect(() => {
    if (current >= count) setCurrent(0);
  }, [count, current]);

  if (count === 0) return null;

  const currentAd = list[current];
  const ratioClass =
    currentAd.orientation === 'portrait'
      ? 'aspect-[9/16] max-h-[70vh] max-w-[min(100%,calc(70vh*9/16))]'
      : 'aspect-video w-full';

  return (
    <div className={`w-full px-4 py-3 ${className ?? ''}`}>
      <div className={`relative overflow-hidden rounded-2xl shadow-lg bg-muted mx-auto ${ratioClass}`}>
        {currentAd.kind === 'image' ? (
          <a
            href={currentAd.link_url || undefined}
            target={currentAd.link_url ? '_blank' : undefined}
            rel="noopener noreferrer"
            onClick={() => { if (currentAd.link_url) void trackPromoClick('ad', currentAd.id); }}
            className="block w-full h-full"
          >
            <img
              src={currentAd.media_url}
              alt={currentAd.title ? '' : 'Publicité'}
              className="w-full h-full object-cover"
              loading="lazy"
              decoding="async"
            />
            {(currentAd.title || currentAd.link_url) && (
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-3 flex items-end justify-between">
                {currentAd.title && (
                  <p className="text-sm font-semibold text-white drop-shadow-md">{currentAd.title}</p>
                )}
                {currentAd.link_url && <ExternalLink className="w-4 h-4 text-white/80" />}
              </div>
            )}
          </a>
        ) : (
          <VideoAd
            ad={currentAd}
            isActive={activeVideoId === currentAd.id}
            onPlay={() => { void trackPromoClick('ad', currentAd.id); setActiveVideoId(currentAd.id); }}
          />
        )}

        {count > 1 && !activeVideoId && (
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex z-10">
            {list.map((_, i) => (
              <button
                key={i}
                onClick={() => {
                  setCurrent(i);
                  setActiveVideoId(null);
                }}
                className="p-3 flex items-center justify-center"
                aria-label={`Voir publicité ${i + 1}`}
                aria-current={i === current}
              >
                <span
                  className={`block h-1.5 rounded-full transition-all ${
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

function VideoAd({ ad, isActive, onPlay }: { ad: Ad; isActive: boolean; onPlay: () => void }) {
  const parsed = parseVideoEmbed(ad.media_url);
  if (!parsed) {
    return (
      <div className="w-full h-full flex items-center justify-center text-sm text-muted-foreground p-4 text-center">
        Lien vidéo invalide
      </div>
    );
  }

  if (!isActive) {
    return (
      <button
        onClick={onPlay}
        className="relative w-full h-full group"
        aria-label={`Lire la vidéo ${ad.title ?? ''}`}
      >
        {parsed.thumbnailUrl ? (
          <img
            src={parsed.thumbnailUrl}
            alt={ad.title ? '' : 'Vidéo publicitaire'}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary/30 to-accent/30" />
        )}
        <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
          <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center group-hover:scale-110 transition-transform">
            <Play className="w-7 h-7 text-primary fill-primary ml-1" />
          </div>
        </div>
        {ad.title && (
          <div className="absolute bottom-0 inset-x-0 p-3 bg-gradient-to-t from-black/70 to-transparent">
            <p className="text-sm font-semibold text-white drop-shadow-md text-left">{ad.title}</p>
          </div>
        )}
      </button>
    );
  }

  return (
    <iframe
      src={`${parsed.embedUrl}${parsed.embedUrl.includes('?') ? '&' : '?'}autoplay=1`}
      title={ad.title || 'Vidéo publicitaire'}
      className="w-full h-full"
      allow="autoplay; encrypted-media; picture-in-picture"
      allowFullScreen
      loading="lazy"
    />
  );
}
