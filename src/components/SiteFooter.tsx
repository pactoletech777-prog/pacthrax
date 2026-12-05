import { Link } from 'react-router';
import { LEGAL_DOCS } from '@/content/legal';

export function SiteFooter({ className = '' }: { className?: string }) {
  return (
    <footer className={`border-t bg-card px-6 py-6 text-center ${className}`}>
      <nav aria-label="Informations légales">
        <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          {LEGAL_DOCS.map((doc) => (
            <li key={doc.slug}>
              <Link
                to={doc.path}
                className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                {doc.navLabel}
              </Link>
            </li>
          ))}
          <li>
            <Link to="/hologramme" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              Hologramme
            </Link>
          </li>
          <li>
            <Link to="/contact" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              Aide & contact
            </Link>
          </li>
        </ul>
      </nav>
      <p className="mt-4 text-xs text-muted-foreground">
        © {new Date().getFullYear()} PACTHRAX STORE — Vendez sur WhatsApp
      </p>
    </footer>
  );
}
