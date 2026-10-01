import { Link, useLocation, useNavigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Seo, SITE_URL } from '@/components/Seo';
import { SiteFooter } from '@/components/SiteFooter';
import { Button } from '@/components/ui/button';
import { getLegalDoc, LEGAL_DOCS } from '@/content/legal';
import NotFound from './NotFound';

export default function Legal() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const doc = getLegalDoc(pathname.replace(/^\/+|\/+$/g, ''));

  if (!doc) return <NotFound />;


  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Seo
        title={doc.metaTitle}
        description={doc.description}
        path={doc.path}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: doc.title,
          url: `${SITE_URL}${doc.path}`,
          description: doc.description,
          inLanguage: 'fr',
          isPartOf: { '@type': 'WebSite', name: 'PACTHRAX STORE', url: SITE_URL },
        }}
      />

      <header className="bg-primary px-6 pt-8 pb-10 rounded-b-3xl">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1)}
          className="mb-4 -ml-2 gap-2 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
        >
          <ArrowLeft className="w-4 h-4" />
          Retour
        </Button>
        <h1 className="text-2xl font-bold text-primary-foreground">{doc.title}</h1>
        <p className="mt-2 text-sm text-primary-foreground/80">
          Dernière mise à jour : {doc.updatedAt}
        </p>
      </header>

      <main className="flex-1 px-6 py-8 max-w-2xl w-full mx-auto space-y-5">
        {doc.blocks.map((block, i) => {
          if (block.type === 'h2') {
            return (
              <h2 key={i} className="text-lg font-semibold text-foreground pt-2">
                {block.text}
              </h2>
            );
          }
          if (block.type === 'ul') {
            return (
              <ul key={i} className="list-disc pl-5 space-y-2 text-sm text-muted-foreground leading-relaxed">
                {block.items.map((item, j) => (
                  <li key={j}>{item}</li>
                ))}
              </ul>
            );
          }
          return (
            <p key={i} className="text-sm text-muted-foreground leading-relaxed">
              {block.text}
            </p>
          );
        })}

        <nav aria-label="Autres documents légaux" className="pt-6 border-t">
          <p className="text-sm font-medium text-foreground mb-3">Autres documents</p>
          <ul className="space-y-2">
            {LEGAL_DOCS.filter((d) => d.slug !== doc.slug).map((d) => (
              <li key={d.slug}>
                <Link to={d.path} className="text-sm text-primary underline underline-offset-4">
                  {d.navLabel}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>

      <SiteFooter />
    </div>
  );
}
