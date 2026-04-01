import { useBanners } from '@/hooks/useBanners';

export default function BannerCarousel() {
  const { data: banners } = useBanners();

  if (!banners?.length) return null;

  return (
    <div className="w-full overflow-x-auto scrollbar-hide">
      <div className="flex gap-3 px-6 py-2" style={{ scrollSnapType: 'x mandatory' }}>
        {banners.map((b: any) => (
          <a
            key={b.id}
            href={b.link_url || undefined}
            target={b.link_url ? '_blank' : undefined}
            rel="noopener noreferrer"
            className="flex-shrink-0 w-[85vw] max-w-sm rounded-xl overflow-hidden shadow-sm border"
            style={{ scrollSnapAlign: 'start' }}
          >
            <img
              src={b.image_url}
              alt={b.title || 'Publicité'}
              className="w-full h-32 object-cover"
              loading="lazy"
            />
            {b.title && (
              <div className="px-3 py-2 bg-card">
                <p className="text-xs font-medium text-foreground truncate">{b.title}</p>
              </div>
            )}
          </a>
        ))}
      </div>
    </div>
  );
}
