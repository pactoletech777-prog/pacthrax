import { useLocation } from 'react-router';
import { Seo } from '@/components/Seo';
import { isPrivateSeoPath, privatePageTitle } from '@/lib/seo';

// Render outside access guards so private URLs are noindex during session loading.
export function PrivateRouteSeo() {
  const { pathname } = useLocation();
  if (!isPrivateSeoPath(pathname)) return null;
  return <Seo
    title={privatePageTitle(pathname)}
    description="Espace privé PACTHRAX STORE réservé à la gestion de votre boutique et de vos paiements. Connexion requise."
    path={pathname}
    noindex
  />;
}