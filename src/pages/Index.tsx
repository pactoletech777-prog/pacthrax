import { useNavigate } from 'react-router';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { ShoppingBag, ArrowRight, Zap, Share2, BarChart3 } from 'lucide-react';
import { useEffect } from 'react';
import BannerCarousel from '@/components/BannerCarousel';
import AdSlot from '@/components/AdSlot';
import { CartButton } from '@/components/cart/CartButton';
import { Seo, SITE_URL } from '@/components/Seo';
import { SiteFooter } from '@/components/SiteFooter';



export default function Index() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) navigate('/dashboard');
  }, [user, loading, navigate]);

  const features = [
    { icon: Zap, title: 'Boutique en 2 min', desc: 'Ajoute tes produits et partage ton lien' },
    { icon: Share2, title: 'Vends via WhatsApp', desc: 'Tes clients commandent en un clic' },
    { icon: BarChart3, title: 'Suis tes ventes', desc: 'Tableau de bord simple et clair' },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">

      <Seo
        title="PACTHRAX STORE — Créez votre boutique et vendez via WhatsApp"
        description="PACTHRAX STORE permet aux vendeurs d'Afrique de l'Ouest de créer une boutique en ligne en 2 minutes, de partager un lien unique et de recevoir leurs commandes directement sur WhatsApp."
        path="/"
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: 'PACTHRAX STORE',
            url: SITE_URL,
            description:
              "Créez votre boutique en ligne en 2 minutes et vendez via WhatsApp avec un lien PACTHRAX STORE unique.",
          },
          {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'PACTHRAX STORE',
            url: SITE_URL,
            description:
              "Plateforme mobile-first de boutiques en ligne et de commandes WhatsApp pour les vendeurs d'Afrique de l'Ouest.",
          },
        ]}
      />
      <nav aria-label="Assistance" className="flex justify-end px-6 py-2">
        <Button variant="ghost" onClick={() => navigate('/contact')} className="normal-case tracking-normal">Contact</Button>
      </nav>
      {/* Hero */}
      <div className="bg-primary px-6 pt-12 pb-16 rounded-b-[2.5rem] text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary-foreground/20 mb-6">
          <ShoppingBag className="w-8 h-8 text-primary-foreground" />
        </div>
        <h1 className="text-3xl font-bold text-primary-foreground mb-3">PACTHRAX STORE — Vendez sur WhatsApp</h1>
        <p className="text-primary-foreground/80 text-lg max-w-xs mx-auto leading-relaxed">
          Crée ta boutique en ligne et vends via WhatsApp en 2 minutes
        </p>
      </div>


      {/* Features */}
      <div className="px-6 -mt-6 space-y-3 flex-1">
        {features.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="flex items-start gap-4 bg-card rounded-2xl p-4 shadow-sm border">
            <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center flex-shrink-0">
              <Icon className="w-6 h-6 text-accent" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">{title}</h2>
              <p className="text-sm text-muted-foreground">{desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Banners */}
      <BannerCarousel />

      {/* Publicités */}
      <AdSlot placement="home" />

      {/* CTA */}
      <div className="px-6 py-8 space-y-3">
        <Button onClick={() => navigate('/login')} className="w-full h-14 text-lg rounded-xl gap-2" size="lg">
          Créer ma boutique maintenant
          <ArrowRight className="w-5 h-5" />
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Sans carte bancaire • Prêt en 2 min • Rejoins des centaines de vendeurs
        </p>
      </div>
      <CartButton floating />
      <SiteFooter className="mt-4" />
    </div>

  );
}
