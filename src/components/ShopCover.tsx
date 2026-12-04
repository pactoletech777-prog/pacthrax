import { useState } from 'react';

type ShopCoverProps = {
  businessName: string;
  coverUrl?: string | null;
  welcomeMessage?: string | null;
};

export function ShopCover({ businessName, coverUrl, welcomeMessage }: ShopCoverProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return (
    <section aria-label="Couverture de la boutique" className="bg-primary text-primary-foreground">
      {coverUrl && coverUrl !== failedUrl && (
        <img
          src={coverUrl}
          alt={`Couverture de ${businessName || 'la boutique'}`}
          className="w-full h-40 sm:h-52 lg:h-64 object-cover"
          loading="eager"
          decoding="async"
          onError={() => setFailedUrl(coverUrl)}
        />
      )}
      <p className="mx-auto max-w-2xl px-6 pt-6 pb-2 text-center text-base font-medium whitespace-pre-line break-words [overflow-wrap:anywhere]">
        {welcomeMessage?.trim() || `Bienvenue chez ${businessName || 'nous'} !`}
      </p>
    </section>
  );
}