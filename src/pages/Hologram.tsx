import { Component, lazy, Suspense, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Seo } from '@/components/Seo';

const HologramScene = lazy(() => import('@/components/HologramScene'));

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <p>La vue 3D n’est pas disponible sur cet appareil.</p>
      <Button variant="outline" onClick={() => window.location.reload()}>Réessayer</Button>
    </div>;
    return this.props.children;
  }
}

export default function Hologram() {
  return <main className="flex min-h-svh h-svh flex-col bg-background">
    <Seo title="Hologramme 3D | PACTHRAX STORE" description="L’univers interactif en trois dimensions de PACTHRAX STORE." path="/hologramme" />
    <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 sm:px-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon"><Link to="/" aria-label="Retour à l’accueil"><ArrowLeft /></Link></Button>
        <div><h1 className="text-lg font-semibold tracking-normal">PACTHRAX STORE</h1><p className="text-xs text-muted-foreground">Hologramme</p></div>
      </div>
      <a href="https://github.com/vasturiano/react-force-graph" target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground underline-offset-4 hover:underline">react-force-graph · MIT</a>
    </header>
    <SceneBoundary><Suspense fallback={<div className="flex flex-1 items-center justify-center gap-3" role="status"><Loader2 className="h-5 w-5 animate-spin" />Chargement de l’hologramme…</div>}><HologramScene /></Suspense></SceneBoundary>
  </main>;
}