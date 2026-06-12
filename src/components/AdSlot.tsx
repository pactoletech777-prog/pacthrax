import { useEffect, useState } from 'react';
import { useAds, type Ad } from '@/hooks/useAds';
import { parseVideoEmbed } from '@/lib/video-embed';
import { ExternalLink, Play } from 'lucide-react';

interface AdSlotProps {
  placement: 'home' | 'shop';
  className?: string;
}

export default function AdSlot({ placement, className }: AdSlotProps) {
  const { data: ads } = useAds(placement);
  const [current, setCurrent] = useState(0);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [isPortrait, setIsPortrait] = useState(
    typeof window !== 'undefined' ? window.matchMedia('(orientation: portrait)').matches : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(orientation: portrait)');
    const onChange = (e: MediaQueryListEvent) => setIsPortrait(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  // Filtre par orientation, avec fallback si rien ne matche
  const wantedOrientation = isPortrait ? 'portrait' : 'landscape';
  const filtered: Ad[] = (ads ?? []).filter((a) => a.orientation === wantedOrientation);
  const list: Ad[] = filtered.length > 0 ? filtered : (ads ?? []);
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

  const ratioClass = wantedOrientation === 'portrait' ? 'aspect-[9/16] max-h-[60vh]' : 'aspect-video';

  return (
    <div className={`w-full px-6 py-3 ${className ?? ''}`}>
      <div className={`relative overflow-hidden rounded-2xl shadow-lg bg-muted ${ratioClass} mx-auto`}>
        {list.map((ad, i) => {
          const isCurrent = i === current;
          return (
            <div
              key={ad.id}
              className={`absolute inset-0 transition-opacity duration-500 ${isCurrent ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            >
              {ad.kind === 'image' ? (
                <a
                  href={ad.link_url || undefined}
                  target={ad.link_url ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  className="block w-full h-full"
                >
                  <img
                    src={ad.media_url}
                    alt={ad.title || 'Publicité'}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-3 flex items-end justify-between">
                    {ad.title && (
                      <p className="text-sm font-semibold text-white drop-shadow-md">{ad.title}</p>
                    )}
                    {ad.link_url && <ExternalLink className="w-4 h-4 text-white/80" />}
                  </div>
                </a>
              ) : (
                <VideoAd ad={ad} isActive={activeVideoId === ad.id} onPlay={() => setActiveVideoId(ad.id)} />
              )}
            </div>
          );
        })}

        {count > 1 && !activeVideoId && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
            {list.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === current ? 'w-5 bg-white' : 'w-1.5 bg-white/50'
                }`}
                aria-label={`Voir publicité ${i + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function VideoAd({ ad, isActive, onPlay }: { ad: Ad; isActive: boolean; onPlay: () => void }) {
  const parsed = parseVideoEmbed(ad.media_url);
  if (!parsed) return null;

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
            alt={ad.title || 'Vidéo publicitaire'}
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
