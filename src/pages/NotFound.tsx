import { Link } from "react-router";
import { Helmet } from "react-helmet-async";

const NotFound = () => (
  <main className="flex min-h-screen items-center justify-center bg-muted px-6">
    <Helmet>
      <title>Page introuvable — PACTHRAX STORE</title>
      <meta name="robots" content="noindex" />
    </Helmet>
    <div className="text-center space-y-4">
      <h1 className="text-4xl font-bold text-foreground">404</h1>
      <p className="text-xl text-muted-foreground">Cette page n'existe pas ou a été déplacée.</p>
      <Link to="/" className="inline-block rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground">
        Retour à l'accueil
      </Link>
    </div>
  </main>
);

export default NotFound;
